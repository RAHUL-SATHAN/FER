from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from database import engine
from models import Base

# Auto-create all tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Emotion Care Hub API")

# Setup CORS correctly for local development with credentials
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://0.0.0.0:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from routes_auth import router as auth_router
from routes_users import router as users_router
from routes_patients import router as patients_router
from routes_doctors import router as doctors_router
from routes_medications import router as medications_router
from routes_emotions import router as emotions_router
from routes_appointments import router as appointments_router
from routes_notifications import router as notifications_router

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(patients_router)
app.include_router(doctors_router)
app.include_router(medications_router)
app.include_router(emotions_router)
app.include_router(appointments_router)
app.include_router(notifications_router)

@app.get("/api/health")
def health_check():
    return {"status": "ok", "message": "FastAPI server is running"}

# Seed demo data on first start if no users exist
@app.on_event("startup")
def seed_demo_data():
    from sqlalchemy.orm import Session
    from database import SessionLocal
    from models import User, PatientProfile, DoctorProfile
    from auth_utils import hash_password
    
    db = SessionLocal()
    try:
        user_count = db.query(User).count()
        if user_count == 0:
            print("No users found. Seeding demo data...")
            demo_users = [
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
            
            for u in demo_users:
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
                
                if u["role"] == "patient":
                    profile = PatientProfile(
                        user_id=new_user.id,
                        blood_type="O+",
                        allergies="None",
                        medical_history="No significant history",
                        assigned_doctor_id=2,  # Assign to doctor1
                    )
                    db.add(profile)
                elif u["role"] == "doctor":
                    profile = DoctorProfile(
                        user_id=new_user.id,
                        specialization="General Medicine" if new_user.username == "doctor1" else "Psychiatry",
                        license_number=f"MD-{new_user.id:05d}",
                        bio=f"Dr. {u['first_name']} {u['last_name']} - Experienced healthcare professional",
                        available_hours="Mon-Fri 9AM-5PM",
                    )
                    db.add(profile)
                elif u["role"] == "counsellor":
                    profile = DoctorProfile(
                        user_id=new_user.id,
                        specialization="Mental Health Counselling",
                        license_number=f"CL-{new_user.id:05d}",
                        bio=f"{u['first_name']} {u['last_name']} - Licensed Mental Health Counsellor",
                        available_hours="Mon-Sat 10AM-6PM",
                    )
                    db.add(profile)
            
            db.commit()
            print("Demo data seeded successfully!")
            print("Demo credentials:")
            print("  admin@example.com / admin123")
            print("  doctor1@example.com / doctor123")
            print("  counsellor1@example.com / counsellor123")
            print("  patient1@example.com / patient123")
        else:
            print(f"Database already has {user_count} users. Skipping seed.")
    except Exception as e:
        print(f"Error seeding data: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "3001"))
    print(f"Starting FastAPI server on port {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
