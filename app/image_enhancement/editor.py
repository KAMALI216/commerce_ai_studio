"""End-to-end AI product image enhancement pipeline producing three distinct e-commerce images."""

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional

from app.config import Settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.processor import (
    ImageQualityReport,
    render_dimension_image,
    validate_and_preprocess_image,
    validate_and_save_output_image,
)
from app.image_enhancement.prompts import (
    ImageAnalysisResult,
    build_alternate_view_instruction,
    build_image_editing_instruction,
)
from app.integrations.model_selector import run_image_edit_with_fallback


@dataclass
class GeneratedImageVariant:
    """Metadata for a single generated image variant (Main, Alternate View, or Dimensions)."""

    role: str  # "main" | "alternate" | "dimensions"
    label: str
    success: bool
    image_path: Optional[Path]
    quality: Optional[ImageQualityReport]
    provider: Optional[str]
    model: Optional[str]
    notes: Optional[str]
    error: Optional[str]
    is_ai_visualization: bool = False
    dimensions_verified: Optional[bool] = None


@dataclass
class ImageEnhancementResult:
    """Complete result from the 3-image enhancement pipeline."""

    enhanced_applied: bool
    original_image_path: Path
    original_quality: ImageQualityReport
    enhanced_image_path: Optional[Path]
    enhanced_quality: Optional[ImageQualityReport]
    variants: Dict[str, GeneratedImageVariant]
    analysis: ImageAnalysisResult
    analysis_provider: str
    analysis_model: str
    edit_provider: Optional[str]
    edit_model: Optional[str]
    editing_instruction: str
    editor_notes: Optional[str]
    warning: Optional[str]


def _run_single_ai_edit(
    role: str,
    label: str,
    image_bytes: bytes,
    mime_type: str,
    prompt: str,
    is_ai_visualization: bool = False,
    settings: Optional[Settings] = None,
) -> tuple[GeneratedImageVariant, Optional[bytes]]:
    """Run one AI image edit independently so one failure never discards other outputs."""
    try:
        res = run_image_edit_with_fallback(
            image_bytes=image_bytes,
            mime_type=mime_type,
            prompt=prompt,
            settings=settings,
        )
        out_path, out_quality = validate_and_save_output_image(
            edited_bytes=res["image_bytes"],
            settings=settings,
        )
        return (
            GeneratedImageVariant(
                role=role,
                label=label,
                success=True,
                image_path=out_path,
                quality=out_quality,
                provider=res["provider"],
                model=res["model"],
                notes=res.get("notes") or None,
                error=None,
                is_ai_visualization=is_ai_visualization,
            ),
            res["image_bytes"],
        )
    except Exception as exc:
        return (
            GeneratedImageVariant(
                role=role,
                label=label,
                success=False,
                image_path=None,
                quality=None,
                provider=None,
                model=None,
                notes=None,
                error=str(exc),
                is_ai_visualization=is_ai_visualization,
            ),
            None,
        )


