import os
from functools import lru_cache

from .adapter import LLMProvider
from .demo_provider import DemoProvider
from .gemini_provider import GeminiProvider


@lru_cache(maxsize=1)
def get_provider() -> LLMProvider:
    """No key (or LLM_PROVIDER=demo) -> labelled Demo mode. Otherwise real AI."""
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if os.getenv("LLM_PROVIDER", "auto").lower() == "demo" or not key:
        return DemoProvider()
    return GeminiProvider(key, os.getenv("GEMINI_MODEL", "gemini-2.5-flash"))
