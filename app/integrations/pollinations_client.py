"""Pollinations.ai integration for text, vision analysis, and image editing."""

import base64
from typing import Optional, Tuple

import httpx
from langchain_openai import ChatOpenAI

from app.config import Settings, get_settings


class PollinationsNotConfiguredError(RuntimeError):
    """Raised when POLLINATIONS_API_KEY is missing or placeholder."""


def create_pollinations_chat_model(
    model_name: Optional[str] = None,
    temperature: float = 0.35,
    max_tokens: Optional[int] = 2048,
    settings: Optional[Settings] = None,
) -> ChatOpenAI:
    """Create a configured LangChain ChatOpenAI instance pointed at Pollinations."""
    cfg = settings or get_settings()
    if not cfg.has_pollinations or cfg.pollinations_api_key is None:
        raise PollinationsNotConfiguredError(
            "POLLINATIONS_API_KEY is not configured. Set it in your .env file."
        )

    return ChatOpenAI(
        model=model_name or cfg.text_pollinations_model,
        api_key=cfg.pollinations_api_key.get_secret_value(),
        base_url="https://gen.pollinations.ai/v1",
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=min(cfg.request_timeout_seconds, 45),
        max_retries=1,
    )


def edit_image_via_pollinations(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    model_name: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> Tuple[bytes, str]:
    """Edit an image using Pollinations.ai /v1/images/edits endpoint.

    Returns (edited_image_bytes, text_notes).
    """
    cfg = settings or get_settings()
    if not cfg.has_pollinations or cfg.pollinations_api_key is None:
        raise PollinationsNotConfiguredError(
            "POLLINATIONS_API_KEY is not configured. Set it in your .env file."
        )

    target_model = model_name or cfg.image_edit_pollinations_model
    ext = "png" if "png" in mime_type else ("webp" if "webp" in mime_type else "jpg")

    with httpx.Client(timeout=cfg.request_timeout_seconds) as client:
        response = client.post(
            "https://gen.pollinations.ai/v1/images/edits",
            headers={
                "Authorization": f"Bearer {cfg.pollinations_api_key.get_secret_value()}"
            },
            files={"image": (f"product.{ext}", image_bytes, mime_type)},
            data={
                "model": target_model,
                "prompt": prompt,
                "response_format": "b64_json",
            },
        )

    if response.status_code >= 400:
        raise RuntimeError(
            f"Pollinations image editing failed with HTTP {response.status_code}: "
            f"{response.text[:300]}"
        )

    content_type = response.headers.get("content-type", "")
    if content_type.startswith("image/"):
        return response.content, f"Edited via Pollinations ({target_model})."

    data = response.json()
    items = data.get("data") or []
    if items and isinstance(items[0], dict):
        b64_json = items[0].get("b64_json")
        if b64_json:
            return base64.b64decode(b64_json), f"Edited via Pollinations ({target_model})."
        img_url = items[0].get("url")
        if img_url:
            with httpx.Client(timeout=cfg.request_timeout_seconds) as dl:
                img_resp = dl.get(img_url)
                img_resp.raise_for_status()
                return img_resp.content, f"Edited via Pollinations ({target_model})."

    raise RuntimeError(
        f"Pollinations model '{target_model}' did not return image data."
    )
