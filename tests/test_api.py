"""FastAPI endpoint tests for General E-commerce AI Platform."""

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


def test_health_and_meta_endpoints():
    res = _request("GET", "/health")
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
    assert "White background" in meta["enhancement_options"]
    assert "Technical" in meta["writing_tones"]


def test_spa_routes_and_docs_not_shadowed():
    root_res = _request("GET", "/")
    assert root_res.status_code == 200
    assert "<div id=\"root\"></div>" in root_res.text

    spa_res = _request("GET", "/image-enhancement")
    assert spa_res.status_code == 200
    assert "<div id=\"root\"></div>" in spa_res.text

    docs_res = _request("GET", "/docs")
    assert docs_res.status_code == 200
    assert "SwaggerUIBundle" in docs_res.text


def test_generate_description_rejects_empty_payload():
    res = _request("POST", "/api/description/generate", json={"preferred_language": "English"})
    assert res.status_code == 422
    body = res.json()
    assert body["success"] is False
    assert body["error"]


def test_generate_description_returns_structured_editable_response():
    mock_out = TextEnhancementOutput(
        content=EnhancedProductText(
            seo_title="Ergonomic Wireless Mouse - 2.4GHz Silent Click",
            short_description="Compact wireless mouse with silent clicks for office and travel.",
            detailed_description="An ergonomic wireless mouse designed for quiet productivity.",
            key_highlights=["2.4GHz wireless connection", "Silent click buttons"],
            features_and_benefits=["Quiet operation for shared workspaces"],
            specifications_summary="Connectivity: 2.4GHz Wireless",
            usage_suggestions="Suitable for laptops, desktops, and travel.",
            target_audience_description="Ideal for office professionals and students.",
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
    assert body["data"]["editable_content"]["language"] == "Tamil"
    assert body["data"]["provider"] == "openrouter"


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
    with patch("app.config.Settings.has_gemini", False), patch(
        "app.config.Settings.has_openrouter", False
    ), patch("app.config.Settings.get_all_google_keys", return_value=[]):
        res = _request(
            "POST",
            "/api/image/analyze",
            files={"image": ("shoe.png", _sample_image_bytes(), "image/png")},
        )
    assert res.status_code == 503
    body = res.json()
    assert body["success"] is False
    assert "No multimodal AI provider is configured" in body["error"]


def test_generate_listing_combined_endpoint():
    mock_image_result = {
        "enhanced_applied": True,
        "original_image": {
            "filename": "orig_test.png",
            "url": "/input_images/orig_test.png",
            "quality": {},
        },
        "enhanced_image": {
            "filename": "enhanced_test.jpg",
            "url": "/output_images/enhanced_test.jpg",
            "quality": {},
        },
        "analysis": {
            "identified_product": "Running sneakers",
            "visible_materials": ["Mesh fabric", "Rubber sole"],
            "dominant_colours": ["Navy blue", "White"],
            "surface_and_design_details": "Breathable mesh upper",
            "branding_and_labels": "None visible",
            "shape_and_structure": "Low-top athletic sneaker",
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
            "seo_title": "Navy Blue Breathable Mesh Running Sneakers",
            "short_description": "Lightweight running sneakers with breathable mesh upper.",
            "detailed_description": "Designed for comfort, these navy blue running sneakers feature a breathable mesh upper and rubber sole.",
            "key_highlights": ["Breathable mesh upper", "Rubber sole"],
            "features_and_benefits": ["Mesh upper supports airflow during runs"],
            "specifications_summary": "Materials: Mesh fabric, Rubber sole | Colour: Navy blue, White",
            "usage_suggestions": "Ideal for running, walking, and gym workouts.",
            "target_audience_description": "Suitable for runners and everyday active wearers.",
            "seo_keywords": ["running sneakers", "mesh running shoes"],
            "search_tags": ["sneakers", "footwear", "running"],
            "meta_title": "Navy Blue Mesh Running Sneakers",
            "meta_description": "Breathable navy blue mesh running sneakers with rubber sole.",
            "missing_info_notes": ["Available sizes were not provided."],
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
            "/api/product/generate-listing",
            files={"image": ("sneaker.png", _sample_image_bytes(), "image/png")},
            data={
                "product_name": "Navy Running Sneakers",
                "product_category": "Footwear",
                "enhancement_options": '["White background","Sharpness and detail improvement"]',
                "preferred_language": "English",
                "writing_tone": "Professional",
            },
        )

    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["image_result"]["enhanced_applied"] is True
    assert body["data"]["text_result"]["editable_content"]["seo_title"] == (
        "Navy Blue Breathable Mesh Running Sneakers"
    )
