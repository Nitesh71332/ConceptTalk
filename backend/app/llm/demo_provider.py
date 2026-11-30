"""Rule-based provider for ConceptTalk Demo mode.

Demo mode works without an API key. It uses preset topics and
keyword-based evaluation, not semantic AI reasoning.

Every response is labelled source='demo'.
"""

import re
from functools import lru_cache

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
    ScoreRequest,
    Scorecard,
    TopicRequest,
)
from ..services.scoring import build_scorecard
from .adapter import LLMProvider, UnsupportedTopic
from .demo_data import TOPICS


NEGATION_PATTERN = re.compile(
    r"\b(?:not|no|never|cannot|can't|cant|doesn't|doesnt|"
    r"does not|don't|dont|do not|isn't|isnt|is not|"
    r"aren't|arent|are not|won't|wont|will not|"
    r"shouldn't|shouldnt|should not|nahi|nahin|nhi|mat)\b",
    re.IGNORECASE,
)


def _norm(text: str) -> str:
    """Normalize text for English and Hinglish matching."""
    text = str(text or "").lower()
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    return re.sub(r"\s+", " ", text).strip()


@lru_cache(maxsize=512)
def _pattern(keyword: str) -> re.Pattern:
    """Create a cached whole-word-aware keyword pattern."""
    keyword = _norm(keyword)

    if not keyword:
        return re.compile(r"(?!x)x")

    words = keyword.split()
    parts = [re.escape(word) for word in words]
    body = r"\s+".join(parts)

    last_word = words[-1]

    # Support common plural and Hinglish verb forms:
    # badh -> badh, badhta, badhti, badhte
    if len(last_word) <= 5 and last_word.isalpha():
        suffix = r"(?:s|es|ta|ti|te|ta\s+hai|ti\s+hai|te\s+hain)?"
        body = body[:-len(re.escape(last_word))] + (
            re.escape(last_word) + suffix
        )

    return re.compile(
        rf"(?<![a-z0-9]){body}(?![a-z0-9])",
        re.IGNORECASE,
    )


def _has(text: str, keyword: str) -> bool:
    """Match a keyword or an '&'-separated keyword combination."""
    normalized = _norm(text)
    parts = [
        part.strip()
        for part in keyword.split("&")
        if part.strip()
    ]

    return bool(parts) and all(
        _pattern(part).search(normalized) is not None
        for part in parts
    )


def _covered(text: str, concept: dict) -> bool:
    return any(
        _has(text, keyword)
        for keyword in concept.get("kw", [])
    )


def _find_topic(name: str) -> dict:
    """Find a preset topic using whole-phrase alias matching."""
    normalized = _norm(name)

    for topic in TOPICS:
        for alias in topic.get("aliases", []):
            if _pattern(alias).search(normalized):
                return topic

    titles = ", ".join(t["title"] for t in TOPICS)

    raise UnsupportedTopic(
        f"Demo mode supports only these topics: {titles}. "
        "Add a GEMINI_API_KEY to use any topic."
    )


def demo_topic_titles() -> list[str]:
    return [topic["title"] for topic in TOPICS]


def _get(item, key: str, default=None):
    """Read a field from either a Pydantic/model object or a dictionary."""
    if isinstance(item, dict):
        return item.get(key, default)
    return getattr(item, key, default)


def _student_text(explanation: str, history) -> str:
    """Combine explanation and non-skipped assessment answers."""
    answers = []

    for item in history:
        if _get(item, "skipped", False):
            continue

        answer = _get(item, "answer", "")

        if answer:
            answers.append(answer)

    return _norm(explanation + " " + " ".join(answers))


def _find_misconceptions(text: str, topic: dict) -> list[dict]:
    """Find configured misconception phrases with basic negation handling."""
    normalized = _norm(text)
    found = []

    for misconception in topic.get("misconceptions", []):
        detected = False

        for trigger in misconception.get("triggers", []):
            match = _pattern(trigger).search(normalized)

            if not match:
                continue

            prefix = normalized[max(0, match.start() - 45):match.start()]

            if NEGATION_PATTERN.search(prefix):
                continue

            detected = True
            break

        if detected:
            found.append({
                "wrong": misconception["wrong"],
                "correction": misconception["correction"],
            })

    return found[:5]


def _topic_concepts(topic: dict) -> dict:
    return {
        concept["name"]: concept
        for concept in topic["concepts"]
    }


def _missing_concepts(
    text: str,
    topic: dict,
    kind: str | None = None,
) -> list[str]:
    return [
        concept["name"]
        for concept in topic["concepts"]
        if (kind is None or concept["kind"] == kind)
        and not _covered(text, concept)
    ]


def _observations(
    covered: list[str],
    missing: list[str],
    misconceptions: list[dict],
) -> list[str]:
    notes = []

    if covered:
        notes.append(
            "Concepts you explained: "
            + ", ".join(covered[:3])
            + "."
        )

    if missing:
        notes.append(
            "Concepts to explore: "
            + ", ".join(missing[:3])
            + "."
        )

    if misconceptions:
        notes.append(
            "Possible misconception: "
            + misconceptions[0]["wrong"]
            + "."
        )

    return notes[:5] or [
        "Keep explaining the topic so we can identify what you understand."
    ]


