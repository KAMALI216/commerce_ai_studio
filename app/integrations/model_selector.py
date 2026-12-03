"""Model selection, provider priority (Pollinations -> Cloudflare -> OpenRouter -> Gemini), and status diagnostics."""

from dataclasses import dataclass
import logging
import threading
from typing import Any, Callable, Dict, List, Optional

import httpx
from langchain_core.language_models.chat_models import BaseChatModel

from app.config import Settings, get_settings
from app.integrations.cloudflare_client import (
    create_cloudflare_chat_model,
    edit_image_via_cloudflare,
)
from app.integrations.gemini_client import (
    create_gemini_chat_model,
    edit_image_via_gemini,
)
from app.integrations.openrouter_client import (
    create_openrouter_chat_model,
    edit_image_via_openrouter,
)
from app.integrations.pollinations_client import (
    create_pollinations_chat_model,
    edit_image_via_pollinations,
)

logger = logging.getLogger(__name__)

_key_lock = threading.Lock()
_key_offset = 0
_last_used: Dict[str, Dict[str, str]] = {}


def record_last_used(operation: str, provider: str, model: str) -> None:
    """Record the latest provider and model used for diagnostics."""
    _last_used[operation] = {"provider": provider, "model": model}


def get_last_used() -> Dict[str, Dict[str, str]]:
    return dict(_last_used)


def _get_rotated_google_keys(cfg: Settings) -> List[str]:
    """Rotate across configured Google API keys to distribute RPM load."""
    global _key_offset
    keys = cfg.get_all_google_keys()
    if len(keys) <= 1:
        return keys
    with _key_lock:
        start = _key_offset % len(keys)
        _key_offset += 1
    return keys[start:] + keys[:start]


def classify_provider_error(exc: Exception) -> tuple[str, bool]:
    """Classify provider exception into (user_friendly_reason, is_permanent_auth_or_budget_error)."""
    msg = str(exc).lower()
    if "401" in msg or "403" in msg or "unauthorized" in msg or "invalid api key" in msg:
        return ("Authentication failed for AI provider", True)
    if "402" in msg or "insufficient" in msg or "credits" in msg or "balance" in msg:
        return ("Provider credit balance exhausted", True)
    if "429" in msg or "resource_exhausted" in msg or "quota" in msg or "rate limit" in msg:
        return ("Provider rate limit or quota exceeded", True)
    if "503" in msg or "high demand" in msg or "unavailable" in msg:
        return ("Provider temporarily busy (503)", False)
    if "timeout" in msg or "timed out" in msg:
        return ("Provider request timed out", False)
    return ("Provider request failed", False)


class NoProviderAvailableError(RuntimeError):
    """Raised when no AI provider is configured or all providers fail."""


@dataclass
class ProviderCandidate:
    """Represents a configured provider + model candidate."""

    provider: str
    model_name: str
    factory: Callable[[], BaseChatModel]


