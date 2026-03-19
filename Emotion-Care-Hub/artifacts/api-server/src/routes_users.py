from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional
from models import User, PatientProfile, DoctorProfile
from auth_utils import sanitize_user, get_current_user, hash_password
from database import get_db

router = APIRouter(prefix="/api/users", tags=["users"])

def require_role(user: User, allowed_roles: List[str]):
    if user.role not in allowed_roles:
        raise HTTPException(status_code=403, detail="Forbidden")

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    role: str
    firstName: str
    lastName: str
    phone: Optional[str] = None

class UserUpdate(BaseModel):
    email: Optional[str] = None
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    phone: Optional[str] = None
    isActive: Optional[bool] = None

@router.get("/")
def get_users(role: Optional[str] = Query(None), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_role(current_user, ["admin"])
    
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
        
    users = query.all()
    return [sanitize_user(u) for u in users]

@router.post("/")
def create_user(req: UserCreate, response: Response, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_role(current_user, ["admin"])
    
    hashed = hash_password(req.password)
    
    # Check if exists
    if db.query(User).filter((User.username == req.username) | (User.email == req.email)).first():
        raise HTTPException(status_code=400, detail="Username or email already exists")

    new_user = User(
        username=req.username,
        email=req.email,
        password_hash=hashed,
        role=req.role,
        first_name=req.firstName,
        last_name=req.lastName,
        phone=req.phone,
        is_active=True
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    if req.role == "patient":
        profile = PatientProfile(user_id=new_user.id)
        db.add(profile)
    elif req.role == "doctor":
        profile = DoctorProfile(user_id=new_user.id, specialization="General", license_number="PENDING")
        db.add(profile)
        
    db.commit()
    
    response.status_code = 201
    return sanitize_user(new_user)

@router.get("/{id}")
def get_user(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return sanitize_user(user)

@router.put("/{id}")
def update_user(id: int, req: UserUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin" and current_user.id != id:
        raise HTTPException(status_code=403, detail="Forbidden")
        
    user = db.query(User).filter(User.id == id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if req.email is not None:
        user.email = req.email
    if req.firstName is not None:
        user.first_name = req.firstName
    if req.lastName is not None:
        user.last_name = req.lastName
    if req.phone is not None:
        user.phone = req.phone
    if req.isActive is not None and current_user.role == "admin":
        user.is_active = req.isActive
        
    db.commit()
    db.refresh(user)
    return sanitize_user(user)

@router.delete("/{id}")
def delete_user(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_role(current_user, ["admin"])
    user = db.query(User).filter(User.id == id).first()
    if user:
        db.delete(user)
        db.commit()
    return {"success": True}
