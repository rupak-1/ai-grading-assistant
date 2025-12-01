from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import Submission, QuestionGrade, Exam, GradeOverride
from app.schemas import (
    GradingResultResponse,
    QuestionGradeResponse,
    GradeOverrideRequest,
    GradeStatistics
)
from app.services.dummy_ai_service import DummyGradingService

router = APIRouter()

def calculate_grade(score: float, rubric: str = "standard") -> str:
    """Calculate letter grade from score"""
    if rubric == "passfail":
        return "PASS" if score >= 70 else "FAIL"
    elif rubric == "percentage":
        return str(round(score, 1))
    else:  # standard
        if score >= 90:
            return "A"
        elif score >= 80:
            return "B"
        elif score >= 70:
            return "C"
        elif score >= 60:
            return "D"
        else:
            return "F"

@router.post("/process/{submission_id}")
async def process_grading(submission_id: int, db: Session = Depends(get_db)):
    """Process and grade a submission"""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if not submission.ocr_text:
        raise HTTPException(status_code=400, detail="OCR text not available")
    
    exam = db.query(Exam).filter(Exam.id == submission.exam_id).first()
    
    # Simulate grading each question
    # For now, we'll create a single question grade from the entire text
    question_grade = DummyGradingService.grade_question(
        question_number=1,
        question_text="Overall Answer",
        student_answer=submission.ocr_text,
        answer_key=exam.answer_key if exam else None
    )
    
    # Create or update question grade record
    db_question = db.query(QuestionGrade).filter(
        QuestionGrade.submission_id == submission_id,
        QuestionGrade.question_number == 1
    ).first()
    
    if db_question:
        db_question.ai_score = question_grade["ai_score"]
        db_question.ai_confidence = question_grade["ai_confidence"]
        db_question.final_score = question_grade["ai_score"]
        db_question.student_answer = question_grade["student_answer"]
    else:
        db_question = QuestionGrade(
            submission_id=submission_id,
            question_number=1,
            question_text=question_grade["question_text"],
            student_answer=question_grade["student_answer"],
            ai_score=question_grade["ai_score"],
            ai_confidence=question_grade["ai_confidence"],
            final_score=question_grade["ai_score"]
        )
        db.add(db_question)
    
    # Update submission overall score
    submission.overall_score = question_grade["ai_score"]
    submission.final_grade = calculate_grade(question_grade["ai_score"], exam.grading_rubric if exam else "standard")
    submission.ai_confidence = question_grade["ai_confidence"]
    submission.grading_status = "graded"
    submission.processed_at = datetime.now()
    
    db.commit()
    db.refresh(submission)
    db.refresh(db_question)
    
    return {
        "submission_id": submission.id,
        "overall_score": submission.overall_score,
        "final_grade": submission.final_grade,
        "ai_confidence": submission.ai_confidence,
        "status": "completed"
    }

