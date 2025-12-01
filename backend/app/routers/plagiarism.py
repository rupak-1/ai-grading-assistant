from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import Submission, PlagiarismCase, Exam
from app.schemas import PlagiarismCaseResponse, PlagiarismStatusUpdate, PlagiarismStatistics
from app.services.dummy_ai_service import DummyPlagiarismService

router = APIRouter()

@router.post("/analyze/{exam_id}")
async def analyze_plagiarism(exam_id: int, db: Session = Depends(get_db)):
    """Run plagiarism analysis for all submissions in an exam"""
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    # Get all submissions with OCR text
    submissions = db.query(Submission).filter(
        Submission.exam_id == exam_id,
        Submission.ocr_status == "completed",
        Submission.ocr_text.isnot(None)
    ).all()
    
    if len(submissions) < 2:
        return {"message": "Need at least 2 submissions to analyze plagiarism"}
    
    # Compare all pairs
    cases = []
    n = len(submissions)
    
    for i in range(n):
        for j in range(i + 1, n):
            sub1 = submissions[i]
            sub2 = submissions[j]
            
            # Check if case already exists
            existing = db.query(PlagiarismCase).filter(
                ((PlagiarismCase.submission1_id == sub1.id) & (PlagiarismCase.submission2_id == sub2.id)) |
                ((PlagiarismCase.submission1_id == sub2.id) & (PlagiarismCase.submission2_id == sub1.id))
            ).first()
            
            if existing:
                continue
            
            # Run plagiarism detection
            result = DummyPlagiarismService.detect_plagiarism(
                sub1.ocr_text,
                sub2.ocr_text,
                sub1.id,
                sub2.id
            )
            
            # Only create case if similarity is significant
            if result["similarity_score"] > 0.3:
                case = PlagiarismCase(
                    submission1_id=sub1.id,
                    submission2_id=sub2.id,
                    similarity_score=result["similarity_score"],
                    risk_level=result["risk_level"],
                    ai_confidence=result["ai_confidence"],
                    matched_sections=result["matched_sections"],
                    status="pending"
                )
                db.add(case)
                cases.append(case)
    
    db.commit()
    
    return {
        "message": f"Analysis complete. Found {len(cases)} potential plagiarism cases.",
        "cases_found": len(cases)
    }

@router.get("/results", response_model=List[PlagiarismCaseResponse])
async def get_plagiarism_results(
    exam_id: Optional[int] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get plagiarism detection results"""
    query = db.query(PlagiarismCase)
    
    if exam_id:
        # Filter by exam_id through submissions
        submission_ids = db.query(Submission.id).filter(Submission.exam_id == exam_id).subquery()
        query = query.filter(
            (PlagiarismCase.submission1_id.in_(submission_ids)) |
            (PlagiarismCase.submission2_id.in_(submission_ids))
        )
    
    if status:
        query = query.filter(PlagiarismCase.status == status)
    
    cases = query.offset(skip).limit(limit).all()
    return cases

@router.get("/cases/{case_id}", response_model=PlagiarismCaseResponse)
async def get_plagiarism_case(case_id: int, db: Session = Depends(get_db)):
    """Get a specific plagiarism case"""
    case = db.query(PlagiarismCase).filter(PlagiarismCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Plagiarism case not found")
    return case

@router.put("/cases/{case_id}")
async def update_case_status(
    case_id: int,
    status_update: PlagiarismStatusUpdate,
    db: Session = Depends(get_db)
):
    """Update plagiarism case status"""
    case = db.query(PlagiarismCase).filter(PlagiarismCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Plagiarism case not found")
    
    case.status = status_update.status
    case.reviewed_at = datetime.now()
    # In production, set reviewed_by from authenticated user
    case.reviewed_by = "Instructor"
    
    db.commit()
    db.refresh(case)
    
    return {"message": "Case status updated", "case": case}

@router.get("/statistics", response_model=PlagiarismStatistics)
async def get_plagiarism_statistics(
    exam_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Get plagiarism statistics"""
    query = db.query(PlagiarismCase)
    
    if exam_id:
        submission_ids = db.query(Submission.id).filter(Submission.exam_id == exam_id).subquery()
        query = query.filter(
            (PlagiarismCase.submission1_id.in_(submission_ids)) |
            (PlagiarismCase.submission2_id.in_(submission_ids))
        )
    
    cases = query.all()
    
    if not cases:
        return {
            "total_cases": 0,
            "confirmed_cases": 0,
            "pending_cases": 0,
            "average_similarity": 0.0
        }
    
    confirmed = len([c for c in cases if c.status == "confirmed"])
    pending = len([c for c in cases if c.status == "pending"])
    avg_similarity = sum(c.similarity_score for c in cases) / len(cases) if cases else 0.0
    
    return {
        "total_cases": len(cases),
        "confirmed_cases": confirmed,
        "pending_cases": pending,
        "average_similarity": round(avg_similarity, 3)
    }

@router.delete("/cases/{case_id}")
async def delete_plagiarism_case(case_id: int, db: Session = Depends(get_db)):
    """Delete a plagiarism case"""
    case = db.query(PlagiarismCase).filter(PlagiarismCase.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Plagiarism case not found")
    
    db.delete(case)
    db.commit()
    
    return {"message": "Plagiarism case deleted successfully"}
