# PillTrack Pro SECURE

Professional, modular, and secure medication tracking system built with Python and Vanilla JavaScript.

## 🚀 Overview

**PillTrack Pro SECURE** is a complete refactoring of a medication management system, designed with **SOLID principles** and professional software architecture. It features a secure authentication system, patient-medication mapping, and automatic stock tracking with estimated end-date calculations.

## ✨ Key Features

-   **Secure Authentication**: JWT-based session management with hashed and salted passwords.
-   **Patient Management**: Create and track multiple patients and their respective prescriptions.
-   **Stock Tracking**: Real-time update of pill counts with estimated exhaustion dates based on daily dosage.
-   **Clean Architecture**: Modular backend structure separated into Database, Auth, and Request Handlers.
-   **Responsive UI**: Modern, clean interface with dark mode support and micro-interactions.

## 🛠️ Tech Stack

-   **Backend**: Python (FastAPI/HTTP), SQLite (Data Persistence).
-   **Frontend**: HTML5, Vanilla CSS3 (Custom Properties), JavaScript (ES6+).
-   **Patterns**: SOLID, Dependency Injection, Observer, Repository.

## 📁 Project Structure

```text
PillTrackSecure/
├── data/               # SQLite database storage
├── server/             # Python Backend Modules
│   ├── auth.py         # Security & Session management
│   ├── database.py     # Data access layer & Schema
│   └── handlers.py     # API Routing and logic
├── static/             # Frontend Assets
│   ├── index.html      # Main entry point
│   ├── styles.css      # Modern UI Styles
│   └── script.js       # App Logic & API Client
├── run.py              # Application entry point
└── requirements.txt    # Project dependencies
```

## ⚙️ Installation & Setup

### 1. Requirements
Ensure you have Python 3.8+ installed.

### 2. Setup Environment
```bash
# Clone the repository
git clone <repository-url>
cd PillTrackSecure

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Execution
Start the server (by default at `http://localhost:8000`):
```bash
python run.py
```

## 🔐 Security Note
On the first run, the system allows the registration of an administrator. Once the first user is created, registration is automatically closed to ensure system integrity.

---
*Developed with best practices and modular architecture.*
