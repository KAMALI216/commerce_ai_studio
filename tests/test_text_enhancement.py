"""Unit tests for the Artifex Text Enhancement pipeline."""

from unittest.mock import MagicMock, patch
import pytest

from app.text_enhancement.generator import enhance_product_text
from app.text_enhancement.prompts import format_product_details
from app.text_enhancement.schemas import EnhancedProductText, TextEnhancementRequest


def test_request_validation_rejects_empty_product():
    with pytest.raises(ValueError, match="at least one descriptive detail"):
        TextEnhancementRequest(preferred_language="English")


def test_request_validation_allows_partial_artisan_notes():
    req = TextEnhancementRequest(
        original_description="hand made terracotta water pot, red clay, cools water naturally",
        preferred_language="Hindi",
    )
    assert req.preferred_language == "Hindi"
    formatted = format_product_details(req)
    assert "Not provided (do not assume or invent)" in formatted
    assert "red clay" in formatted


def test_enhance_product_text_with_mocked_provider():
    req = TextEnhancementRequest(
        product_name="Terracotta Water Pot",
        original_description="Handcrafted on a potter's wheel from natural red clay.",
        product_category="Terracotta",
        material_used="Natural red clay",
        preferred_language="English",
    )

    expected_output = EnhancedProductText(
        improved_title="Handcrafted Natural Red Clay Terracotta Water Pot",
        short_description="Wheel-thrown terracotta water pot crafted from natural red clay.",
        detailed_description="This terracotta water pot is shaped on a potter's wheel using natural red clay.",
        key_highlights=[
            "Crafted from natural red clay",
            "Hand-thrown on a potter's wheel",
        ],
        materials_and_craftsmanship="Made from natural red clay using traditional wheel-throwing.",
        usage_suggestions="Suitable for storing drinking water or as a traditional kitchen vessel.",
        artisan_craft_story="Handcrafted by an artisan potter using natural red clay.",
        seo_keywords=["terracotta water pot", "red clay pot", "handmade pottery"],
        suggested_tags=["terracotta", "handmade", "clay-pot"],
        missing_info_notes=["Dimensions and capacity were not provided."],
        language="English",
    )

    mock_chain_llm = MagicMock()
    mock_structured_llm = MagicMock(return_value=expected_output)
    mock_chain_llm.with_structured_output.return_value = mock_structured_llm

    # Patch ChatPromptTemplate | structured_llm by patching get_text_llm_candidates
    mock_candidate = MagicMock()
    mock_candidate.provider = "openrouter"
    mock_candidate.model_name = "google/gemini-2.5-flash"
    mock_candidate.factory.return_value = mock_chain_llm

    with patch(
        "app.text_enhancement.generator.get_text_llm_candidates",
        return_value=[mock_candidate],
    ):
        result = enhance_product_text(req)

    assert result.provider == "openrouter"
    assert result.content.improved_title == expected_output.improved_title
    assert result.content.language == "English"
    assert "Dimensions" in result.content.missing_info_notes[0]
