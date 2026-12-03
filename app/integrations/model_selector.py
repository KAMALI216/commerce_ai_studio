"""Model selection and provider fallback orchestration with round-robin key rotation."""

from dataclasses import dataclass
import threading
from typing import Any, Callable, List, Optional

from langchain_core.language_models.chat_models import BaseChatModel

from app.config import Settings, get_settings
from app.integrations.cloudflare_client import edit_image_via_cloudflare
from app.integrations.gemini_client import (
    create_gemini_chat_model,
    edit_image_via_gemini,
)
from app.integrations.openrouter_client import (
    create_openrouter_chat_model,
    edit_image_via_openrouter,
)
from app.integrations.pollinations_client import edit_image_via_pollinations


_key_lock = threading.Lock()
_key_offset = 0


def _get_rotated_google_keys(cfg: Settings) -> List[str]:
    """Rotate across configured Google API keys to distribute RPM load and improve speed."""
    global _key_offset
    keys = cfg.get_all_google_keys()
    if len(keys) <= 1:
        return keys
    with _key_lock:
        start = _key_offset % len(keys)
        _key_offset += 1
    return keys[start:] + keys[:start]


class NoProviderAvailableError(RuntimeError):
    """Raised when no AI provider is configured or all providers fail."""


@dataclass
class ProviderCandidate:
    """Represents a configured provider + model candidate."""

    provider: str
    model_name: str
    factory: Callable[[], BaseChatModel]


def get_text_llm_candidates(
    temperature: float = 0.4,
    max_tokens: int = 2500,
    settings: Optional[Settings] = None,
) -> List[ProviderCandidate]:
    """Return ordered list of LLM candidates for text enhancement (primary + fallback)."""
    cfg = settings or get_settings()
    candidates: List[ProviderCandidate] = []

    def add_openrouter() -> None:
        if cfg.has_openrouter:
            candidates.append(
                ProviderCandidate(
                    provider="openrouter",
                    model_name=cfg.text_openrouter_model,
                    factory=lambda: create_openrouter_chat_model(
                        model_name=cfg.text_openrouter_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    def add_gemini() -> None:
        for idx, key in enumerate(_get_rotated_google_keys(cfg)):
            suffix = "" if idx == 0 else f"#{idx + 1}"
            candidates.append(
                ProviderCandidate(
                    provider=f"gemini{suffix}",
                    model_name=cfg.text_gemini_model,
                    factory=lambda k=key: create_gemini_chat_model(
                        model_name=cfg.text_gemini_model,
                        temperature=temperature,
                        max_output_tokens=max_tokens,
                        api_key=k,
                        settings=cfg,
                    ),
                )
            )

    if cfg.text_primary_provider == "gemini":
        add_gemini()
        add_openrouter()
    else:
        add_openrouter()
        add_gemini()

    if not candidates:
        raise NoProviderAvailableError(
            "No AI provider is configured. Add OPENROUTER_API_KEY or GOOGLE_API_KEY to .env."
        )
    return candidates


def get_vision_llm_candidates(
    temperature: float = 0.2,
    max_tokens: int = 1500,
    settings: Optional[Settings] = None,
) -> List[ProviderCandidate]:
    """Return ordered list of multimodal LLM candidates for image analysis."""
    cfg = settings or get_settings()
    candidates: List[ProviderCandidate] = []

    def add_gemini() -> None:
        for idx, key in enumerate(_get_rotated_google_keys(cfg)):
            suffix = "" if idx == 0 else f"#{idx + 1}"
            candidates.append(
                ProviderCandidate(
                    provider=f"gemini{suffix}",
                    model_name=cfg.image_analysis_gemini_model,
                    factory=lambda k=key: create_gemini_chat_model(
                        model_name=cfg.image_analysis_gemini_model,
                        temperature=temperature,
                        max_output_tokens=max_tokens,
                        api_key=k,
                        settings=cfg,
                    ),
                )
            )

    def add_openrouter() -> None:
        if cfg.has_openrouter:
            candidates.append(
                ProviderCandidate(
                    provider="openrouter",
                    model_name=cfg.image_analysis_openrouter_model,
                    factory=lambda: create_openrouter_chat_model(
                        model_name=cfg.image_analysis_openrouter_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    if cfg.image_analysis_provider == "openrouter":
        add_openrouter()
        add_gemini()
    else:
        add_gemini()
        add_openrouter()

    if not candidates:
        raise NoProviderAvailableError(
            "No multimodal AI provider is configured. Add GOOGLE_API_KEY or OPENROUTER_API_KEY to .env."
        )
    return candidates


def run_image_edit_with_fallback(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    settings: Optional[Settings] = None,
) -> dict[str, Any]:
    """Execute image editing using an image-editing-capable model with provider fallback."""
    cfg = settings or get_settings()
    attempts: List[tuple[str, str, Callable[[], tuple[bytes, str]]]] = []

    def add_pollinations_editor() -> None:
        if cfg.has_pollinations:
            attempts.append(
                (
                    "pollinations",
                    cfg.image_edit_pollinations_model,
                    lambda: edit_image_via_pollinations(
                        image_bytes=image_bytes,
                        mime_type=mime_type,
                        prompt=prompt,
                        model_name=cfg.image_edit_pollinations_model,
                        settings=cfg,
                    ),
                )
            )

    def add_cloudflare_editor() -> None:
        if cfg.has_cloudflare:
            attempts.append(
                (
                    "cloudflare",
                    cfg.image_edit_cloudflare_model,
                    lambda: edit_image_via_cloudflare(
                        image_bytes=image_bytes,
                        mime_type=mime_type,
                        prompt=prompt,
                        model_name=cfg.image_edit_cloudflare_model,
                        settings=cfg,
                    ),
                )
            )

    def add_gemini_editor() -> None:
        if cfg.has_gemini:
            attempts.append(
                (
                    "gemini",
                    cfg.image_edit_gemini_model,
                    lambda: edit_image_via_gemini(
                        image_bytes=image_bytes,
                        prompt=prompt,
                        model_name=cfg.image_edit_gemini_model,
                        settings=cfg,
                    ),
                )
            )

    def add_openrouter_editor() -> None:
        if cfg.has_openrouter:
            attempts.append(
                (
                    "openrouter",
                    cfg.image_edit_openrouter_model,
                    lambda: edit_image_via_openrouter(
                        image_bytes=image_bytes,
                        mime_type=mime_type,
                        prompt=prompt,
                        model_name=cfg.image_edit_openrouter_model,
                        settings=cfg,
                    ),
                )
            )

    builders = {
        "pollinations": add_pollinations_editor,
        "cloudflare": add_cloudflare_editor,
        "gemini": add_gemini_editor,
        "openrouter": add_openrouter_editor,
    }
    preferred = cfg.image_edit_provider
    order = [preferred] + [p for p in ("pollinations", "cloudflare", "gemini", "openrouter") if p != preferred]
    for p in order:
        if p in builders:
            builders[p]()

    if not attempts:
        raise NoProviderAvailableError(
            "No image-editing provider is configured. Add POLLINATIONS_API_KEY, "
            "CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID, GOOGLE_API_KEY, or OPENROUTER_API_KEY to .env."
        )

    errors: List[str] = []
    for provider, model_name, fn in attempts:
        try:
            edited_bytes, notes = fn()
            return {
                "image_bytes": edited_bytes,
                "notes": notes,
                "provider": provider,
                "model": model_name,
            }
        except Exception as exc:
            errors.append(f"{provider} ({model_name}): {exc}")

    raise RuntimeError("All image-editing providers failed: " + " | ".join(errors))
