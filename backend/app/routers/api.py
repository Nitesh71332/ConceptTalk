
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


router = APIRouter(prefix="/api")


def _guard(fn):
    try:
        return fn()
    except UnsupportedTopic as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc
    except ProviderError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc


@router.get("/health", response_model=HealthResponse)
def health(p: LLMProvider = Depends(get_provider)):
    demo = p.source == "demo"

    return HealthResponse(
        status="ok",
        mode=p.source,
        provider=p.name,
        demo_topics=demo_topic_titles(),
        message=(
            "AI key not set - running in labelled Demo mode "
            "(preset topics, keyword scoring)."
            if demo
            else f"AI mode ({p.name})."
        ),
    )


@router.post("/teach", response_model=LessonResponse)
def teach(
    req: TopicRequest,
    p: LLMProvider = Depends(get_provider),
):
    return _guard(lambda: p.lesson(req))


@router.post("/question", response_model=QuestionResponse)
def question(
    req: QuestionRequest,
    p: LLMProvider = Depends(get_provider),
):
    return _guard(lambda: p.question(req))


@router.post("/score", response_model=Scorecard)
def score(
    req: ScoreRequest,
    p: LLMProvider = Depends(get_provider),
):
    return _guard(lambda: p.score(req))


@router.post("/recommend", response_model=RecommendResponse)
def recommend(
    req: RecommendRequest,
    p: LLMProvider = Depends(get_provider),
):
    return _guard(lambda: p.recommend(req))


@router.post(
    "/conversation",
    response_model=ConversationResponse,
)
def conversation(
    req: ConversationRequest,
    p: LLMProvider = Depends(get_provider),
):
    return _guard(lambda: p.converse(req))
