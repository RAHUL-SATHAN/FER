#!/bin/bash
# ============================================
#  Emotion Care Hub - Unix Setup Script
# ============================================
#  This script installs all dependencies and
#  initializes the database for first-time use.
# ============================================

set -e

echo ""
echo "================================================"
echo "  Emotion Care Hub - Setup Script (Unix)"
echo "================================================"
echo ""

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python3 is not installed."
    echo "Please install Python 3.9+:"
    echo "  Ubuntu/Debian: sudo apt install python3 python3-venv python3-pip"
    echo "  macOS: brew install python3"
    exit 1
fi

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js is not installed."
    echo "Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "[1/5] Creating Python virtual environment..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "      Virtual environment created."
else
    echo "      Virtual environment already exists."
fi

echo "[2/5] Installing Python dependencies..."
source venv/bin/activate
pip install -r requirements-all.txt

echo "[3/5] Installing Node.js dependencies..."
cd Emotion-Care-Hub
npm install --legacy-peer-deps 2>/dev/null || pnpm install 2>/dev/null || true
cd ..

echo "[4/5] Installing frontend dependencies..."
cd Emotion-Care-Hub/artifacts/health-emotion
npm install --legacy-peer-deps 2>/dev/null || true
cd ../../..

echo "[5/5] Initializing database with demo data..."
cd Emotion-Care-Hub/artifacts/api-server/src
python3 -c "from database import engine; from models import Base; Base.metadata.create_all(bind=engine); print('Tables created.')"
cd ../../../..

echo ""
echo "================================================"
echo "  Setup Complete!"
echo "================================================"
echo ""
echo "  To start the application:"
echo ""
echo "  1. Start the backend:"
echo "     source venv/bin/activate"
echo "     cd Emotion-Care-Hub/artifacts/api-server/src"
echo "     python main.py"
echo ""
echo "  2. Start the frontend (new terminal):"
echo "     cd Emotion-Care-Hub/artifacts/health-emotion"
echo "     PORT=5173 BASE_PATH=/ npx vite --host"
echo ""
echo "  3. Open http://localhost:5173 in your browser"
echo ""
echo "  Demo Credentials:"
echo "    Admin:      admin@example.com / admin123"
echo "    Doctor:     doctor1@example.com / doctor123"
echo "    Counsellor: counsellor1@example.com / counsellor123"
echo "    Patient:    patient1@example.com / patient123"
echo ""
