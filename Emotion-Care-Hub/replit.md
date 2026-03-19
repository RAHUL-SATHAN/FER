# HealthEmotion - Multimodal Emotion Recognition for Healthcare

## Overview

A full-stack healthcare emotion recognition system based on the CNN + RFC (Convolutional Neural Network + Random Forest Classifier) algorithm described in the conference paper "Multimodal Emotion Recognition for Healthcare Using CNN and Random Forest."

## Architecture

pnpm workspace monorepo using TypeScript with React + Vite frontend and Express backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/health-emotion)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Emotion Detection**: face-api.js + custom CNN+RFC simulation
- **Charts**: Recharts
- **Animations**: Framer Motion

## User Roles & Features

### Patient Dashboard
- Real-time facial emotion tracking via webcam (CNN+RFC model simulation)
- Emotion Confidence Index (ECI) displayed with confidence bars
- Medication schedule with beep alarm (Web Audio API) for missed doses
- Emotion trend chart (ECI history)
- Doctor contact card

### Doctor Dashboard
- Patient roster with search
- Patient medical records (history, allergies, blood type)
- Emotion history charts per patient
- Add/update/delete medications for patients
- Real-time patient monitoring

### Counsellor Dashboard
- Schedule appointments with date/time, duration, meeting link
- Appointment management (cancel, join video call)
- Patient list with medical records view
- Emotion history charts per patient

### Admin Dashboard
- Full user management (create, edit, toggle active, delete)
- Role-based user filtering
- Assign doctors to patients
- System statistics (patients, doctors, counsellors)

## Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | admin123 |
| Doctor | doctor1 | doctor123 |
| Doctor | doctor2 | doctor123 |
| Counsellor | counsellor1 | counsellor123 |
| Counsellor | counsellor2 | counsellor123 |
| Patient | patient1 | patient123 |
| Patient | patient2 | patient123 |
| Patient | patient3 | patient123 |

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/           # Express API server
│   │   └── src/
│   │       ├── routes/       # auth, users, patients, doctors, medications, emotions, appointments, notifications
│   │       └── middlewares/  # auth middleware (token-based)
│   └── health-emotion/       # React + Vite frontend
│       └── src/
│           ├── pages/        # login, patient/dashboard, doctor/dashboard, counsellor/dashboard, admin/dashboard
│           ├── components/   # WebcamTracker, DashboardLayout, UI components
│           └── hooks/        # use-auth, use-medication-alarm
├── lib/
│   ├── api-spec/             # OpenAPI spec + Orval codegen config
│   ├── api-client-react/     # Generated React Query hooks
│   ├── api-zod/              # Generated Zod schemas from OpenAPI
│   └── db/                   # Drizzle ORM schema + DB connection
│       └── src/schema/       # users, patients, doctors, medications, emotions, appointments, notifications
```

## Key Technical Features

- **CNN + RFC Emotion Pipeline**: Uses face-api.js for CNN-based facial feature extraction, applies RFC-inspired probability weighting to generate ECI scores
- **Emotion Confidence Index (ECI)**: Filters low-confidence predictions, shows only high-confidence results to clinical staff
- **Medication Alarm System**: Web Audio API oscillator at 880Hz plays 3 beeps when medications are overdue
- **Real-time Tracking**: Emotion data sent to API every 2.5 seconds during active tracking
- **Role-based Access Control**: Token-based auth with role checking on all protected routes

## Database Schema

- `users` - All user accounts with roles
- `patient_profiles` - Extended patient info, assigned doctor
- `doctor_profiles` - Specialization, license
- `medications` - Medication schedules with alarm tracking
- `emotion_records` - CNN+RFC emotion predictions with ECI scores
- `appointments` - Counsellor-patient sessions
- `notifications` - System alerts and reminders

## Running

- Frontend: `pnpm --filter @workspace/health-emotion run dev`
- Backend: `pnpm --filter @workspace/api-server run dev`
- DB Push: `pnpm --filter @workspace/db run push`
- Codegen: `pnpm --filter @workspace/api-spec run codegen`
