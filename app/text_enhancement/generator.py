"""LangChain runnable pipeline for general e-commerce product description generation."""

from dataclasses import dataclass
from typing import List, Optional

from app.config import Settings
from app.integrations.model_selector import get_text_llm_candidates
from app.text_enhancement.prompts import (
    build_text_enhancement_prompt,
    format_product_details,
)
from app.text_enhancement.schemas import EnhancedProductText, TextEnhancementRequest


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
    errors: List[str] = []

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
            return TextEnhancementOutput(
                content=result,
                provider=candidate.provider,
                model=candidate.model_name,
            )
        except Exception as exc:
            errors.append(f"{candidate.provider} ({candidate.model_name}): {exc}")

    raise RuntimeError(
        "Description generation failed across all configured providers: " + " | ".join(errors)
    )
