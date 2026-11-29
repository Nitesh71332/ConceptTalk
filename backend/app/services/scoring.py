"""Server-side scoring rules. The model's own total is NEVER trusted."""
from typing import Callable, TypeVar

from pydantic import ValidationError

from ..llm.adapter import ProviderError
from ..schemas import CategoryScores, Misconception, Scorecard

T = TypeVar("T")
CAPS = {"correctness": 40, "completeness": 30, "reasoning": 20, "application": 10}
QUALITIES = ("Weak", "Okay", "Strong")


def derive_quality(reasoning_points: int) -> str:
    ratio = reasoning_points / CAPS["reasoning"]
    return "Strong" if ratio >= 0.7 else "Okay" if ratio >= 0.35 else "Weak"


def build_scorecard(topic: str, raw: dict, source: str) -> Scorecard:
    """Validate, clamp each category to its cap and recompute the total."""
    cats = raw["category_scores"]
    clean = {k: max(0, min(cap, int(round(float(cats[k]))))) for k, cap in CAPS.items()}
    total = sum(clean.values())

    quality = raw.get("reasoning_quality")
    if quality not in QUALITIES:
        quality = derive_quality(clean["reasoning"])

    def texts(key: str) -> list[str]:
        return [str(x).strip() for x in raw.get(key, []) if str(x).strip()]

    reasons = texts("lost_points_reasons")
    if not reasons and total < 100:
        reasons = [f"{100 - total} points were lost across the categories; see the missing concepts."]
    recs = texts("recommendations")[:4] or ["Explain this topic again without looking at your notes."]

    return Scorecard(
        topic=topic,
        score=total,
        category_scores=CategoryScores(**clean),
        covered_concepts=texts("covered_concepts"),
        missing_concepts=texts("missing_concepts"),
        misconceptions=[
            Misconception(wrong=str(m.get("wrong", "")), correction=str(m.get("correction", "")))
            for m in raw.get("misconceptions", []) if isinstance(m, dict)
        ],
        lost_points_reasons=reasons,
        reasoning_quality=quality,
        recommendations=recs,
        source=source,
    )


def run_with_retry(fn: Callable[[], T], attempts: int = 2) -> T:
    """Call fn; if the AI output is invalid, retry once, then fail clearly."""
    last: Exception | None = None
    for _ in range(attempts):
        try:
            return fn()
        except (ValidationError, ValueError, KeyError, TypeError) as exc:
            last = exc
    raise ProviderError("The AI returned an unusable answer twice. Your session is saved - please try again.") from last
