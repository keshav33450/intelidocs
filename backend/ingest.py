from datetime import datetime
import os
import uuid
import json
import time
import asyncio
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from google.cloud import firestore

from firebase_config import db
from auth import get_current_user
from nlp_pipeline import process_document
from search import check_access


router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "pptx"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# ── POST /api/ingest — Accept real file upload ────────────────────────────────
@router.post("/api/ingest")
async def ingest_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    category: str = Form(...),
    department: str = Form(""),
    visibility: str = Form("public"),
    tags: str = Form("[]"),
    current_user=Depends(get_current_user),
):
    # ── Validate extension ────────────────────────────────────────────────────
    ext = (file.filename or "").split(".")[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '.{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # ── Read & validate size ──────────────────────────────────────────────────
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum is 10 MB.")

    # ── Parse tags ────────────────────────────────────────────────────────────
    try:
        parsed_tags = json.loads(tags)
        if not isinstance(parsed_tags, list):
            parsed_tags = []
    except Exception:
        parsed_tags = []

    # ── Check for existing doc with same title (versioning) ───────────────────
    existing_list = list(
        db.collection("documents")
        .where("title", "==", title.strip())
        .where("owner_uid", "==", current_user["uid"])
        .limit(1)
        .stream()
    )

    if existing_list:
        # ── Update existing doc — bump version ────────────────────────────────
        doc_id = existing_list[0].id
        current_version = existing_list[0].to_dict().get("version_number", 1)
        new_version = current_version + 1

        # Save new file version to disk
        save_path = UPLOAD_DIR / f"{doc_id}_v{new_version}.{ext}"
        with open(save_path, "wb") as f:
            f.write(contents)

        db.collection("documents").document(doc_id).update({
            "version_number": new_version,
            "status": "processing",
            "file_path": str(save_path),
            "file_type": ext,
        })
    else:
        # ── Create new doc ────────────────────────────────────────────────────
        doc_id = str(uuid.uuid4())
        new_version = 1

        save_path = UPLOAD_DIR / f"{doc_id}.{ext}"
        with open(save_path, "wb") as f:
            f.write(contents)

        db.collection("documents").document(doc_id).set({
            "doc_id": doc_id,
            "title": title.strip(),
            "category": category,
            "department": department.strip(),
            "visibility": visibility,
            "tags": parsed_tags,
            "file_name": file.filename,
            "file_type": ext,
            "file_path": str(save_path),
            "owner_uid": current_user["uid"],
            "uploaded_by": current_user.get("uid", "unknown"),
            "uploader_email": current_user.get("email", ""),
            "version_number": 1,
            "status": "processing",
            "created_at": firestore.SERVER_TIMESTAMP,
            "chunk_count": 0,
            "summary_short": "",
            "summary_long": "",
            "relevance_score": 0.0,
        })

    # ── Background NLP pipeline ───────────────────────────────────────────────
    asyncio.create_task(
        _run_pipeline(doc_id, str(save_path), ext, title.strip())
    )

    return {"doc_id": doc_id, "version": new_version, "status": "processing"}


# ── Background NLP pipeline ───────────────────────────────────────────────────
async def _run_pipeline(doc_id: str, file_path: str, ext: str, title: str):
    """
    Calls your existing process_document() from nlp_pipeline.py,
    then updates Firestore status at each stage.
    """
    def update_status(status: str, extra: dict = {}):
        db.collection("documents").document(doc_id).update(
            {"status": status, **extra}
        )

    try:
        # process_document handles extract → embed → summarize internally
        # It should update Firestore status itself, but we wrap it for safety
        update_status("extracting")
        await process_document(doc_id, doc_id, file_path, ext)
        update_status("processed", {"relevance_score": 0.95})
        print(f"✅ Processed: {doc_id}")

    except Exception as e:
        print(f"❌ Pipeline failed for {doc_id}: {e}")
        update_status("failed")

    finally:
        # Clean up temp file after processing
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
        except OSError:
            pass


# ── GET /api/documents — List with access control ────────────────────────────
@router.get("/api/documents")
async def list_documents(
    limit: int = 20,
    current_user=Depends(get_current_user),
):
    docs_ref = (
        db.collection("documents")
        .order_by("created_at", direction=firestore.Query.DESCENDING)
        .limit(limit)
        .stream()
    )
    results = []
    for d in docs_ref:
        data = d.to_dict()
        data["id"] = d.id
        data["doc_id"] = d.id
        if check_access(data, current_user["uid"], current_user["role"]):
            data["url"] = data.get("file_url", "")
            results.append(data)
    return results


# ── GET /api/documents/{doc_id} — Single document ────────────────────────────
@router.get("/api/documents/{doc_id}")
async def get_document(doc_id: str, current_user=Depends(get_current_user)):
    doc_ref = db.collection("documents").document(doc_id).get()
    if not doc_ref.exists:
        raise HTTPException(status_code=404, detail="Not found")

    data = doc_ref.to_dict()
    data["id"] = doc_id
    data["doc_id"] = doc_id

    if not check_access(data, current_user["uid"], current_user["role"]):
        raise HTTPException(status_code=403, detail="Access denied")

    data["url"] = data.get("file_url", "")
    return data


# ── GET /api/related/{doc_id} — Related documents ────────────────────────────
@router.get("/api/related/{doc_id}")
async def get_related(doc_id: str, current_user=Depends(get_current_user)):
    from search import semantic_search

    # Use source doc's summary/title as query for semantic match
    source_ref = db.collection("documents").document(doc_id).get()
    query_text = ""
    if source_ref.exists:
        source = source_ref.to_dict()
        query_text = source.get("summary_short") or source.get("title", "")

    results = semantic_search(query_text, top_k=10)
    related = []

    for item in results:
        if item["doc_id"] == doc_id:
            continue

        doc_ref = db.collection("documents").document(item["doc_id"]).get()
        if not doc_ref.exists:
            continue

        data = doc_ref.to_dict()
        data["id"] = item["doc_id"]
        data["doc_id"] = item["doc_id"]

        if check_access(data, current_user["uid"], current_user["role"]):
            data["url"] = data.get("file_url", "")
            related.append(data)

        if len(related) >= 3:
            break

    return related
