"""Unit tests for the simplified 10-section Product Description Generator."""

from unittest.mock import MagicMock, patch
import pytest

from app.text_enhancement.generator import enhance_product_text
from app.text_enhancement.prompts import format_product_details
from app.text_enhancement.schemas import EnhancedProductText, TextEnhancementRequest


def test_request_validation_rejects_empty_product():
    with pytest.raises(ValueError, match="at least one descriptive detail"):
        TextEnhancementRequest(preferred_language="English")


def test_request_validation_allows_minimal_notes():
    req = TextEnhancementRequest(
        product_name="Wireless Bluetooth Headphones",
        product_category="Electronics and Gadgets",
        preferred_language="Hindi",
        writing_tone="Technical",
    )
    assert req.preferred_language == "Hindi"
    formatted = format_product_details(req)
    assert "Not provided (do not assume or invent)" in formatted
    assert "Wireless Bluetooth Headphones" in formatted


def test_simplified_schema_excludes_removed_sections():
    fields = set(EnhancedProductText.model_fields.keys())
    assert "specifications_summary" not in fields
    assert "usage_suggestions" not in fields
    assert "target_audience_description" not in fields
    assert {
        "seo_title",
        "short_description",
        "detailed_description",
        "key_highlights",
        "features_and_benefits",
        "materials_and_details",
        "seo_keywords",
        "search_tags",
        "meta_title",
        "meta_description",
    }.issubset(fields)


def test_enhance_product_text_with_mocked_provider():
    req = TextEnhancementRequest(
        product_name="Stainless Steel Insulated Water Bottle",
        product_category="Home and Kitchen",
        material="Food-grade stainless steel",
        colour="Matte Black",
        key_features="Double-wall vacuum insulation, leak-proof lid",
        preferred_language="English",
        writing_tone="Professional",
    )

    expected_output = EnhancedProductText(
        seo_title="Matte Black Stainless Steel Insulated Water Bottle - Leak-Proof",
        short_description="Double-wall vacuum insulated stainless steel water bottle in matte black.",
        detailed_description="Designed for everyday hydration, this matte black water bottle features food-grade stainless steel construction and a leak-proof lid.",
        key_highlights=[
            "Food-grade stainless steel construction",
            "Double-wall vacuum insulation",
            "Leak-proof lid",
            "Matte black finish",
        ],
        features_and_benefits=[
            "Double-wall insulation helps maintain beverage temperature",
            "Leak-proof lid prevents spills during travel or commuting",
        ],
        materials_and_details="Food-grade stainless steel body with matte black finish.",
        seo_keywords=["insulated water bottle", "stainless steel bottle", "matte black bottle"],
        search_tags=["water-bottle", "stainless-steel", "insulated"],
        meta_title="Matte Black Stainless Steel Insulated Water Bottle",
        meta_description="Shop the leak-proof, double-wall vacuum insulated stainless steel water bottle in matte black.",
        missing_info_notes=["Capacity (ml/oz) and dimensions were not provided."],
        language="English",
    )

    mock_chain_llm = MagicMock()
    mock_structured_llm = MagicMock(return_value=expected_output)
    mock_chain_llm.with_structured_output.return_value = mock_structured_llm

    mock_candidate = MagicMock()
    mock_candidate.provider = "openrouter"
    mock_candidate.model_name = "google/gemini-3.8-flash"
    mock_candidate.factory.return_value = mock_chain_llm

    with patch(
        "app.text_enhancement.generator.get_text_llm_candidates",
        return_value=[mock_candidate],
    ):
        result = enhance_product_text(req)

    assert result.provider == "openrouter"
    assert result.content.seo_title == expected_output.seo_title
    assert result.content.language == "English"
    assert "Capacity" in result.content.missing_info_notes[0]
