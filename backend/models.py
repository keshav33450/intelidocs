from pydantic import BaseModel, Field
from typing import List, Dict, Any


class DocumentCreate(BaseModel):
    """
    Request model for creating / ingesting a document.
    The frontend currently sends the storage URL in a field called `url`,
    so we accept that via an alias while exposing `file_url` internally.
    """

    title: str
    category: str = "General"
    department: str = ""
    visibility: str = "public"
    tags: List[str] = []
    file_url: str = Field(..., alias="url")
    # Frontend does not currently send file_name, so make it optional.
    file_name: str = ""
    file_type: str

    class Config:
        allow_population_by_field_name = True


class DocumentResponse(BaseModel):
    id: str
    title: str
    category: str
    department: str
    tags: List[str]
    summary_short: str = ""
    summary_long: str = ""
    owner_uid: str
    version_number: int
    status: str
    file_url: str
    file_type: str
    chunk_count: int = 0
    visibility: str
    created_at: Any = None


class SearchRequest(BaseModel):
    """
    Search model used by /api/search.
    `filters` is intentionally very loose to allow the React UI to
    pass richer filter objects without breaking validation.
    """

    query: str
    mode: str = "hybrid"
    filters: Dict[str, Any] = {}
    page: int = 1
    page_size: int = 10


class SearchResult(BaseModel):
    doc_id: str
    title: str
    summary_short: str
    matching_chunk: str
    tags: List[str]
    category: str
    department: str
    relevance_score: float
    match_type: str
    file_type: str
    latency_ms: int


class BookmarkCreate(BaseModel):
    doc_id: str


class UserRoleUpdate(BaseModel):
    role: str
