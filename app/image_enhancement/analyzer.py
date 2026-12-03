"""Multimodal product image analysis using LangChain vision models."""

import base64
from dataclasses import dataclass
import logging
from typing import List, Optional

from app.config import Settings
from app.image_enhancement.prompts import (
    ImageAnalysisResult,
    build_image_analysis_prompt,
)
from app.integrations.model_selector import (
    classify_provider_error,
    get_vision_llm_candidates,
    record_last_used,
)

logger = logging.getLogger(__name__)


@dataclass
class ImageAnalysisOutput:
    """Wrapper for image analysis result and provider metadata."""

    analysis: ImageAnalysisResult
    provider: str
    model: str


def analyze_product_image(
    image_bytes: bytes,
    mime_type: str,
    product_category: str = "Other",
    enhancement_options: Optional[List[str]] = None,
    additional_instructions: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> ImageAnalysisOutput:
    """Analyze a product photo using a multimodal LangChain model."""
    b64_data = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{mime_type};base64,{b64_data}"

    prompt = build_image_analysis_prompt()
    candidates = get_vision_llm_candidates(temperature=0.2, max_tokens=1500, settings=settings)
    friendly_errors: List[str] = []
    options_str = ", ".join(enhancement_options or ["E-commerce-ready image enhancement"])

    for candidate in candidates:
        try:
            llm = candidate.factory()
            structured_llm = llm.with_structured_output(ImageAnalysisResult)
            chain = prompt | structured_llm
            result: ImageAnalysisResult = chain.invoke(
                {
                    "product_category": product_category or "Other",
                    "enhancement_options": options_str,
                    "additional_instructions": (additional_instructions or "None").strip(),
                    "image_data_url": data_url,
                }
            )
            record_last_used("analysis", candidate.provider, candidate.model_name)
            return ImageAnalysisOutput(
                analysis=result,
                provider=candidate.provider,
                model=candidate.model_name,
            )
        except Exception as exc:
            reason, _ = classify_provider_error(exc)
            logger.warning(
                "Image analysis failed on %s (%s): %s",
                candidate.provider,
                candidate.model_name,
                exc,
            )
            friendly_errors.append(f"{candidate.provider}: {reason}")

    raise RuntimeError(
        "Image analysis could not complete right now (" + "; ".join(friendly_errors) + "). Please tap Retry or enter details manually."
    )