def get_text_llm_candidates(
    temperature: float = 0.35,
    max_tokens: int = 2500,
    settings: Optional[Settings] = None,
) -> List[ProviderCandidate]:
    """Ordered LLM candidates for text generation: Pollinations -> Cloudflare -> (optional) OpenRouter -> Gemini."""
    cfg = settings or get_settings()
    candidates: List[ProviderCandidate] = []

    def add_pollinations() -> None:
        if cfg.has_pollinations:
            candidates.append(
                ProviderCandidate(
                    provider="pollinations",
                    model_name=cfg.text_pollinations_model,
                    factory=lambda: create_pollinations_chat_model(
                        model_name=cfg.text_pollinations_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    def add_cloudflare() -> None:
        if cfg.has_cloudflare:
            candidates.append(
                ProviderCandidate(
                    provider="cloudflare",
                    model_name=cfg.text_cloudflare_model,
                    factory=lambda: create_cloudflare_chat_model(
                        model_name=cfg.text_cloudflare_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    def add_openrouter() -> None:
        if cfg.enable_openrouter_fallback and cfg.has_openrouter:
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
        if cfg.enable_gemini_fallback and cfg.has_gemini:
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

    builders = {
        "pollinations": add_pollinations,
        "cloudflare": add_cloudflare,
        "openrouter": add_openrouter,
        "gemini": add_gemini,
    }
    preferred = cfg.text_primary_provider
    order = [preferred] + [p for p in ("pollinations", "cloudflare", "openrouter", "gemini") if p != preferred]
    for p in order:
        if p in builders:
            builders[p]()

    if not candidates:
        raise NoProviderAvailableError(
            "No AI text provider is configured. Set POLLINATIONS_API_KEY or CLOUDFLARE credentials in .env."
        )
    return candidates


def get_vision_llm_candidates(
    temperature: float = 0.2,
    max_tokens: int = 1500,
    settings: Optional[Settings] = None,
) -> List[ProviderCandidate]:
    """Ordered multimodal LLM candidates for image analysis: Pollinations -> Cloudflare -> (optional) OpenRouter -> Gemini."""
    cfg = settings or get_settings()
    candidates: List[ProviderCandidate] = []

    def add_pollinations() -> None:
        if cfg.has_pollinations:
            candidates.append(
                ProviderCandidate(
                    provider="pollinations",
                    model_name=cfg.image_analysis_pollinations_model,
                    factory=lambda: create_pollinations_chat_model(
                        model_name=cfg.image_analysis_pollinations_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    def add_cloudflare() -> None:
        if cfg.has_cloudflare:
            candidates.append(
                ProviderCandidate(
                    provider="cloudflare",
                    model_name=cfg.image_analysis_cloudflare_model,
                    factory=lambda: create_cloudflare_chat_model(
                        model_name=cfg.image_analysis_cloudflare_model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                        settings=cfg,
                    ),
                )
            )

    def add_openrouter() -> None:
        if cfg.enable_openrouter_fallback and cfg.has_openrouter:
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

    def add_gemini() -> None:
        if cfg.enable_gemini_fallback and cfg.has_gemini:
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

    builders = {
        "pollinations": add_pollinations,
        "cloudflare": add_cloudflare,
        "openrouter": add_openrouter,
        "gemini": add_gemini,
    }
    preferred = cfg.image_analysis_provider
    order = [preferred] + [p for p in ("pollinations", "cloudflare", "openrouter", "gemini") if p != preferred]
    for p in order:
        if p in builders:
            builders[p]()

    if not candidates:
        raise NoProviderAvailableError(
            "No vision AI provider is configured. Set POLLINATIONS_API_KEY or CLOUDFLARE credentials in .env."
        )
    return candidates


def run_image_edit_with_fallback(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    settings: Optional[Settings] = None,
) -> dict[str, Any]:
    """Execute image editing: Pollinations -> Cloudflare -> (optional) OpenRouter -> Gemini."""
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

    def add_openrouter_editor() -> None:
        if cfg.enable_openrouter_fallback and cfg.has_openrouter:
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

    def add_gemini_editor() -> None:
        if cfg.enable_gemini_fallback and cfg.has_gemini:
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

    builders = {
        "pollinations": add_pollinations_editor,
        "cloudflare": add_cloudflare_editor,
        "openrouter": add_openrouter_editor,
        "gemini": add_gemini_editor,
    }
    preferred = cfg.image_edit_provider
    order = [preferred] + [p for p in ("pollinations", "cloudflare", "openrouter", "gemini") if p != preferred]
    for p in order:
        if p in builders:
            builders[p]()

    if not attempts:
        raise NoProviderAvailableError(
            "No image-editing provider is configured. Set POLLINATIONS_API_KEY or CLOUDFLARE credentials in .env."
        )

    friendly_reasons: List[str] = []
    for provider, model_name, fn in attempts:
        try:
            edited_bytes, notes = fn()
            record_last_used("edit", provider, model_name)
            return {
                "image_bytes": edited_bytes,
                "notes": notes,
                "provider": provider,
                "model": model_name,
            }
        except Exception as exc:
            reason, _ = classify_provider_error(exc)
            logger.warning("Image edit failed for %s (%s): %s", provider, model_name, exc)
            friendly_reasons.append(f"{provider}: {reason}")

    raise RuntimeError(
        "Image enhancement could not complete right now (" + "; ".join(friendly_reasons) + "). Please retry."
    )


def check_provider_statuses(settings: Optional[Settings] = None) -> Dict[str, Any]:
    """Verify live connectivity & configuration for each provider without exposing secrets."""
    cfg = settings or get_settings()
    statuses: Dict[str, Dict[str, Any]] = {}

    # 1. Pollinations
    if not cfg.has_pollinations or cfg.pollinations_api_key is None:
        statuses["pollinations"] = {"status": "Not configured", "detail": "POLLINATIONS_API_KEY missing"}
    else:
        try:
            r = httpx.get(
                "https://gen.pollinations.ai/v1/models",
                headers={"Authorization": f"Bearer {cfg.pollinations_api_key.get_secret_value()}"},
                timeout=6.0,
            )
            statuses["pollinations"] = {
                "status": "Available" if r.status_code == 200 else "Unavailable",
                "detail": f"HTTP {r.status_code}",
                "models": {
                    "text": cfg.text_pollinations_model,
                    "vision": cfg.image_analysis_pollinations_model,
                    "image_edit": cfg.image_edit_pollinations_model,
                },
            }
        except Exception as exc:
            statuses["pollinations"] = {"status": "Unavailable", "detail": type(exc).__name__}

    # 2. Cloudflare Workers AI
    if not cfg.has_cloudflare or cfg.cloudflare_api_token is None or cfg.cloudflare_account_id is None:
        statuses["cloudflare"] = {"status": "Not configured", "detail": "Cloudflare credentials missing"}
    else:
        try:
            r = httpx.get(
                f"https://api.cloudflare.com/client/v4/accounts/{cfg.cloudflare_account_id}/ai/models/search?per_page=1",
                headers={"Authorization": f"Bearer {cfg.cloudflare_api_token.get_secret_value()}"},
                timeout=6.0,
            )
            statuses["cloudflare"] = {
                "status": "Available" if r.status_code == 200 else "Unavailable",
                "detail": f"HTTP {r.status_code}",
                "models": {
                    "text": cfg.text_cloudflare_model,
                    "vision": cfg.image_analysis_cloudflare_model,
                    "image_edit": cfg.image_edit_cloudflare_model,
                },
            }
        except Exception as exc:
            statuses["cloudflare"] = {"status": "Unavailable", "detail": type(exc).__name__}

    # 3. OpenRouter (optional)
    if not cfg.has_openrouter:
        statuses["openrouter"] = {"status": "Not configured", "detail": "OPENROUTER_API_KEY missing"}
    elif not cfg.enable_openrouter_fallback:
        statuses["openrouter"] = {"status": "Unavailable", "detail": "Disabled by default (ENABLE_OPENROUTER_FALLBACK=false)"}
    else:
        statuses["openrouter"] = {"status": "Available", "detail": "Configured as fallback"}

    # 4. Gemini (optional last fallback)
    if not cfg.has_gemini:
        statuses["gemini"] = {"status": "Not configured", "detail": "GOOGLE_API_KEY missing"}
    elif not cfg.enable_gemini_fallback:
        statuses["gemini"] = {"status": "Unavailable", "detail": "Disabled by default (ENABLE_GEMINI_FALLBACK=false)"}
    else:
        statuses["gemini"] = {"status": "Available", "detail": "Configured as last fallback"}

    return {
        "providers": statuses,
        "last_used": get_last_used(),
    }
