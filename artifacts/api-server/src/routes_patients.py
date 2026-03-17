from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from models import User, PatientProfile, DoctorProfile
from auth_utils import get_current_user
from database import get_db

router = APIRouter(prefix="/api/patients", tags=["patients"])

@router.get("/")
def get_patients(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Join PatientProfile with User where User.role == "patient"
    results = db.query(PatientProfile, User).join(User, PatientProfile.user_id == User.id).filter(User.role == "patient").all()
    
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

@router.get("/{id}")
def get_patient(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = db.query(PatientProfile, User).join(User, PatientProfile.user_id == User.id).filter(User.id == id).first()
    
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    profile, user = result
    return {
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
    }

@router.get("/{id}/doctor")
def get_patient_doctor(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(PatientProfile).filter(PatientProfile.user_id == id).first()
    if not profile or not profile.assigned_doctor_id:
        raise HTTPException(status_code=404, detail="No doctor assigned")
        
    result = db.query(DoctorProfile, User).join(User, DoctorProfile.user_id == User.id).filter(User.id == profile.assigned_doctor_id).first()
    
    if not result:
        raise HTTPException(status_code=404, detail="Doctor not found")
        
    doctor_profile, user = result
    return {
        "id": doctor_profile.id,
        "userId": doctor_profile.user_id,
        "username": user.username,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "email": user.email,
        "phone": user.phone,
        "specialization": doctor_profile.specialization,
        "licenseNumber": doctor_profile.license_number,
        "isActive": user.is_active,
    }
