"""Service layer coordinating E-commerce 3-Image Enhancement, Auto-Extraction, and Description Generation."""

from typing import Dict, List, Optional

from app.config import Settings, get_settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.editor import (
    GeneratedImageVariant,
    ImageEnhancementResult,
    enhance_product_image,
)
from app.image_enhancement.processor import validate_and_preprocess_image
from app.image_enhancement.prompts import (
    ENHANCEMENT_OPTIONS,
    GENERAL_PRODUCT_CATEGORIES,
    ImageAnalysisResult,
)
from app.text_enhancement.generator import TextEnhancementOutput, enhance_product_text
from app.text_enhancement.schemas import (
    SUPPORTED_LANGUAGES,
    WRITING_TONES,
    TextEnhancementRequest,
)


def _serialize_variant(variant: GeneratedImageVariant) -> dict:
    return {
        "role": variant.role,
        "label": variant.label,
        "success": variant.success,
        "filename": variant.image_path.name if variant.image_path else None,
        "url": f"/output_images/{variant.image_path.name}" if variant.image_path else None,
        "quality": variant.quality.to_dict() if variant.quality else None,
        "provider": variant.provider,
        "model": variant.model,
        "notes": variant.notes,
        "error": variant.error,
        "is_ai_visualization": variant.is_ai_visualization,
        "dimensions_verified": variant.dimensions_verified,
    }


def _build_autofill_payload(analysis: ImageAnalysisResult) -> dict:
    """Convert structured vision analysis into editable form suggestions."""
    return {
        "product_name": analysis.identified_product,
        "product_category": (
            analysis.suggested_category
            if analysis.suggested_category in GENERAL_PRODUCT_CATEGORIES
            else "Other"
        ),
        "product_type": analysis.product_type,
        "colour": ", ".join(analysis.dominant_colours),
        "material": ", ".join(analysis.visible_materials),
        "brand_name": analysis.brand_name or "",
        "key_features": "\n".join(analysis.distinctive_features),
        "design_and_pattern": analysis.surface_and_design_details,
        "product_shape": analysis.shape_and_structure,
        "likely_usage": analysis.likely_usage or "",
        "visible_text_or_labels": analysis.branding_and_labels,
        "visual_observations": analysis.visual_observations,
        "confidence_notes": analysis.confidence_notes,
        "estimated_height": analysis.estimated_height or "",
        "estimated_width": analysis.estimated_width or "",
        "estimated_depth": analysis.estimated_depth or "",
        "dimension_confidence": analysis.dimension_confidence or "",
        "dimension_estimation_note": (
            analysis.dimension_estimation_note
            or (
                "AI-estimated dimensions. Please verify before publishing."
                if (analysis.estimated_height or analysis.estimated_width or analysis.estimated_depth)
                else ""
            )
        ),
    }


