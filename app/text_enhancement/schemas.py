"""Pydantic schemas for General E-commerce AI Product Description Generation."""

from typing import List, Optional

from pydantic import BaseModel, Field, model_validator

SUPPORTED_LANGUAGES = ("English", "Hindi", "Tamil")

WRITING_TONES = (
    "Professional",
    "Premium",
    "Minimal",
    "Persuasive",
    "Informative",
    "Friendly",
    "Luxury",
    "Technical",
)


class TextEnhancementRequest(BaseModel):
    """Input payload for general e-commerce product description generation."""

    product_name: Optional[str] = Field(
        default=None, max_length=200, description="Name or title of the product"
    )
    product_category: Optional[str] = Field(
        default=None,
        max_length=120,
        description="Product category (standard or custom)",
    )
    brand_name: Optional[str] = Field(
        default=None, max_length=120, description="Brand or store name (optional)"
    )
    product_type: Optional[str] = Field(
        default=None, max_length=150, description="Specific product type or model"
    )
    material: Optional[str] = Field(
        default=None, max_length=300, description="Primary materials or composition"
    )
    colour: Optional[str] = Field(
        default=None, max_length=150, description="Colours or finish"
    )
    dimensions: Optional[str] = Field(
        default=None, max_length=150, description="Size or dimensions"
    )
    weight: Optional[str] = Field(
        default=None, max_length=100, description="Product weight"
    )
    key_features: Optional[str] = Field(
        default=None, max_length=2000, description="Bullet points or key features"
    )
    specifications: Optional[str] = Field(
        default=None, max_length=2000, description="Technical or product specifications"
    )
    intended_use: Optional[str] = Field(
        default=None, max_length=500, description="How or where the product is used"
    )
    target_audience: Optional[str] = Field(
        default=None, max_length=300, description="Ideal customers or audience"
    )
    price: Optional[str] = Field(
        default=None, max_length=80, description="Price or pricing tier (optional)"
    )
    additional_notes: Optional[str] = Field(
        default=None,
        max_length=4000,
        description="Rough seller notes, existing description, or extra context",
    )
    preferred_language: str = Field(
        default="English",
        max_length=50,
        description="Output language (English, Hindi, Tamil, etc.)",
    )
    writing_tone: str = Field(
        default="Professional",
        max_length=80,
        description="Desired writing tone (Professional, Premium, Minimal, Persuasive, Informative, Friendly, Luxury, Technical)",
    )

    @model_validator(mode="after")
    def validate_at_least_one_product_detail(self) -> "TextEnhancementRequest":
        meaningful_fields = [
            self.product_name,
            self.product_type,
            self.key_features,
            self.specifications,
            self.additional_notes,
        ]
        if not any(v and v.strip() for v in meaningful_fields):
            raise ValueError(
                "Please provide at least one descriptive detail (such as product_name, "
                "product_type, key_features, or additional_notes)."
            )
        return self


class EnhancedProductText(BaseModel):
    """Structured e-commerce listing output returned by the LangChain generator."""

    seo_title: str = Field(
        description="Clear, SEO-friendly product title grounded strictly in provided facts."
    )
    short_description: str = Field(
        description="Concise 1-2 sentence summary suitable for product cards and previews."
    )
    detailed_description: str = Field(
        description="Well-structured, engaging e-commerce product description grounded strictly in provided facts."
    )
    key_highlights: List[str] = Field(
        description="3 to 6 concise bullet points highlighting verified product features."
    )
    features_and_benefits: List[str] = Field(
        description="3 to 6 clear feature-to-benefit statements based only on provided details."
    )
    specifications_summary: str = Field(
        description="Clean summary of known specifications, materials, colour, dimensions, and weight without inventing missing values."
    )
    usage_suggestions: str = Field(
        description="Practical usage or care suggestions grounded in the product type and intended use."
    )
    target_audience_description: str = Field(
        description="Description of who the product is suited for, kept neutral if no specific audience was provided."
    )
    seo_keywords: List[str] = Field(
        description="5 to 10 relevant search keywords for marketplace and search discoverability."
    )
    search_tags: List[str] = Field(
        description="5 to 10 short e-commerce search tags."
    )
    meta_title: str = Field(
        description="Concise SEO meta title (under 65 characters when possible)."
    )
    meta_description: str = Field(
        description="Concise SEO meta description (under 160 characters when possible)."
    )
    missing_info_notes: List[str] = Field(
        default_factory=list,
        description="Optional notes pointing out missing factual details (e.g. dimensions, warranty, care) that the seller may want to add.",
    )
    language: str = Field(
        description="Language in which the generated content is written."
    )
