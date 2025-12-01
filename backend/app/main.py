from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import exams, grading, plagiarism, health

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Intelligent Grading Assistant API",
    description="AI-Powered System for Automated Exam Scoring and Analysis",
    version="1.0.0"
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, prefix="/api", tags=["Health"])
app.include_router(exams.router, prefix="/api/exams", tags=["Exams"])
app.include_router(grading.router, prefix="/api/grading", tags=["Grading"])
app.include_router(plagiarism.router, prefix="/api/plagiarism", tags=["Plagiarism"])

@app.get("/")
async def root():
    return {
        "message": "Intelligent Grading Assistant API",
        "version": "1.0.0",
        "status": "running"
    }
