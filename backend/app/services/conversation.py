"""Conversation orchestration for ConceptTalk.

The client sends the conversation history with every request. This
service is forgiving about the shape of that history: it rebuilds the
explanation, the questions already asked and the answers given, so the
tutor never repeats itself or crashes.
"""

import re

from ..llm.adapter import LLMProvider
from ..schemas import (
    MAX_ANSWER_CHARS,
    MAX_EXPLANATION_ATTEMPTS,
    MAX_EXPLANATION_CHARS,
    MAX_QUESTIONS,
    SKIPPED_MARKER,
    ConversationMessage,
    ConversationRequest,
    ConversationResponse,
    ExplanationEvaluationRequest,
    ExplanationEvaluationResponse,
    QAItem,
    ScoreRequest,
)

MIN_EXPLANATION_WORDS = 8
MIN_UNIQUE_WORDS = 5

SKIP_WORDS = {SKIPPED_MARKER, "skip", "skipped", "pass", "i don't know", "i dont know", "next"}


def _role(item) -> str:
    return item.get("role", "") if isinstance(item, dict) else getattr(item, "role", "")


def _content(item) -> str:
    value = item.get("content", "") if isinstance(item, dict) else getattr(item, "content", "")
    return str(value or "")


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def _words(text: str) -> list[str]:
    """Real words: letters only (any script), at least two characters."""
    return [w for w in re.findall(r"[^\W\d_]{2,}", text or "", re.UNICODE)]


def is_skipped(text: str) -> bool:
    return _norm(text).strip(".!") in SKIP_WORDS


def low_effort_reason(text: str) -> str | None:
    words = _words(text)
    unique = {w.lower() for w in words}

    if len(words) < MIN_EXPLANATION_WORDS:
        return (
            f"I only caught {len(words)} word{'s' if len(words) != 1 else ''}. "
            "I need a bit more to learn from you."
        )
    if len(unique) < MIN_UNIQUE_WORDS:
        return "Your explanation repeats the same few words. Please explain the idea itself."
    return None


class Transcript:
    """Explanation, questions asked and answers given so far."""

    def __init__(self, req: ConversationRequest):
        history = list(req.history)
        explanation = (req.explanation or "").strip()

        start = None
        if explanation:
            target = _norm(explanation)
            for index in range(len(history) - 1, -1, -1):
                item = history[index]
                if _role(item) == "student" and _norm(_content(item)) == target:
                    start = index + 1
                    break

        if start is None:
            first_student = next(
                (i for i, m in enumerate(history) if _role(m) == "student"),
                None,
            )
            if first_student is not None:
                if not explanation:
                    explanation = _content(history[first_student])
                start = first_student + 1
            else:
                start = 0

        self.explanation = explanation[:MAX_EXPLANATION_CHARS]
        self.questions: list[str] = []
        self.answers: list[str] = []

        for item in history[start:]:
            text = _content(item).strip()
            if not text:
                continue
            if _role(item) == "tutor":
                if self.questions and _norm(self.questions[-1]) == _norm(text) and not self.answers[-1]:
                    continue
                self.questions.append(text)
                self.answers.append("")
            elif self.questions:
                self.answers[-1] = (self.answers[-1] + " " + text).strip()

        self.questions = self.questions[-MAX_QUESTIONS:]
        self.answers = self.answers[-MAX_QUESTIONS:]

        message = (req.message or "").strip()
        if message and self.questions and not self.answers[-1]:
            self.answers[-1] = message

    @property
    def asked(self) -> int:
        return len(self.questions)

    def clean_history(self, include_last_answer: bool) -> list[ConversationMessage]:
        items = [ConversationMessage(role="student", content=self.explanation or "(no explanation)")]
        for index, question in enumerate(self.questions):
            items.append(ConversationMessage(role="tutor", content=question[:600]))
            answer = self.answers[index]
            is_last = index == len(self.questions) - 1
            if answer and (include_last_answer or not is_last):
                items.append(ConversationMessage(role="student", content=answer[:MAX_ANSWER_CHARS]))
        return items


def build_evaluation_request(req: ConversationRequest, attempt: int) -> ExplanationEvaluationRequest:
    return ExplanationEvaluationRequest(
        topic=req.topic,
        level=req.level,
        language=req.language,
        explanation=req.message[:MAX_EXPLANATION_CHARS],
        attempt_number=attempt,
        previous_feedback=[f[:1500] for f in req.previous_feedback][-(MAX_EXPLANATION_ATTEMPTS - 1):],
    )


