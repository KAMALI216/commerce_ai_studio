"""Service layer coordinating Artifex AI image and text enhancement pipelines."""

from app.config import Settings, get_settings
from app.image_enhancement.analyzer import ImageAnalysisOutput, analyze_product_image
from app.image_enhancement.editor import ImageEnhancementResult, enhance_product_image
from app.image_enhancement.processor import validate_and_preprocess_image
from app.image_enhancement.prompts import (
    BackgroundPreference,
    EnhancementType,
    ProductCategory,
)
from app.text_enhancement.generator import TextEnhancementOutput, enhance_product_text
from app.text_enhancement.schemas import TextEnhancementRequest


class EnhancementService:
    """Facade coordinating independent image and text enhancement workflows."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    def health(self) -> dict:
        return {
            "status": "ok",
            "service": "Artifex AI Product Image & Text Enhancement Studio",
            "config": self.settings.safe_summary(),
        }

    def analyze_image(
        self,
        raw_bytes: bytes,
        filename: str | None,
        product_category: ProductCategory = ProductCategory.HANDICRAFTS,
        enhancement_type: EnhancementType = EnhancementType.ECOMMERCE_PRO,
        background_preference: BackgroundPreference = BackgroundPreference.PURE_WHITE,
        additional_instructions: str | None = None,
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
            enhancement_type=enhancement_type,
            background_preference=background_preference,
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
        filename: str | None,
        product_category: ProductCategory,
        enhancement_type: EnhancementType,
        background_preference: BackgroundPreference,
        additional_instructions: str | None = None,
    ) -> dict:
        result: ImageEnhancementResult = enhance_product_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_type=enhancement_type,
            background_preference=background_preference,
            additional_instructions=additional_instructions,
            settings=self.settings,
        )
        return {
            "enhanced_applied": result.enhanced_applied,
            "original_image": {
                "filename": result.original_image_path.name,
                "path": str(result.original_image_path),
                "url": f"/input_images/{result.original_image_path.name}",
                "quality": result.original_quality.to_dict(),
            },
            "enhanced_image": (
                {
                    "filename": result.enhanced_image_path.name,
                    "path": str(result.enhanced_image_path),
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

    def enhance_studio(
        self,
        raw_bytes: bytes,
        filename: str | None,
        product_name: str,
        product_category: ProductCategory,
        enhancement_type: EnhancementType,
        background_preference: BackgroundPreference,
        additional_instructions: str | None = None,
        original_description: str | None = None,
        preferred_language: str = "English",
        writing_style: str = "Warm & Professional E-commerce",
    ) -> dict:
        """One-click workflow: enhance the product image, then generate title & description
        grounded in both the user's title and the AI-analyzed product image."""
        image_result = self.enhance_image(
            raw_bytes=raw_bytes,
            filename=filename,
            product_category=product_category,
            enhancement_type=enhancement_type,
            background_preference=background_preference,
            additional_instructions=additional_instructions,
        )

        analysis = image_result["analysis"]
        visual_notes_parts = [
            f"Identified product: {analysis.get('identified_product', '')}",
            f"Shape and structure: {analysis.get('shape_and_structure', '')}",
            f"Textures and patterns: {analysis.get('textures_and_patterns', '')}",
            f"Handmade characteristics: {analysis.get('handmade_characteristics', '')}",
        ]
        if original_description and original_description.strip():
            visual_notes_parts.insert(0, f"Artisan notes: {original_description.strip()}")

        text_req = TextEnhancementRequest(
            product_name=product_name.strip(),
            original_description="\n".join(p for p in visual_notes_parts if p),
            product_category=product_category.value,
            material_used=", ".join(analysis.get("visible_materials") or []) or None,
            colour=", ".join(analysis.get("dominant_colours") or []) or None,
            preferred_language=preferred_language,
            writing_style=writing_style,
        )
        text_result = self.enhance_text(text_req)

        return {
            "image_result": image_result,
            "text_result": text_result,
        }
