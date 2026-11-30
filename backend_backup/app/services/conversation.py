
"""Conversation orchestration for ConceptTalk.

The MVP carries conversation history in each client request.
The service validates the request shape and controls the response
flow, but does not use persistent server-side session storage.
"""

from ..llm.adapter import LLMProvider
from ..schemas import (
    MAX_ANSWER_CHARS,
    MAX_EXPLANATION_ATTEMPTS,
    MAX_EXPLANATION_CHARS,
    MAX_QUESTIONS,
    SKIPPED_MARKER,
    ConversationRequest,
    ConversationResponse,
    ExplanationEvaluationRequest,
    ExplanationEvaluationResponse,
    QAItem,
    ScoreRequest,
)


def _history_value(item, field: str):
    """Read a history field from a Pydantic model or dictionary."""
    if isinstance(item, dict):
        return item.get(field)

    return getattr(item, field, None)


def questions_asked(req: ConversationRequest) -> int:
    """Count tutor questions already present in assessment history."""
    return sum(
        1
        for item in req.history
        if _history_value(item, "role") == "tutor"
    )


def is_skipped(text: str) -> bool:
    """Check whether the student explicitly skipped an answer."""
    return text.strip().lower() == SKIPPED_MARKER


def build_evaluation_request(
    req: ConversationRequest,
) -> ExplanationEvaluationRequest:
    """Build the explanation-evaluation request."""
    return ExplanationEvaluationRequest(
        topic=req.topic,
        level=req.level,
        language=req.language,
        explanation=req.message,
        attempt_number=req.explanation_attempt,
        previous_feedback=req.previous_feedback,
    )


def build_score_request(
    req: ConversationRequest,
) -> ScoreRequest:
    """Convert completed assessment history into scoring input."""
    students = [
        _history_value(item, "content") or ""
        for item in req.history
        if _history_value(item, "role") == "student"
    ]

    tutors = [
        _history_value(item, "content") or ""
        for item in req.history
        if _history_value(item, "role") == "tutor"
    ]

    if len(tutors) != MAX_QUESTIONS:
        raise ValueError(
            "All three assessment questions must be completed before scoring."
        )

    # The current message is the answer to the third question.
    students.append(req.message)

    explanation = req.explanation or (
        students[0] if students else ""
    )

    qa = []

    for index, question in enumerate(tutors):
        answer = (
            students[index + 1]
            if index + 1 < len(students)
            else ""
        )

        skipped = not answer.strip() or is_skipped(answer)

        qa.append(
            QAItem(
                question=question[:600],
                answer="" if skipped else answer[:MAX_ANSWER_CHARS],
                skipped=skipped,
            )
        )

    if len(qa) != MAX_QUESTIONS:
        raise ValueError(
            "Exactly three assessment questions are required."
        )

    return ScoreRequest(
        topic=req.topic,
        language=req.language,
        explanation=explanation[:MAX_EXPLANATION_CHARS],
        qa=qa,
    )


def _evaluation_observations(
    evaluation: ExplanationEvaluationResponse,
) -> list[str]:
    """Create concise learning observations from the evaluation."""
    notes = []

    if evaluation.covered_concepts:
        notes.append(
            "Explained well: "
            + ", ".join(evaluation.covered_concepts[:3])
            + "."
        )

    if evaluation.missing_concepts:
        notes.append(
            "Still to work on: "
            + ", ".join(evaluation.missing_concepts[:3])
            + "."
        )

    if evaluation.misconceptions:
        notes.append(
            "Concept to correct: "
            + evaluation.misconceptions[0].wrong
            + "."
        )

    return notes[:5] or [evaluation.feedback]


def _score_observations(card) -> list[str]:
    """Create learning observations from the final scorecard."""
    notes = []

    if card.covered_concepts:
        notes.append(
            "Explained well: "
            + ", ".join(card.covered_concepts[:3])
            + "."
        )

    if card.missing_concepts:
        notes.append(
            "Still to revise: "
            + ", ".join(card.missing_concepts[:3])
            + "."
        )

    if card.misconceptions:
        notes.append(
            "Concept to correct: "
            + card.misconceptions[0].wrong
            + "."
        )

    if card.source == "demo":
        notes.append(
            "Demo mode uses keyword matching, not an AI judgement."
        )

    return notes[:5] or ["Your evaluation is ready."]


def _finish(
    provider: LLMProvider,
    req: ConversationRequest,
) -> ConversationResponse:
    """Generate the final scorecard after all three answers."""
    if questions_asked(req) != MAX_QUESTIONS:
        raise ValueError(
            "The scorecard is available only after all three questions."
        )

    score_request = build_score_request(req)
    card = provider.score(score_request)

    return ConversationResponse(
        reply=(
            f"Your evaluation for {card.topic} is ready: "
            f"{card.score} out of 100."
        ),
        turn_count=MAX_QUESTIONS + 1,
        should_continue=False,
        stage="done",
        explanation_attempt=req.explanation_attempt,
        explanation=req.explanation,
        question_number=0,
        done=True,
        learning_observations=_score_observations(card),
        covered_concepts=card.covered_concepts[:10],
        concepts_to_explore=card.missing_concepts[:10],
        scorecard=card,
        source=card.source,
    )


