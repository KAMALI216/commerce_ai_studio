"""Cloudflare Workers AI image-editing integration."""

import base64
from typing import Optional, Tuple

import httpx

from app.config import Settings, get_settings


class CloudflareNotConfiguredError(RuntimeError):
    """Raised when CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID is missing."""


def edit_image_via_cloudflare(
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    model_name: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> Tuple[bytes, str]:
    """Edit an image using Cloudflare Workers AI image-to-image model (e.g. flux-2-klein-4b).

    Returns (edited_image_bytes, text_notes).
    """
    cfg = settings or get_settings()
    if (
        not cfg.has_cloudflare
        or cfg.cloudflare_api_token is None
        or cfg.cloudflare_account_id is None
    ):
        raise CloudflareNotConfiguredError(
            "CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are not configured in .env."
        )

    target_model = model_name or cfg.image_edit_cloudflare_model
    url = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{cfg.cloudflare_account_id}/ai/run/{target_model}"
    )
    ext = "png" if "png" in mime_type else ("webp" if "webp" in mime_type else "jpg")

    with httpx.Client(timeout=cfg.request_timeout_seconds) as client:
        response = client.post(
            url,
            headers={
                "Authorization": f"Bearer {cfg.cloudflare_api_token.get_secret_value()}"
            },
            files={"input_image_0": (f"product.{ext}", image_bytes, mime_type)},
            data={"prompt": prompt},
        )

    if response.status_code >= 400:
        raise RuntimeError(
            f"Cloudflare Workers AI failed with HTTP {response.status_code}: "
            f"{response.text[:300]}"
        )

    content_type = response.headers.get("content-type", "")
    if content_type.startswith("image/"):
        return response.content, f"Edited via Cloudflare Workers AI ({target_model})."

    payload = response.json()
    result = payload.get("result") or {}
    b64_image = result.get("image")
    if b64_image:
        return base64.b64decode(b64_image), f"Edited via Cloudflare Workers AI ({target_model})."

    raise RuntimeError(
        f"Cloudflare model '{target_model}' did not return image data: {str(payload)[:200]}"
    )
