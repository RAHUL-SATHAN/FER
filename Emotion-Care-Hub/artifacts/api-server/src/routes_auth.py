from fastapi import APIRouter, Depends, Response, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from models import User, PatientProfile, DoctorProfile
from auth_utils import hash_password, sanitize_user, get_current_user, create_access_token
from database import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    role: str = "patient"
    firstName: str
    lastName: str
    phone: Optional[str] = None

@router.post("/login")
def login(req: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    hashed = hash_password(req.password)
    if hashed != user.password_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")
    
    token_data = {"id": user.id, "role": user.role}
    token = create_access_token(token_data)
    
    # 86400 seconds = 1 day
    response.set_cookie(key="auth_token", value=token, httponly=False, max_age=86400, samesite="lax")
    
    return {"user": sanitize_user(user), "token": token}

@router.post("/register")
def register(req: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    # Check if user already exists
    existing = db.query(User).filter(
        (User.username == req.username) | (User.email == req.email)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    
    hashed = hash_password(req.password)
    
    new_user = User(
        username=req.username,
        email=req.email,
        password_hash=hashed,
        role=req.role,
        first_name=req.firstName,
        last_name=req.lastName,
        phone=req.phone,
        is_active=True,
    )
    
    db.add(new_user)
    db.flush()
    
    # Create profile based on role
    if req.role == "patient":
        profile = PatientProfile(user_id=new_user.id)
        db.add(profile)
    elif req.role in ("doctor", "counsellor"):
        profile = DoctorProfile(
            user_id=new_user.id,
            specialization="General" if req.role == "doctor" else "Counselling",
            license_number="PENDING",
        )
        db.add(profile)
    
    db.commit()
    db.refresh(new_user)
    
    token_data = {"id": new_user.id, "role": new_user.role}
    token = create_access_token(token_data)
    
    response.status_code = 201
    response.set_cookie(key="auth_token", value=token, httponly=False, max_age=86400, samesite="lax")
    
    return {"user": sanitize_user(new_user), "token": token}

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("auth_token")
    return {"success": True}

@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return sanitize_user(user)