def enhance_product_image(
    raw_bytes: bytes,
    filename: Optional[str],
    product_category: str = "Other",
    enhancement_options: Optional[List[str]] = None,
    additional_instructions: Optional[str] = None,
    height: Optional[str] = None,
    width: Optional[str] = None,
    depth: Optional[str] = None,
    weight: Optional[str] = None,
    use_estimated_dimensions: bool = False,
    roles: Optional[List[str]] = None,
    allow_risky_edit: bool = False,
    settings: Optional[Settings] = None,
) -> ImageEnhancementResult:
    """Run product image analysis and generate up to three distinct e-commerce images:
    1. Main Image (enhanced studio photo)
    2. Alternate View (side/3-4 AI visualization)
    3. Dimensions Image (verified measurement diagram or editable placeholders)
    """
    options = enhancement_options or ["E-commerce-ready image enhancement", "White background"]
    target_roles = roles or ["main", "alternate", "dimensions"]

    processed_bytes, orig_quality, orig_path = validate_and_preprocess_image(
        raw_bytes=raw_bytes,
        filename=filename,
        settings=settings,
    )

    analysis_out: ImageAnalysisOutput = analyze_product_image(
        image_bytes=processed_bytes,
        mime_type=orig_quality.mime_type,
        product_category=product_category,
        enhancement_options=options,
        additional_instructions=additional_instructions,
        settings=settings,
    )
    analysis = analysis_out.analysis

    main_instruction = build_image_editing_instruction(
        analysis=analysis,
        product_category=product_category,
        enhancement_options=options,
        additional_instructions=additional_instructions,
    )

    if not analysis.is_safe_to_edit and not allow_risky_edit:
        return ImageEnhancementResult(
            enhanced_applied=False,
            original_image_path=orig_path,
            original_quality=orig_quality,
            enhanced_image_path=None,
            enhanced_quality=None,
            variants={},
            analysis=analysis,
            analysis_provider=analysis_out.provider,
            analysis_model=analysis_out.model,
            edit_provider=None,
            edit_model=None,
            editing_instruction=main_instruction,
            editor_notes=None,
            warning=analysis.identity_risk_warning
            or "Requested instructions risk altering the actual product. "
            "Please revise your instructions to preserve product identity.",
        )

    variants: Dict[str, GeneratedImageVariant] = {}
    main_bytes: Optional[bytes] = None

    alt_instruction = build_alternate_view_instruction(
        analysis=analysis,
        product_category=product_category,
        additional_instructions=additional_instructions,
    )

    # Run AI image edits (main & alternate) independently in parallel
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {}
        if "main" in target_roles:
            futures["main"] = pool.submit(
                _run_single_ai_edit,
                "main",
                "Main Image",
                processed_bytes,
                orig_quality.mime_type,
                main_instruction,
                False,
                settings,
            )
        if "alternate" in target_roles:
            futures["alternate"] = pool.submit(
                _run_single_ai_edit,
                "alternate",
                "Alternate View",
                processed_bytes,
                orig_quality.mime_type,
                alt_instruction,
                True,
                settings,
            )

        for key, fut in futures.items():
            variant, img_bytes = fut.result()
            variants[key] = variant
            if key == "main" and img_bytes is not None:
                main_bytes = img_bytes

    # Render Image 3 (Dimensions) using enhanced main image if available, else original
    if "dimensions" in target_roles:
        try:
            user_has_dims = any(v and v.strip() for v in (height, width, depth, weight))
            if user_has_dims:
                dim_h, dim_w, dim_d, is_est = height, width, depth, False
            elif use_estimated_dimensions and (
                analysis.estimated_height or analysis.estimated_width or analysis.estimated_depth
            ):
                dim_h = analysis.estimated_height
                dim_w = analysis.estimated_width
                dim_d = analysis.estimated_depth
                is_est = True
            else:
                dim_h, dim_w, dim_d, is_est = None, None, None, False

            dim_path, dim_quality, verified = render_dimension_image(
                base_image_bytes=main_bytes or processed_bytes,
                height=dim_h,
                width=dim_w,
                depth=dim_d,
                weight=weight,
                is_estimated=is_est,
                settings=settings,
            )
            variants["dimensions"] = GeneratedImageVariant(
                role="dimensions",
                label="Dimensions",
                success=True,
                image_path=dim_path,
                quality=dim_quality,
                provider="pillow",
                model="dimension-renderer",
                notes=(
                    "Verified user-supplied measurements."
                    if verified
                    else "Dimensions not supplied yet; editable placeholders shown."
                ),
                error=None,
                is_ai_visualization=False,
                dimensions_verified=verified,
            )
        except Exception as exc:
            variants["dimensions"] = GeneratedImageVariant(
                role="dimensions",
                label="Dimensions",
                success=False,
                image_path=None,
                quality=None,
                provider="pillow",
                model="dimension-renderer",
                notes=None,
                error=str(exc),
                is_ai_visualization=False,
                dimensions_verified=False,
            )

    main_var = variants.get("main")
    any_success = any(v.success for v in variants.values())

    return ImageEnhancementResult(
        enhanced_applied=any_success,
        original_image_path=orig_path,
        original_quality=orig_quality,
        enhanced_image_path=main_var.image_path if main_var else None,
        enhanced_quality=main_var.quality if main_var else None,
        variants=variants,
        analysis=analysis,
        analysis_provider=analysis_out.provider,
        analysis_model=analysis_out.model,
        edit_provider=main_var.provider if main_var else None,
        edit_model=main_var.model if main_var else None,
        editing_instruction=main_instruction,
        editor_notes=main_var.notes if main_var else None,
        warning=analysis.identity_risk_warning,
    )
