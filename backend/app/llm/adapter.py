
"""The common interface every AI provider implements."""

from abc import ABC, abstractmethod

from ..schemas import (
    ConversationRequest,
    ConversationResponse,
    LessonResponse,
    QuestionRequest,
    QuestionResponse,
    RecommendRequest,
    RecommendResponse,
    Scorecard,
    ScoreRequest,
    TopicRequest,
)


class ProviderError(Exception):
    """A problem with the AI service. The session is kept."""


class UnsupportedTopic(ProviderError):
    """Demo mode only knows a few preset topics."""


class LLMProvider(ABC):
    """Common contract implemented by every provider."""

    name: str
    source: str  # "demo" or "ai"

    @abstractmethod
    def lesson(self, req: TopicRequest) -> LessonResponse:
        ...

    @abstractmethod
    def question(self, req: QuestionRequest) -> QuestionResponse:
        ...

    @abstractmethod
    def score(self, req: ScoreRequest) -> Scorecard:
        ...

    @abstractmethod
    def recommend(self, req: RecommendRequest) -> RecommendResponse:
        ...

    @abstractmethod
    def converse(self, req: ConversationRequest) -> ConversationResponse:
        ...
