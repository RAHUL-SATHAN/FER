from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from models import User, DoctorProfile, PatientProfile
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/doctors", tags=["doctors"])

@router.get("/")
def get_doctors(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Join DoctorProfile with User where User.role == "doctor"
    results = db.query(DoctorProfile, User).join(User, DoctorProfile.user_id == User.id).filter(User.role == "doctor").all()
    
    doctors = []
    for profile, user in results:
        doctors.append({
            "id": profile.id,
            "userId": profile.user_id,
            "username": user.username,
            "firstName": user.first_name,
            "lastName": user.last_name,
            "email": user.email,
            "phone": user.phone,
            "specialization": profile.specialization,
            "licenseNumber": profile.license_number,
            "isActive": user.is_active,
        })
    return doctors

@router.get("/{id}/patients")
def get_doctor_records(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    results = db.query(PatientProfile, User).join(User, PatientProfile.user_id == User.id).filter(PatientProfile.assigned_doctor_id == id).all()
    
    patients = []
    for profile, user in results:
        patients.append({
            "id": profile.id,
            "userId": profile.user_id,
            "username": user.username,
            "firstName": user.first_name,
            "lastName": user.last_name,
            "email": user.email,
            "phone": user.phone,
            "dateOfBirth": profile.date_of_birth.isoformat() if profile.date_of_birth else None,
            "bloodType": profile.blood_type,
            "allergies": profile.allergies,
            "medicalHistory": profile.medical_history,
            "assignedDoctorId": profile.assigned_doctor_id,
            "isActive": user.is_active,
        })
        
    return patients
