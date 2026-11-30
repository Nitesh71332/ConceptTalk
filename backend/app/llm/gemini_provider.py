
"""Real LLM provider using Google's Gemini REST API."""

import json
import re
import time

import httpx

from ..schemas import (
    ConversationRequest,
    ConversationResponse,
    ExplanationEvaluationRequest,
    ExplanationEvaluationResponse,
    LessonResponse,
    Misconception,
    QuestionRequest,
    QuestionResponse,
    RecommendRequest,
    RecommendResponse,
    Scorecard,
    ScoreRequest,
    TopicRequest,
)
from ..services.scoring import build_scorecard, clean_list, run_with_retry
from .adapter import LLMProvider, ProviderError, TransientProviderError
from .prompts import (
    SYSTEM,
    conversation_prompt,
    explanation_evaluation_prompt,
    lesson_prompt,
    question_prompt,
    recommend_prompt,
    score_prompt,
)

FOCUS = {"concept", "reasoning", "application", "misconception"}
RETRY_STATUS = {429, 500, 502, 503, 504}
BACKOFF_SECONDS = (1.0, 2.5)
_sleep = time.sleep


def parse_json(text: str) -> dict:
    cleaned = re.sub(
        r"^```(?:json)?|```$",
        "",
        text.strip(),
        flags=re.MULTILINE,
    ).strip()

    data = json.loads(cleaned)

    if not isinstance(data, dict):
        raise ValueError("AI did not return a JSON object")

    return data


