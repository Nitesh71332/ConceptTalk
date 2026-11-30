"""Common interface implemented by Demo and Gemini providers."""

from abc import ABC, abstractmethod

from ..schemas import (
    ConversationRequest,
    ConversationResponse,
    ExplanationEvaluationRequest,
    ExplanationEvaluationResponse,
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
    """A problem with an AI provider. The session should be preserved."""


class TransientProviderError(ProviderError):
    """A temporary provider problem, such as a timeout or rate limit."""


class UnsupportedTopic(ProviderError):
    """Demo mode does not contain the requested topic."""


class LLMProvider(ABC):
    """Contract shared by all ConceptTalk providers."""

    name: str
    source: str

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

    def evaluate_explanation(
        self,
        req: ExplanationEvaluationRequest,
    ) -> ExplanationEvaluationResponse:
        """Evaluate whether the student is ready for the assessment.

        Providers should override this method. The default implementation
        fails clearly rather than silently pretending an evaluation occurred.
        """
        raise ProviderError(
            "Explanation evaluation is not implemented by this provider yet."
        )