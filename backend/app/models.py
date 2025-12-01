from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Exam(Base):
    __tablename__ = "exams"
    
    id = Column(Integer, primary_key=True, index=True)
    exam_name = Column(String(255), nullable=False)
    course_name = Column(String(255))
    instructor = Column(String(255))
    due_date = Column(DateTime)
    grading_rubric = Column(String(50), default="standard")  # standard, percentage, passfail
    answer_key = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    submissions = relationship("Submission", back_populates="exam", cascade="all, delete-orphan")

class Submission(Base):
    __tablename__ = "submissions"
    
    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("exams.id"), nullable=False)
    student_name = Column(String(255), nullable=False)
    student_id = Column(String(100))
    file_path = Column(String(500))
    file_type = Column(String(50))
    original_filename = Column(String(255))
    
    # OCR Results
    ocr_text = Column(Text)
    ocr_confidence = Column(Float)
    ocr_status = Column(String(50), default="pending")  # pending, processing, completed, failed
    
    # Grading Results
    overall_score = Column(Float)
    final_grade = Column(String(10))
    grading_status = Column(String(50), default="pending")  # pending, graded, overridden, needs_review
    ai_confidence = Column(Float)
    
    # Metadata
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True))
    
    # Relationships
    exam = relationship("Exam", back_populates="submissions")
    questions = relationship("QuestionGrade", back_populates="submission", cascade="all, delete-orphan")
    plagiarism_cases = relationship("PlagiarismCase", foreign_keys="PlagiarismCase.submission1_id", back_populates="submission1")
    plagiarism_cases2 = relationship("PlagiarismCase", foreign_keys="PlagiarismCase.submission2_id", back_populates="submission2")

class QuestionGrade(Base):
    __tablename__ = "question_grades"
    
    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    question_number = Column(Integer, nullable=False)
    question_text = Column(Text)
    student_answer = Column(Text)
    ai_score = Column(Float)
    ai_confidence = Column(Float)
    final_score = Column(Float)  # Can be overridden by instructor
    is_overridden = Column(Boolean, default=False)
    override_reason = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    submission = relationship("Submission", back_populates="questions")

class PlagiarismCase(Base):
    __tablename__ = "plagiarism_cases"
    
    id = Column(Integer, primary_key=True, index=True)
    submission1_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    submission2_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    similarity_score = Column(Float, nullable=False)  # 0.0 to 1.0
    risk_level = Column(String(50))  # Low, Medium, High
    ai_confidence = Column(Float)
    status = Column(String(50), default="pending")  # pending, confirmed, dismissed
    matched_sections = Column(JSON)  # Store matched sections as JSON
    detected_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True))
    reviewed_by = Column(String(255))
    
    # Relationships
    submission1 = relationship("Submission", foreign_keys=[submission1_id], back_populates="plagiarism_cases")
    submission2 = relationship("Submission", foreign_keys=[submission2_id], back_populates="plagiarism_cases2")

class GradeOverride(Base):
    __tablename__ = "grade_overrides"
    
    id = Column(Integer, primary_key=True, index=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("question_grades.id"), nullable=True)  # Null for overall grade
    original_score = Column(Float, nullable=False)
    new_score = Column(Float, nullable=False)
    reason = Column(Text)
    overridden_by = Column(String(255))
    overridden_at = Column(DateTime(timezone=True), server_default=func.now())