def _select_question(topic: dict, text: str, asked: set[str]):
    """Select an unused question, prioritizing uncovered concepts."""
    concepts = _topic_concepts(topic)

    candidates = [
        question
        for question in topic["questions"]
        # A question counts as asked even when it was sent together with
        # feedback in one message ("Good job! ... <question>").
        if not any(_norm(question["q"]) in previous for previous in asked)
    ]

    if not candidates:
        return None

    def priority(question):
        target = concepts.get(question["target"])

        if target is None:
            return 1

        return 0 if not _covered(text, target) else 1

    candidates.sort(key=priority)
    return candidates[0]


class DemoProvider(LLMProvider):
    """Preset-topic provider with transparent keyword-based behaviour."""

    name = "demo"
    source = "demo"

    def lesson(self, req: TopicRequest) -> LessonResponse:
        topic = _find_topic(req.topic)

        return LessonResponse(
            topic=topic["title"],
            bullets=topic["bullets"],
            example=topic["example"],
            summary=topic["summary"],
            source="demo",
        )

    def evaluate_explanation(
        self,
        req: ExplanationEvaluationRequest,
    ) -> ExplanationEvaluationResponse:
        topic = _find_topic(req.topic)
        text = _norm(req.explanation)

        covered = [
            concept["name"]
            for concept in topic["concepts"]
            if _covered(text, concept)
        ]

        missing = _missing_concepts(text, topic)
        misconceptions = _find_misconceptions(text, topic)
        core_missing = _missing_concepts(text, topic, kind="core")

        # Demo mode is keyword-based. Do not treat unrelated or random text
        # as an explanation merely because it was submitted.
        has_topic_evidence = bool(covered or misconceptions)

        if not has_topic_evidence:
            status = "needs_improvement"
            quality = "Weak"
            offset = (req.attempt_number - 1) % max(1, len(core_missing))
            ordered_missing = (
                core_missing[offset:] + core_missing[:offset]
                if core_missing else []
            )
            feedback = (
                f"I couldn't identify any {topic['title']} concepts in that response. "
                f"Please explain the topic using your own words. Start with: "
                f"{', '.join(ordered_missing[:3])}."
            )
            correction = (
                "Your response needs to contain at least one relevant concept "
                "before the tutor can assess your understanding."
            )
            next_step = "Try again with a short explanation of the topic itself."

        elif not core_missing and not misconceptions:
            status = "ready"
            quality = "Strong"
            feedback = (
                "Good explanation! You covered the main ideas. "
                "Let's test your understanding with three questions."
            )
            correction = ""
            next_step = "Answer the three follow-up questions."

        elif req.attempt_number >= 3:
            status = "ready"
            quality = "Weak" if misconceptions else "Okay"
            feedback = (
                "Let's move to the assessment. Your scorecard "
                "will show the concepts that need revision."
            )
            correction = (
                misconceptions[0]["correction"]
                if misconceptions
                else "Review these concepts: " + ", ".join(core_missing[:3])
            )
            next_step = "Answer the three follow-up questions."

        else:
            status = "needs_improvement"
            quality = "Weak" if misconceptions else "Okay"

            if misconceptions:
                feedback = (
                    "I noticed a possible concept mix-up. "
                    + misconceptions[0]["correction"]
                )
                correction = misconceptions[0]["correction"]
            else:
                # Rotate the suggested gaps on retries so the tutor does not
                # repeat exactly the same feedback on every attempt.
                offset = (req.attempt_number - 1) % max(1, len(core_missing))
                ordered_missing = (
                    core_missing[offset:] + core_missing[:offset]
                    if core_missing else []
                )
                feedback = (
                    "Good start! Try explaining these missing ideas: "
                    + ", ".join(ordered_missing[:3])
                    + "."
                )
                correction = (
                    "Focus on: " + ", ".join(ordered_missing[:3]) + "."
                )

            next_step = "Try explaining the topic again in your own words."

        return ExplanationEvaluationResponse(
            topic=topic["title"],
            status=status,
            understanding_level=quality,
            covered_concepts=covered[:10],
            missing_concepts=missing[:10],
            misconceptions=misconceptions,
            feedback=feedback[:1500],
            correction=correction[:2000],
            example=topic["example"][:1000],
            next_step=next_step,
            attempt_number=req.attempt_number,
            attempts_remaining=max(0, 3 - req.attempt_number),
            source="demo",
        )

    def question(self, req: QuestionRequest) -> QuestionResponse:
        topic = _find_topic(req.topic)

        text = _student_text(req.explanation, req.history)

        asked = {
            _norm(_get(item, "question", ""))
            for item in req.history
        }

        selected = _select_question(topic, text, asked)

        if selected is None:
            selected = topic["questions"][
                min(req.index, len(topic["questions"]) - 1)
            ]

        return QuestionResponse(
            index=req.index,
            question=selected["q"],
            hint=selected["hint"],
            focus=selected["focus"],
            source="demo",
        )

    def score(self, req: ScoreRequest) -> Scorecard:
        topic = _find_topic(req.topic)

        answers = [
            _get(item, "answer", "")
            for item in req.qa
            if not _get(item, "skipped", False)
        ]

        text = _norm(
            req.explanation + " " + " ".join(answers)
        )

        coverage = {
            concept["name"]: _covered(text, concept)
            for concept in topic["concepts"]
        }

        def fraction(kind: str) -> float:
            concepts = [
                concept
                for concept in topic["concepts"]
                if concept["kind"] == kind
            ]

            if not concepts:
                return 0.0

            return sum(
                coverage[concept["name"]]
                for concept in concepts
            ) / len(concepts)

        misconceptions = _find_misconceptions(text, topic)

        correctness = max(
            0,
            round(40 * fraction("core")) - 8 * len(misconceptions),
        )
        completeness = round(
            30 * sum(coverage.values()) / max(1, len(coverage))
        )
        reasoning = round(20 * fraction("reasoning"))
        application = round(10 * fraction("application"))

        def missing(kind: str | None = None) -> list[str]:
            return [
                concept["name"]
                for concept in topic["concepts"]
                if not coverage[concept["name"]]
                and (kind is None or concept["kind"] == kind)
            ]

        reasons = []

        if correctness < 40:
            why = (
                "possible misconception: " + misconceptions[0]["wrong"]
                if misconceptions
                else "missing core concepts: " + ", ".join(missing("core"))
            )
            reasons.append(
                f"Correctness: {40 - correctness} points lost ({why})."
            )

        if completeness < 30:
            reasons.append(
                f"Completeness: {30 - completeness} points lost "
                f"(not covered: {', '.join(missing())})."
            )

        if reasoning < 20:
            reasons.append(
                f"Reasoning: {20 - reasoning} points lost "
                f"(not covered: {', '.join(missing('reasoning'))})."
            )

        if application < 10:
            reasons.append(
                f"Application: {10 - application} points lost "
                "(a concrete example or calculation was not identified)."
            )

        recommendations = [
            topic["recs"][name]
            for name in missing()
            if name in topic["recs"]
        ][:3]

        if not recommendations and misconceptions:
            recommendations = [
                "Correct this misconception first: "
                + misconceptions[0]["correction"]
            ]

        if not recommendations:
            recommendations = [
                "Great work! Explain this topic again tomorrow "
                "or move on to a harder topic."
            ]

        raw = {
            "category_scores": {
                "correctness": correctness,
                "completeness": completeness,
                "reasoning": reasoning,
                "application": application,
            },
            "covered_concepts": [
                name
                for name, is_covered in coverage.items()
                if is_covered
            ],
            "missing_concepts": missing(),
            "misconceptions": misconceptions,
            "lost_points_reasons": reasons,
            "recommendations": recommendations,
        }

        return build_scorecard(topic["title"], raw, "demo")

    def recommend(self, req: RecommendRequest) -> RecommendResponse:
        topic = _find_topic(req.topic)
        recommendations = []

        for misconception in req.misconceptions[:2]:
            recommendations.append(
                "Fix this concept first: " + _get(misconception, "correction", "")
            )

        wanted = {
            _norm(name)
            for name in req.missing_concepts
        }

        for name, advice in topic["recs"].items():
            if _norm(name) in wanted:
                recommendations.append(advice)

        recommendations = recommendations[:4]

        if not recommendations:
            recommendations = [
                "Great work! Try explaining this topic again tomorrow "
                "or move on to a harder topic."
            ]

        return RecommendResponse(
            topic=topic["title"],
            recommendations=recommendations,
            source="demo",
        )

    def converse(self, req: ConversationRequest) -> ConversationResponse:
        topic = _find_topic(req.topic)

        student_messages = [
            _get(item, "content", "")
            for item in req.history
            if _get(item, "role", "") == "student"
        ]

        text = _norm(
            " ".join(student_messages) + " " + req.message
        )

        tutor_messages = [
            _norm(_get(item, "content", ""))
            for item in req.history
            if _get(item, "role", "") == "tutor"
        ]

        selected = _select_question(
            topic,
            text,
            set(tutor_messages),
        )

        if selected is None:
            raise ValueError(
                "No unused demo questions remain for this topic."
            )

        covered = [
            concept["name"]
            for concept in topic["concepts"]
            if _covered(text, concept)
        ]

        missing = _missing_concepts(text, topic)
        misconceptions = _find_misconceptions(text, topic)

        observations = _observations(
            covered,
            missing,
            misconceptions,
        )

        return ConversationResponse(
            reply=selected["q"],
            turn_count=len(tutor_messages) + 1,
            should_continue=True,
            stage="assessment",
            explanation_attempt=req.explanation_attempt,
            explanation=req.explanation,
            learning_observations=observations,
            concepts_to_explore=missing[:10],
            covered_concepts=covered[:10],
            question_number=len(tutor_messages) + 1,
            max_questions=3,
            done=False,
            hint=selected["hint"],
            scorecard=None,
            source="demo",
        )