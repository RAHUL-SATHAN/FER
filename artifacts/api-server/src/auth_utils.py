import hashlib
import json
import base64
from fastapi import HTTPException, Security, Request, Depends
from models import User
from database import get_db
from sqlalchemy.orm import Session
from sqlalchemy import select

def hash_password(password: str) -> str:
    # Use exact same hashing logic as Express app:
    # crypto.createHash("sha256").update(password + "salt_health_emotion").digest("hex")
    salted = password + "salt_health_emotion"
    return hashlib.sha256(salted.encode('utf-8')).hexdigest()

def get_current_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get("auth_token")
    if not token and "authorization" in request.headers:
        auth_header = request.headers["authorization"]
        if auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "")

    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        decoded_bytes = base64.b64decode(token)
        decoded_data = json.loads(decoded_bytes.decode('utf-8'))
        user_id = decoded_data.get("id")
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=401, detail="Not authenticated")
        return user
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

def sanitize_user(user: User):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "phone": user.phone,
        "isActive": user.is_active,
        "createdAt": user.created_at.isoformat() + "Z" if user.created_at else None
    }
