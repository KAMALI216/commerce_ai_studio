"""Pydantic schemas for Artifex AI Product Text Enhancement."""

from typing import List, Optional

from pydantic import BaseModel, Field, model_validator


SUPPORTED_LANGUAGES = ("English", "Hindi", "Tamil")


class TextEnhancementRequest(BaseModel):
    """Input payload for artisan product description enhancement."""

    product_name: Optional[str] = Field(
        default=None, max_length=200, description="Name or title of the product"
    )
    original_description: Optional[str] = Field(
        default=None,
        max_length=4000,
        description="Rough artisan notes or original product description",
    )
    product_category: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Category such as Pottery, Terracotta, Handloom, Textiles, etc.",
    )
    craft_type: Optional[str] = Field(
        default=None, max_length=150, description="Traditional craft or art form"
    )
    material_used: Optional[str] = Field(
        default=None, max_length=300, description="Materials used by the artisan"
    )
    manufacturing_technique: Optional[str] = Field(
        default=None, max_length=300, description="Handmade process or technique"
    )
    dimensions: Optional[str] = Field(
        default=None, max_length=150, description="Size, weight, or dimensions"
    )
    colour: Optional[str] = Field(
        default=None, max_length=150, description="Colours or finish"
    )
    intended_usage: Optional[str] = Field(
        default=None, max_length=300, description="How or where the product is used"
    )
    cultural_background: Optional[str] = Field(
        default=None,
        max_length=1000,
        description="Artisan-provided cultural or traditional context",
    )
    additional_details: Optional[str] = Field(
        default=None, max_length=1000, description="Extra selling points or care notes"
    )
    preferred_language: str = Field(
        default="English",
        max_length=50,
        description="Output language (e.g., English, Hindi, Tamil)",
    )
    writing_style: str = Field(
        default="Warm & Professional E-commerce",
        max_length=100,
        description="Desired tone/style for the listing",
    )

    @model_validator(mode="after")
    def validate_at_least_one_product_detail(self) -> "TextEnhancementRequest":
        meaningful_fields = [
            self.product_name,
            self.original_description,
            self.craft_type,
            self.material_used,
            self.additional_details,
        ]
        if not any(v and v.strip() for v in meaningful_fields):
            raise ValueError(
                "Please provide at least one descriptive detail (such as product_name, "
                "original_description, craft_type, or material_used)."
            )
        return self


class EnhancedProductText(BaseModel):
    """Structured output returned by the LangChain text enhancement pipeline."""

    improved_title: str = Field(
        description="Clear, accurate, buyer-friendly product title without exaggerated claims."
    )
    short_description: str = Field(
        description="Concise 1-2 sentence summary suitable for product cards and previews."
    )
    detailed_description: str = Field(
        description="Well-structured, engaging e-commerce description grounded strictly in provided facts."
    )
    key_highlights: List[str] = Field(
        description="3 to 6 concise bullet points highlighting verified product features."
    )
    materials_and_craftsmanship: str = Field(
        description="Description of materials and handmade technique based only on provided details."
    )
    usage_suggestions: str = Field(
        description="Practical usage or styling suggestions grounded in the product type and intended usage."
    )
    artisan_craft_story: str = Field(
        description="Authentic, respectful story of the craft based strictly on artisan-provided context."
    )
    seo_keywords: List[str] = Field(
        description="5 to 10 relevant search keywords for marketplace discoverability."
    )
    suggested_tags: List[str] = Field(
        description="5 to 10 short marketplace tags."
    )
    missing_info_notes: List[str] = Field(
        default_factory=list,
        description="Optional notes pointing out missing factual details (e.g. dimensions, care) that the artisan may want to add.",
    )
    language: str = Field(
        description="Language in which the generated content is written."
    )
