"""LangChain runnable pipeline for general e-commerce product description generation."""

from dataclasses import dataclass
import logging
from typing import List, Optional

from app.config import Settings
from app.integrations.model_selector import (
    classify_provider_error,
    get_text_llm_candidates,
    record_last_used,
)
from app.text_enhancement.prompts import (
    build_text_enhancement_prompt,
    format_product_details,
)
from app.text_enhancement.schemas import EnhancedProductText, TextEnhancementRequest

logger = logging.getLogger(__name__)


@dataclass
class TextEnhancementOutput:
    """Result wrapper including generated structured text and provider metadata."""

    content: EnhancedProductText
    provider: str
    model: str


def enhance_product_text(
    request: TextEnhancementRequest,
    settings: Optional[Settings] = None,
) -> TextEnhancementOutput:
    """Run the LangChain text generation chain with structured output and provider fallback."""
    prompt = build_text_enhancement_prompt()
    formatted_details = format_product_details(request)

    candidates = get_text_llm_candidates(temperature=0.35, max_tokens=2500, settings=settings)
    friendly_errors: List[str] = []

    for candidate in candidates:
        try:
            llm = candidate.factory()
            structured_llm = llm.with_structured_output(EnhancedProductText)
            chain = prompt | structured_llm
            result: EnhancedProductText = chain.invoke(
                {
                    "preferred_language": request.preferred_language,
                    "writing_tone": request.writing_tone,
                    "formatted_details": formatted_details,
                }
            )
            record_last_used("text", candidate.provider, candidate.model_name)
            return TextEnhancementOutput(
                content=result,
                provider=candidate.provider,
                model=candidate.model_name,
            )
        except Exception as exc:
            reason, _ = classify_provider_error(exc)
            logger.warning(
                "Text generation failed on %s (%s): %s",
                candidate.provider,
                candidate.model_name,
                exc,
            )
            friendly_errors.append(f"{candidate.provider}: {reason}")

    raise RuntimeError(
        "Description generation could not complete right now (" + "; ".join(friendly_errors) + "). Please retry."
    )
