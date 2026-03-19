"""
Emotion Care Hub - Database Initialization & Seed Script.

Run this script to create all database tables and populate with demo data.
Usage: python init_db.py
"""
import sys
import os

# Ensure we're running from the script's directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

from database import engine, SessionLocal
from models import Base, User, PatientProfile, DoctorProfile, Medication, EmotionRecord, Appointment, Notification
from auth_utils import hash_password
from datetime import datetime, timedelta
import random

def create_tables():
    """Create all database tables."""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")

def seed_users(db):
    """Seed demo users."""
    users_data = [
        {
            "username": "admin",
            "email": "admin@example.com",
            "password": "admin123",
            "role": "admin",
            "first_name": "System",
            "last_name": "Admin",
            "phone": "+1-555-0100",
        },
        {
            "username": "doctor1",
            "email": "doctor1@example.com",
            "password": "doctor123",
            "role": "doctor",
            "first_name": "Sarah",
            "last_name": "Johnson",
            "phone": "+1-555-0101",
        },
        {
            "username": "doctor2",
            "email": "doctor2@example.com",
            "password": "doctor123",
            "role": "doctor",
            "first_name": "Michael",
            "last_name": "Chen",
            "phone": "+1-555-0102",
        },
        {
            "username": "counsellor1",
            "email": "counsellor1@example.com",
            "password": "counsellor123",
            "role": "counsellor",
            "first_name": "Emily",
            "last_name": "Davis",
            "phone": "+1-555-0103",
        },
        {
            "username": "patient1",
            "email": "patient1@example.com",
            "password": "patient123",
            "role": "patient",
            "first_name": "John",
            "last_name": "Smith",
            "phone": "+1-555-0201",
        },
        {
            "username": "patient2",
            "email": "patient2@example.com",
            "password": "patient123",
            "role": "patient",
            "first_name": "Jane",
            "last_name": "Doe",
            "phone": "+1-555-0202",
        },
        {
            "username": "patient3",
            "email": "patient3@example.com",
            "password": "patient123",
            "role": "patient",
            "first_name": "Robert",
            "last_name": "Wilson",
            "phone": "+1-555-0203",
        },
    ]

    created_users = {}
    for u in users_data:
        new_user = User(
            username=u["username"],
            email=u["email"],
            password_hash=hash_password(u["password"]),
            role=u["role"],
            first_name=u["first_name"],
            last_name=u["last_name"],
            phone=u["phone"],
            is_active=True,
        )
        db.add(new_user)
        db.flush()
        created_users[u["username"]] = new_user
        print(f"  Created user: {u['email']} (role: {u['role']})")

    return created_users

def seed_profiles(db, users):
    """Create profiles for doctors and patients."""
    # Doctor profiles
    doc1 = users["doctor1"]
    doc2 = users["doctor2"]
    counsellor = users["counsellor1"]

    db.add(DoctorProfile(
        user_id=doc1.id,
        specialization="General Medicine",
        license_number=f"MD-{doc1.id:05d}",
        bio="Dr. Sarah Johnson - Board-certified physician with 15 years of experience in general medicine and emotion-based diagnostics.",
        available_hours="Mon-Fri 9AM-5PM",
    ))
    db.add(DoctorProfile(
        user_id=doc2.id,
        specialization="Psychiatry",
        license_number=f"MD-{doc2.id:05d}",
        bio="Dr. Michael Chen - Specialist in psychiatric care and neurological assessments.",
        available_hours="Mon-Thu 8AM-4PM",
    ))
    db.add(DoctorProfile(
        user_id=counsellor.id,
        specialization="Mental Health Counselling",
        license_number=f"CL-{counsellor.id:05d}",
        bio="Emily Davis - Licensed Mental Health Counsellor specializing in stress management and emotional wellbeing.",
        available_hours="Mon-Sat 10AM-6PM",
    ))

    # Patient profiles
    for pname in ["patient1", "patient2", "patient3"]:
        patient = users[pname]
        blood_types = ["A+", "B+", "O+", "AB+", "O-"]
        db.add(PatientProfile(
            user_id=patient.id,
            blood_type=random.choice(blood_types),
            allergies="None known" if pname != "patient2" else "Penicillin, Pollen",
            medical_history="No significant history" if pname != "patient3" else "Mild anxiety disorder, managed with therapy",
            assigned_doctor_id=doc1.id,
        ))

    db.flush()
    print("  Created doctor and patient profiles")

def seed_medications(db, users):
    """Seed sample medications."""
    patient1 = users["patient1"]
    patient2 = users["patient2"]
    doctor1 = users["doctor1"]

    meds = [
        Medication(
            patient_id=patient1.id,
            name="Sertraline",
            dosage="50mg",
            frequency="Once daily",
            scheduled_time="08:00",
            instructions="Take with food in the morning",
            prescribed_by=doctor1.id,
            is_active=True,
        ),
        Medication(
            patient_id=patient1.id,
            name="Melatonin",
            dosage="3mg",
            frequency="Nightly",
            scheduled_time="21:00",
            instructions="Take 30 minutes before bedtime",
            prescribed_by=doctor1.id,
            is_active=True,
        ),
        Medication(
            patient_id=patient2.id,
            name="Lorazepam",
            dosage="0.5mg",
            frequency="As needed",
            scheduled_time="PRN",
            instructions="For acute anxiety episodes only. Max 2 per day.",
            prescribed_by=doctor1.id,
            is_active=True,
        ),
    ]
    for m in meds:
        db.add(m)
    db.flush()
    print(f"  Created {len(meds)} medications")

