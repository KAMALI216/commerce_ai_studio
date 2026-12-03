"""OpenRouter integration using LangChain ChatOpenAI (OpenRouter endpoint) and HTTP image API."""

import base64
from typing import Any, Dict, Optional, Tuple

import httpx
from langchain_openai import ChatOpenAI

from app.config import Settings, get_settings


class OpenRouterNotConfiguredError(RuntimeError):
    """Raised when OPENROUTER_API_KEY is missing or placeholder."""


def create_openrouter_chat_model(
    model_name: Optional[str] = None,
    temperature: float = 0.4,
    max_tokens: Optional[int] = 2048,
    settings: Optional[Settings] = None,
) -> ChatOpenAI:
    """Create a configured LangChain ChatOpenAI instance pointed at OpenRouter."""
    cfg = settings or get_settings()
    if not cfg.has_openrouter or cfg.openrouter_api_key is None:
        raise OpenRouterNotConfiguredError(
            "OPENROUTER_API_KEY is not configured. Set it in your .env file."
        )

    return ChatOpenAI(
        model=model_name or cfg.text_openrouter_model,
        api_key=cfg.openrouter_api_key.get_secret_value(),
        base_url="https://openrouter.ai/api/v1",
        temperature=temperature,
        max_tokens=max_tokens,
        timeout=min(cfg.request_timeout_seconds, 45),
        max_retries=1,
    )


def edit_image_via_openrouter(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    model_name: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> Tuple[bytes, str]:
    """Edit an image using an image-output-capable OpenRouter model.

    Returns (edited_image_bytes, text_notes).
    """
    cfg = settings or get_settings()
    if not cfg.has_openrouter or cfg.openrouter_api_key is None:
        raise OpenRouterNotConfiguredError(
            "OPENROUTER_API_KEY is not configured. Set it in your .env file."
        )

    target_model = model_name or cfg.image_edit_openrouter_model
    b64_image = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{mime_type};base64,{b64_image}"

    payload: Dict[str, Any] = {
        "model": target_model,
        "modalities": ["image", "text"],
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": data_url}},
                ],
            }
        ],
    }

    headers = {
        "Authorization": f"Bearer {cfg.openrouter_api_key.get_secret_value()}",
        "Content-Type": "application/json",
    }

    with httpx.Client(timeout=cfg.request_timeout_seconds) as client:
        response = client.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers=headers,
            json=payload,
        )

    if response.status_code >= 400:
        raise RuntimeError(
            f"OpenRouter image editing failed with HTTP {response.status_code}: "
            f"{response.text[:300]}"
        )

    data = response.json()
    choices = data.get("choices") or []
    if not choices:
        raise RuntimeError("OpenRouter returned no choices for image editing.")

    message = choices[0].get("message") or {}
    text_notes = message.get("content") or ""
    if isinstance(text_notes, list):
        text_notes = " ".join(
            part.get("text", "") for part in text_notes if isinstance(part, dict)
        )

    # OpenRouter returns generated images in message["images"]
    images = message.get("images") or []
    for img in images:
        url = ""
        if isinstance(img, dict):
            url = (img.get("image_url") or {}).get("url", "") or img.get("url", "")
        if url.startswith("data:image/") and ";base64," in url:
            _, b64_part = url.split(";base64,", 1)
            return base64.b64decode(b64_part), str(text_notes)

    raise RuntimeError(
        f"OpenRouter model '{target_model}' did not return an edited image. "
        "Ensure the selected model supports image output."
    )
