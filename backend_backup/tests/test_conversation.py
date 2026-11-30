
import pytest

from app.schemas import (
    ConversationRequest,
    ConversationResponse,
    ExplanationEvaluationResponse,
    Scorecard,
)
from app.services.conversation import run_turn


class FakeProvider:
    source = "demo"
    name = "fake"

    def __init__(self):
        self.evaluation_calls = 0
        self.conversation_calls = 0
        self.score_calls = 0

    def evaluate_explanation(self, req):
        self.evaluation_calls += 1

        return ExplanationEvaluationResponse(
            topic=req.topic,
            status="ready",
            understanding_level="Strong",
            covered_concepts=["definition"],
            missing_concepts=[],
            misconceptions=[],
            feedback="Good explanation.",
            correction="",
            example="",
            next_step="Let's test your understanding.",
            attempt_number=req.attempt_number,
            attempts_remaining=2,
            source="demo",
        )

    def converse(self, req):
        self.conversation_calls += 1

        return ConversationResponse(
            reply=f"Question {self.conversation_calls}?",
            turn_count=self.conversation_calls,
            should_continue=True,
            stage="assessment",
            explanation_attempt=1,
            explanation=req.explanation,
            question_number=self.conversation_calls,
            max_questions=3,
            done=False,
            source="demo",
        )

    def score(self, req):
        self.score_calls += 1

        return Scorecard(
            topic=req.topic,
            score=80,
            category_scores={
                "correctness": 32,
                "completeness": 24,
                "reasoning": 16,
                "application": 8,
            },
            covered_concepts=["Understands the basics"],
            missing_concepts=[],
            misconceptions=[],
            lost_points_reasons=[
                "Some details could be expanded."
            ],
            reasoning_quality="Strong",
            recommendations=["Revise the topic once."],
            source="demo",
        )


def explanation_request():
    return ConversationRequest(
        topic="Binary Search",
        level="Beginner",
        language="English",
        stage="explanation",
        explanation_attempt=1,
        explanation=(
            "Binary search repeatedly divides a sorted array into halves."
        ),
        message=(
            "Binary search repeatedly divides a sorted array into halves."
        ),
    )


def assessment_request(history, message, is_final=False):
    return ConversationRequest.model_construct(
        topic="Binary Search",
        level="Beginner",
        language="English",
        stage="assessment",
        explanation_attempt=1,
        explanation=(
            "Binary search repeatedly divides a sorted array into halves."
        ),
        focus_concepts=[],
        history=history,
        message=message,
        is_final=is_final,
    )


def test_explanation_starts_assessment():
    provider = FakeProvider()

    response = run_turn(provider, explanation_request())

    assert provider.evaluation_calls == 1
    assert response.stage == "assessment"
    assert response.done is False
    assert response.question_number == 1


def test_assessment_asks_next_question():
    provider = FakeProvider()

    request = assessment_request(
        history=[
            {"role": "student", "content": "My explanation"},
            {"role": "tutor", "content": "Question 1?"},
        ],
        message="It divides the search space into half.",
    )

    response = run_turn(provider, request)

    assert response.done is False
    assert response.question_number == 2
    assert provider.score_calls == 0


def test_three_questions_then_scorecard():
    provider = FakeProvider()

    request = assessment_request(
        history=[
            {"role": "student", "content": "My explanation"},
            {"role": "tutor", "content": "Question 1?"},
            {"role": "student", "content": "Answer 1"},
            {"role": "tutor", "content": "Question 2?"},
            {"role": "student", "content": "Answer 2"},
            {"role": "tutor", "content": "Question 3?"},
        ],
        message="Answer 3",
    )

    response = run_turn(provider, request)

    assert response.done is True
    assert response.stage == "done"
    assert response.scorecard is not None
    assert provider.score_calls == 1


def test_skipped_answer_is_accepted():
    provider = FakeProvider()

    request = assessment_request(
        history=[
            {"role": "student", "content": "My explanation"},
            {"role": "tutor", "content": "Question 1?"},
        ],
        message="(skipped)",
    )

    response = run_turn(provider, request)

    assert response.done is False
    assert response.question_number == 2
    assert provider.score_calls == 0


def test_is_final_cannot_bypass_remaining_questions():
    provider = FakeProvider()

    request = assessment_request(
        history=[
            {"role": "student", "content": "My explanation"},
            {"role": "tutor", "content": "Question 1?"},
        ],
        message="My answer",
        is_final=True,
    )

    with pytest.raises(
        ValueError,
        match="server controls session completion",
    ):
        run_turn(provider, request)

    assert provider.score_calls == 0