def seed_emotions(db, users):
    """Seed sample emotion records."""
    emotions_list = ["happy", "neutral", "sad", "anxious", "angry", "stressed", "calm", "fearful"]
    
    for pname in ["patient1", "patient2", "patient3"]:
        patient = users[pname]
        for i in range(10):
            emotion = random.choice(emotions_list)
            confidence = round(random.uniform(0.5, 0.99), 2)
            eci = round(confidence * random.uniform(0.7, 1.0), 2)
            record = EmotionRecord(
                patient_id=patient.id,
                emotion=emotion,
                confidence=confidence,
                eci=eci,
                raw_data=None,
                timestamp=datetime.utcnow() - timedelta(hours=random.randint(1, 168)),
            )
            db.add(record)
    db.flush()
    print("  Created sample emotion records")

def seed_appointments(db, users):
    """Seed sample appointments."""
    counsellor = users["counsellor1"]
    patient1 = users["patient1"]
    patient2 = users["patient2"]

    appts = [
        Appointment(
            patient_id=patient1.id,
            counsellor_id=counsellor.id,
            scheduled_at=datetime.utcnow() + timedelta(days=2, hours=3),
            duration=30,
            notes="Initial counselling session",
            meeting_link=f"https://zoom.us/j/{random.randint(10000000000, 99999999999)}",
            status="scheduled",
        ),
        Appointment(
            patient_id=patient2.id,
            counsellor_id=counsellor.id,
            scheduled_at=datetime.utcnow() + timedelta(days=5, hours=1),
            duration=45,
            notes="Follow-up stress management session",
            meeting_link=f"https://zoom.us/j/{random.randint(10000000000, 99999999999)}",
            status="scheduled",
        ),
        Appointment(
            patient_id=patient1.id,
            counsellor_id=counsellor.id,
            scheduled_at=datetime.utcnow() - timedelta(days=3),
            duration=30,
            notes="Completed session - patient reports improvement",
            meeting_link=f"https://zoom.us/j/{random.randint(10000000000, 99999999999)}",
            status="completed",
        ),
    ]
    for a in appts:
        db.add(a)
    db.flush()
    print(f"  Created {len(appts)} appointments")

def seed_notifications(db, users):
    """Seed sample notifications."""
    patient1 = users["patient1"]
    
    notifs = [
        Notification(
            user_id=patient1.id,
            title="New Appointment Scheduled",
            message="Your counselling session has been scheduled. Check your appointments for details.",
            type="appointment_reminder",
            is_read=False,
        ),
        Notification(
            user_id=patient1.id,
            title="Medication Reminder",
            message="Time to take your Sertraline (50mg). Don't forget to take it with food!",
            type="medication",
            is_read=False,
        ),
    ]
    for n in notifs:
        db.add(n)
    db.flush()
    print(f"  Created {len(notifs)} notifications")

def main():
    print("=" * 60)
    print("  Emotion Care Hub - Database Initialization")
    print("=" * 60)
    
    create_tables()
    
    db = SessionLocal()
    try:
        existing = db.query(User).count()
        if existing > 0:
            print(f"\nDatabase already has {existing} users.")
            answer = input("Do you want to DROP all data and re-seed? (yes/no): ").strip().lower()
            if answer != "yes":
                print("Aborted. Existing data preserved.")
                return
            # Drop and recreate
            Base.metadata.drop_all(bind=engine)
            Base.metadata.create_all(bind=engine)
            print("Tables dropped and recreated.")

        print("\nSeeding demo data...")
        users = seed_users(db)
        seed_profiles(db, users)
        seed_medications(db, users)
        seed_emotions(db, users)
        seed_appointments(db, users)
        seed_notifications(db, users)
        
        db.commit()
        
        print("\n" + "=" * 60)
        print("  Database initialized successfully!")
        print("=" * 60)
        print("\n  Demo Login Credentials:")
        print("  ┌─────────────────────────────────────────────────┐")
        print("  │  Role        │  Email                │ Password │")
        print("  ├─────────────────────────────────────────────────┤")
        print("  │  Admin       │ admin@example.com     │ admin123 │")
        print("  │  Doctor      │ doctor1@example.com   │ doctor123│")
        print("  │  Counsellor  │ counsellor1@example.com│counsellor123│")
        print("  │  Patient     │ patient1@example.com  │ patient123│")
        print("  └─────────────────────────────────────────────────┘")
        
    except Exception as e:
        print(f"\nError during seeding: {e}")
        db.rollback()
        raise
    finally:
        db.close()

if __name__ == "__main__":
    main()
