from firebase_admin import auth as fb_auth
from firebase_config import db
from fastapi import Request, HTTPException, Depends

async def verify_firebase_token(token: str) -> dict:
    try:
        decoded = fb_auth.verify_id_token(token)
        return decoded
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_user_role(uid: str) -> str:
    try:
        doc = db.collection("users").document(uid).get()
        if doc.exists:
            return doc.to_dict().get("role", "viewer")
        return "viewer"
    except:
        return "viewer"

async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No token")
    token = auth_header.split(" ")[1]
    decoded = await verify_firebase_token(token)
    uid = decoded["uid"]
    role = await get_user_role(uid)
    return {
        "uid": uid,
        "email": decoded.get("email", ""),
        "role": role,
        "name": decoded.get("name", decoded.get("email",""))
    }

def require_roles(allowed: list):
    async def checker(user=Depends(get_current_user)):
        if user["role"] not in allowed:
            raise HTTPException(status_code=403, detail="Insufficient role")
        return user
    return checker
