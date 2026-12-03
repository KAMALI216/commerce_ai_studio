"""Prompts, enums, and structured schemas for Artifex AI Product Image Enhancement."""

from enum import Enum
from typing import List, Optional

from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field


class ProductCategory(str, Enum):
    POTTERY = "Pottery"
    TERRACOTTA = "Terracotta"
    HANDLOOM = "Handloom"
    TEXTILES = "Textiles"
    JEWELLERY = "Jewellery"
    WOODCRAFT = "Woodcraft"
    PAINTINGS = "Paintings"
    HANDICRAFTS = "Handicrafts"
    OTHER = "Other"


class EnhancementType(str, Enum):
    ECOMMERCE_PRO = "Professional e-commerce photography"
    BACKGROUND_CLEANUP = "Background cleanup or replacement"
    LIGHTING_BRIGHTNESS = "Lighting and brightness improvement"
    COLOUR_CORRECTION = "Colour correction"
    SHARPNESS_DETAIL = "Sharpness and detail improvement"
    PREMIUM_CATALOGUE = "Premium catalogue presentation"


class BackgroundPreference(str, Enum):
    PURE_WHITE = "Pure white"
    LIGHT_NEUTRAL = "Light neutral"
    NATURAL_LIFESTYLE = "Natural lifestyle background"
    STUDIO_BACKGROUND = "Studio background"
    CUSTOM = "Custom preference"


class ImageAnalysisResult(BaseModel):
    """Structured multimodal analysis of the original artisan product photograph."""

    identified_product: str = Field(
        description="What the product is (e.g., hand-thrown terracotta water pot, handwoven cotton saree)."
    )
    visible_materials: List[str] = Field(
        description="Materials visibly apparent in the photo (e.g., unglazed red clay, handloom cotton, brass)."
    )
    dominant_colours: List[str] = Field(
        description="Actual colours visible on the product."
    )
    textures_and_patterns: str = Field(
        description="Visible surface textures, weaves, carvings, glaze, or painted motifs."
    )
    shape_and_structure: str = Field(
        description="Exact silhouette, proportions, and structural features that must be preserved."
    )
    handmade_characteristics: str = Field(
        description="Authentic handmade details and natural craft variations to preserve."
    )
    current_photo_issues: List[str] = Field(
        description="Photographic issues observed (e.g., cluttered background, dim lighting, harsh shadows, slight blur)."
    )
    is_safe_to_edit: bool = Field(
        description="True if requested edits only improve presentation/lighting/background; False if user instructions risk altering the product's identity, shape, patterns, or materials."
    )
    identity_risk_warning: Optional[str] = Field(
        default=None,
        description="Clear warning to the user if additional_instructions risk changing the actual product.",
    )


IMAGE_ANALYSIS_SYSTEM_PROMPT = """You are a senior computer vision & artisan craft specialist for Artifex.
Analyze the uploaded product photograph carefully to document its exact visual identity before any photographic enhancement.

Your goals:
1. Identify the exact product, visible materials, actual colours, textures/patterns, shape/structure, and authentic handmade characteristics.
2. Identify photographic presentation issues (background clutter, uneven lighting, colour cast, low sharpness).
3. Evaluate the user's `additional_instructions` (if any) for PRODUCT IDENTITY RISK:
   - SAFE edits: background cleanup/replacement, studio lighting, brightness/exposure, white balance, sharpening, subtle natural shadows.
   - UNSAFE / RISKY edits: changing the product's shape, adding/removing decorative patterns or motifs, changing the product's actual colour/material, replacing the object, adding logos/text/watermarks, or removing authentic handmade imperfections.
   - If the user's instructions ask for something that risks altering the product itself, set `is_safe_to_edit = false` and explain why in `identity_risk_warning`. Otherwise set `is_safe_to_edit = true` and `identity_risk_warning = null`."""


