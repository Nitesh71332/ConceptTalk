
import os
from functools import lru_cache

from .adapter import LLMProvider, ProviderError
from .demo_provider import DemoProvider
from .gemini_provider import GeminiProvider


@lru_cache(maxsize=1)
def get_provider() -> LLMProvider:
    """Choose the provider once, using environment configuration."""

    mode = os.getenv("LLM_PROVIDER", "auto").strip().lower()
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

    if mode not in {"auto", "demo", "gemini"}:
        raise ProviderError(
            "Invalid LLM_PROVIDER. Use 'auto', 'demo', or 'gemini'."
        )

    if mode == "demo":
        return DemoProvider()

    if mode == "gemini" and not api_key:
        raise ProviderError(
            "LLM_PROVIDER is set to gemini, but GEMINI_API_KEY is missing."
        )

    if mode == "auto" and not api_key:
        return DemoProvider()

    if not model:
        raise ProviderError("GEMINI_MODEL cannot be empty.")

    return GeminiProvider(api_key, model)
