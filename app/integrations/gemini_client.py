"""Google Gemini integration using LangChain ChatGoogleGenerativeAI and google-genai."""

import io
from typing import Optional, Tuple

from google import genai
from google.genai import types
from langchain_google_genai import ChatGoogleGenerativeAI
from PIL import Image

from app.config import Settings, get_settings


class GeminiNotConfiguredError(RuntimeError):
    """Raised when GOOGLE_API_KEY is missing or placeholder."""


def create_gemini_chat_model(
    model_name: Optional[str] = None,
    temperature: float = 0.4,
    max_output_tokens: Optional[int] = 2048,
    api_key: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> ChatGoogleGenerativeAI:
    """Create a configured LangChain ChatGoogleGenerativeAI instance."""
    cfg = settings or get_settings()
    keys = cfg.get_all_google_keys()
    chosen_key = api_key or (keys[0] if keys else None)
    if not chosen_key:
        raise GeminiNotConfiguredError(
            "GOOGLE_API_KEY is not configured. Set it in your .env file."
        )

    return ChatGoogleGenerativeAI(
        model=model_name or cfg.text_gemini_model,
        google_api_key=chosen_key,
        temperature=temperature,
        max_output_tokens=max_output_tokens,
        timeout=min(cfg.request_timeout_seconds, 30),
        max_retries=1,
    )


def edit_image_via_gemini(
    image_bytes: bytes,
    prompt: str,
    model_name: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> Tuple[bytes, str]:
    """Edit an image using a Gemini native image-editing model (e.g., gemini-2.5-flash-image).

    Supports automatic failover across configured Google API keys.
    Returns (edited_image_bytes, text_notes).
    """
    cfg = settings or get_settings()
    keys = cfg.get_all_google_keys()
    if not keys:
        raise GeminiNotConfiguredError(
            "GOOGLE_API_KEY is not configured. Set it in your .env file."
        )

    target_model = model_name or cfg.image_edit_gemini_model
    pil_image = Image.open(io.BytesIO(image_bytes))
    last_error: Optional[Exception] = None

    for key in keys:
        try:
            client = genai.Client(api_key=key)
            response = client.models.generate_content(
                model=target_model,
                contents=[prompt, pil_image],
                config=types.GenerateContentConfig(
                    response_modalities=["TEXT", "IMAGE"],
                ),
            )

            text_parts = []
            edited_bytes: Optional[bytes] = None

            candidates = getattr(response, "candidates", None) or []
            for candidate in candidates:
                content = getattr(candidate, "content", None)
                parts = getattr(content, "parts", None) or []
                for part in parts:
                    if getattr(part, "text", None):
                        text_parts.append(part.text)
                    inline_data = getattr(part, "inline_data", None)
                    if inline_data and getattr(inline_data, "data", None):
                        edited_bytes = inline_data.data

            if edited_bytes:
                return edited_bytes, "\n".join(text_parts).strip()

            raise RuntimeError(
                f"Gemini model '{target_model}' completed but returned no image data."
            )
        except Exception as exc:
            last_error = exc
            continue

    raise RuntimeError(f"Gemini image editing failed: {last_error}")
