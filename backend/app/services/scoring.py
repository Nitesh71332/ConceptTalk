
"""Server-side scoring rules. The model's own total is NEVER trusted."""

import math
from typing import Any, Callable, TypeVar

from pydantic import ValidationError

from ..llm.adapter import ProviderError
from ..schemas import CategoryScores, Misconception, Scorecard


T = TypeVar("T")

CAPS = {
    "correctness": 40,
    "completeness": 30,
    "reasoning": 20,
    "application": 10,
}


def clean_list(value: Any, limit: int = 10) -> list[str]:
    """Convert provider output into a clean list of non-empty strings."""
    if limit <= 0:
        return []

    if isinstance(value, str):
        value = [value]

    if not isinstance(value, (list, tuple)):
        return []

    result = []
    seen = set()

    for item in value:
        if isinstance(item, bool):
            continue

        if isinstance(item, float) and not math.isfinite(item):
            continue

        if not isinstance(item, (str, int, float)):
            continue

        cleaned = str(item).strip()

        if not cleaned:
            continue

        normalized = cleaned.casefold()

        if normalized in seen:
            continue

        seen.add(normalized)
        result.append(cleaned)

        if len(result) >= limit:
            break

    return result


def _clean_score(value: Any, cap: int) -> int:
    """Validate, round and clamp one category score."""
    if isinstance(value, bool):
        raise ValueError("Boolean values are not valid scores.")

    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError("Invalid category score.") from exc

    if not math.isfinite(number):
        raise ValueError("Category scores must be finite numbers.")

    return max(0, min(cap, int(round(number))))


def derive_quality(reasoning_points: int) -> str:
    """Derive reasoning quality from the validated reasoning score."""
    ratio = reasoning_points / CAPS["reasoning"]

    if ratio >= 0.70:
        return "Strong"

    if ratio >= 0.35:
        return "Okay"

    return "Weak"


def _clean_misconceptions(value: Any) -> list[Misconception]:
    """Keep only complete, valid misconception pairs."""
    if not isinstance(value, list):
        return []

    result = []

    for item in value:
        if not isinstance(item, dict):
            continue

        wrong = item.get("wrong")
        correction = item.get("correction")

        if not isinstance(wrong, str):
            continue

        if not isinstance(correction, str):
            continue

        wrong = wrong.strip()[:500]
        correction = correction.strip()[:500]

        if not wrong or not correction:
            continue

        result.append(
            Misconception(
                wrong=wrong,
                correction=correction,
            )
        )

        if len(result) >= 5:
            break

    return result


def build_scorecard(
    topic: str,
    raw: dict,
    source: str,
) -> Scorecard:
    """Validate scores and calculate the final total on the server."""
    if not isinstance(raw, dict):
        raise ValueError("The scoring provider returned invalid data.")

    categories = raw.get("category_scores")

    if not isinstance(categories, dict):
        raise ValueError("Missing or invalid category_scores.")

    clean_scores = {
        name: _clean_score(categories[name], cap)
        for name, cap in CAPS.items()
    }

    # Never trust a total calculated by the language model.
    total = sum(clean_scores.values())

    # Derive this label from the actual validated reasoning score.
    quality = derive_quality(clean_scores["reasoning"])

    reasons = clean_list(
        raw.get("lost_points_reasons"),
        limit=10,
    )

    if not reasons and total < 100:
        reasons = [
            f"{100 - total} points were lost across the categories. "
            "Review the missing concepts and explanations."
        ]

    recommendations = clean_list(
        raw.get("recommendations"),
        limit=4,
    )

    if not recommendations:
        recommendations = [
            "Explain this topic again without looking at your notes."
        ]

    return Scorecard(
        topic=topic,
        score=total,
        category_scores=CategoryScores(**clean_scores),
        covered_concepts=clean_list(
            raw.get("covered_concepts"),
            limit=10,
        ),
        missing_concepts=clean_list(
            raw.get("missing_concepts"),
            limit=10,
        ),
        misconceptions=_clean_misconceptions(
            raw.get("misconceptions")
        ),
        lost_points_reasons=reasons,
        reasoning_quality=quality,
        recommendations=recommendations,
        source=source,
    )


def run_with_retry(
    fn: Callable[[], T],
    attempts: int = 2,
) -> T:
    """Retry invalid provider output, then return a safe error."""
    if attempts < 1:
        raise ValueError("attempts must be at least 1")

    last_error: Exception | None = None

    for _ in range(attempts):
        try:
            return fn()

        except (
            ValidationError,
            ValueError,
            KeyError,
            TypeError,
            OverflowError,
            AttributeError,
        ) as exc:
            last_error = exc

    raise ProviderError(
        "The AI returned an unusable answer after multiple attempts. "
        "Please try again."
    ) from last_error