class EnhancementService:
    """Facade coordinating independent and combined e-commerce AI workflows."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def health(self) -> dict:
        return {
            "status": "ok",
            "service": "CommerceAIStudio — E-commerce Image & Listing Platform",
            "config": self.settings.safe_summary(),
        }

    def metadata(self) -> dict:
        return {
            "categories": GENERAL_PRODUCT_CATEGORIES,
            "enhancement_options": ENHANCEMENT_OPTIONS,
            "writing_tones": list(WRITING_TONES),
            "languages": list(SUPPORTED_LANGUAGES),
        }

    def analyze_image(
        self,
        raw_bytes: bytes,
        filename: Optional[str],
        product_category: str = "Other",
        enhancement_options: Optional[List[str]] = None,
        additional_instructions: Optional[str] = None,
    ) -> dict:
        processed_bytes, quality, orig_path = validate_and_preprocess_image(
            raw_bytes=raw_bytes,
            filename=filename,
            settings=self.settings,
        )
        analysis_out: ImageAnalysisOutput = analyze_product_image(
            image_bytes=processed_bytes,
            mime_type=quality.mime_type,
            product_category=product_category,
            enhancement_options=enhancement_options,
            additional_instructions=additional_instructions,
            settings=self.settings,
        )
        return {
            "original_image": {
                "filename": orig_path.name,
                "url": f"/input_images/{orig_path.name}",
                "quality": quality.to_dict(),
            },
            "analysis": analysis_out.analysis.model_dump(),
            "autofill": _build_autofill_payload(analysis_out.analysis),
            "provider": analysis_out.provider,
            "model": analysis_out.model,
        }

    def enhance_image(
        self,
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
    ) -> dict:
        result: ImageEnhancementResult = enhance_product_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_options=enhancement_options,
            additional_instructions=additional_instructions,
            height=height,
            width=width,
            depth=depth,
            weight=weight,
            use_estimated_dimensions=use_estimated_dimensions,
            roles=roles,
            settings=self.settings,
        )
        serialized_variants: Dict[str, dict] = {
            role: _serialize_variant(var) for role, var in result.variants.items()
        }
        return {
            "enhanced_applied": result.enhanced_applied,
            "original_image": {
                "filename": result.original_image_path.name,
                "url": f"/input_images/{result.original_image_path.name}",
                "quality": result.original_quality.to_dict(),
            },
            "enhanced_image": (
                {
                    "filename": result.enhanced_image_path.name,
                    "url": f"/output_images/{result.enhanced_image_path.name}",
                    "quality": result.enhanced_quality.to_dict()
                    if result.enhanced_quality
                    else None,
                }
                if result.enhanced_image_path
                else None
            ),
            "variants": serialized_variants,
            "analysis": result.analysis.model_dump(),
            "autofill": _build_autofill_payload(result.analysis),
            "editing_instruction": result.editing_instruction,
            "editor_notes": result.editor_notes,
            "warning": result.warning,
            "providers": {
                "analysis": {
                    "provider": result.analysis_provider,
                    "model": result.analysis_model,
                },
                "edit": (
                    {
                        "provider": result.edit_provider,
                        "model": result.edit_model,
                    }
                    if result.edit_provider
                    else None
                ),
            },
        }

    def enhance_text(self, request: TextEnhancementRequest) -> dict:
        output: TextEnhancementOutput = enhance_product_text(
            request=request,
            settings=self.settings,
        )
        return {
            "editable_content": output.content.model_dump(),
            "provider": output.provider,
            "model": output.model,
        }

    def generate_listing(
        self,
        raw_bytes: bytes,
        filename: Optional[str],
        product_name: Optional[str] = None,
        product_category: str = "Other",
        enhancement_options: Optional[List[str]] = None,
        additional_instructions: Optional[str] = None,
        brand_name: Optional[str] = None,
        product_type: Optional[str] = None,
        material: Optional[str] = None,
        colour: Optional[str] = None,
        dimensions: Optional[str] = None,
        height: Optional[str] = None,
        width: Optional[str] = None,
        depth: Optional[str] = None,
        weight: Optional[str] = None,
        key_features: Optional[str] = None,
        additional_notes: Optional[str] = None,
        preferred_language: str = "English",
        writing_tone: str = "Professional",
    ) -> dict:
        """Combined workflow: generate 3 enhanced images + auto-extract + generate simplified listing."""
        image_result = self.enhance_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_options=enhancement_options,
            additional_instructions=additional_instructions,
            height=height,
            width=width,
            depth=depth,
            weight=weight,
        )

        autofill = image_result["autofill"]
        analysis = image_result["analysis"]

        dim_parts = [p for p in [height, width, depth] if p and p.strip()]
        resolved_dimensions = dimensions or (" x ".join(dim_parts) if dim_parts else None)

        visual_parts = [
            f"Design & pattern: {analysis.get('surface_and_design_details', '')}",
            f"Shape: {analysis.get('shape_and_structure', '')}",
            f"Visible labels: {analysis.get('branding_and_labels', '')}",
        ]
        if additional_notes and additional_notes.strip():
            visual_parts.insert(0, f"Seller notes: {additional_notes.strip()}")

        text_req = TextEnhancementRequest(
            product_name=(product_name or "").strip() or autofill["product_name"],
            product_category=(
                product_category
                if product_category and product_category != "Other"
                else autofill["product_category"]
            ),
            brand_name=brand_name or (autofill["brand_name"] or None),
            product_type=product_type or autofill["product_type"],
            material=material or (autofill["material"] or None),
            colour=colour or (autofill["colour"] or None),
            dimensions=resolved_dimensions,
            weight=weight,
            key_features=key_features or (autofill["key_features"] or None),
            additional_notes="\n".join(p for p in visual_parts if p),
            preferred_language=preferred_language,
            writing_tone=writing_tone,
        )
        text_result = self.enhance_text(text_req)

        return {
            "image_result": image_result,
            "text_result": text_result,
        }
