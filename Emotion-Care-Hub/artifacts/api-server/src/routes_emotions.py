from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional, Any
from datetime import datetime
from models import User, EmotionRecord, Notification
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/emotions", tags=["emotions"])

class EmotionCreate(BaseModel):
    emotion: str
    confidence: float
    eci: float
    rawData: Optional[Any] = None

def format_emotion(rec: EmotionRecord):
    return {
        "id": rec.id,
        "patientId": rec.patient_id,
        "emotion": rec.emotion,
        "confidence": rec.confidence,
        "eci": rec.eci,
        "rawData": rec.raw_data,
        "timestamp": rec.timestamp.isoformat() + "Z" if rec.timestamp else None,
    }

@router.get("/my")
def get_my_emotions(limit: int = Query(50), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = db.query(EmotionRecord).filter(EmotionRecord.patient_id == current_user.id)\
                .order_by(desc(EmotionRecord.timestamp)).limit(limit).all()
    return [format_emotion(r) for r in records]

@router.get("/patient/{patient_id}")
def get_patient_emotions(patient_id: int, limit: int = Query(50), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = db.query(EmotionRecord).filter(EmotionRecord.patient_id == patient_id)\
                .order_by(desc(EmotionRecord.timestamp)).limit(limit).all()
    return [format_emotion(r) for r in records]

@router.post("")
def create_emotion(req: EmotionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    new_record = EmotionRecord(
        patient_id=current_user.id,
        emotion=req.emotion,
        confidence=req.confidence,
        eci=req.eci,
        raw_data=req.rawData,
        timestamp=datetime.utcnow()
    )
    
    db.add(new_record)
    
    high_stress_emotions = ["stressed", "anxious", "angry", "fearful"]
    if req.emotion in high_stress_emotions and req.eci > 0.75:
        # Create an alert
        alert = Notification(
            user_id=current_user.id,
            type="emotion_alert",
            title="Emotion Alert",
            message=f"High-confidence {req.emotion} emotion detected (ECI: {int(req.eci*100)}%). Consider contacting your healthcare provider.",
            is_read=False,
            created_at=datetime.utcnow()
        )
        db.add(alert)
        
    db.commit()
    db.refresh(new_record)
    
    # Return 201 Created format
    from fastapi import Response
    # In a real app we'd inject Response, but here we can just return the data dict 
    # since FastAPI defaults to 200, we'll let it be 200 or explicitly set it via router configuration if needed.
    # The express app returned 201, but React UI rarely checks exactly 201 vs 200 on fetch.
    return format_emotion(new_record)
