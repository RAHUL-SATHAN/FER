from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from models import User, Notification
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/notifications", tags=["notifications"])

def format_notif(n: Notification):
    return {
        "id": n.id,
        "userId": n.user_id,
        "title": n.title,
        "message": n.message,
        "type": n.type,
        "isRead": n.is_read,
        "createdAt": n.created_at.isoformat() + "Z" if n.created_at else None,
    }

@router.get("/")
def get_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notifs = db.query(Notification).filter(Notification.user_id == current_user.id)\
               .order_by(desc(Notification.created_at)).limit(50).all()
    return [format_notif(n) for n in notifs]

@router.post("/{id}/read")
def mark_notification_read(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notif = db.query(Notification).filter(Notification.id == id).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"success": True}
