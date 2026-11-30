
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

class ConversationMessage(RequestModel):
    role: Literal["student", "tutor"]

    content: str = Field(
        min_length=1,
        max_length=MAX_EXPLANATION_CHARS,
    )

    @model_validator(mode="after")
    def validate_message_length(self):
        if self.role == "tutor" and len(self.content) > 600:
            raise ValueError(
                "Tutor questions cannot exceed 600 characters."
            )

        if self.role == "student" and self.content != SKIPPED_MARKER:
            if len(self.content) > MAX_ANSWER_CHARS:
                raise ValueError(
                    "Assessment answers cannot exceed 4000 characters."
                )

        return self


class ConversationRequest(RequestModel):
    topic: str = Field(min_length=2, max_length=120)
    level: Level = "Beginner"
    language: Language = "English"

    stage: RequestStage = "explanation"

    explanation_attempt: int = Field(
        default=1,
        ge=1,
        le=MAX_EXPLANATION_ATTEMPTS,
    )

    previous_feedback: list[MediumText] = Field(
        default_factory=list,
        max_length=MAX_EXPLANATION_ATTEMPTS - 1,
    )

    explanation: str = Field(
        default="",
        max_length=MAX_EXPLANATION_CHARS,
    )

    focus_concepts: list[ShortText] = Field(
        default_factory=list,
        max_length=10,
    )

    history: list[ConversationMessage] = Field(
        default_factory=list,
        max_length=MAX_HISTORY_MESSAGES,
    )

    message: str = Field(
        min_length=1,
        max_length=MAX_EXPLANATION_CHARS,
    )

    # Compatibility field. It cannot bypass server-side completion.
    is_final: bool = False

    @model_validator(mode="after")
    def validate_conversation(self):
        if self.stage == "explanation":
            if self.history:
                raise ValueError(
                    "History must be empty during the explanation stage."
                )

            if self.is_final:
                raise ValueError(
                    "You cannot finish a session during the explanation stage."
                )

            if len(self.message) > MAX_EXPLANATION_CHARS:
                raise ValueError("Explanation is too long.")

            return self

        # Assessment history must alternate:
        # student explanation -> tutor question -> student answer -> tutor question.
        if not self.history:
            raise ValueError(
                "Assessment history is required. Start with the explanation "
                "and include the current tutor question."
            )

        if len(self.history) % 2 != 0:
            raise ValueError(
                "Assessment history must contain complete student/tutor pairs."
            )

        for index, item in enumerate(self.history):
            expected_role = "student" if index % 2 == 0 else "tutor"

            if item.role != expected_role:
                raise ValueError(
                    "Assessment history must alternate student and tutor roles."
                )

        if self.history[0].role != "student":
            raise ValueError(
                "Assessment history must start with the explanation."
            )

        if self.history[-1].role != "tutor":
            raise ValueError(
                "Assessment history must end with the tutor question being answered."
            )

        tutor_count = sum(
            1
            for item in self.history
            if item.role == "tutor"
        )

        if tutor_count > MAX_QUESTIONS:
            raise ValueError(
                "The assessment cannot contain more than three questions."
            )

        # Crucial: is_final never bypasses the answer-size limit.
        if len(self.message) > MAX_ANSWER_CHARS:
            raise ValueError(
                "Assessment answers cannot exceed 4000 characters."
            )

        # Support clients that do not send explanation separately.
        if not self.explanation:
            self.explanation = self.history[0].content

        return self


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
