@echo off
REM ============================================
REM  Emotion Care Hub - Windows Setup Script
REM ============================================
REM  This script installs all dependencies and
REM  initializes the database for first-time use.
REM ============================================

echo.
echo ================================================
echo   Emotion Care Hub - Setup Script (Windows)
echo ================================================
echo.

REM Check Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Please install Python 3.9+ from https://www.python.org/downloads/
    echo Make sure to check "Add Python to PATH" during installation.
    pause
    exit /b 1
)

REM Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/5] Creating Python virtual environment...
cd /d "%~dp0"
if not exist "venv" (
    python -m venv venv
    echo       Virtual environment created.
) else (
    echo       Virtual environment already exists.
)

echo [2/5] Installing Python dependencies...
call venv\Scripts\activate.bat
pip install -r requirements-all.txt
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install Python dependencies.
    pause
    exit /b 1
)

echo [3/5] Installing Node.js dependencies...
cd Emotion-Care-Hub
call npm install --legacy-peer-deps 2>nul
if %errorlevel% neq 0 (
    echo       Trying with pnpm...
    call pnpm install 2>nul
)
cd ..

echo [4/5] Installing frontend dependencies...
cd Emotion-Care-Hub\artifacts\health-emotion
call npm install --legacy-peer-deps 2>nul
cd ..\..\..

echo [5/5] Initializing database with demo data...
cd Emotion-Care-Hub\artifacts\api-server\src
python -c "from database import engine; from models import Base; Base.metadata.create_all(bind=engine); print('Tables created.')"
cd ..\..\..\..

echo.
echo ================================================
echo   Setup Complete!
echo ================================================
echo.
echo   To start the application:
echo.
echo   1. Start the backend:
echo      call venv\Scripts\activate.bat
echo      cd Emotion-Care-Hub\artifacts\api-server\src
echo      python main.py
echo.
echo   2. Start the frontend (new terminal):
echo      cd Emotion-Care-Hub\artifacts\health-emotion
echo      set PORT=5173
echo      set BASE_PATH=/
echo      npx vite --host
echo.
echo   3. Open http://localhost:5173 in your browser
echo.
echo   Demo Credentials:
echo     Admin:      admin@example.com / admin123
echo     Doctor:     doctor1@example.com / doctor123
echo     Counsellor: counsellor1@example.com / counsellor123
echo     Patient:    patient1@example.com / patient123
echo.
pause
