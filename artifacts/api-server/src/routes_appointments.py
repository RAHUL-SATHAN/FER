from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import Optional, Any
from datetime import datetime
from models import User, Appointment, Notification
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/appointments", tags=["appointments"])

class AppointmentCreate(BaseModel):
    patientId: int
    counsellorId: int
    scheduledAt: str
    duration: Optional[int] = 30
    notes: Optional[str] = None
    meetingLink: Optional[str] = None

class AppointmentUpdate(BaseModel):
    scheduledAt: Optional[str] = None
    duration: Optional[int] = None
    notes: Optional[str] = None
    status: Optional[str] = None
    meetingLink: Optional[str] = None

def format_appt(appt: Appointment, patient_name: Optional[str] = None):
    res = {
        "id": appt.id,
        "patientId": appt.patient_id,
        "counsellorId": appt.counsellor_id,
        "scheduledAt": appt.scheduled_at.isoformat() + "Z" if appt.scheduled_at else None,
        "duration": appt.duration,
        "notes": appt.notes,
        "status": appt.status,
        "meetingLink": appt.meeting_link,
        "createdAt": appt.created_at.isoformat() + "Z" if appt.created_at else None,
    }
    if patient_name:
        res["patientName"] = patient_name
    return res

@router.get("")
def get_appointments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role == "admin":
        results = db.query(Appointment, User).outerjoin(User, Appointment.patient_id == User.id).all()
        return [format_appt(a, u.first_name if u else None) for a, u in results]
    elif current_user.role == "patient":
        appts = db.query(Appointment).filter(Appointment.patient_id == current_user.id).all()
        return [format_appt(a) for a in appts]
    elif current_user.role == "counsellor":
        appts = db.query(Appointment).filter(Appointment.counsellor_id == current_user.id).all()
        return [format_appt(a) for a in appts]
    else:
        appts = db.query(Appointment).all()
        return [format_appt(a) for a in appts]

@router.post("")
def create_appointment(req: AppointmentCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meeting_link = req.meetingLink or f"https://zoom.us/j/{abs(hash(req.scheduledAt + str(req.patientId)))}"
    
    appt = Appointment(
        patient_id=req.patientId,
        counsellor_id=req.counsellorId,
        scheduled_at=datetime.fromisoformat(req.scheduledAt.replace('Z', '+00:00')),
        duration=req.duration or 30,
        notes=req.notes,
        meeting_link=meeting_link,
        status="scheduled"
    )
    
    db.add(appt)
    
    # Notification
    notify = Notification(
        user_id=req.patientId,
        type="appointment_reminder",
        title="New Appointment Scheduled",
        message=f"Your counselling session has been scheduled for {appt.scheduled_at}.",
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notify)
    
    db.commit()
    db.refresh(appt)
    
    return format_appt(appt)

@router.put("/{id}")
def update_appointment(id: int, req: AppointmentUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appt = db.query(Appointment).filter(Appointment.id == id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
        
    if req.scheduledAt is not None:
        appt.scheduled_at = datetime.fromisoformat(req.scheduledAt.replace('Z', '+00:00'))
    if req.duration is not None:
        appt.duration = req.duration
    if req.notes is not None:
        appt.notes = req.notes
    if req.status is not None:
        appt.status = req.status
    if req.meetingLink is not None:
        appt.meeting_link = req.meetingLink
        
    db.commit()
    db.refresh(appt)
    return format_appt(appt)

@router.delete("/{id}")
def delete_appointment(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    appt = db.query(Appointment).filter(Appointment.id == id).first()
    if appt:
        db.delete(appt)
        db.commit()
    return {"success": True}
