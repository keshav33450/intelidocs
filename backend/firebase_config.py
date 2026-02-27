import firebase_admin
from firebase_admin import credentials, firestore, auth as fb_auth, storage
import os
import json
import time
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
LOG_PATH = WORKSPACE_ROOT / "debug-8a6891.log"
SESSION_ID = "8a6891"


# region agent log
def _agent_debug_log(run_id: str, hypothesis_id: str, location: str, message: str, data: dict):
    payload = {
        "sessionId": SESSION_ID,
        "runId": run_id,
        "hypothesisId": hypothesis_id,
        "location": location,
        "message": message,
        "data": data,
        "timestamp": int(time.time() * 1000),
    }
    try:
        with open(LOG_PATH, "a", encoding="utf-8") as f:
            f.write(json.dumps(payload, ensure_ascii=False) + "\n")
    except Exception:
        # Logging must never break app startup
        pass
# endregion


def _get_service_account_path() -> Path:
    """
    Resolve the Firebase service account path from environment or default file.
    Priority:
      1. FIREBASE_SERVICE_ACCOUNT_PATH env var (absolute or relative to workspace)
      2. GOOGLE_APPLICATION_CREDENTIALS env var
      3. workspace_root/backend/serviceAccountKey.json (project-local default)
    """
    env_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH") or os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    fallback = WORKSPACE_ROOT / "backend" / "serviceAccountKey.json"

    if env_path:
        p = Path(env_path)
        if not p.is_absolute():
            p = WORKSPACE_ROOT / p

        # region agent log
        if not p.exists():
            _agent_debug_log(
                run_id="startup",
                hypothesis_id="H2",
                location="backend/firebase_config.py:_get_service_account_path",
                message="Env service account path missing, checking fallback path",
                data={
                    "envResolvedPath": str(p),
                    "fallbackPath": str(fallback),
                    "fallbackExists": fallback.exists(),
                },
            )
            # endregion
            if fallback.exists():
                return fallback

        return p

    return fallback


if not firebase_admin._apps:
    sa_path = _get_service_account_path()

    # region agent log
    _agent_debug_log(
        run_id="startup",
        hypothesis_id="H1",
        location="backend/firebase_config.py:init",
        message="Attempting Firebase admin initialization",
        data={
            "serviceAccountPath": str(sa_path),
            "serviceAccountExists": sa_path.exists(),
        },
    )
    # endregion

    if not sa_path.exists():
        # Give a clear, actionable error instead of a low-level FileNotFoundError
        raise RuntimeError(
            "Firebase service account JSON not found. "
            "Place your service account file at 'backend/serviceAccountKey.json' "
            "or set FIREBASE_SERVICE_ACCOUNT_PATH / GOOGLE_APPLICATION_CREDENTIALS "
            "to the correct path."
        )

    cred = credentials.Certificate(str(sa_path))
    firebase_admin.initialize_app(
        cred,
        {
            # Must match your Firebase Storage bucket name
            "storageBucket": "intellidocs-50fcb.firebasestorage.app",
        },
    )

db = firestore.client()
bucket = storage.bucket()
