"""End-to-end AI product image enhancement pipeline."""

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

from app.config import Settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.processor import (
    ImageQualityReport,
    validate_and_preprocess_image,
    validate_and_save_output_image,
)
from app.image_enhancement.prompts import (
    ImageAnalysisResult,
    build_image_editing_instruction,
)
from app.integrations.model_selector import run_image_edit_with_fallback


@dataclass
class ImageEnhancementResult:
    """Complete result from the image enhancement pipeline."""

    enhanced_applied: bool
    original_image_path: Path
    original_quality: ImageQualityReport
    enhanced_image_path: Optional[Path]
    enhanced_quality: Optional[ImageQualityReport]
    analysis: ImageAnalysisResult
    analysis_provider: str
    analysis_model: str
    edit_provider: Optional[str]
    edit_model: Optional[str]
    editing_instruction: str
    editor_notes: Optional[str]
    warning: Optional[str]


def enhance_product_image(
    raw_bytes: bytes,
    filename: Optional[str],
    product_category: str = "Other",
    enhancement_options: Optional[List[str]] = None,
    additional_instructions: Optional[str] = None,
    allow_risky_edit: bool = False,
    settings: Optional[Settings] = None,
) -> ImageEnhancementResult:
    """Run the full product image enhancement workflow while preserving product identity."""
    options = enhancement_options or ["E-commerce-ready image enhancement", "White background"]

    # 1. Validate format/size, normalize orientation, inspect quality, save original
    processed_bytes, orig_quality, orig_path = validate_and_preprocess_image(
        raw_bytes=raw_bytes,
        filename=filename,
        settings=settings,
    )

    # 2. Multimodal AI analysis of the original product & safety check
    analysis_out: ImageAnalysisOutput = analyze_product_image(
        image_bytes=processed_bytes,
        mime_type=orig_quality.mime_type,
        product_category=product_category,
        enhancement_options=options,
        additional_instructions=additional_instructions,
        settings=settings,
    )
    analysis = analysis_out.analysis

    # 3. Build preservation-constrained editing instruction
    editing_instruction = build_image_editing_instruction(
        analysis=analysis,
        product_category=product_category,
        enhancement_options=options,
        additional_instructions=additional_instructions,
    )

    # 4. Product identity protection gate
    if not analysis.is_safe_to_edit and not allow_risky_edit:
        return ImageEnhancementResult(
            enhanced_applied=False,
            original_image_path=orig_path,
            original_quality=orig_quality,
            enhanced_image_path=None,
            enhanced_quality=None,
            analysis=analysis,
            analysis_provider=analysis_out.provider,
            analysis_model=analysis_out.model,
            edit_provider=None,
            edit_model=None,
            editing_instruction=editing_instruction,
            editor_notes=None,
            warning=analysis.identity_risk_warning
            or "Requested instructions risk altering the actual product. "
            "Please revise your instructions to preserve product identity.",
        )

    # 5. Send image + editing instructions to image-editing-capable model
    edit_res = run_image_edit_with_fallback(
        image_bytes=processed_bytes,
        mime_type=orig_quality.mime_type,
        prompt=editing_instruction,
        settings=settings,
    )

    # 6. Validate generated image and save output
    out_path, out_quality = validate_and_save_output_image(
        edited_bytes=edit_res["image_bytes"],
        settings=settings,
    )

    return ImageEnhancementResult(
        enhanced_applied=True,
        original_image_path=orig_path,
        original_quality=orig_quality,
        enhanced_image_path=out_path,
        enhanced_quality=out_quality,
        analysis=analysis,
        analysis_provider=analysis_out.provider,
        analysis_model=analysis_out.model,
        edit_provider=edit_res["provider"],
        edit_model=edit_res["model"],
        editing_instruction=editing_instruction,
        editor_notes=edit_res.get("notes") or None,
        warning=analysis.identity_risk_warning,
    )
