
"""Single source of truth for ConceptTalk API models (Pydantic v2)."""

from typing import Annotated, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)


Source = Literal["demo", "ai"]
Language = Literal[
    "English",
    "Hindi",
    "Telugu",
    "Mixed",
    "Hinglish",
    "Teluglish",
]
Level = Literal["Beginner", "Intermediate", "Advanced"]
Focus = Literal["concept", "reasoning", "application", "misconception"]
Quality = Literal["Weak", "Okay", "Strong"]
UnderstandingStatus = Literal["ready", "needs_improvement"]

RequestStage = Literal["explanation", "assessment"]
ResponseStage = Literal["explanation", "assessment", "done"]

SKIPPED_MARKER = "(skipped)"

MAX_QUESTIONS = 3
MAX_EXPLANATION_ATTEMPTS = 3
MAX_EXPLANATION_CHARS = 8000
MAX_ANSWER_CHARS = 4000
MAX_HISTORY_MESSAGES = 6


ShortText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=200,
    ),
]

MediumText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=1500,
    ),
]


class RequestModel(BaseModel):
    """Base for client requests."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )


# ---------------------------------------------------------------------
# Lesson models
# ---------------------------------------------------------------------

class TopicRequest(RequestModel):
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
# Explanation evaluation models
# ---------------------------------------------------------------------

class ExplanationEvaluationRequest(RequestModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"

    explanation: str = Field(
        min_length=1,
        max_length=MAX_EXPLANATION_CHARS,
    )

    attempt_number: int = Field(
        default=1,
        ge=1,
        le=MAX_EXPLANATION_ATTEMPTS,
    )

    previous_feedback: list[MediumText] = Field(
        default_factory=list,
        max_length=MAX_EXPLANATION_ATTEMPTS - 1,
    )


class Misconception(BaseModel):
    wrong: str = Field(min_length=1, max_length=500)
    correction: str = Field(min_length=1, max_length=500)


class ExplanationEvaluationResponse(BaseModel):
    topic: str
    status: UnderstandingStatus
    understanding_level: Quality

    covered_concepts: list[ShortText] = Field(
        default_factory=list,
        max_length=10,
    )

    missing_concepts: list[ShortText] = Field(
        default_factory=list,
        max_length=10,
    )

    misconceptions: list[Misconception] = Field(
        default_factory=list,
        max_length=5,
    )

    feedback: str = Field(
        min_length=1,
        max_length=1500,
    )

    correction: str = Field(
        default="",
        max_length=2000,
    )

    example: str = Field(
        default="",
        max_length=1000,
    )

    next_step: str = Field(
        min_length=1,
        max_length=500,
    )

    attempt_number: int = Field(
        ge=1,
        le=MAX_EXPLANATION_ATTEMPTS,
    )

    attempts_remaining: int = Field(
        ge=0,
        le=MAX_EXPLANATION_ATTEMPTS,
    )

    source: Source


# ---------------------------------------------------------------------
# Question and scoring models
# ---------------------------------------------------------------------

class QAItem(RequestModel):
    question: str = Field(
        min_length=1,
        max_length=600,
    )

    answer: str = Field(
        default="",
        max_length=MAX_ANSWER_CHARS,
    )

    skipped: bool = False


class QuestionRequest(RequestModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"

    explanation: str = Field(
        max_length=MAX_EXPLANATION_CHARS,
    )

    history: list[QAItem] = Field(
        default_factory=list,
        max_length=MAX_QUESTIONS,
    )

    index: int = Field(
        ge=0,
        le=MAX_QUESTIONS - 1,
    )


class QuestionResponse(BaseModel):
    index: int
    question: str
    hint: str
    focus: Focus
    source: Source


class ScoreRequest(RequestModel):
    topic: str = Field(min_length=2, max_length=120)
    language: Language = "English"

    explanation: str = Field(
        max_length=MAX_EXPLANATION_CHARS,
    )

    qa: list[QAItem] = Field(
        default_factory=list,
        max_length=MAX_QUESTIONS,
    )


class CategoryScores(BaseModel):
    correctness: int = Field(ge=0, le=40)
    completeness: int = Field(ge=0, le=30)
    reasoning: int = Field(ge=0, le=20)
    application: int = Field(ge=0, le=10)


class Scorecard(BaseModel):
    topic: str
    score: int = Field(ge=0, le=100)

    category_scores: CategoryScores

    covered_concepts: list[str]
    missing_concepts: list[str]
    misconceptions: list[Misconception]
    lost_points_reasons: list[str]

    reasoning_quality: Quality

    recommendations: list[str] = Field(
        min_length=1,
        max_length=4,
    )

    source: Source


# ---------------------------------------------------------------------
# Recommendation models
# ---------------------------------------------------------------------

class RecommendRequest(RequestModel):
    topic: str = Field(min_length=2, max_length=120)
    language: Language = "English"

    missing_concepts: list[ShortText] = Field(
        default_factory=list,
        max_length=20,
    )

    misconceptions: list[Misconception] = Field(
        default_factory=list,
        max_length=10,
    )


class RecommendResponse(BaseModel):
    topic: str

    recommendations: list[str] = Field(
        min_length=1,
        max_length=4,
    )

    source: Source


# ---------------------------------------------------------------------
# Conversational tutor models
# ---------------------------------------------------------------------

class LenientRequest(BaseModel):
    """Conversation requests ignore unknown fields instead of failing."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="ignore",
    )


