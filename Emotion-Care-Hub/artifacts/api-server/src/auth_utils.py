import hashlib
import json
from fastapi import HTTPException, Security, Request, Depends
from models import User
from database import get_db
from sqlalchemy.orm import Session
from sqlalchemy import select
from jose import jwt, JWTError
import os

SECRET_KEY = os.environ.get("JWT_SECRET", "salt_health_emotion")
ALGORITHM = "HS256"

def hash_password(password: str) -> str:
    # Use exact same hashing logic as Express app:
    # crypto.createHash("sha256").update(password + "salt_health_emotion").digest("hex")
    salted = password + "salt_health_emotion"
    return hashlib.sha256(salted.encode('utf-8')).hexdigest()

def create_access_token(data: dict):
    to_encode = data.copy()
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(request: Request, db: Session = Depends(get_db)):
    # Try cookie first
    token = request.cookies.get("auth_token")
    
    # Try header if cookie missing
    if not token and "authorization" in request.headers:
        auth_header = request.headers["authorization"]
        if auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "")

    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=401, detail="Not authenticated")
        return user
    except JWTError:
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