def build_score_request(req: ConversationRequest, t: Transcript) -> ScoreRequest:
    qa = []
    for question, answer in zip(t.questions, t.answers):
        skipped = not answer.strip() or is_skipped(answer)
        qa.append(QAItem(
            question=question[:600],
            answer="" if skipped else answer[:MAX_ANSWER_CHARS],
            skipped=skipped,
        ))
    return ScoreRequest(topic=req.topic, language=req.language, explanation=t.explanation, qa=qa)


def _evaluation_observations(evaluation: ExplanationEvaluationResponse) -> list[str]:
    notes = []
    if evaluation.covered_concepts:
        notes.append("Explained well: " + ", ".join(evaluation.covered_concepts[:3]) + ".")
    if evaluation.missing_concepts:
        notes.append("Still to work on: " + ", ".join(evaluation.missing_concepts[:3]) + ".")
    if evaluation.misconceptions:
        notes.append("Concept to correct: " + evaluation.misconceptions[0].wrong + ".")
    return notes[:5] or [evaluation.feedback[:300]]


def _score_observations(card) -> list[str]:
    notes = []
    if card.covered_concepts:
        notes.append("Explained well: " + ", ".join(card.covered_concepts[:3]) + ".")
    if card.missing_concepts:
        notes.append("Still to revise: " + ", ".join(card.missing_concepts[:3]) + ".")
    if card.misconceptions:
        notes.append("Concept to correct: " + card.misconceptions[0].wrong + ".")
    if card.source == "demo":
        notes.append("Demo mode uses keyword matching, not an AI judgement.")
    return notes[:5] or ["Your evaluation is ready."]


def _attempt_number(req: ConversationRequest) -> int:
    """Work out the attempt even if the client forgets to count."""
    previous_students = [
        m for m in req.history
        if _role(m) == "student" and _norm(_content(m)) != _norm(req.message)
    ]
    attempt = max(req.explanation_attempt, len(req.previous_feedback) + 1, len(previous_students) + 1)
    return max(1, min(MAX_EXPLANATION_ATTEMPTS, attempt))


def _finish(provider: LLMProvider, req: ConversationRequest, t: Transcript) -> ConversationResponse:
    card = provider.score(build_score_request(req, t))

    answered = sum(1 for a in t.answers if a.strip() and not is_skipped(a))
    reply = f"Your evaluation for {card.topic} is ready: {card.score} out of 100."
    if t.asked < MAX_QUESTIONS:
        reply += f" You finished early after {answered} answer{'s' if answered != 1 else ''}."

    return ConversationResponse(
        reply=reply,
        turn_count=MAX_QUESTIONS + 1,
        should_continue=False,
        stage="done",
        explanation_attempt=min(req.explanation_attempt, MAX_EXPLANATION_ATTEMPTS),
        explanation=t.explanation,
        question_number=min(t.asked, MAX_QUESTIONS),
        done=True,
        learning_observations=_score_observations(card),
        covered_concepts=card.covered_concepts[:10],
        concepts_to_explore=card.missing_concepts[:10],
        scorecard=card,
        source=card.source,
    )


def _ask_question(
    provider: LLMProvider,
    req: ConversationRequest,
    t: Transcript,
    evaluation: ExplanationEvaluationResponse | None = None,
) -> ConversationResponse:
    """Ask the next new question (never one already asked)."""
    tutor_request = req.model_copy(update={
        "stage": "assessment",
        "explanation": t.explanation,
        "history": t.clean_history(include_last_answer=False),
        "message": (
            t.answers[-1] if t.questions and t.answers[-1]
            else "Please ask the first assessment question."
        ),
        "focus_concepts": evaluation.missing_concepts[:10] if evaluation else req.focus_concepts,
        "is_final": False,
    })

    if not t.questions:
        tutor_request = tutor_request.model_copy(
            update={"history": [ConversationMessage(role="student", content=t.explanation or req.message)]}
        )

    reply = provider.converse(tutor_request)
    text = reply.reply.strip()

    # If the provider repeats an earlier question, try once more, then fall back.
    if any(_norm(text) == _norm(q) for q in t.questions):
        retry = provider.converse(tutor_request.model_copy(update={
            "history": list(tutor_request.history) + [ConversationMessage(role="tutor", content=text[:600])],
        })) if provider.source == "demo" else provider.converse(tutor_request)
        text = retry.reply.strip()
        if any(_norm(text) == _norm(q) for q in t.questions):
            text = f"Can you give one real-life example of {req.topic} and explain why it happens?"
        reply = retry

    number = min(t.asked + 1, MAX_QUESTIONS)

    if evaluation is not None:
        observations = _evaluation_observations(evaluation)
        covered = evaluation.covered_concepts[:10]
        explore = evaluation.missing_concepts[:10]
    else:
        observations = reply.learning_observations[:5]
        covered = reply.covered_concepts[:10]
        explore = reply.concepts_to_explore[:10]

    return ConversationResponse(
        reply=text[:4000],
        turn_count=number,
        should_continue=True,
        stage="assessment",
        explanation_attempt=min(req.explanation_attempt, MAX_EXPLANATION_ATTEMPTS),
        evaluation=evaluation,
        explanation=t.explanation,
        learning_observations=observations,
        covered_concepts=covered,
        concepts_to_explore=explore,
        question_number=number,
        max_questions=MAX_QUESTIONS,
        hint=reply.hint,
        done=False,
        scorecard=None,
        source=reply.source,
    )


