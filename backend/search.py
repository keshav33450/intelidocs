from rank_bm25 import BM25Okapi
import numpy as np
import time

from firebase_config import db
import nlp_pipeline as nlp
from google.cloud import firestore

from typing import List, Dict, Any


BM25_INDEX = None
BM25_DOC_IDS: List[str] = []


def build_bm25() -> None:
    """
    Build a lightweight BM25 index over processed documents
    using title, summary, and tags as the corpus.
    """
    global BM25_INDEX, BM25_DOC_IDS
    docs: List[Dict[str, Any]] = []
    for d in db.collection("documents").where("status", "==", "processed").stream():
        data = d.to_dict()
        data["id"] = d.id
        docs.append(data)

    BM25_DOC_IDS = [d["id"] for d in docs]
    corpus_tokens: List[List[str]] = []
    for d in docs:
        text = (
            d.get("title", "")
            + " "
            + d.get("summary_short", "")
            + " "
            + " ".join(d.get("tags", []))
        )
        corpus_tokens.append(text.lower().split())

    if corpus_tokens:
        BM25_INDEX = BM25Okapi(corpus_tokens)
    else:
        BM25_INDEX = None


def bm25_search(query: str, top_k: int = 20) -> list:
    if not BM25_INDEX:
        return []
    scores = BM25_INDEX.get_scores(query.lower().split())
    top_idx = np.argsort(scores)[::-1][:top_k]
    return [
        {"doc_id": BM25_DOC_IDS[i], "score": float(scores[i]), "match_type": "keyword"}
        for i in top_idx
        if scores[i] > 0
    ]


def semantic_search(query: str, top_k: int = 20) -> list:
    if nlp.FAISS_INDEX is None or nlp.FAISS_INDEX.ntotal == 0:
        return []
    q_vec = nlp.EMBED_MODEL.encode(
        [query], normalize_embeddings=True
    ).astype("float32")
    k = min(top_k * 3, nlp.FAISS_INDEX.ntotal)
    scores, indices = nlp.FAISS_INDEX.search(q_vec, k)
    doc_scores, doc_chunks = {}, {}
    for score, idx in zip(scores[0], indices[0]):
        if idx < len(nlp.CHUNK_METADATA):
            meta = nlp.CHUNK_METADATA[idx]
            doc_id = meta["doc_id"]
            if doc_id not in doc_scores or score > doc_scores[doc_id]:
                doc_scores[doc_id] = float(score)
                doc_chunks[doc_id] = meta["text"]
    results = sorted(doc_scores.items(), key=lambda x: x[1], reverse=True)[:top_k]
    return [
        {
            "doc_id": d,
            "score": s,
            "matching_chunk": doc_chunks[d],
            "match_type": "semantic",
        }
        for d, s in results
    ]


def _normalize(results: list) -> list:
    if not results:
        return results
    scores = [r["score"] for r in results]
    mn, mx = min(scores), max(scores)
    if mx == mn:
        return [{**r, "score": 1.0} for r in results]
    for r in results:
        r["score"] = (r["score"] - mn) / (mx - mn)
    return results


def hybrid_search(query: str, top_k: int = 10) -> list:
    sem = _normalize(semantic_search(query, top_k * 2))
    kw = _normalize(bm25_search(query, top_k * 2))

    sem_map = {r["doc_id"]: r for r in sem}
    kw_map = {r["doc_id"]: r for r in kw}
    all_ids = set(sem_map) | set(kw_map)

    fused = []
    for doc_id in all_ids:
        s = sem_map.get(doc_id, {}).get("score", 0.0)
        k = kw_map.get(doc_id, {}).get("score", 0.0)
        chunk = sem_map.get(doc_id, {}).get(
            "matching_chunk", kw_map.get(doc_id, {}).get("matching_chunk", "")
        )
        fused.append(
            {
                "doc_id": doc_id,
                "score": 0.6 * s + 0.4 * k,
                "matching_chunk": chunk,
                "match_type": "hybrid",
            }
        )

    fused.sort(key=lambda x: x["score"], reverse=True)
    return fused[:top_k]


def check_access(doc_data: dict, uid: str, role: str) -> bool:
    v = doc_data.get("visibility", "public")
    if v == "public":
        return True
    if role == "admin":
        return True
    if v == "private":
        return doc_data.get("owner_uid") == uid
    if v == "restricted":
        return role in doc_data.get("acl_roles", []) or uid in doc_data.get("acl_users", [])
    return False


async def execute_search(request, current_user) -> dict:
    """
    Entry point used by /api/search.
    Normalizes frontend filters and logs a search_event.
    """
    start = time.time()

    # Normalize filters coming from the React UI
    raw_filters = request.filters or {}
    filters = {}
    # Frontend uses categories (list) and tags (list); map to backend keys
    if raw_filters.get("categories"):
        filters["category"] = raw_filters["categories"]
    if raw_filters.get("tags"):
        filters["tags"] = raw_filters["tags"]
    if raw_filters.get("fileTypes"):
        filters["fileTypes"] = [ft.lower() for ft in raw_filters["fileTypes"]]

    if request.mode == "keyword":
        raw_results = bm25_search(request.query)
    elif request.mode == "semantic":
        raw_results = semantic_search(request.query)
    else:
        raw_results = hybrid_search(request.query)

    results = []
    for item in raw_results:
        doc_ref = db.collection("documents").document(item["doc_id"]).get()
        if not doc_ref.exists:
            continue
        doc = doc_ref.to_dict()
        if not check_access(doc, current_user["uid"], current_user["role"]):
            continue

        # Apply filters
        if filters.get("category") and doc.get("category") not in filters["category"]:
            continue
        if filters.get("fileTypes"):
            if doc.get("file_type", "").lower() not in filters["fileTypes"]:
                continue
        if filters.get("tags"):
            doc_tags = set(t.lower() for t in doc.get("tags", []))
            wanted = set(t.lower() for t in filters["tags"])
            if not wanted.intersection(doc_tags):
                continue

        results.append(
            {
                "doc_id": item["doc_id"],
                "title": doc.get("title", ""),
                "summary_short": doc.get("summary_short", ""),
                "matching_chunk": item.get(
                    "matching_chunk", doc.get("summary_short", "")[:200]
                ),
                "tags": doc.get("tags", []),
                "category": doc.get("category", "General"),
                "department": doc.get("department", ""),
                "relevance_score": round(float(item["score"]), 3),
                "match_type": item["match_type"],
                "file_type": doc.get("file_type", "pdf"),
                "latency_ms": 0,
            }
        )

    latency = int((time.time() - start) * 1000)
    for r in results:
        r["latency_ms"] = latency

    db.collection("search_events").add(
        {
            "user_id": current_user["uid"],
            "query": request.query,
            "mode": request.mode,
            "result_count": len(results),
            "latency_ms": latency,
            "filters": raw_filters,
            "timestamp": firestore.SERVER_TIMESTAMP,
        }
    )

    return {
        "results": results,
        "total": len(results),
        "query": request.query,
        "latency_ms": latency,
        "mode": request.mode,
    }

