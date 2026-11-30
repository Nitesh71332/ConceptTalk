
from fastapi import APIRouter, Depends, HTTPException

from ..llm.adapter import (
    LLMProvider,
    ProviderError,
    UnsupportedTopic,
)
from ..llm.demo_provider import demo_topic_titles
from ..llm.factory import get_provider
from ..schemas import (
    ConversationRequest,
    ConversationResponse,
    HealthResponse,
    LessonResponse,
    QuestionRequest,
    QuestionResponse,
    RecommendRequest,
    RecommendResponse,
    Scorecard,
    ScoreRequest,
    TopicRequest,
)
from ..services.conversation import run_turn


router = APIRouter(prefix="/api", tags=["ConceptTalk"])


def _execute(fn):
    """Translate expected service errors into consistent HTTP responses."""
    try:
        return fn()

    except UnsupportedTopic as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except ProviderError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc


@router.get("/health", response_model=HealthResponse)
def health(
    provider: LLMProvider = Depends(get_provider),
):
    is_demo = provider.source == "demo"

    return HealthResponse(
        status="ok",
        mode=provider.source,
        provider=provider.name,
        demo_topics=demo_topic_titles(),
        message=(
            "Running in Demo mode. Preset topics and keyword-based "
            "evaluation are used; results are not AI judgements."
            if is_demo
            else f"Running with the {provider.name} AI provider."
        ),
    )


@router.post("/teach", response_model=LessonResponse)
def teach(
    req: TopicRequest,
    provider: LLMProvider = Depends(get_provider),
):
    return _execute(lambda: provider.lesson(req))


@router.post("/question", response_model=QuestionResponse)
def question(
    req: QuestionRequest,
    provider: LLMProvider = Depends(get_provider),
):
    return _execute(lambda: provider.question(req))


@router.post("/score", response_model=Scorecard)
def score(
    req: ScoreRequest,
    provider: LLMProvider = Depends(get_provider),
):
    return _execute(lambda: provider.score(req))


@router.post("/recommend", response_model=RecommendResponse)
def recommend(
    req: RecommendRequest,
    provider: LLMProvider = Depends(get_provider),
):
    return _execute(lambda: provider.recommend(req))


@router.post(
    "/conversation",
    response_model=ConversationResponse,
)
def conversation(
    req: ConversationRequest,
    provider: LLMProvider = Depends(get_provider),
):
    """Process one turn of the explanation or assessment workflow."""
    return _execute(lambda: run_turn(provider, req))
