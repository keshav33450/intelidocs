import os
import json
from pathlib import Path

import faiss
import fitz
import numpy as np
import yake
import docx as docx_lib
from pptx import Presentation
from sentence_transformers import SentenceTransformer
from transformers import pipeline as hf_pipeline
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

EMBED_MODEL = SentenceTransformer("all-MiniLM-L6-v2")
CLASSIFIER = hf_pipeline("zero-shot-classification", model="facebook/bart-large-mnli")
NER_PIPE = hf_pipeline("ner", model="dslim/bert-base-NER", aggregation_strategy="simple")
GROQ_CLIENT = Groq(api_key=os.getenv("GROQ_API_KEY"))
KW_EXTRACTOR = yake.KeywordExtractor(lan="en", n=2, top=10)
CATEGORIES = ["HR", "Finance", "Legal", "Engineering", "Operations", "Support", "Compliance", "General"]
EMBED_DIM = 384
FAISS_INDEX = None
CHUNK_METADATA = []
FAISS_PATH = "faiss_index.bin"
META_PATH = "faiss_metadata.json"


def load_faiss():
    """Load FAISS index and metadata from disk, or initialize an empty index."""
    global FAISS_INDEX, CHUNK_METADATA
    if Path(FAISS_PATH).exists() and Path(META_PATH).exists():
        FAISS_INDEX = faiss.read_index(FAISS_PATH)
        CHUNK_METADATA = json.loads(Path(META_PATH).read_text(encoding="utf-8"))
    else:
        FAISS_INDEX = faiss.IndexFlatIP(EMBED_DIM)
        CHUNK_METADATA = []


def save_faiss():
    """Persist FAISS index and metadata."""
    if FAISS_INDEX is None:
        return
    faiss.write_index(FAISS_INDEX, FAISS_PATH)
    Path(META_PATH).write_text(json.dumps(CHUNK_METADATA, ensure_ascii=False), encoding="utf-8")


def extract_text(file_path: str, file_type: str) -> str:
    ft = file_type.lower()
    if ft == "pdf":
        doc = fitz.open(file_path)
        return "\n".join(page.get_text() for page in doc)
    if ft == "docx":
        doc = docx_lib.Document(file_path)
        return "\n".join(p.text for p in doc.paragraphs)
    if ft == "txt":
        return Path(file_path).read_text(encoding="utf-8", errors="ignore")
    if ft == "pptx":
        prs = Presentation(file_path)
        texts = []
        for slide in prs.slides:
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text:
                    texts.append(shape.text)
        return "\n".join(texts)
    return ""


def chunk_text(text: str, size: int = 400, overlap: int = 50) -> list:
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i : i + size])
        chunks.append(chunk)
        i += size - overlap
    return [c for c in chunks if c.strip()]


def embed_chunks(chunks: list) -> np.ndarray:
    if not chunks:
        return np.zeros((0, EMBED_DIM), dtype="float32")
    return EMBED_MODEL.encode(chunks, normalize_embeddings=True).astype("float32")


def categorize(text: str) -> str:
    if not text:
        return "General"
    result = CLASSIFIER(text[:800], CATEGORIES)
    return result["labels"][0]


def extract_tags(text: str) -> list:
    try:
        entities = NER_PIPE(text[:512])
        ent_tags = list({e["word"] for e in entities if e["score"] > 0.85})
    except Exception:
        ent_tags = []
    try:
        kws = KW_EXTRACTOR.extract_keywords(text[:2000])
        kw_tags = [kw[0] for kw in kws]
    except Exception:
        kw_tags = []
    all_tags = list(dict.fromkeys(ent_tags + kw_tags))
    return all_tags[:15]


def groq_call(prompt: str) -> str:
    resp = GROQ_CLIENT.chat.completions.create(
        model=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
        messages=[
            {"role": "system", "content": "You are an enterprise document analyst."},
            {"role": "user", "content": prompt},
        ],
        max_tokens=500,
    )
    return resp.choices[0].message.content.strip()


def summarize_short(text: str) -> str:
    chunks = chunk_text(text, size=800)
    if len(chunks) > 4:
        chunk_sums = [groq_call(f"Summarize in 1 sentence:\n{c[:2000]}") for c in chunks[:5]]
        return groq_call(f"Summarize in 2-3 sentences:\n{' '.join(chunk_sums)}")
    return groq_call(f"Summarize in 2-3 sentences for enterprise audience:\n{text[:3000]}")


def summarize_long(text: str) -> str:
    return groq_call(
        "Write 150-200 word executive summary with key points and action items:\n" + text[:4000]
    )


def add_to_faiss(doc_id: str, version_id: str, chunks: list, embeddings: np.ndarray):
    """Append chunks to FAISS and track metadata."""
    global CHUNK_METADATA
    if FAISS_INDEX is None:
        load_faiss()
    start_id = FAISS_INDEX.ntotal
    if embeddings.shape[0] > 0:
        FAISS_INDEX.add(embeddings)
    for i, chunk in enumerate(chunks):
        CHUNK_METADATA.append(
            {
                "faiss_id": start_id + i,
                "doc_id": doc_id,
                "version_id": version_id,
                "chunk_index": i,
                "text": chunk[:500],
            }
        )
    save_faiss()


async def process_document(doc_id: str, version_id: str, file_path: str, file_type: str):
    """
    Orchestrate end-to-end document processing:
    - extract text
    - embed + index into FAISS
    - categorize, tag, and summarize
    - update Firestore document status and metadata
    """
    from firebase_config import db

    ref = db.collection("documents").document(doc_id)
    try:
        ref.update({"status": "extracting"})
        text = extract_text(file_path, file_type)

        ref.update({"status": "embedding"})
        chunks = chunk_text(text)
        embeddings = embed_chunks(chunks)
        add_to_faiss(doc_id, version_id, chunks, embeddings)

        ref.update({"status": "analyzing"})
        category = categorize(text)
        tags = extract_tags(text)

        ref.update({"status": "summarizing"})
        short_sum = summarize_short(text)
        long_sum = summarize_long(text)

        ref.update(
            {
                "status": "processed",
                "category": category,
                "tags": tags,
                "summary_short": short_sum,
                "summary_long": long_sum,
                "chunk_count": len(chunks),
            }
        )
    except Exception as e:
        ref.update({"status": "failed", "error": str(e)})