@router.get("/results")
async def get_grading_results(
    exam_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get grading results"""
    try:
        query = db.query(Submission).filter(Submission.grading_status == "graded")
        
        if exam_id:
            query = query.filter(Submission.exam_id == exam_id)
        
        submissions = query.offset(skip).limit(limit).all()
        
        results = []
        for submission in submissions:
            try:
                questions = db.query(QuestionGrade).filter(
                    QuestionGrade.submission_id == submission.id
                ).all()
                
                exam = db.query(Exam).filter(Exam.id == submission.exam_id).first()
                
                results.append({
                    "submission_id": submission.id,
                    "student_name": submission.student_name or "Unknown",
                    "student_id": submission.student_id,
                    "exam_name": exam.exam_name if exam else "Unknown Exam",
                    "overall_score": submission.overall_score or 0.0,
                    "final_grade": submission.final_grade or "N/A",
                    "ai_confidence": submission.ai_confidence or 0.0,
                    "grading_status": submission.grading_status or "pending",
                    "uploaded_at": submission.uploaded_at.isoformat() if submission.uploaded_at else None,
                    "questions": [
                        {
                            "question_id": q.id,
                            "question_number": q.question_number,
                            "question_text": q.question_text or "",
                            "student_answer": q.student_answer or "",
                            "ai_score": q.ai_score or 0.0,
                            "final_score": q.final_score or 0.0,
                            "ai_confidence": q.ai_confidence or 0.0
                        }
                        for q in questions
                    ]
                })
            except Exception as e:
                print(f"Error processing submission {submission.id}: {str(e)}")
                continue
        
        return results
    except Exception as e:
        print(f"Error in get_grading_results: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching grading results: {str(e)}")

@router.get("/results/{submission_id}", response_model=GradingResultResponse)
async def get_submission_result(submission_id: int, db: Session = Depends(get_db)):
    """Get detailed grading result for a submission"""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    questions = db.query(QuestionGrade).filter(
        QuestionGrade.submission_id == submission_id
    ).all()
    
    return {
        "submission_id": submission.id,
        "overall_score": submission.overall_score,
        "final_grade": submission.final_grade,
        "ai_confidence": submission.ai_confidence,
        "questions": questions
    }

@router.post("/{submission_id}/override")
async def override_grade(
    submission_id: int,
    question_id: Optional[int],
    override: GradeOverrideRequest,
    db: Session = Depends(get_db)
):
    """Override a grade (overall or question-specific)"""
    submission = db.query(Submission).filter(Submission.id == submission_id).first()
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    
    if question_id:
        # Override specific question
        question = db.query(QuestionGrade).filter(QuestionGrade.id == question_id).first()
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")
        
        original_score = question.final_score or question.ai_score
        
        # Create override record
        override_record = GradeOverride(
            submission_id=submission_id,
            question_id=question_id,
            original_score=original_score,
            new_score=override.new_score,
            reason=override.reason
        )
        db.add(override_record)
        
        # Update question
        question.final_score = override.new_score
        question.is_overridden = True
        question.override_reason = override.reason
        
        # Recalculate overall score
        all_questions = db.query(QuestionGrade).filter(
            QuestionGrade.submission_id == submission_id
        ).all()
        if all_questions:
            submission.overall_score = sum(q.final_score or q.ai_score for q in all_questions) / len(all_questions)
            exam = db.query(Exam).filter(Exam.id == submission.exam_id).first()
            submission.final_grade = calculate_grade(submission.overall_score, exam.grading_rubric if exam else "standard")
    else:
        # Override overall grade
        original_score = submission.overall_score
        
        override_record = GradeOverride(
            submission_id=submission_id,
            original_score=original_score,
            new_score=override.new_score,
            reason=override.reason
        )
        db.add(override_record)
        
        submission.overall_score = override.new_score
        exam = db.query(Exam).filter(Exam.id == submission.exam_id).first()
        submission.final_grade = calculate_grade(override.new_score, exam.grading_rubric if exam else "standard")
    
    submission.grading_status = "overridden"
    db.commit()
    
    return {"message": "Grade overridden successfully", "new_score": override.new_score}

@router.get("/exams/{exam_id}/statistics", response_model=GradeStatistics)
async def get_grade_statistics(exam_id: int, db: Session = Depends(get_db)):
    """Get grade statistics for an exam"""
    submissions = db.query(Submission).filter(
        Submission.exam_id == exam_id,
        Submission.grading_status == "graded"
    ).all()
    
    if not submissions:
        return {
            "total_submissions": 0,
            "graded_submissions": 0,
            "average_score": 0.0,
            "score_distribution": {},
            "grade_distribution": {}
        }
    
    scores = [s.overall_score for s in submissions if s.overall_score]
    average_score = sum(scores) / len(scores) if scores else 0.0
    
    # Score distribution
    score_ranges = {
        "90-100": 0,
        "80-89": 0,
        "70-79": 0,
        "60-69": 0,
        "0-59": 0
    }
    
    for score in scores:
        if score >= 90:
            score_ranges["90-100"] += 1
        elif score >= 80:
            score_ranges["80-89"] += 1
        elif score >= 70:
            score_ranges["70-79"] += 1
        elif score >= 60:
            score_ranges["60-69"] += 1
        else:
            score_ranges["0-59"] += 1
    
    # Grade distribution
    grade_dist = {}
    for submission in submissions:
        grade = submission.final_grade or "N/A"
        grade_dist[grade] = grade_dist.get(grade, 0) + 1
    
    return {
        "total_submissions": len(submissions),
        "graded_submissions": len([s for s in submissions if s.grading_status == "graded"]),
        "average_score": round(average_score, 2),
        "score_distribution": score_ranges,
        "grade_distribution": grade_dist
    }

@router.get("/exams/{exam_id}/export")
async def export_results(exam_id: int, format: str = "json", db: Session = Depends(get_db)):
    """Export grading results"""
    submissions = db.query(Submission).filter(
        Submission.exam_id == exam_id,
        Submission.grading_status == "graded"
    ).all()
    
    results = []
    for submission in submissions:
        questions = db.query(QuestionGrade).filter(
            QuestionGrade.submission_id == submission.id
        ).all()
        
        results.append({
            "student_name": submission.student_name,
            "student_id": submission.student_id,
            "overall_score": submission.overall_score,
            "final_grade": submission.final_grade,
            "questions": [
                {
                    "question_number": q.question_number,
                    "score": q.final_score or q.ai_score
                }
                for q in questions
            ]
        })
    
    return {"results": results, "format": format}
