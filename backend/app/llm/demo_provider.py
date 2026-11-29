
"""Rule-based provider: works with NO API key.

Every result carries source='demo'. Demo mode uses preset topics
and keyword matching; it does not pretend to be a real LLM.
"""

import re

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
from ..services.scoring import build_scorecard
from .adapter import LLMProvider, UnsupportedTopic
from .demo_data import TOPICS


def _norm(text: str) -> str:
    return re.sub(
        r"\s+",
        " ",
        text.lower().replace("\u2019", "'")
    ).strip()


def _has(text: str, kw: str) -> bool:
    return all(part.strip() in text for part in kw.split("&"))


def _covered(text: str, concept: dict) -> bool:
    return any(_has(text, kw) for kw in concept["kw"])


def _find_topic(name: str) -> dict:
    low = _norm(name)

    for topic in TOPICS:
        if any(alias in low for alias in topic["aliases"]):
            return topic

    titles = ", ".join(t["title"] for t in TOPICS)

    raise UnsupportedTopic(
        f"Demo mode supports only these topics: {titles}. "
        "Add a GEMINI_API_KEY to use any topic."
    )


def demo_topic_titles() -> list[str]:
    return [t["title"] for t in TOPICS]


class DemoProvider(LLMProvider):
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

    def question(self, req: QuestionRequest) -> QuestionResponse:
        topic = _find_topic(req.topic)

        text = _norm(
            req.explanation
            + " "
            + " ".join(
                h.answer for h in req.history if not h.skipped
            )
        )

        asked = {h.question for h in req.history}

        concepts = {
            c["name"]: c for c in topic["concepts"]
        }

        candidates = [
            q for q in topic["questions"]
            if q["q"] not in asked
        ]

        candidates.sort(
            key=lambda q: _covered(
                text, concepts[q["target"]]
            )
        )

        if not candidates:
            q = topic["questions"][
                req.index % len(topic["questions"])
            ]
        else:
            q = candidates[0]

        return QuestionResponse(
            index=req.index,
            question=q["q"],
            hint=q["hint"],
            focus=q["focus"],
            source="demo",
        )

    def score(self, req: ScoreRequest) -> Scorecard:
        topic = _find_topic(req.topic)

        text = _norm(
            req.explanation
            + " "
            + " ".join(
                a.answer for a in req.qa if not a.skipped
            )
        )

        coverage = {
            c["name"]: _covered(text, c)
            for c in topic["concepts"]
        }

        def frac(kind: str) -> float:
            concepts = [
                c for c in topic["concepts"]
                if c["kind"] == kind
            ]

            return (
                sum(coverage[c["name"]] for c in concepts)
                / len(concepts)
                if concepts else 0.0
            )

        misconceptions = [
            m for m in topic["misconceptions"]
            if any(
                trigger in text
                for trigger in m["triggers"]
            )
        ]

        correctness = max(
            0,
            round(40 * frac("core"))
            - 8 * len(misconceptions),
        )

        completeness = round(
            30 * sum(coverage.values()) / len(coverage)
        )

        reasoning = round(20 * frac("reasoning"))
        application = round(10 * frac("application"))

        def missing(kind: str | None = None) -> list[str]:
            return [
                c["name"]
                for c in topic["concepts"]
                if not coverage[c["name"]]
                and (kind is None or c["kind"] == kind)
            ]

        reasons = []

        if correctness < 40:
            why = (
                f"misconception: {misconceptions[0]['wrong']}"
                if misconceptions
                else "missing: " + ", ".join(missing("core"))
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
                f"(no clear 'why': {', '.join(missing('reasoning'))})."
            )

        if application < 10:
            reasons.append(
                f"Application: {10 - application} points lost "
                "(no concrete example or calculation)."
            )

        recommendations = [
            topic["recs"][name]
            for name in missing()
        ][:3]

        if not recommendations:
            recommendations = [
                "Great work! Try explaining this again tomorrow, "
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
                name for name, covered in coverage.items()
                if covered
            ],
            "missing_concepts": missing(),
            "misconceptions": [
                {
                    "wrong": m["wrong"],
                    "correction": m["correction"],
                }
                for m in misconceptions
            ],
            "lost_points_reasons": reasons,
            "recommendations": recommendations,
        }

        return build_scorecard(
            topic["title"], raw, "demo"
        )

    def recommend(
        self, req: RecommendRequest
    ) -> RecommendResponse:
        topic = _find_topic(req.topic)

        recommendations: list[str] = []

        for misconception in req.misconceptions[:1]:
            recommendations.append(
                f"Fix this mix-up first: {misconception.correction}"
            )

        wanted = {
            _norm(name) for name in req.missing_concepts
        }

        recommendations += [
            text
            for name, text in topic["recs"].items()
            if _norm(name) in wanted
        ]

        recommendations = recommendations[:3] or [
            "Great work! Try explaining this again tomorrow, "
            "or move on to a harder topic."
        ]

        return RecommendResponse(
            topic=topic["title"],
            recommendations=recommendations,
            source="demo",
        )

    def converse(
        self, req: ConversationRequest
    ) -> ConversationResponse:
        """Provide a preset-topic conversational tutoring experience."""

        topic = _find_topic(req.topic)

        # Combine the conversation so far to estimate concept coverage.
        student_text = " ".join(
            message.content
            for message in req.history
            if message.role == "student"
        ) + " " + req.message

        normalized_text = _norm(student_text)

        coverage = {
            concept["name"]: _covered(
                normalized_text, concept
            )
            for concept in topic["concepts"]
        }

        covered = [
            name for name, is_covered in coverage.items()
            if is_covered
        ]

        missing = [
            name for name, is_covered in coverage.items()
            if not is_covered
        ]

        # Count student contributions, including the current message.
        turn_count = (
            sum(
                message.role == "student"
                for message in req.history
            ) + 1
        )

        if req.is_final:
            if covered:
                observation = (
                    "Your explanation covered: "
                    + ", ".join(covered[:4])
                    + "."
                )
            else:
                observation = (
                    "The preset keyword checker could not identify "
                    "enough covered concepts."
                )

            reply = (
                f"Your Demo mode learning review for "
                f"{topic['title']} is ready. {observation} "
            )

            if missing:
                reply += (
                    "Concepts to revisit: "
                    + ", ".join(missing[:4])
                    + "."
                )
            else:
                reply += (
                    "The preset concepts were detected in your "
                    "explanation. Great effort!"
                )

            return ConversationResponse(
                reply=reply,
                turn_count=turn_count,
                should_continue=False,
                learning_observations=[
                    "Demo mode uses keyword matching, "
                    "not semantic AI evaluation.",
                    observation,
                ],
                concepts_to_explore=missing[:5],
                source="demo",
            )

        # Find questions that have not already been asked.
        asked_questions = {
            _norm(message.content)
            for message in req.history
            if message.role == "tutor"
        }

        candidates = [
            question
            for question in topic["questions"]
            if _norm(question["q"]) not in asked_questions
        ]

        # Prioritize questions about concepts not yet detected.
        candidates.sort(
            key=lambda question: coverage.get(
                question["target"], False
            )
        )

        if candidates:
            next_question = candidates[0]
            reply = (
                "Interesting! Let's explore that a little further. "
                + next_question["q"]
                + " "
                + next_question["hint"]
            )
        elif missing:
            reply = (
                "We've explored the preset questions. "
                "Can you explain "
                + missing[0]
                + " in your own words?"
            )
        else:
            reply = (
                "You've covered the main preset concepts! "
                "Would you like to give a practical example "
                "of what you've learned?"
            )

        observations = []

        if covered:
            observations.append(
                "Detected concepts: " + ", ".join(covered[:4])
            )

        if missing:
            observations.append(
                "Not yet detected: " + ", ".join(missing[:4])
            )

        observations.append(
            "This is a rule-based Demo mode observation, "
            "not an AI judgement."
        )

        return ConversationResponse(
            reply=reply,
            turn_count=turn_count,
            should_continue=True,
            learning_observations=observations[:5],
            concepts_to_explore=missing[:5],
            source="demo",
        )
