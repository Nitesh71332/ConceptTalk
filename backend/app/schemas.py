
"""Single source of truth for every request/response shape (Pydantic v2)."""

from typing import Literal

from pydantic import BaseModel, Field


Source = Literal["demo", "ai"]
Language = Literal["English", "Hindi", "Telugu", "Mixed"]
Level = Literal["Beginner", "Intermediate", "Advanced"]
Focus = Literal["concept", "reasoning", "application", "misconception"]
Quality = Literal["Weak", "Okay", "Strong"]


# ---------------------------------------------------------------------
# Existing lesson and teaching models
# ---------------------------------------------------------------------

class TopicRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"


class LessonResponse(BaseModel):
    topic: str
    bullets: list[str] = Field(min_length=1, max_length=5)
    example: str
    summary: str
    source: Source


# ---------------------------------------------------------------------
# Existing question and evaluation models
# ---------------------------------------------------------------------

class QAItem(BaseModel):
    question: str = Field(max_length=600)
    answer: str = Field(default="", max_length=4000)
    skipped: bool = False


class QuestionRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"
    explanation: str = Field(max_length=8000)
    history: list[QAItem] = Field(default_factory=list, max_length=3)
    index: int = Field(ge=0, le=2)


class QuestionResponse(BaseModel):
    index: int
    question: str
    hint: str
    focus: Focus
    source: Source


class ScoreRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=120)
    language: Language = "English"
    explanation: str = Field(max_length=8000)
    qa: list[QAItem] = Field(default_factory=list, max_length=3)


class CategoryScores(BaseModel):
    correctness: int = Field(ge=0, le=40)
    completeness: int = Field(ge=0, le=30)
    reasoning: int = Field(ge=0, le=20)
    application: int = Field(ge=0, le=10)


class Misconception(BaseModel):
    wrong: str
    correction: str


class Scorecard(BaseModel):
    topic: str
    score: int = Field(ge=0, le=100)
    category_scores: CategoryScores
    covered_concepts: list[str]
    missing_concepts: list[str]
    misconceptions: list[Misconception]
    lost_points_reasons: list[str]
    reasoning_quality: Quality
    recommendations: list[str] = Field(min_length=1, max_length=4)
    source: Source


class RecommendRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=120)
    language: Language = "English"
    missing_concepts: list[str] = Field(default_factory=list, max_length=20)
    misconceptions: list[Misconception] = Field(default_factory=list, max_length=10)


class RecommendResponse(BaseModel):
    topic: str
    recommendations: list[str] = Field(min_length=1, max_length=4)
    source: Source


# ---------------------------------------------------------------------
# New conversational AI tutor models
# ---------------------------------------------------------------------

class ConversationMessage(BaseModel):
    role: Literal["student", "tutor"]
    content: str = Field(min_length=1, max_length=4000)


class ConversationRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"
    history: list[ConversationMessage] = Field(
        default_factory=list,
        max_length=20,
    )
    message: str = Field(min_length=1, max_length=4000)
    is_final: bool = False


class ConversationResponse(BaseModel):
    reply: str = Field(min_length=1, max_length=4000)
    turn_count: int = Field(ge=1, le=21)
    should_continue: bool
    learning_observations: list[str] = Field(
        default_factory=list,
        max_length=5,
    )
    concepts_to_explore: list[str] = Field(
        default_factory=list,
        max_length=10,
    )
    source: Source


# ---------------------------------------------------------------------
# Existing health model
# ---------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str
    mode: Source
    provider: str
    demo_topics: list[str]
    message: str
