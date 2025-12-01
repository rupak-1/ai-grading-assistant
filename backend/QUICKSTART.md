# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Install Dependencies
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set Up Database
```bash
# Create PostgreSQL database
createdb grading_assistant_db

# Or using psql:
psql -U postgres
CREATE DATABASE grading_assistant_db;
\q
```

### 3. Configure Environment
```bash
# Copy example env file
cp .env.example .env

# Edit .env and update DATABASE_URL:
# DATABASE_URL=postgresql://username:password@localhost:5432/grading_assistant_db
```

### 4. Run the Server
```bash
python run.py
# Or
uvicorn app.main:app --reload
```

### 5. Test the API
- Open browser: http://localhost:8000/docs
- Try the health endpoint: http://localhost:8000/api/health

## 📝 Example API Calls

### Create an Exam
```bash
curl -X POST "http://localhost:8000/api/exams/" \
  -H "Content-Type: application/json" \
  -d '{
    "exam_name": "Midterm Exam",
    "course_name": "Calculus 101",
    "instructor": "Dr. Smith",
    "grading_rubric": "standard"
  }'
```

### Upload Files
```bash
curl -X POST "http://localhost:8000/api/exams/upload" \
  -F "exam_id=1" \
  -F "files=@exam1.jpg" \
  -F "files=@exam2.jpg"
```

### Process Grading
```bash
curl -X POST "http://localhost:8000/api/grading/process/1"
```

### Run Plagiarism Analysis
```bash
curl -X POST "http://localhost:8000/api/plagiarism/analyze/1"
```

## 🎯 Next Steps

1. Connect frontend to backend (update API URL in frontend)
2. Test all endpoints using Swagger UI
3. Add more dummy data for testing
4. Replace dummy AI services with real models

Happy coding! 🚀
