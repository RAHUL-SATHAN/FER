from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from models import User
from auth_utils import hash_password, sanitize_user, get_current_user
from database import get_db
import base64
import json

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
def login(req: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        response.status_code = 401
        return {"error": "Invalid credentials"}
    
    hashed = hash_password(req.password)
    if hashed != user.password_hash:
        response.status_code = 401
        return {"error": "Invalid credentials"}
    
    if not user.is_active:
        response.status_code = 403
        return {"error": "Account is inactive"}
    
    token_data = {"id": user.id, "role": user.role}
    token = base64.b64encode(json.dumps(token_data).encode('utf-8')).decode('utf-8')
    
    # 86400000 ms = 86400 seconds = 1 day
    response.set_cookie(key="auth_token", value=token, httponly=False, max_age=86400, samesite="lax")
    
    return {"user": sanitize_user(user), "token": token}

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("auth_token")
    return {"success": True}

@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return sanitize_user(user)
