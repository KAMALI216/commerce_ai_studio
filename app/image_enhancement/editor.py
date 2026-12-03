"""End-to-end AI product image enhancement pipeline."""

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from app.config import Settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.processor import (
    ImageQualityReport,
    validate_and_preprocess_image,
    validate_and_save_output_image,
)
from app.image_enhancement.prompts import (
    BackgroundPreference,
    EnhancementType,
    ImageAnalysisResult,
    ProductCategory,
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
    product_category: ProductCategory,
    enhancement_type: EnhancementType,
    background_preference: BackgroundPreference,
    additional_instructions: Optional[str] = None,
    allow_risky_edit: bool = False,
    settings: Optional[Settings] = None,
) -> ImageEnhancementResult:
    """Run the full 9-step artisan product image enhancement workflow."""
    # 1 & 2. Validate format/size, normalize orientation, inspect dimensions/quality, save original
    processed_bytes, orig_quality, orig_path = validate_and_preprocess_image(
        raw_bytes=raw_bytes,
        filename=filename,
        settings=settings,
    )

    # 3 & 4. Multimodal AI analysis of the original product & safety check
    analysis_out: ImageAnalysisOutput = analyze_product_image(
        image_bytes=processed_bytes,
        mime_type=orig_quality.mime_type,
        product_category=product_category,
        enhancement_type=enhancement_type,
        background_preference=background_preference,
        additional_instructions=additional_instructions,
        settings=settings,
    )
    analysis = analysis_out.analysis

    # 5. Build preservation-constrained editing instruction
    editing_instruction = build_image_editing_instruction(
        analysis=analysis,
        product_category=product_category,
        enhancement_type=enhancement_type,
        background_preference=background_preference,
        additional_instructions=additional_instructions,
    )

    # Product identity protection gate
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
            or "Requested instructions risk altering the actual handmade product. "
            "Please revise your instructions to preserve product identity.",
        )

    # 6 & 7. Send image + editing instructions to image-editing-capable model
    edit_res = run_image_edit_with_fallback(
        image_bytes=processed_bytes,
        mime_type=orig_quality.mime_type,
        prompt=editing_instruction,
        settings=settings,
    )

    # 8. Validate generated image and save output
    out_path, out_quality = validate_and_save_output_image(
        edited_bytes=edit_res["image_bytes"],
        settings=settings,
    )

    # 9. Return original + enhanced metadata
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