def _explanation_turn(provider: LLMProvider, req: ConversationRequest) -> ConversationResponse:
    message = (req.message or "").strip()
    attempt = _attempt_number(req)

    # 1. Too short / junk: ask again, does not use an attempt.
    reason = "Please say or type your explanation first." if not message else low_effort_reason(message)
    if reason:
        return ConversationResponse(
            reply=(
                f"{reason} Explain {req.topic} in two or three full sentences: "
                "what it is, how it works, and one example from real life."
            ),
            turn_count=attempt,
            should_continue=True,
            stage="explanation",
            explanation_attempt=attempt,
            explanation="",
            learning_observations=["Explanation was too short to evaluate."],
            question_number=0,
            done=False,
            source=provider.source,
        )

    # 2. Evaluate.
    evaluation = provider.evaluate_explanation(build_evaluation_request(req, attempt))
    attempts_remaining = max(0, MAX_EXPLANATION_ATTEMPTS - attempt)
    evaluation = evaluation.model_copy(update={"attempt_number": attempt, "attempts_remaining": attempts_remaining})

        # Demo mode: text with no topic concepts at all never reaches the questions.
    unrelated = (
        evaluation.source == "demo"
        and not (evaluation.covered_concepts or evaluation.misconceptions)
    )

    if evaluation.status == "needs_improvement" and (attempt < MAX_EXPLANATION_ATTEMPTS or unrelated):
        if unrelated:
            feedback = f"{evaluation.feedback} The questions start once your explanation is about {req.topic}."
        else:
            feedback = (
                f"Attempt {attempt} of {MAX_EXPLANATION_ATTEMPTS}. {evaluation.feedback} "
                f"You have {attempts_remaining} more "
                f"{'try' if attempts_remaining == 1 else 'tries'} before the questions start."
            )
        return ConversationResponse(
            reply=feedback[:4000],
            turn_count=attempt,
            should_continue=True,
            stage="explanation",
            explanation_attempt=min(attempt + 1, MAX_EXPLANATION_ATTEMPTS),
            evaluation=evaluation,
            explanation=message,
            learning_observations=_evaluation_observations(evaluation),
            covered_concepts=evaluation.covered_concepts[:10],
            concepts_to_explore=evaluation.missing_concepts[:10],
            question_number=0,
            done=False,
            source=evaluation.source,
        )

    # 3. Ready (or out of attempts): ask question one.
    t = Transcript(req.model_copy(update={"explanation": message, "history": [], "message": ""}))
    t.explanation = message
    response = _ask_question(provider, req.model_copy(update={"explanation_attempt": attempt}), t, evaluation)
    if evaluation.feedback:
        response = response.model_copy(update={"reply": (evaluation.feedback + "\n\n" + response.reply)[:4000]})
    return response


def _assessment_turn(provider: LLMProvider, req: ConversationRequest) -> ConversationResponse:
    t = Transcript(req)

    if not t.explanation and not t.questions:
        return _explanation_turn(provider, req.model_copy(update={"stage": "explanation", "history": []}))

    if req.is_final or t.asked >= MAX_QUESTIONS:
        return _finish(provider, req, t)

    return _ask_question(provider, req, t)


def run_turn(provider: LLMProvider, req: ConversationRequest) -> ConversationResponse:
    """Run one turn. Never raises for a messy but recoverable request."""
    req = req.model_copy(update={
        "explanation_attempt": max(1, min(MAX_EXPLANATION_ATTEMPTS, req.explanation_attempt)),
    })

    if provider.source == "demo":
        from ..llm.demo_provider import _find_topic
        _find_topic(req.topic)  # unknown Demo topic -> clear 400

    if req.stage == "explanation":
        if req.is_final and req.message.strip():
            t = Transcript(req.model_copy(update={"explanation": req.message, "history": [], "message": ""}))
            t.explanation = req.message[:MAX_EXPLANATION_CHARS]
            return _finish(provider, req, t)
        return _explanation_turn(provider, req)

    return _assessment_turn(provider, req)