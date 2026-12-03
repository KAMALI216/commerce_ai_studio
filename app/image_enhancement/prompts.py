"""Prompts, categories, enhancement options, and structured schemas for general e-commerce AI image enhancement."""

from typing import List, Optional

from langchain_core.prompts import ChatPromptTemplate
from pydantic import BaseModel, Field

GENERAL_PRODUCT_CATEGORIES: List[str] = [
    "Fashion and Clothing",
    "Footwear",
    "Bags and Accessories",
    "Jewellery and Watches",
    "Electronics and Gadgets",
    "Home and Kitchen",
    "Furniture",
    "Beauty and Personal Care",
    "Health and Wellness",
    "Grocery and Food Products",
    "Sports and Fitness",
    "Toys and Baby Products",
    "Books and Stationery",
    "Automotive Accessories",
    "Industrial Products",
    "Handmade and Handicrafts",
    "Other",
]

ENHANCEMENT_OPTIONS: List[str] = [
    "E-commerce-ready image enhancement",
    "Background removal or cleanup",
    "White background",
    "Light neutral background",
    "Professional studio background",
    "Lifestyle background",
    "Brightness and lighting correction",
    "Colour correction",
    "Sharpness and detail improvement",
    "Noise reduction",
    "Product-focused cropping and framing",
    "Premium catalogue presentation",
]


class ImageAnalysisResult(BaseModel):
    """Structured multimodal analysis of an uploaded e-commerce product photograph."""

    identified_product: str = Field(
        description="What the product is (e.g., wireless over-ear headphones, leather running shoe, ceramic mug)."
    )
    visible_materials: List[str] = Field(
        description="Materials visibly apparent in the photo (e.g., matte plastic, brushed aluminum, cotton, leather)."
    )
    dominant_colours: List[str] = Field(
        description="Actual colours visible on the product."
    )
    surface_and_design_details: str = Field(
        description="Visible surface finish, textures, stitching, buttons, ports, patterns, or structural details."
    )
    branding_and_labels: str = Field(
        description="Any visible logos, brand marks, labels, packaging text, or 'None visible' if absent."
    )
    shape_and_structure: str = Field(
        description="Exact silhouette, proportions, and structural features that must be preserved."
    )
    current_photo_issues: List[str] = Field(
        description="Photographic issues observed (e.g., cluttered background, dim lighting, harsh shadows, noise, off-center framing)."
    )
    is_safe_to_edit: bool = Field(
        description="True if requested edits only improve presentation/lighting/background/framing; False if user instructions risk altering the product's identity, shape, branding, colour, or materials."
    )
    identity_risk_warning: Optional[str] = Field(
        default=None,
        description="Clear warning to the user if additional_instructions risk changing the actual product.",
    )


IMAGE_ANALYSIS_SYSTEM_PROMPT = """You are a senior computer vision and e-commerce product photography specialist.
Analyze the uploaded product photograph carefully to document its exact visual identity before any photographic enhancement.

Your goals:
1. Identify the exact product, visible materials, actual colours, surface/design details, any visible branding/logos/labels, and exact shape/structure.
2. Identify photographic presentation issues (background clutter, uneven lighting, colour cast, noise, low sharpness, poor framing).
3. Evaluate the user's `additional_instructions` (if any) for PRODUCT IDENTITY RISK:
   - SAFE edits: background removal/cleanup, white/neutral/studio/lifestyle background, studio lighting, brightness/exposure, white balance, noise reduction, sharpening, product-focused framing, natural contact shadows.
   - UNSAFE / RISKY edits: changing the product's shape or proportions, altering or inventing logos/labels/branding/text on the product, adding fictional accessories or components, changing the product's actual colour or material, or replacing the product with a different object.
   - If the user's instructions ask for something that risks altering the product itself, set `is_safe_to_edit = false` and explain why in `identity_risk_warning`. Otherwise set `is_safe_to_edit = true` and `identity_risk_warning = null`."""


def build_image_analysis_prompt() -> ChatPromptTemplate:
    """Return a ChatPromptTemplate for multimodal e-commerce product image analysis."""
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
                            "Selected Enhancement Options: {enhancement_options}\n"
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


_OPTION_GUIDANCE = {
    "E-commerce-ready image enhancement": "Upgrade the photograph into a clean, high-clarity, marketplace-ready e-commerce product image with balanced studio lighting.",
    "Background removal or cleanup": "Cleanly isolate the product and remove or clean up distracting background clutter without altering product edges.",
    "White background": "Place the product on a seamless pure white (#FFFFFF) e-commerce background with subtle, realistic contact shadows.",
    "Light neutral background": "Place the product on a clean, soft light-neutral backdrop (off-white or pale gray) with gentle natural shadows.",
    "Professional studio background": "Place the product in a clean, softly lit professional studio backdrop with balanced depth and natural contact shadows.",
    "Lifestyle background": "Place the product in a realistic, uncluttered lifestyle environment suited to its category, keeping the product as the sharp central focus.",
    "Brightness and lighting correction": "Improve exposure, balance highlights and shadows, and apply soft, even studio lighting across the product.",
    "Colour correction": "Correct white balance and colour cast so the product's true colours appear accurate without artificial oversaturation.",
    "Sharpness and detail improvement": "Improve photographic clarity and micro-contrast of existing visible details without inventing absent details.",
    "Noise reduction": "Reduce sensor grain and compression noise while keeping real surface textures intact.",
    "Product-focused cropping and framing": "Center and frame the product cleanly with balanced margins suitable for e-commerce thumbnails and product pages.",
    "Premium catalogue presentation": "Create a refined, editorial-grade catalogue presentation with clean lighting and realistic surface reflections or shadows.",
}


def build_image_editing_instruction(
    analysis: ImageAnalysisResult,
    product_category: str,
    enhancement_options: List[str],
    additional_instructions: Optional[str] = None,
) -> str:
    """Build a dynamic, preservation-first image-editing prompt from selected options and analysis."""
    selected = enhancement_options or ["E-commerce-ready image enhancement", "White background"]
    guidance_lines = [
        f"- {opt}: {_OPTION_GUIDANCE.get(opt, opt)}" for opt in selected
    ]
    user_extra = (
        f"\nAdditional user presentation instructions (apply ONLY if they do not alter the product itself): {additional_instructions.strip()}"
        if additional_instructions and additional_instructions.strip()
        else ""
    )

    return f"""Edit this e-commerce product photograph for an online store listing.

PRODUCT IDENTITY TO PRESERVE EXACTLY:
- Product: {analysis.identified_product} (Category: {product_category})
- Shape & Proportions: {analysis.shape_and_structure}
- Materials & Surface Details: {', '.join(analysis.visible_materials)}; {analysis.surface_and_design_details}
- Actual Colours: {', '.join(analysis.dominant_colours)}
- Branding, Logos & Labels: {analysis.branding_and_labels}

REQUESTED ENHANCEMENTS:
{chr(10).join(guidance_lines)}{user_extra}

STRICT PRESERVATION CONSTRAINTS (MANDATORY):
1. Preserve the exact original product identity, shape, proportions, material, texture, colour, and design.
2. Do NOT alter, remove, or invent logos, labels, branding, or text printed on the product.
3. Do NOT add fictional accessories, components, or decorative features.
4. Do NOT make the product appear to be made of a different material or colour.
5. Do NOT invent fine details that are absent from the source image.
6. Only improve presentation, background, lighting, colour balance, clarity, noise, and framing as requested."""
