"""Unit tests for the Artifex Image Enhancement pipeline."""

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
from app.image_enhancement.prompts import (
    BackgroundPreference,
    EnhancementType,
    ImageAnalysisResult,
    ProductCategory,
)


def _make_sample_png_bytes(width: int = 600, height: int = 600, color=(180, 95, 60)) -> bytes:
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
        validate_and_preprocess_image(b"", "pot.png", settings=cfg)

    with pytest.raises(ImageValidationError, match="Unsupported file extension"):
        validate_and_preprocess_image(b"abc", "pot.bmp", settings=cfg)

    with pytest.raises(ImageValidationError, match="Invalid or corrupted"):
        validate_and_preprocess_image(b"not-an-image", "pot.png", settings=cfg)


def test_validate_and_preprocess_saves_and_inspects(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    raw = _make_sample_png_bytes(300, 300)
    processed, report, saved_path = validate_and_preprocess_image(
        raw, "clay_pot.png", settings=cfg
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
            identified_product="Handcrafted terracotta pot",
            visible_materials=["Terracotta clay"],
            dominant_colours=["Earthy red-brown"],
            textures_and_patterns="Matte unglazed clay with subtle wheel rings",
            shape_and_structure="Rounded pot with narrow neck",
            handmade_characteristics="Slight hand-thrown asymmetry",
            current_photo_issues=["Cluttered table background"],
            is_safe_to_edit=False,
            identity_risk_warning="Adding painted gold floral motifs would alter the authentic unglazed product.",
        ),
        provider="gemini",
        model="gemini-2.5-flash",
    )

    with patch(
        "app.image_enhancement.editor.analyze_product_image",
        return_value=risky_analysis,
    ):
        res = enhance_product_image(
            raw_bytes=raw,
            filename="pot.png",
            product_category=ProductCategory.TERRACOTTA,
            enhancement_type=EnhancementType.ECOMMERCE_PRO,
            background_preference=BackgroundPreference.PURE_WHITE,
            additional_instructions="Paint gold floral patterns on the pot",
            settings=cfg,
        )

    assert res.enhanced_applied is False
    assert res.enhanced_image_path is None
    assert "gold floral motifs" in (res.warning or "")


def test_full_image_enhancement_flow_mocked(tmp_path: Path):
    cfg = Settings()
    cfg.input_images_dir = tmp_path / "in"
    cfg.output_images_dir = tmp_path / "out"
    cfg.input_images_dir.mkdir()
    cfg.output_images_dir.mkdir()

    raw = _make_sample_png_bytes(800, 800)
    enhanced_bytes = _make_sample_png_bytes(800, 800, color=(200, 110, 70))

    safe_analysis = ImageAnalysisOutput(
        analysis=ImageAnalysisResult(
            identified_product="Handwoven cotton saree",
            visible_materials=["Handloom cotton"],
            dominant_colours=["Indigo", "Off-white"],
            textures_and_patterns="Woven geometric border",
            shape_and_structure="Folded drape",
            handmade_characteristics="Natural slub yarn texture",
            current_photo_issues=["Dim indoor lighting"],
            is_safe_to_edit=True,
            identity_risk_warning=None,
        ),
        provider="gemini",
        model="gemini-2.5-flash",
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
                "provider": "gemini",
                "model": "gemini-2.5-flash-image",
            },
        ),
    ):
        res = enhance_product_image(
            raw_bytes=raw,
            filename="saree.png",
            product_category=ProductCategory.HANDLOOM,
            enhancement_type=EnhancementType.ECOMMERCE_PRO,
            background_preference=BackgroundPreference.PURE_WHITE,
            settings=cfg,
        )

    assert res.enhanced_applied is True
    assert res.original_image_path.exists()
    assert res.enhanced_image_path is not None and res.enhanced_image_path.exists()
    assert res.edit_provider == "gemini"
    assert res.edit_model == "gemini-2.5-flash-image"
