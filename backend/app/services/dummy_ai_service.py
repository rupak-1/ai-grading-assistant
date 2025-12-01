"""
Dummy AI Service for simulating OCR, grading, and plagiarism detection.
This will be replaced with actual AI models in production.
"""
import random
import time
from typing import List, Dict, Tuple
from datetime import datetime

class DummyOCRService:
    """Simulates OCR text extraction from images"""
    
    @staticmethod
    def extract_text(image_data: bytes, filename: str = None) -> Dict:
        """
        Simulate OCR text extraction
        Returns dummy extracted text with confidence score
        """
        # Simulate processing time
        time.sleep(0.5)
        
        # Generate dummy text based on filename or random
        dummy_texts = [
            "Differentiate the function f(x) = x³ + 2x² - 5x + 1. The derivative is f'(x) = 3x² + 4x - 5.",
            "Find the integral of ∫(3x² + 4x) dx. The solution is x³ + 2x² + C.",
            "Solve the limit: lim(x→2) (x²-4)/(x-2). Using L'Hôpital's rule, the answer is 4.",
            "Explain Newton's Second Law of Motion. F = ma, where F is force, m is mass, and a is acceleration.",
            "Calculate the acceleration of an object with mass 5kg and force 25N. Using F=ma, a = F/m = 25/5 = 5 m/s².",
            "Implement a binary search tree insertion algorithm. The algorithm maintains the BST property...",
            "Explain time complexity of merge sort and provide example. Merge sort has O(n log n) time complexity...",
        ]
        
        text = random.choice(dummy_texts)
        confidence = random.uniform(0.75, 0.98)
        
        return {
            "text": text,
            "confidence": confidence,
            "language": "en",
            "pages": 1
        }

class DummyGradingService:
    """Simulates AI-powered grading"""
    
    @staticmethod
    def grade_submission(
        student_answer: str,
        answer_key: str = None,
        rubric: str = "standard"
    ) -> Dict:
        """
        Simulate AI grading
        Returns dummy scores and confidence
        """
        # Simulate processing time
        time.sleep(0.3)
        
        # Generate realistic scores (slightly random but reasonable)
        base_score = random.uniform(60, 95)
        confidence = random.uniform(0.70, 0.95)
        
        # Adjust score based on answer length (longer answers might score better)
        if len(student_answer) > 100:
            base_score += random.uniform(0, 10)
        elif len(student_answer) < 50:
            base_score -= random.uniform(0, 15)
        
        base_score = max(0, min(100, base_score))
        
        return {
            "score": round(base_score, 1),
            "confidence": round(confidence, 2),
            "feedback": "The answer demonstrates good understanding of the concept.",
            "strengths": ["Clear explanation", "Correct formula usage"],
            "weaknesses": ["Could use more detail", "Minor calculation error"]
        }
    
    @staticmethod
    def grade_question(
        question_number: int,
        question_text: str,
        student_answer: str,
        answer_key: str = None
    ) -> Dict:
        """Grade a single question"""
        result = DummyGradingService.grade_submission(student_answer, answer_key)
        
        return {
            "question_number": question_number,
            "question_text": question_text,
            "student_answer": student_answer,
            "ai_score": result["score"],
            "ai_confidence": result["confidence"],
            "feedback": result["feedback"]
        }

class DummyPlagiarismService:
    """Simulates plagiarism detection using similarity analysis"""
    
    @staticmethod
    def calculate_similarity(text1: str, text2: str) -> float:
        """
        Simulate similarity calculation between two texts
        Returns similarity score between 0.0 and 1.0
        """
        # Simulate processing time
        time.sleep(0.2)
        
        # Simple word overlap calculation (dummy implementation)
        words1 = set(text1.lower().split())
        words2 = set(text2.lower().split())
        
        if not words1 or not words2:
            return random.uniform(0.1, 0.3)
        
        intersection = words1.intersection(words2)
        union = words1.union(words2)
        
        # Jaccard similarity with some randomness
        jaccard = len(intersection) / len(union) if union else 0
        similarity = jaccard + random.uniform(-0.1, 0.2)
        
        return max(0.0, min(1.0, similarity))
    
    @staticmethod
    def detect_plagiarism(
        submission1_text: str,
        submission2_text: str,
        submission1_id: int,
        submission2_id: int
    ) -> Dict:
        """
        Detect plagiarism between two submissions
        Returns detailed plagiarism analysis
        """
        similarity = DummyPlagiarismService.calculate_similarity(
            submission1_text, submission2_text
        )
        
        # Determine risk level
        if similarity >= 0.8:
            risk_level = "High"
        elif similarity >= 0.5:
            risk_level = "Medium"
        else:
            risk_level = "Low"
        
        # Generate matched sections
        matched_sections = []
        if similarity > 0.4:
            num_sections = random.randint(1, 3)
            for i in range(num_sections):
                matched_sections.append({
                    "section": f"Question {i + 1}",
                    "similarity": round(similarity - random.uniform(0, 0.2), 2),
                    "line_start": random.randint(1, 20),
                    "line_end": random.randint(21, 40)
                })
        
        confidence = random.uniform(0.65, 0.95)
        
        return {
            "submission1_id": submission1_id,
            "submission2_id": submission2_id,
            "similarity_score": round(similarity, 3),
            "risk_level": risk_level,
            "ai_confidence": round(confidence, 2),
            "matched_sections": matched_sections,
            "detected_at": datetime.now().isoformat()
        }
    
    @staticmethod
    def batch_compare_submissions(submissions: List[Dict]) -> List[Dict]:
        """
        Compare multiple submissions for plagiarism
        Returns list of plagiarism cases
        """
        cases = []
        n = len(submissions)
        
        # Compare each pair
        for i in range(n):
            for j in range(i + 1, n):
                sub1 = submissions[i]
                sub2 = submissions[j]
                
                result = DummyPlagiarismService.detect_plagiarism(
                    sub1["text"],
                    sub2["text"],
                    sub1["id"],
                    sub2["id"]
                )
                
                # Only include significant matches
                if result["similarity_score"] > 0.3:
                    cases.append(result)
        
        return cases

class DummyEmbeddingService:
    """Simulates text embedding generation for semantic similarity"""
    
    @staticmethod
    def generate_embedding(text: str) -> List[float]:
        """
        Generate dummy embedding vector
        In production, this would use sentence-transformers
        """
        # Return a dummy 384-dimensional vector (common embedding size)
        return [random.uniform(-1, 1) for _ in range(384)]
    
    @staticmethod
    def cosine_similarity(embedding1: List[float], embedding2: List[float]) -> float:
        """Calculate cosine similarity between embeddings"""
        # Dummy implementation
        return random.uniform(0.0, 1.0)
