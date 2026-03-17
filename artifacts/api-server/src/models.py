from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, ForeignKey, Enum, Float
from sqlalchemy.orm import declarative_base, relationship
from datetime import datetime
import enum

Base = declarative_base()

class RoleEnum(str, enum.Enum):
    patient = "patient"
    doctor = "doctor"
    counsellor = "counsellor"
    admin = "admin"

class EmotionTypeEnum(str, enum.Enum):
    happy = "happy"
    sad = "sad"
    angry = "angry"
    anxious = "anxious"
    neutral = "neutral"

class AppointmentStatusEnum(str, enum.Enum):
    scheduled = "scheduled"
    completed = "completed"
    cancelled = "cancelled"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class PatientProfile(Base):
    __tablename__ = "patient_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    date_of_birth = Column(Date, nullable=True)
    blood_type = Column(String, nullable=True)
    allergies = Column(String, nullable=True)
    medical_history = Column(String, nullable=True)
    assigned_doctor_id = Column(Integer, nullable=True)

class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    specialization = Column(String, nullable=False)
    license_number = Column(String, nullable=False)
    bio = Column(String, nullable=True)
    available_hours = Column(String, nullable=True)

class Medication(Base):
    __tablename__ = "medications"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    name = Column(String, nullable=False)
    dosage = Column(String, nullable=False)
    frequency = Column(String, nullable=False)
    scheduled_time = Column(String, nullable=False)
    instructions = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    prescribed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_taken = Column(Boolean, default=False, nullable=False)
    taken_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class EmotionRecord(Base):
    __tablename__ = "emotion_records"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    emotion = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    eci = Column(Float, nullable=False)
    raw_data = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    counsellor_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    scheduled_at = Column(DateTime, nullable=False)
    duration = Column(Integer, default=30, nullable=False)
    status = Column(String, default="scheduled", nullable=False)
    notes = Column(String, nullable=True)
    meeting_link = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="cascade"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, nullable=False) # e.g. "appointment", "medication"
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