ROLE_ALIASES = {
    "student": "student", "user": "student", "human": "student", "learner": "student",
    "tutor": "tutor", "assistant": "tutor", "ai": "tutor", "bot": "tutor",
    "model": "tutor", "classmate": "tutor",
}


class ConversationMessage(LenientRequest):
    role: Literal["student", "tutor"]

    content: str = Field(
        default="",
        max_length=MAX_EXPLANATION_CHARS,
    )

    @model_validator(mode="before")
    @classmethod
    def normalise(cls, data):
        if isinstance(data, dict):
            data = dict(data)
            role = str(data.get("role", "")).strip().lower()
            data["role"] = ROLE_ALIASES.get(role, role)
            if "content" not in data:
                data["content"] = data.get("text") or data.get("message") or ""
            data["content"] = str(data["content"] or "")[:MAX_EXPLANATION_CHARS]
        return data


class ConversationRequest(LenientRequest):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"

    stage: RequestStage = "explanation"

    explanation_attempt: int = Field(default=1, ge=1, le=50)

    previous_feedback: list[str] = Field(default_factory=list)

    explanation: str = Field(default="", max_length=MAX_EXPLANATION_CHARS)

    focus_concepts: list[ShortText] = Field(default_factory=list, max_length=10)

    history: list[ConversationMessage] = Field(default_factory=list, max_length=60)

    message: str = Field(default="", max_length=MAX_EXPLANATION_CHARS)

    # True when the student presses "Finish": score what has been answered.
    is_final: bool = False

    @model_validator(mode="before")
    @classmethod
    def normalise(cls, data):
        if isinstance(data, dict):
            data = dict(data)
            stage = str(data.get("stage") or "explanation").lower()
            data["stage"] = "assessment" if stage in ("assessment", "questions", "done") else "explanation"
            attempt = data.get("explanation_attempt") or 1
            try:
                data["explanation_attempt"] = max(1, min(50, int(attempt)))
            except (TypeError, ValueError):
                data["explanation_attempt"] = 1
            data["history"] = [
                m for m in (data.get("history") or [])
                if isinstance(m, dict) and str(m.get("content") or m.get("text") or "").strip()
            ][-60:]
            data["previous_feedback"] = [
                str(f)[:1500] for f in (data.get("previous_feedback") or []) if str(f).strip()
            ][-10:]
            data["focus_concepts"] = [
                str(c)[:200] for c in (data.get("focus_concepts") or []) if str(c).strip()
            ][:10]
            data["message"] = str(data.get("message") or "")[:MAX_EXPLANATION_CHARS]
        return data

class ConversationResponse(BaseModel):
    reply: str = Field(
        min_length=1,
        max_length=4000,
    )

    turn_count: int = Field(
        ge=1,
        le=21,
    )

    should_continue: bool

    stage: ResponseStage = "assessment"

    explanation_attempt: int = Field(
        default=1,
        ge=1,
        le=MAX_EXPLANATION_ATTEMPTS,
    )

    evaluation: ExplanationEvaluationResponse | None = None

    explanation: str = Field(
        default="",
        max_length=MAX_EXPLANATION_CHARS,
    )

    learning_observations: list[str] = Field(
        default_factory=list,
        max_length=5,
    )

    concepts_to_explore: list[str] = Field(
        default_factory=list,
        max_length=10,
    )

    covered_concepts: list[str] = Field(
        default_factory=list,
        max_length=10,
    )

    question_number: int = Field(
        default=0,
        ge=0,
        le=MAX_QUESTIONS,
    )

    max_questions: int = MAX_QUESTIONS

    done: bool = False
    hint: str = ""

    scorecard: Scorecard | None = None

    source: Source


# ---------------------------------------------------------------------
# Health model
# ---------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str
    mode: Source
    provider: str
    demo_topics: list[str]
    message: str
