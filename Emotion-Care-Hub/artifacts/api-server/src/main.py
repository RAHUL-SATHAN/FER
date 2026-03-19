from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
import os
from routes_auth import router as auth_router

app = FastAPI(title="Emotion Care Hub API")

# Setup CORS to match Express behavior
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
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

if __name__ == "__main__":
    import uvicorn
    # Use 3001 as default to avoid express zombie process conflict if it occurs
    port = int(os.environ.get("PORT", "3001"))
    print(f"Starting FastAPI server on port {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
