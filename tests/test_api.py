"""FastAPI endpoint tests for Artifex AI Product Image & Text Enhancement Studio."""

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
    img = Image.new("RGB", (600, 600), color=(165, 85, 55))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_studio_ui_serves_html():
    res = _request("GET", "/")
    assert res.status_code == 200
    assert "Artifex AI Product Image & Text Enhancement Studio" in res.text


def test_health_endpoint_does_not_expose_keys():
    res = _request("GET", "/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert "providers_configured" in body["data"]["config"]
    assert "openrouter_api_key" not in str(body).lower()
    assert "google_api_key" not in str(body).lower()


def test_enhance_text_rejects_empty_payload():
    res = _request("POST", "/enhance/text", json={"preferred_language": "English"})
    assert res.status_code == 422
    body = res.json()
    assert body["success"] is False
    assert body["error"]


def test_enhance_text_returns_structured_editable_response():
    mock_out = TextEnhancementOutput(
        content=EnhancedProductText(
            improved_title="Handwoven Cotton Saree with Traditional Border",
            short_description="Soft handloom cotton saree woven by an artisan.",
            detailed_description="A handwoven cotton saree featuring a traditional woven border.",
            key_highlights=["100% handloom cotton", "Woven border"],
            materials_and_craftsmanship="Woven on a handloom using cotton yarn.",
            usage_suggestions="Ideal for daily wear and festive occasions.",
            artisan_craft_story="Woven by a handloom artisan.",
            seo_keywords=["handwoven saree", "cotton handloom saree"],
            suggested_tags=["handloom", "saree", "cotton"],
            missing_info_notes=["Length and blouse piece details were not provided."],
            language="Tamil",
        ),
        provider="openrouter",
        model="google/gemini-2.5-flash",
    )

    with patch("app.services.enhancement_service.enhance_product_text", return_value=mock_out):
        res = _request(
            "POST",
            "/enhance/text",
            json={
                "product_name": "Handwoven Cotton Saree",
                "original_description": "Soft cotton saree woven on handloom.",
                "product_category": "Handloom",
                "preferred_language": "Tamil",
            },
        )

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["editable_content"]["language"] == "Tamil"
    assert body["data"]["provider"] == "openrouter"


def test_enhance_image_rejects_unsupported_file_type():
    res = _request(
        "POST",
        "/enhance/image",
        files={"image": ("bad.txt", b"hello world", "text/plain")},
        data={
            "product_category": "Pottery",
            "enhancement_type": "Professional e-commerce photography",
            "background_preference": "Pure white",
        },
    )
    assert res.status_code == 400
    body = res.json()
    assert body["success"] is False
    assert "Unsupported file extension" in body["error"]


def test_analyze_image_returns_503_when_no_keys_configured():
    with patch("app.config.Settings.has_gemini", False), patch(
        "app.config.Settings.has_openrouter", False
    ), patch("app.config.Settings.get_all_google_keys", return_value=[]):
        res = _request(
            "POST",
            "/analyze/image",
            files={"image": ("pot.png", _sample_image_bytes(), "image/png")},
        )
    assert res.status_code == 503
    body = res.json()
    assert body["success"] is False
    assert "No multimodal AI provider is configured" in body["error"]


def test_enhance_studio_one_click_generates_image_and_text():
    mock_image_result = {
        "enhanced_applied": True,
        "original_image": {
            "filename": "orig_test.png",
            "path": "input_images/orig_test.png",
            "url": "/input_images/orig_test.png",
            "quality": {},
        },
        "enhanced_image": {
            "filename": "enhanced_test.jpg",
            "path": "output_images/enhanced_test.jpg",
            "url": "/output_images/enhanced_test.jpg",
            "quality": {},
        },
        "analysis": {
            "identified_product": "Handcrafted terracotta pot",
            "visible_materials": ["Natural red clay"],
            "dominant_colours": ["Terracotta red"],
            "textures_and_patterns": "Matte clay surface",
            "shape_and_structure": "Round pot",
            "handmade_characteristics": "Wheel-thrown rings",
            "current_photo_issues": [],
            "is_safe_to_edit": True,
            "identity_risk_warning": None,
        },
        "editing_instruction": "...",
        "editor_notes": "Done",
        "warning": None,
        "providers": {
            "analysis": {"provider": "openrouter", "model": "google/gemini-3.8-flash"},
            "edit": {"provider": "pollinations", "model": "black-forest-labs/flux.2-klein-4b"},
        },
    }
    mock_text_result = {
        "editable_content": {
            "improved_title": "Handcrafted Natural Red Clay Terracotta Pot",
            "short_description": "Wheel-thrown terracotta pot.",
            "detailed_description": "A handcrafted terracotta pot made from natural red clay.",
            "key_highlights": ["Natural red clay", "Wheel-thrown"],
            "materials_and_craftsmanship": "Made from natural red clay.",
            "usage_suggestions": "Ideal for storing water or decor.",
            "artisan_craft_story": "Handcrafted by an artisan potter.",
            "seo_keywords": ["terracotta pot", "clay pot"],
            "suggested_tags": ["terracotta", "handmade"],
            "missing_info_notes": ["Dimensions were not provided."],
            "language": "English",
        },
        "provider": "openrouter",
        "model": "google/gemini-3.8-flash",
    }

    with (
        patch("app.services.enhancement_service.EnhancementService.enhance_image", return_value=mock_image_result),
        patch("app.services.enhancement_service.EnhancementService.enhance_text", return_value=mock_text_result),
    ):
        res = _request(
            "POST",
            "/enhance/studio",
            files={"image": ("pot.png", _sample_image_bytes(), "image/png")},
            data={
                "product_name": "Terracotta Pot",
                "product_category": "Terracotta",
                "enhancement_type": "Professional e-commerce photography",
                "background_preference": "Pure white",
                "preferred_language": "English",
            },
        )

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["image_result"]["enhanced_applied"] is True
    assert body["data"]["text_result"]["editable_content"]["improved_title"] == (
        "Handcrafted Natural Red Clay Terracotta Pot"
    )
