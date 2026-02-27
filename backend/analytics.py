from datetime import datetime, timedelta
import random

from fastapi import APIRouter, Depends
from google.cloud import firestore

from firebase_config import db
from auth import get_current_user, require_roles


router = APIRouter()


@router.get("/api/stats")
async def get_stats(current_user=Depends(get_current_user)):
    """
    Summary KPIs for the dashboard header.
    Matches the shape of MOCK_STATS in the frontend.
    """
    total = len(
        list(db.collection("documents").where("status", "==", "processed").stream())
    )
    processing = len(
        list(
            db.collection("documents")
            .where(
                "status",
                "in",
                ["processing", "extracting", "embedding", "analyzing", "summarizing"],
            )
            .stream()
        )
    )
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    searches_today = len(
        list(db.collection("search_events").where("timestamp", ">=", today).stream())
    )
    return {
        "total_docs": total,
        "processing": processing,
        "searches_today": searches_today,
        "summaries": total,
    }


@router.get("/api/analytics")
async def get_analytics(current_user=Depends(require_roles(["manager", "admin"]))):
    """
    Full analytics object consumed by the Analytics page.
    Shape follows MOCK_ANALYTICS in the frontend.
    """
    events = list(
        db.collection("search_events")
        .order_by("timestamp", direction=firestore.Query.DESCENDING)
        .limit(500)
        .stream()
    )
    daily_counts = {}
    total_latency = 0
    zero_count = 0
    mode_counts = {"keyword": 0, "semantic": 0, "hybrid": 0}
    query_counts = {}
    zero_query_counts = {}

    for e in events:
        data = e.to_dict()
        ts = data.get("timestamp")
        if ts:
            day = ts.strftime("%a") if hasattr(ts, "strftime") else "Mon"
            daily_counts[day] = daily_counts.get(day, 0) + 1

        total_latency += data.get("latency_ms", 0)
        if data.get("result_count", 0) == 0:
            zero_count += 1

        mode = data.get("mode", "hybrid")
        mode_counts[mode] = mode_counts.get(mode, 0) + 1

        q = data.get("query", "")
        if q:
            query_counts[q] = query_counts.get(q, 0) + 1
            if data.get("result_count", 0) == 0:
                zero_query_counts[q] = zero_query_counts.get(q, 0) + 1

    total_events = len(events)
    avg_latency = int(total_latency / total_events) if total_events else 0

    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    daily = [{"date": d, "count": daily_counts.get(d, 0)} for d in days]

    # Top queries and zero result queries
    top_queries_sorted = sorted(
        query_counts.items(), key=lambda x: x[1], reverse=True
    )[:10]
    zero_queries_sorted = sorted(
        zero_query_counts.items(), key=lambda x: x[1], reverse=True
    )[:10]

    top_queries = [{"query": q, "count": c} for q, c in top_queries_sorted]
    zero_queries = [{"query": q, "count": c} for q, c in zero_queries_sorted]

    # Mode distribution in the shape expected by the pie chart
    color_map = {
        "hybrid": "#06b6d4",
        "semantic": "#6366f1",
        "keyword": "#f59e0b",
    }
    modes = []
    for key, count in mode_counts.items():
        label = key.capitalize()
        modes.append({"name": label, "value": count, "color": color_map.get(key, "#6366f1")})

    return {
        "daily": daily,
        "total_searches": total_events,
        "avg_latency": avg_latency,
        "zero_result_count": zero_count,
        "modes": modes,
        "top_queries": top_queries,
        "zero_queries": zero_queries,
    }


@router.get("/api/analytics/queries")
async def get_queries(current_user=Depends(get_current_user)):
    """
    Compact analytics used by the dashboard 'Trending topics' widget.
    Returns a `top` array of {query, count}.
    """
    events = list(
        db.collection("search_events")
        .order_by("timestamp", direction=firestore.Query.DESCENDING)
        .limit(200)
        .stream()
    )
    query_counts = {}
    for e in events:
        data = e.to_dict()
        q = data.get("query", "")
        if q:
            query_counts[q] = query_counts.get(q, 0) + 1

    top_sorted = sorted(query_counts.items(), key=lambda x: x[1], reverse=True)[:10]
    top = [{"query": q, "count": c} for q, c in top_sorted]

    return {"top": top}


@router.get("/api/bookmarks")
async def get_bookmarks(current_user=Depends(get_current_user)):
    """
    Bookmarks list used by the Bookmarks page and search results.
    """
    bm_refs = (
        db.collection("bookmarks")
        .where("user_id", "==", current_user["uid"])
        .stream()
    )
    results = []
    for bm in bm_refs:
        data = bm.to_dict()
        doc_ref = db.collection("documents").document(data["doc_id"]).get()
        if doc_ref.exists:
            doc_data = doc_ref.to_dict()
            doc_data["id"] = data["doc_id"]
            doc_data["doc_id"] = data["doc_id"]
            doc_data["bookmark_id"] = bm.id
            doc_data["url"] = doc_data.get("file_url", "")
            results.append(doc_data)
    return results


@router.post("/api/bookmarks")
async def add_bookmark(body: dict, current_user=Depends(get_current_user)):
    import uuid

    bm_id = str(uuid.uuid4())
    db.collection("bookmarks").document(bm_id).set(
        {
            "user_id": current_user["uid"],
            "doc_id": body["doc_id"],
            "created_at": firestore.SERVER_TIMESTAMP,
        }
    )
    return {"id": bm_id}


@router.delete("/api/bookmarks/{doc_id}")
async def remove_bookmark(doc_id: str, current_user=Depends(get_current_user)):
    bms = list(
        db.collection("bookmarks")
        .where("user_id", "==", current_user["uid"])
        .where("doc_id", "==", doc_id)
        .stream()
    )
    for bm in bms:
        bm.reference.delete()
    return {"success": True}