def build_image_analysis_prompt() -> ChatPromptTemplate:
    """Return a ChatPromptTemplate for multimodal image analysis."""
    return ChatPromptTemplate.from_messages(
        [
            ("system", IMAGE_ANALYSIS_SYSTEM_PROMPT),
            (
                "human",
                [
                    {
                        "type": "text",
                        "text": (
                            "Product Category: {product_category}\n"
                            "Requested Enhancement Type: {enhancement_type}\n"
                            "Requested Background: {background_preference}\n"
                            "User Additional Instructions: {additional_instructions}\n\n"
                            "Analyze this product photograph and return the structured assessment."
                        ),
                    },
                    {
                        "type": "image_url",
                        "image_url": {"url": "{image_data_url}"},
                    },
                ],
            ),
        ]
    )


def build_image_editing_instruction(
    analysis: ImageAnalysisResult,
    product_category: ProductCategory,
    enhancement_type: EnhancementType,
    background_preference: BackgroundPreference,
    additional_instructions: Optional[str] = None,
) -> str:
    """Build a strict preservation-first image-editing prompt for the image-editing model."""
    bg_guidance = {
        BackgroundPreference.PURE_WHITE: "Place the product on a clean, seamless pure white (#FFFFFF) e-commerce studio background with soft, natural contact shadows.",
        BackgroundPreference.LIGHT_NEUTRAL: "Place the product on a clean, soft light-neutral studio surface (warm off-white or pale stone) with gentle natural shadows.",
        BackgroundPreference.NATURAL_LIFESTYLE: "Place the product in a subtle, tasteful, uncluttered natural lifestyle setting appropriate for this craft, keeping the product as the sharp central focus.",
        BackgroundPreference.STUDIO_BACKGROUND: "Place the product in a clean, softly lit professional studio backdrop with balanced depth and natural contact shadow.",
        BackgroundPreference.CUSTOM: "Follow the user's background preference while keeping the setting clean, realistic, and e-commerce ready.",
    }[background_preference]

    enhancement_guidance = {
        EnhancementType.ECOMMERCE_PRO: "Upgrade the photograph to clean, high-resolution, professional e-commerce product photography with balanced studio lighting.",
        EnhancementType.BACKGROUND_CLEANUP: "Cleanly isolate the product and replace/clean the background without altering any edge or detail of the product.",
        EnhancementType.LIGHTING_BRIGHTNESS: "Improve exposure, fill harsh shadows, and apply soft, even, natural studio lighting across the product.",
        EnhancementType.COLOUR_CORRECTION: "Correct white balance and colour cast so the product's true, natural colours appear accurate and vibrant without oversaturation.",
        EnhancementType.SHARPNESS_DETAIL: "Enhance photographic clarity, focus, and micro-contrast so natural textures remain crisp without artificial smoothing.",
        EnhancementType.PREMIUM_CATALOGUE: "Create a refined, editorial-grade craft catalogue photograph with soft directional lighting and realistic surface reflections/shadows.",
    }[enhancement_type]

    user_extra = (
        f"\nAdditional user presentation notes (apply ONLY if they do not alter the product itself): {additional_instructions.strip()}"
        if additional_instructions and additional_instructions.strip()
        else ""
    )

    return f"""Edit this artisan product photograph for an e-commerce listing.

PRODUCT IDENTITY TO PRESERVE EXACTLY:
- Product: {analysis.identified_product} (Category: {product_category.value})
- Shape & Structure: {analysis.shape_and_structure}
- Materials & Textures: {', '.join(analysis.visible_materials)}; {analysis.textures_and_patterns}
- Actual Colours: {', '.join(analysis.dominant_colours)}
- Handmade Characteristics: {analysis.handmade_characteristics}

REQUESTED PHOTOGRAPHIC ENHANCEMENTS:
- Enhancement Goal: {enhancement_guidance}
- Background: {bg_guidance}{user_extra}

STRICT PRESERVATION CONSTRAINTS (MANDATORY):
1. Preserve the exact original product identity, silhouette, proportions, and structure.
2. Do NOT invent, add, or alter decorative patterns, motifs, weaves, or surface designs.
3. Do NOT remove authentic handmade imperfections or natural craft textures.
4. Preserve the product's true colours and material appearance.
5. Do NOT add any logos, labels, watermarks, badges, or text anywhere in the image.
6. Do NOT replace the product with a different generated object.
7. Only improve photographic presentation, lighting, background, clarity, and colour accuracy."""
