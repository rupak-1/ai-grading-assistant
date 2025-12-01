# Intelligent Grading Assistant - Backend API

FastAPI backend for the Intelligent Grading Assistant system.

## 🚀 Features

- **RESTful API** with FastAPI
- **PostgreSQL Database** with SQLAlchemy ORM
- **File Upload** handling for exam papers
- **Dummy AI Services** for OCR, grading, and plagiarism detection
- **Comprehensive API** endpoints for all features

## 📋 Prerequisites

- Python 3.9+
- PostgreSQL 12+
- pip (Python package manager)

## 🛠️ Installation

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up PostgreSQL database:**
   ```bash
   # Create database
   createdb grading_assistant_db
   
   # Or using psql:
   psql -U postgres
   CREATE DATABASE grading_assistant_db;
   ```

5. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

6. **Update DATABASE_URL in .env:**
   ```
   DATABASE_URL=postgresql://username:password@localhost:5432/grading_assistant_db
   ```

## 🏃 Running the Server

### Development Mode:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Production Mode:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The API will be available at: `http://localhost:8000`

## 📚 API Documentation

Once the server is running, access:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🔌 API Endpoints

### Health Check
- `GET /api/health` - Health check endpoint

### Exams
- `POST /api/exams/` - Create new exam
- `GET /api/exams/` - Get all exams
- `GET /api/exams/{exam_id}` - Get specific exam
- `POST /api/exams/upload` - Upload exam papers
- `GET /api/exams/{exam_id}/submissions` - Get exam submissions
- `DELETE /api/exams/{exam_id}` - Delete exam

### Grading
- `POST /api/grading/process/{submission_id}` - Process and grade submission
- `GET /api/grading/results` - Get all grading results
- `GET /api/grading/results/{submission_id}` - Get specific result
- `POST /api/grading/{submission_id}/override` - Override grade
- `GET /api/grading/exams/{exam_id}/statistics` - Get grade statistics
- `GET /api/grading/exams/{exam_id}/export` - Export results

### Plagiarism
- `POST /api/plagiarism/analyze/{exam_id}` - Run plagiarism analysis
- `GET /api/plagiarism/results` - Get plagiarism results
- `GET /api/plagiarism/cases/{case_id}` - Get specific case
- `PUT /api/plagiarism/cases/{case_id}` - Update case status
- `GET /api/plagiarism/statistics` - Get plagiarism statistics
- `DELETE /api/plagiarism/cases/{case_id}` - Delete case

## 🗄️ Database Models

- **Exam** - Exam information
- **Submission** - Student exam submissions
- **QuestionGrade** - Individual question grades
- **PlagiarismCase** - Plagiarism detection results
- **GradeOverride** - Grade override history

## 🤖 Dummy AI Services

The backend includes dummy AI services that simulate:
- **OCR Service** - Text extraction from images
- **Grading Service** - AI-powered grading
- **Plagiarism Service** - Similarity detection

These will be replaced with actual AI models in production.

## 🔧 Configuration

Edit `.env` file to configure:
- Database connection
- Secret keys
- API keys (for future use)
- Application settings

## 📁 Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration
│   ├── database.py          # Database setup
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── routers/             # API routes
│   │   ├── exams.py
│   │   ├── grading.py
│   │   ├── plagiarism.py
│   │   └── health.py
│   └── services/            # Business logic
│       └── dummy_ai_service.py
├── uploads/                 # Uploaded files
├── requirements.txt
├── .env.example
└── README.md
```

## 🧪 Testing

Test the API using:
- Swagger UI at `/docs`
- curl commands
- Postman
- Frontend application

## 🔒 Security Notes

- Change `SECRET_KEY` in production
- Use environment variables for sensitive data
- Implement authentication for production
- Add rate limiting
- Validate file uploads

## 📝 Notes

- File uploads are stored in `uploads/` directory
- Database tables are created automatically on first run
- Dummy AI services use random data for demonstration
- CORS is configured for localhost:3000 (frontend)

## 🚀 Next Steps

1. Replace dummy AI services with actual models
2. Add authentication and authorization
3. Implement file storage (S3, etc.)
4. Add email notifications
5. Set up production database
6. Add comprehensive error handling
7. Implement caching
8. Add logging and monitoring

---

Built with ❤️ for the Intelligent Grading Assistant project.
