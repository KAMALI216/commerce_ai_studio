"""FastAPI endpoint tests for CommerceAIStudio Web & Mobile backends."""

import asyncio
import io
from unittest.mock import patch

import httpx
from PIL import Image

from app.main import app
from app.text_enhancement.generator import TextEnhancementOutput
from app.text_enhancement.schemas import EnhancedProductText


def _request(method: str, url: str, **kwargs) -> httpx.Response:
    async def _do():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, url, **kwargs)

    return asyncio.run(_do())


def _sample_image_bytes() -> bytes:
    img = Image.new("RGB", (600, 600), color=(40, 100, 170))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_meta_and_brand_assets():
    res = _request("GET", "/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert "providers_configured" in body["data"]["config"]
    assert "openrouter_api_key" not in str(body).lower()
    assert "pollinations_api_key" not in str(body).lower()

    meta_res = _request("GET", "/api/meta")
    assert meta_res.status_code == 200
    meta = meta_res.json()["data"]
    assert "Electronics and Gadgets" in meta["categories"]

    logo_res = _request("GET", "/brand/logo.png")
    assert logo_res.status_code == 200
    name_res = _request("GET", "/brand/name.png")
    assert name_res.status_code == 200


def test_generate_description_rejects_empty_payload():
    res = _request("POST", "/api/description/generate", json={"preferred_language": "English"})
    assert res.status_code == 422
    body = res.json()
    assert body["success"] is False
    assert body["error"]


def test_generate_description_returns_simplified_10_sections():
    mock_out = TextEnhancementOutput(
        content=EnhancedProductText(
            seo_title="Ergonomic Wireless Mouse - 2.4GHz Silent Click",
            short_description="Compact wireless mouse with silent clicks for office and travel.",
            detailed_description="An ergonomic wireless mouse designed for quiet productivity.",
            key_highlights=["2.4GHz wireless connection", "Silent click buttons"],
            features_and_benefits=["Quiet operation for shared workspaces"],
            materials_and_details="Matte ABS body (based on provided info).",
            seo_keywords=["wireless mouse", "silent mouse"],
            search_tags=["mouse", "wireless", "electronics"],
            meta_title="Ergonomic Wireless Mouse",
            meta_description="Compact 2.4GHz wireless mouse with silent click buttons.",
            missing_info_notes=["DPI range and battery type were not provided."],
            language="Tamil",
        ),
        provider="openrouter",
        model="google/gemini-3.8-flash",
    )

    with patch("app.services.enhancement_service.enhance_product_text", return_value=mock_out):
        res = _request(
            "POST",
            "/api/description/generate",
            json={
                "product_name": "Ergonomic Wireless Mouse",
                "product_category": "Electronics and Gadgets",
                "preferred_language": "Tamil",
                "writing_tone": "Professional",
            },
        )

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    content = body["data"]["editable_content"]
    assert content["language"] == "Tamil"
    assert "specifications_summary" not in content
    assert "usage_suggestions" not in content
    assert "target_audience_description" not in content


def test_enhance_image_rejects_unsupported_file_type():
    res = _request(
        "POST",
        "/api/image/enhance",
        files={"image": ("bad.txt", b"hello world", "text/plain")},
        data={
            "product_category": "Footwear",
            "enhancement_options": '["White background"]',
        },
    )
    assert res.status_code == 400
    body = res.json()
    assert body["success"] is False
    assert "Unsupported file extension" in body["error"]


def test_analyze_image_returns_503_when_no_keys_configured():
    with (
        patch("app.config.Settings.has_pollinations", False),
        patch("app.config.Settings.has_cloudflare", False),
        patch("app.config.Settings.has_gemini", False),
        patch("app.config.Settings.has_openrouter", False),
        patch("app.config.Settings.get_all_google_keys", return_value=[]),
    ):
        res = _request(
            "POST",
            "/api/image/analyze",
            files={"image": ("shoe.png", _sample_image_bytes(), "image/png")},
        )
    assert res.status_code == 503
    body = res.json()
    assert body["success"] is False
    assert "No vision AI provider is configured" in body["error"]