class GeminiProvider(LLMProvider):
    name = "gemini"
    source = "ai"

    def __init__(self, api_key: str, model: str):
        self.api_key = api_key
        self.model = model

    # ---------------------------------------------------------
    # Gemini HTTP request
    # ---------------------------------------------------------

    def _post(self, url: str, body: dict) -> httpx.Response:
        """POST with retry for temporary failures."""

        attempts = len(BACKOFF_SECONDS) + 1

        for attempt in range(attempts):
            try:
                response = httpx.post(
                    url,
                    json=body,
                    headers={"x-goog-api-key": self.api_key},
                    timeout=45,
                )

            except httpx.TimeoutException as exc:
                failure: ProviderError = TransientProviderError(
                    "The AI service took too long to answer. Please try again."
                )
                cause: Exception | None = exc

            except httpx.HTTPError as exc:
                raise ProviderError(
                    "Could not reach the AI service. Check your connection and try again."
                ) from exc

            else:
                code = response.status_code

                if code == 200:
                    return response

                if code in RETRY_STATUS:
                    failure = TransientProviderError(
                        "The AI service is busy right now. "
                        "Wait a few seconds and try again."
                    )
                    cause = None

                elif code == 404:
                    raise ProviderError(
                        "The AI model was not found. Check GEMINI_MODEL in your .env file."
                    )

                elif code in (400, 401, 403):
                    raise ProviderError(
                        "The AI service rejected the request. "
                        "Check that GEMINI_API_KEY is valid and has access to the model."
                    )

                else:
                    raise ProviderError(
                        f"The AI service returned an error ({code}). Please try again."
                    )

            if attempt < attempts - 1:
                _sleep(BACKOFF_SECONDS[attempt])
            else:
                raise failure from cause

        raise ProviderError("The AI service is unavailable.")

    def _generate(self, user_prompt: str) -> dict:
        """Send a prompt to Gemini and parse its JSON response."""

        url = (
            "https://generativelanguage.googleapis.com/v1beta/"
            f"models/{self.model}:generateContent"
        )

        body = {
            "systemInstruction": {
                "parts": [{"text": SYSTEM}]
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_prompt}],
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.4,
            },
        }

        response = self._post(url, body)

        try:
            response_text = (
                response.json()["candidates"][0]["content"]["parts"][0]["text"]
            )
        except (KeyError, IndexError, ValueError, TypeError) as exc:
            raise ValueError(
                "Unexpected response shape from the AI service"
            ) from exc

        return parse_json(response_text)

    # ---------------------------------------------------------
    # Lesson refresher
    # ---------------------------------------------------------

    def lesson(self, req: TopicRequest) -> LessonResponse:

        def call() -> LessonResponse:
            raw = self._generate(lesson_prompt(req))

            bullets = clean_list(raw["bullets"], 3)

            if not bullets:
                raise ValueError("No lesson bullets returned")

            return LessonResponse(
                topic=req.topic,
                bullets=bullets,
                example=str(raw["example"]),
                summary=str(raw["summary"]),
                source="ai",
            )

        return run_with_retry(call)

    # ---------------------------------------------------------
    # Adaptive questions
    # ---------------------------------------------------------

    def question(self, req: QuestionRequest) -> QuestionResponse:

        def call() -> QuestionResponse:
            raw = self._generate(question_prompt(req))

            focus = (
                raw.get("focus")
                if raw.get("focus") in FOCUS
                else "concept"
            )

            question = str(raw["question"]).strip()

            if not question:
                raise ValueError("Empty question returned")

            return QuestionResponse(
                index=req.index,
                question=question,
                hint=str(raw.get("hint", "")),
                focus=focus,
                source="ai",
            )

        return run_with_retry(call)

    # ---------------------------------------------------------
    # Explanation evaluation
    # ---------------------------------------------------------

    def evaluate_explanation(
        self,
        req: ExplanationEvaluationRequest,
    ) -> ExplanationEvaluationResponse:
        """Evaluate whether the student understands the topic."""

        def call() -> ExplanationEvaluationResponse:
            raw = self._generate(
                explanation_evaluation_prompt(req)
            )

            status = raw.get("status")

            if status not in {"ready", "needs_improvement"}:
                raise ValueError(
                    "Invalid explanation evaluation status"
                )

            quality = raw.get("understanding_level")

            if quality not in {"Weak", "Okay", "Strong"}:
                raise ValueError(
                    "Invalid understanding level"
                )

            covered = clean_list(
                raw.get("covered_concepts"),
                10,
            )

            missing = clean_list(
                raw.get("missing_concepts"),
                10,
            )

            misconceptions = []

            raw_misconceptions = raw.get("misconceptions", [])

            if not isinstance(raw_misconceptions, list):
                raise ValueError("Invalid misconceptions format")

            for item in raw_misconceptions[:5]:
                if not isinstance(item, dict):
                    continue

                wrong = str(item.get("wrong", "")).strip()
                correction_text = str(
                    item.get("correction", "")
                ).strip()

                if wrong and correction_text:
                    misconceptions.append(
                        Misconception(
                            wrong=wrong[:500],
                            correction=correction_text[:500],
                        )
                    )

            feedback = str(
                raw.get("feedback", "")
            ).strip()

            next_step = str(
                raw.get("next_step", "")
            ).strip()

            correction = str(
                raw.get("correction", "")
            ).strip()

            example = str(
                raw.get("example", "")
            ).strip()

            if not feedback:
                raise ValueError("Missing evaluation feedback")

            if not next_step:
                raise ValueError("Missing next step")

            if status == "needs_improvement" and not correction:
                raise ValueError(
                    "Missing correction for an incomplete explanation"
                )

            attempts_remaining = max(
                0,
                3 - req.attempt_number,
            )

            return ExplanationEvaluationResponse(
                topic=req.topic,
                status=status,
                understanding_level=quality,
                covered_concepts=covered,
                missing_concepts=missing,
                misconceptions=misconceptions,
                feedback=feedback[:1500],
                correction=correction[:2000],
                example=example[:1000],
                next_step=next_step[:500],
                attempt_number=req.attempt_number,
                attempts_remaining=attempts_remaining,
                source="ai",
            )

        return run_with_retry(call)

    # ---------------------------------------------------------
    # Final scorecard
    # ---------------------------------------------------------

    def score(self, req: ScoreRequest) -> Scorecard:
        return run_with_retry(
            lambda: build_scorecard(
                req.topic,
                self._generate(score_prompt(req)),
                "ai",
            )
        )

    # ---------------------------------------------------------
    # Revision recommendations
    # ---------------------------------------------------------

    def recommend(self, req: RecommendRequest) -> RecommendResponse:

        def call() -> RecommendResponse:
            raw = self._generate(recommend_prompt(req))

            recommendations = clean_list(
                raw["recommendations"],
                4,
            )

            if not recommendations:
                raise ValueError("No recommendations returned")

            return RecommendResponse(
                topic=req.topic,
                recommendations=recommendations,
                source="ai",
            )

        return run_with_retry(call)

    # ---------------------------------------------------------
    # Existing conversational tutor
    # ---------------------------------------------------------

    def converse(
        self,
        req: ConversationRequest,
    ) -> ConversationResponse:
        """Ask the next tutor question."""

        asked = sum(
            1 for message in req.history
            if message.role == "tutor"
        )

        def call() -> ConversationResponse:
            raw = self._generate(
                conversation_prompt(req)
            )

            reply = str(
                raw["reply"]
            ).strip()

            if not reply:
                raise ValueError("Empty reply")

            return ConversationResponse(
                reply=reply[:4000],
                turn_count=asked + 1,
                should_continue=True,
                learning_observations=clean_list(
                    raw.get("learning_observations"),
                    5,
                ),
                covered_concepts=clean_list(
                    raw.get("covered_concepts"),
                    10,
                ),
                concepts_to_explore=clean_list(
                    raw.get("concepts_to_explore"),
                    10,
                ),
                question_number=min(asked + 1, 3),
                hint=str(
                    raw.get("hint", "")
                ).strip()[:500],
                source="ai",
            )

        return run_with_retry(call)
