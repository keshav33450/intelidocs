from contextlib import asynccontextmanager
import os

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

import nlp_pipeline as nlp
import search as search_module
from ingest import router as ingest_router
from analytics import router as analytics_router

from auth import get_current_user
from models import SearchRequest, UserRoleUpdate
from search import execute_search
from firebase_config import db


# ── Custom CORS middleware ────────────────────────────────────────────────────
class CustomCORSMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS":
            response = Response()
            response.headers["Access-Control-Allow-Origin"] = "*"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
            response.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Accept, Origin, X-Requested-With"
            response.headers["Access-Control-Max-Age"] = "3600"
            return response

        response = await call_next(request)
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS, PATCH"
        response.headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Accept, Origin, X-Requested-With"
        return response


# ── Lifespan ──────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    nlp.load_faiss()
    search_module.build_bm25()
    print("✅ IntelliDocs backend ready!")
    yield


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="IntelliDocs API",
    description="Enterprise Knowledge Management Platform",
    version="1.0.0",
    lifespan=lifespan,
)

# ✅ Custom CORS first — handles all preflight OPTIONS
app.add_middleware(CustomCORSMiddleware)

# ✅ FastAPI built-in CORS as secondary layer
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Routers — ingest.py owns all /api/ingest + /api/documents routes
app.include_router(ingest_router)
app.include_router(analytics_router)


# ── Root ──────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {
        "app": "IntelliDocs API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


# ── Health check — no auth required ──────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {
        "embed_model": "all-MiniLM-L6-v2",
        "classifier": "bart-large-mnli",
        "ner_model": "bert-base-NER",
        "groq": "connected",
        "firebase": "intellidocs-50fcb",
        "faiss_index_size": nlp.FAISS_INDEX.ntotal if nlp.FAISS_INDEX else 0,
        "bm25_docs": len(search_module.BM25_DOC_IDS),
        "status": "online",
    }


# ── Search ────────────────────────────────────────────────────────────────────
@app.post("/api/search")
async def search(
    request: SearchRequest,
    current_user=Depends(get_current_user),
):
    return await execute_search(request, current_user)


# ── Admin — update user role ──────────────────────────────────────────────────
@app.put("/api/admin/users/{uid}/role")
async def update_role(
    uid: str,
    body: UserRoleUpdate,
    current_user=Depends(get_current_user),
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    db.collection("users").document(uid).update({"role": body.role})
    return {"success": True}


# ── Admin — list all users ────────────────────────────────────────────────────
@app.get("/api/admin/users")
async def list_users(current_user=Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    users = []
    for u in db.collection("users").stream():
        data = u.to_dict()
        data["uid"] = u.id
        users.append(data)
    return users


# ── Admin — delete user ───────────────────────────────────────────────────────
@app.delete("/api/admin/users/{uid}")
async def delete_user(uid: str, current_user=Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    if uid == current_user["uid"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    db.collection("users").document(uid).delete()
    return {"success": True}


# ── Admin — reindex all documents ────────────────────────────────────────────
@app.post("/api/admin/reindex")
async def reindex(current_user=Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    try:
        search_module.build_bm25()
        return {"success": True, "message": "BM25 index rebuilt"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Admin — set document ACL ──────────────────────────────────────────────────
@app.post("/api/admin/acl/{doc_id}")
async def set_acl(
    doc_id: str,
    body: dict,
    current_user=Depends(get_current_user),
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    db.collection("documents").document(doc_id).update({
        "acl_roles": body.get("roles", []),
        "acl_users": body.get("users", []),
    })
    return {"success": True}


# ── Admin — delete document ───────────────────────────────────────────────────
@app.delete("/api/admin/documents/{doc_id}")
async def delete_document(doc_id: str, current_user=Depends(get_current_user)):
    if current_user["role"] not in ["admin", "manager"]:
        raise HTTPException(status_code=403, detail="Insufficient role")

    # Remove physical file from disk
    doc_ref = db.collection("documents").document(doc_id).get()
    if doc_ref.exists:
        file_path = doc_ref.to_dict().get("file_path")
        if file_path and os.path.exists(file_path):
            os.remove(file_path)

    db.collection("documents").document(doc_id).delete()
    return {"success": True}
