from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import shutil
from datetime import datetime

from app.database import get_db
from app.models import Exam, Submission
from app.schemas import ExamCreate, ExamResponse, SubmissionResponse, SubmissionCreate
from app.services.dummy_ai_service import DummyOCRService

router = APIRouter()

# Directory to store uploaded files
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/", response_model=ExamResponse)
async def create_exam(exam: ExamCreate, db: Session = Depends(get_db)):
    """Create a new exam"""
    db_exam = Exam(**exam.dict())
    db.add(db_exam)
    db.commit()
    db.refresh(db_exam)
    return db_exam

@router.get("/", response_model=List[ExamResponse])
async def get_exams(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all exams"""
    exams = db.query(Exam).offset(skip).limit(limit).all()
    return exams

@router.get("/{exam_id}", response_model=ExamResponse)
async def get_exam(exam_id: int, db: Session = Depends(get_db)):
    """Get a specific exam"""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return exam

@router.post("/upload", response_model=List[SubmissionResponse])
async def upload_exam_files(
    exam_id: int = Form(...),
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db)
):
    """Upload exam papers for processing"""
    # Verify exam exists
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    submissions = []
    
    for file in files:
        try:
            # Validate file
            if not file.filename:
                raise ValueError("File must have a filename")
            
            # Save file
            file_path = os.path.join(UPLOAD_DIR, f"{exam_id}_{file.filename}")
            
            # Ensure upload directory exists
            os.makedirs(UPLOAD_DIR, exist_ok=True)
            
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            
            # Create submission record
            submission = Submission(
                exam_id=exam_id,
                student_name=file.filename.split(".")[0],  # Use filename as student name
                file_path=file_path,
                file_type=file.content_type,
                original_filename=file.filename,
                ocr_status="pending"
            )
            db.add(submission)
            db.commit()
            db.refresh(submission)
            
            # Process OCR asynchronously (simulated)
            try:
                with open(file_path, "rb") as f:
                    image_data = f.read()
                
                # Check if file is empty
                if len(image_data) == 0:
                    raise ValueError("Uploaded file is empty")
                
                ocr_result = DummyOCRService.extract_text(image_data, file.filename)
                
                submission.ocr_text = ocr_result["text"]
                submission.ocr_confidence = ocr_result["confidence"]
                submission.ocr_status = "completed"
                submission.processed_at = datetime.now()
                
                db.commit()
            except Exception as e:
                submission.ocr_status = "failed"
                db.commit()
                # Log error but don't fail the entire upload
                print(f"OCR processing failed for {file.filename}: {str(e)}")
            
            submissions.append(submission)
            
        except Exception as e:
            # If file saving or submission creation fails, skip this file
            print(f"Error processing file {file.filename if file.filename else 'unknown'}: {str(e)}")
            continue
    
    if not submissions:
        raise HTTPException(
            status_code=400, 
            detail="No files were successfully uploaded. Please check file formats and try again."
        )
    
    return submissions

@router.get("/{exam_id}/submissions", response_model=List[SubmissionResponse])
async def get_exam_submissions(exam_id: int, db: Session = Depends(get_db)):
    """Get all submissions for an exam"""
    submissions = db.query(Submission).filter(Submission.exam_id == exam_id).all()
    return submissions

@router.delete("/{exam_id}")
async def delete_exam(exam_id: int, db: Session = Depends(get_db)):
    """Delete an exam and all its submissions"""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    db.delete(exam)
    db.commit()
    return {"message": "Exam deleted successfully"}
