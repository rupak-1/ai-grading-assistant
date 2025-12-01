#!/usr/bin/env python3
"""
Simple script to run the FastAPI server
"""
import sys
import os

# Check if we're using the wrong Python (system Python 3.11 x86_64)
if '/Library/Frameworks/Python.framework/Versions/3.11' in sys.executable:
    print("❌ ERROR: Using system Python 3.11 (x86_64) instead of virtual environment!")
    print(f"   Current: {sys.executable}")
    print("\n✅ Solution: Activate the virtual environment first:")
    print("   cd backend")
    print("   source venv/bin/activate")
    print("   python run.py")
    sys.exit(1)

# Warn if not using venv Python (but don't fail)
venv_python = os.path.join(os.path.dirname(__file__), 'venv', 'bin', 'python')
if os.path.exists(venv_python) and 'venv' not in sys.executable:
    print("⚠️  Warning: Not using virtual environment Python!")
    print(f"   Current: {sys.executable}")
    print("   Recommended: source venv/bin/activate")
    print()

import uvicorn

if __name__ == "__main__":
    print("🚀 Starting Intelligent Grading Assistant API...")
    print(f"📍 Server will be available at: http://localhost:8000")
    print(f"📚 API Documentation: http://localhost:8000/docs")
    print("   Press CTRL+C to stop the server\n")
    
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )
