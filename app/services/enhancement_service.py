"""Service layer coordinating E-commerce AI Image Enhancement and Description Generation."""

from typing import List, Optional

from app.config import Settings, get_settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.editor import ImageEnhancementResult, enhance_product_image
from app.image_enhancement.processor import validate_and_preprocess_image
from app.image_enhancement.prompts import (
    ENHANCEMENT_OPTIONS,
    GENERAL_PRODUCT_CATEGORIES,
)
from app.text_enhancement.generator import TextEnhancementOutput, enhance_product_text
from app.text_enhancement.schemas import (
    SUPPORTED_LANGUAGES,
    WRITING_TONES,
    TextEnhancementRequest,
)


class EnhancementService:
    """Facade coordinating independent and combined e-commerce AI workflows."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def health(self) -> dict:
        return {
            "status": "ok",
            "service": "CommerceAI Studio — E-commerce Image & Listing Platform",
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
    ) -> dict:
        result: ImageEnhancementResult = enhance_product_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_options=enhancement_options,
            additional_instructions=additional_instructions,
            settings=self.settings,
        )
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
            "analysis": result.analysis.model_dump(),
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
        product_name: str,
        product_category: str = "Other",
        enhancement_options: Optional[List[str]] = None,
        additional_instructions: Optional[str] = None,
        brand_name: Optional[str] = None,
        product_type: Optional[str] = None,
        material: Optional[str] = None,
        colour: Optional[str] = None,
        dimensions: Optional[str] = None,
        weight: Optional[str] = None,
        key_features: Optional[str] = None,
        specifications: Optional[str] = None,
        intended_use: Optional[str] = None,
        target_audience: Optional[str] = None,
        price: Optional[str] = None,
        additional_notes: Optional[str] = None,
        preferred_language: str = "English",
        writing_tone: str = "Professional",
    ) -> dict:
        """Combined workflow: enhance product image, then generate SEO listing grounded in user inputs + image analysis."""
        image_result = self.enhance_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_options=enhancement_options,
            additional_instructions=additional_instructions,
        )

        analysis = image_result["analysis"]
        visual_parts = [
            f"Identified product: {analysis.get('identified_product', '')}",
            f"Shape & structure: {analysis.get('shape_and_structure', '')}",
            f"Surface & design details: {analysis.get('surface_and_design_details', '')}",
            f"Visible branding/labels: {analysis.get('branding_and_labels', '')}",
        ]
        if additional_notes and additional_notes.strip():
            visual_parts.insert(0, f"Seller notes: {additional_notes.strip()}")

        text_req = TextEnhancementRequest(
            product_name=product_name.strip(),
            product_category=product_category,
            brand_name=brand_name,
            product_type=product_type,
            material=material or (", ".join(analysis.get("visible_materials") or []) or None),
            colour=colour or (", ".join(analysis.get("dominant_colours") or []) or None),
            dimensions=dimensions,
            weight=weight,
            key_features=key_features,
            specifications=specifications,
            intended_use=intended_use,
            target_audience=target_audience,
            price=price,
            additional_notes="\n".join(p for p in visual_parts if p),
            preferred_language=preferred_language,
            writing_tone=writing_tone,
        )
        text_result = self.enhance_text(text_req)

        return {
            "image_result": image_result,
            "text_result": text_result,
        }
