"""Unit tests for the General E-commerce AI Image Enhancement pipeline."""

import io
from pathlib import Path
from unittest.mock import patch

import pytest
from PIL import Image

from app.config import Settings
from app.image_enhancement.analyzer import ImageAnalysisOutput
from app.image_enhancement.editor import enhance_product_image
from app.image_enhancement.processor import (
    ImageValidationError,
    validate_and_preprocess_image,
)
from app.image_enhancement.prompts import ImageAnalysisResult


def _make_sample_png_bytes(width: int = 600, height: int = 600, color=(40, 90, 160)) -> bytes:
    img = Image.new("RGB", (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_validate_rejects_empty_and_unsupported(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    with pytest.raises(ImageValidationError, match="empty"):
        validate_and_preprocess_image(b"", "shoe.png", settings=cfg)

    with pytest.raises(ImageValidationError, match="Unsupported file extension"):
        validate_and_preprocess_image(b"abc", "shoe.bmp", settings=cfg)

    with pytest.raises(ImageValidationError, match="Invalid or corrupted"):
        validate_and_preprocess_image(b"not-an-image", "shoe.png", settings=cfg)


def test_validate_and_preprocess_saves_and_inspects(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    raw = _make_sample_png_bytes(300, 300)
    processed, report, saved_path = validate_and_preprocess_image(
        raw, "sneaker.png", settings=cfg
    )
    assert len(processed) > 0
    assert saved_path.exists()
    assert report.width == 300
    assert report.height == 300
    assert any("Low resolution" in w for w in report.warnings)


def test_identity_protection_blocks_risky_edit(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    raw = _make_sample_png_bytes(800, 800)
    risky_analysis = ImageAnalysisOutput(
        analysis=ImageAnalysisResult(
            identified_product="Wireless over-ear headphones",
            visible_materials=["Matte plastic", "Synthetic leather"],
            dominant_colours=["Matte black"],
            surface_and_design_details="Padded earcups with subtle silver logo",
            branding_and_labels="Silver brand logo on earcup",
            shape_and_structure="Foldable over-ear headband design",
            current_photo_issues=["Cluttered desk background"],
            is_safe_to_edit=False,
            identity_risk_warning="Removing the brand logo or changing the colour to red would alter the actual product.",
        ),
        provider="openrouter",
        model="google/gemini-3.8-flash",
    )

    with patch(
        "app.image_enhancement.editor.analyze_product_image",
        return_value=risky_analysis,
    ):
        res = enhance_product_image(
            raw_bytes=raw,
            filename="headphones.png",
            product_category="Electronics and Gadgets",
            enhancement_options=["White background"],
            additional_instructions="Remove logo and change headphones to bright red",
            settings=cfg,
        )

    assert res.enhanced_applied is False
    assert res.enhanced_image_path is None
    assert "brand logo" in (res.warning or "")


def test_full_image_enhancement_flow_mocked(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    raw = _make_sample_png_bytes(800, 800)
    enhanced_bytes = _make_sample_png_bytes(800, 800, color=(255, 255, 255))

    safe_analysis = ImageAnalysisOutput(
        analysis=ImageAnalysisResult(
            identified_product="Leather crossbody bag",
            visible_materials=["Full-grain leather", "Metal zipper"],
            dominant_colours=["Tan brown"],
            surface_and_design_details="Pebbled leather grain with brass buckle",
            branding_and_labels="None visible",
            shape_and_structure="Rectangular crossbody silhouette with adjustable strap",
            current_photo_issues=["Dim indoor lighting"],
            is_safe_to_edit=True,
            identity_risk_warning=None,
        ),
        provider="openrouter",
        model="google/gemini-3.8-flash",
    )

    with (
        patch(
            "app.image_enhancement.editor.analyze_product_image",
            return_value=safe_analysis,
        ),
        patch(
            "app.image_enhancement.editor.run_image_edit_with_fallback",
            return_value={
                "image_bytes": enhanced_bytes,
                "notes": "Enhanced lighting and white studio backdrop.",
                "provider": "pollinations",
                "model": "black-forest-labs/flux.2-klein-4b",
            },
        ),
    ):
        res = enhance_product_image(
            raw_bytes=raw,
            filename="bag.png",
            product_category="Bags and Accessories",
            enhancement_options=[
                "E-commerce-ready image enhancement",
                "White background",
                "Brightness and lighting correction",
            ],
            settings=cfg,
        )

    assert res.enhanced_applied is True
    assert res.original_image_path.exists()
    assert res.enhanced_image_path is not None and res.enhanced_image_path.exists()
    assert res.edit_provider == "pollinations"
