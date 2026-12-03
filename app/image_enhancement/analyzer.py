"""Multimodal product image analysis using LangChain vision models."""

import base64
from dataclasses import dataclass
from typing import List, Optional

from app.config import Settings
from app.image_enhancement.prompts import (
    BackgroundPreference,
    EnhancementType,
    ImageAnalysisResult,
    ProductCategory,
    build_image_analysis_prompt,
)
from app.integrations.model_selector import get_vision_llm_candidates


@dataclass
class ImageAnalysisOutput:
    """Wrapper for image analysis result and provider metadata."""

    analysis: ImageAnalysisResult
    provider: str
    model: str


def analyze_product_image(
    image_bytes: bytes,
    mime_type: str,
    product_category: ProductCategory = ProductCategory.HANDICRAFTS,
    enhancement_type: EnhancementType = EnhancementType.ECOMMERCE_PRO,
    background_preference: BackgroundPreference = BackgroundPreference.PURE_WHITE,
    additional_instructions: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> ImageAnalysisOutput:
    """Analyze an artisan product photo using a multimodal LangChain model."""
    b64_data = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{mime_type};base64,{b64_data}"

    prompt = build_image_analysis_prompt()
    candidates = get_vision_llm_candidates(temperature=0.2, max_tokens=1500, settings=settings)
    errors: List[str] = []

    for candidate in candidates:
        try:
            llm = candidate.factory()
            structured_llm = llm.with_structured_output(ImageAnalysisResult)
            chain = prompt | structured_llm
            result: ImageAnalysisResult = chain.invoke(
                {
                    "product_category": product_category.value,
                    "enhancement_type": enhancement_type.value,
                    "background_preference": background_preference.value,
                    "additional_instructions": (additional_instructions or "None").strip(),
                    "image_data_url": data_url,
                }
            )
            return ImageAnalysisOutput(
                analysis=result,
                provider=candidate.provider,
                model=candidate.model_name,
            )
        except Exception as exc:
            errors.append(f"{candidate.provider} ({candidate.model_name}): {exc}")

    raise RuntimeError(
        "Image analysis failed across all configured providers: " + " | ".join(errors)
    )
