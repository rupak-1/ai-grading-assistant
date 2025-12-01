from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime

# Exam Schemas
class ExamCreate(BaseModel):
    exam_name: str
    course_name: Optional[str] = None
    instructor: Optional[str] = None
    due_date: Optional[datetime] = None
    grading_rubric: str = "standard"
    answer_key: Optional[str] = None

class ExamResponse(BaseModel):
    id: int
    exam_name: str
    course_name: Optional[str]
    instructor: Optional[str]
    due_date: Optional[datetime]
    grading_rubric: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Submission Schemas
class SubmissionCreate(BaseModel):
    exam_id: int
    student_name: str
    student_id: Optional[str] = None

class SubmissionResponse(BaseModel):
    id: int
    exam_id: int
    student_name: str
    student_id: Optional[str]
    file_path: Optional[str]
    ocr_status: str
    grading_status: str
    overall_score: Optional[float]
    final_grade: Optional[str]
    uploaded_at: datetime
    
    class Config:
        from_attributes = True

# Grading Schemas
class QuestionGradeResponse(BaseModel):
    id: int
    question_number: int
    question_text: Optional[str]
    student_answer: Optional[str]
    ai_score: Optional[float]
    ai_confidence: Optional[float]
    final_score: Optional[float]
    is_overridden: bool
    
    class Config:
        from_attributes = True

class GradeOverrideRequest(BaseModel):
    new_score: float = Field(..., ge=0, le=100)
    reason: Optional[str] = None

class GradingResultResponse(BaseModel):
    submission_id: int
    overall_score: float
    final_grade: str
    ai_confidence: float
    questions: List[QuestionGradeResponse]
    
    class Config:
        from_attributes = True

# Plagiarism Schemas
class PlagiarismCaseResponse(BaseModel):
    id: int
    submission1_id: int
    submission2_id: int
    similarity_score: float
    risk_level: Optional[str]
    ai_confidence: Optional[float]
    status: str
    matched_sections: Optional[Dict]
    detected_at: datetime
    
    class Config:
        from_attributes = True

class PlagiarismStatusUpdate(BaseModel):
    status: str = Field(..., description="Status: pending, confirmed, or dismissed")

# Statistics Schemas
class GradeStatistics(BaseModel):
    total_submissions: int
    graded_submissions: int
    average_score: float
    score_distribution: Dict[str, int]
    grade_distribution: Dict[str, int]

class PlagiarismStatistics(BaseModel):
    total_cases: int
    confirmed_cases: int
    pending_cases: int
    average_similarity: float
