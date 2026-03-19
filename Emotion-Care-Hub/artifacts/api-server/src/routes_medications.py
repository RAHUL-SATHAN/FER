from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import and_
from typing import Optional
from datetime import datetime
from models import User, Medication
from routes_users import require_role
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/medications", tags=["medications"])

class MedicationCreate(BaseModel):
    patientId: int
    name: str
    dosage: str
    frequency: str
    scheduledTime: str
    instructions: Optional[str] = None
    imageUrl: Optional[str] = None

class MedicationUpdate(BaseModel):
    name: Optional[str] = None
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    scheduledTime: Optional[str] = None
    instructions: Optional[str] = None
    isActive: Optional[bool] = None
    imageUrl: Optional[str] = None

def format_med(med: Medication, doctor_name: Optional[str] = None):
    return {
        "id": med.id,
        "patientId": med.patient_id,
        "name": med.name,
        "dosage": med.dosage,
        "frequency": med.frequency,
        "scheduledTime": med.scheduled_time,
        "instructions": med.instructions,
        "imageUrl": med.image_url,
        "prescribedBy": med.prescribed_by,
        "doctorName": doctor_name,
        "isTaken": med.is_taken,
        "takenAt": med.taken_at.isoformat() + "Z" if med.taken_at else None,
        "isActive": med.is_active,
        "createdAt": med.created_at.isoformat() + "Z" if med.created_at else None,
    }

@router.get("")
def get_my_medications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meds = db.query(Medication).filter(and_(Medication.patient_id == current_user.id, Medication.is_active == True)).all()
    return [format_med(m) for m in meds]

@router.get("/patient/{patient_id}")
def get_patient_medications(patient_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Join to get doctor name (Users table where id = prescribed_by)
    results = db.query(Medication, User).outerjoin(User, Medication.prescribed_by == User.id).filter(and_(Medication.patient_id == patient_id, Medication.is_active == True)).all()
    
    return [format_med(m, u.first_name if u else None) for m, u in results]

@router.post("/")
def create_medication(req: MedicationCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_role(current_user, ["doctor", "admin"])
    
    new_med = Medication(
        patient_id=req.patientId,
        name=req.name,
        dosage=req.dosage,
        frequency=req.frequency,
        scheduled_time=req.scheduledTime,
        instructions=req.instructions,
        image_url=req.imageUrl,
        prescribed_by=current_user.id,
        is_taken=False,
        is_active=True
    )
    
    db.add(new_med)
    db.commit()
    db.refresh(new_med)
    
    # Not fetching doc name here as the original express app didn't
    return format_med(new_med)

@router.put("/{id}")
def update_medication(id: int, req: MedicationUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
        
    if req.name is not None:
        med.name = req.name
    if req.dosage is not None:
        med.dosage = req.dosage
    if req.frequency is not None:
        med.frequency = req.frequency
    if req.scheduledTime is not None:
        med.scheduled_time = req.scheduledTime
    if req.instructions is not None:
        med.instructions = req.instructions
    if req.isActive is not None:
        med.is_active = req.isActive
    if req.imageUrl is not None:
        med.image_url = req.imageUrl
        
    db.commit()
    db.refresh(med)
    return format_med(med)

@router.delete("/{id}")
def delete_medication(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == id).first()
    if med:
        med.is_active = False
        db.commit()
    return {"success": True}

@router.post("/{id}/taken")
def mark_medication_taken(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found")
        
    med.is_taken = True
    med.taken_at = datetime.utcnow()
    db.commit()
    
    return {"success": True}
