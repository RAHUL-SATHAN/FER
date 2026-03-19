from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import date, datetime

class UserLogin(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: str
    firstName: str
    lastName: str
    phone: Optional[str] = None

class PatientProfileUpdate(BaseModel):
    dateOfBirth: Optional[date] = None
    bloodType: Optional[str] = None
    allergies: Optional[str] = None
    medicalHistory: Optional[str] = None

class PatientProfileCreate(PatientProfileUpdate):
    userId: int

class DoctorProfileUpdate(BaseModel):
    specialization: str
    licenseNumber: str
    bio: Optional[str] = None
    availableHours: Optional[str] = None

class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: datetime
    notes: Optional[str] = None

class AppointmentUpdate(BaseModel):
    status: str
    meeting_link: Optional[str] = None

class EmotionRecordCreate(BaseModel):
    emotion: str
    intensity: int = Field(ge=1, le=10)
    notes: Optional[str] = None

class MedicationCreate(BaseModel):
    patient_id: int
    name: str
    dosage: str
    frequency: str
    start_date: datetime
    end_date: Optional[datetime] = None
    instructions: Optional[str] = None