def _start_assessment(
    provider: LLMProvider,
    req: ConversationRequest,
    evaluation: ExplanationEvaluationResponse,
) -> ConversationResponse:
    """Ask the first assessment question after explanation evaluation."""
    assessment_req = req.model_copy(
        update={
            "stage": "assessment",
            "explanation": req.message,
            "focus_concepts": evaluation.missing_concepts,
            "history": [
                {
                    "role": "student",
                    "content": req.message,
                }
            ],
            "message": "Please ask the first assessment question.",
            "is_final": False,
        }
    )

    reply = provider.converse(assessment_req)

    return ConversationResponse(
        reply=reply.reply,
        turn_count=1,
        should_continue=True,
        stage="assessment",
        explanation_attempt=req.explanation_attempt,
        explanation=req.message,
        learning_observations=_evaluation_observations(evaluation),
        covered_concepts=evaluation.covered_concepts[:10],
        concepts_to_explore=evaluation.missing_concepts[:10],
        question_number=1,
        max_questions=MAX_QUESTIONS,
        hint=reply.hint,
        done=False,
        scorecard=None,
        source=reply.source,
    )


def _evaluate_explanation(
    provider: LLMProvider,
    req: ConversationRequest,
) -> ConversationResponse:
    """Evaluate the explanation and decide whether to retry or assess."""
    evaluation_request = build_evaluation_request(req)

    evaluation = provider.evaluate_explanation(
        evaluation_request
    )

    attempts_remaining = max(
        0,
        MAX_EXPLANATION_ATTEMPTS - req.explanation_attempt,
    )

    evaluation = evaluation.model_copy(
        update={
            "attempt_number": req.explanation_attempt,
            "attempts_remaining": attempts_remaining,
        }
    )

    needs_improvement = (
        evaluation.status == "needs_improvement"
    )

    can_retry = (
        req.explanation_attempt < MAX_EXPLANATION_ATTEMPTS
    )

    if needs_improvement and can_retry:
        return ConversationResponse(
            reply=evaluation.feedback,
            turn_count=req.explanation_attempt,
            should_continue=True,
            stage="explanation",
            explanation_attempt=req.explanation_attempt,
            evaluation=evaluation,
            explanation=req.message,
            learning_observations=_evaluation_observations(
                evaluation
            ),
            covered_concepts=evaluation.covered_concepts[:10],
            concepts_to_explore=evaluation.missing_concepts[:10],
            question_number=0,
            done=False,
            scorecard=None,
            source=evaluation.source,
        )

    # Proceed to assessment when ready or after the third attempt.
    return _start_assessment(
        provider,
        req,
        evaluation,
    )


def _run_assessment(
    provider: LLMProvider,
    req: ConversationRequest,
) -> ConversationResponse:
    """Ask the next question or finish after question three."""
    asked = questions_asked(req)

    if asked == MAX_QUESTIONS:
        return _finish(provider, req)

    if asked > MAX_QUESTIONS:
        raise ValueError(
            "Invalid assessment history: too many questions."
        )

    tutor_request = req.model_copy(
        update={"is_final": False}
    )

    reply = provider.converse(tutor_request)

    return ConversationResponse(
        reply=reply.reply,
        turn_count=asked + 1,
        should_continue=True,
        stage="assessment",
        explanation_attempt=req.explanation_attempt,
        explanation=req.explanation,
        learning_observations=reply.learning_observations[:5],
        covered_concepts=reply.covered_concepts[:10],
        concepts_to_explore=reply.concepts_to_explore[:10],
        question_number=asked + 1,
        max_questions=MAX_QUESTIONS,
        hint=reply.hint,
        done=False,
        scorecard=None,
        source=reply.source,
    )


def run_turn(
    provider: LLMProvider,
    req: ConversationRequest,
) -> ConversationResponse:
    """Run one turn with server-controlled completion."""
    # The client cannot force the session to finish.
    if req.is_final:
        raise ValueError(
            "The server controls session completion. "
            "Answer all three assessment questions."
        )

    if req.stage == "explanation":
        if len(req.message) > MAX_EXPLANATION_CHARS:
            raise ValueError(
                "Explanation is too long."
            )

        return _evaluate_explanation(
            provider,
            req,
        )

    if req.stage == "assessment":
        if len(req.message) > MAX_ANSWER_CHARS:
            raise ValueError(
                f"Assessment answers cannot exceed "
                f"{MAX_ANSWER_CHARS} characters."
            )

        return _run_assessment(
            provider,
            req,
        )

    raise ValueError("Unsupported conversation stage.")
