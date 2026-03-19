# 🏥 Emotion Care Hub

A production-level web application for real-time patient monitoring using facial emotion recognition and healthcare management.

## 🚀 Quick Start

### Prerequisites
- **Python 3.9+** — [Download](https://www.python.org/downloads/)
- **Node.js 18+** — [Download](https://nodejs.org/)

### Option 1: Automated Setup (Recommended)

**Windows:**
```bash
setup.bat
```

**Linux / macOS:**
```bash
chmod +x setup.sh
./setup.sh
```

### Option 2: Manual Setup

```bash
# 1. Create and activate Python virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# 2. Install Python dependencies
pip install -r requirements-all.txt

# 3. Install Node.js dependencies
cd Emotion-Care-Hub
npm install --legacy-peer-deps
cd artifacts/health-emotion
npm install --legacy-peer-deps
cd ../../..

# 4. Initialize the database (creates tables + seeds demo data)
cd Emotion-Care-Hub/artifacts/api-server/src
python init_db.py
cd ../../../..
```

---

## ▶️ Running the Application

You need **two terminals** — one for the backend and one for the frontend.

### Terminal 1: Backend (FastAPI)
```bash
# Activate virtual environment first
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

cd Emotion-Care-Hub/artifacts/api-server/src
python main.py
```
Backend runs on **http://localhost:3001**

### Terminal 2: Frontend (Vite + React)
```bash
cd Emotion-Care-Hub/artifacts/health-emotion
set PORT=5173        # Windows
set BASE_PATH=/      # Windows
# OR for Linux/macOS:
# export PORT=5173
# export BASE_PATH=/

npx vite --host
```
Frontend runs on **http://localhost:5173**

---

## 🔐 Demo Credentials

| Role       | Email                       | Password       |
|------------|----------------------------|----------------|
| Admin      | admin@example.com          | admin123       |
| Doctor     | doctor1@example.com        | doctor123      |
| Doctor     | doctor2@example.com        | doctor123      |
| Counsellor | counsellor1@example.com    | counsellor123  |
| Patient    | patient1@example.com       | patient123     |
| Patient    | patient2@example.com       | patient123     |
| Patient    | patient3@example.com       | patient123     |

> **Note:** Demo data is automatically seeded when the backend starts for the first time with an empty database.

---

## 📁 Project Structure

```
Emotion-Care-Hub/
├── setup.bat / setup.sh          # Automated setup scripts
├── requirements-all.txt          # All Python dependencies
├── Emotion-Care-Hub/
│   ├── artifacts/
│   │   ├── api-server/           # FastAPI Backend
│   │   │   ├── src/
│   │   │   │   ├── main.py           # App entry point
│   │   │   │   ├── auth_utils.py     # JWT + password hashing
│   │   │   │   ├── database.py       # SQLAlchemy config
│   │   │   │   ├── models.py         # Database models
│   │   │   │   ├── init_db.py        # DB seed script
│   │   │   │   ├── routes_auth.py    # Login/Register/Logout
│   │   │   │   ├── routes_users.py   # User management (admin)
│   │   │   │   ├── routes_patients.py# Patient profiles
│   │   │   │   ├── routes_doctors.py # Doctor profiles
│   │   │   │   ├── routes_medications.py
│   │   │   │   ├── routes_emotions.py
│   │   │   │   ├── routes_appointments.py
│   │   │   │   └── routes_notifications.py
│   │   │   └── requirements.txt
│   │   └── health-emotion/       # React Frontend (Vite)
│   │       ├── src/
│   │       │   ├── App.tsx
│   │       │   ├── pages/        # Role-based dashboards
│   │       │   └── hooks/        # Auth, medication alarms
│   │       └── vite.config.ts
│   └── lib/                      # Shared libraries
└── venv/                         # Python virtual environment
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint            | Description          | Auth Required |
|--------|---------------------|---------------------|---------------|
| POST   | /api/auth/login     | Login with email    | No            |
| POST   | /api/auth/register  | Register new user   | No            |
| POST   | /api/auth/logout    | Logout (clear cookie)| No           |
| GET    | /api/auth/me        | Get current user    | Yes           |

### Users (Admin)
| Method | Endpoint         | Description           |
|--------|------------------|-----------------------|
| GET    | /api/users       | List all users        |
| POST   | /api/users       | Create user           |
| GET    | /api/users/:id   | Get user by ID        |
| PUT    | /api/users/:id   | Update user           |
| DELETE | /api/users/:id   | Delete user           |

### Patients
| Method | Endpoint              | Description            |
|--------|-----------------------|------------------------|
| GET    | /api/patients         | List all patients      |
| GET    | /api/patients/:id     | Get patient details    |
| GET    | /api/patients/:id/doctor | Get assigned doctor |

### Doctors
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | /api/doctors              | List all doctors         |
| GET    | /api/doctors/:id/patients | Get doctor's patients    |

### Medications
| Method | Endpoint                        | Description                |
|--------|---------------------------------|----------------------------|
| GET    | /api/medications                | My medications             |
| GET    | /api/medications/patient/:id    | Patient's medications      |
| POST   | /api/medications                | Add medication             |
| PUT    | /api/medications/:id            | Update medication          |
| DELETE | /api/medications/:id            | Remove medication          |
| POST   | /api/medications/:id/taken      | Mark as taken              |

### Emotions
| Method | Endpoint                      | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/emotions/my              | My emotion history       |
| GET    | /api/emotions/patient/:id     | Patient emotion history  |
| POST   | /api/emotions                 | Record new emotion       |

### Appointments
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | /api/appointments     | List appointments        |
| POST   | /api/appointments     | Schedule appointment     |
| PUT    | /api/appointments/:id | Update appointment       |
| DELETE | /api/appointments/:id | Cancel appointment       |

### Notifications
| Method | Endpoint                      | Description              |
|--------|-------------------------------|--------------------------|
| GET    | /api/notifications            | Get my notifications     |
| POST   | /api/notifications/:id/read   | Mark as read             |

### Health Check
| Method | Endpoint      | Description         |
|--------|---------------|---------------------|
| GET    | /api/health   | Server health check |

---

## ⚙️ Tech Stack

- **Frontend:** React 19 + Vite + Tailwind CSS v4 + Recharts
- **Backend:** FastAPI + SQLAlchemy + SQLite
- **Auth:** JWT tokens (cookie + Bearer header) + SHA256 password hashing
- **Emotion Detection:** face-api.js (browser-based) + CNN/RFC models
- **UI Components:** Radix UI + shadcn/ui + Framer Motion