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
    """Structured multimodal analysis & auto-extraction of an uploaded product photograph."""

    identified_product: str = Field(
        description="Suggested product name/title based strictly on what is visible."
    )
    suggested_category: str = Field(
        description="Best matching category from the standard e-commerce categories."
    )
    product_type: str = Field(
        description="Specific product type (e.g., over-ear headphones, running sneaker, ceramic mug)."
    )
    visible_materials: List[str] = Field(
        description="Materials reasonably identifiable from the photo."
    )
    dominant_colours: List[str] = Field(
        description="Actual colours visible on the product."
    )
    surface_and_design_details: str = Field(
        description="Visible design, pattern, surface finish, stitching, buttons, or structural details."
    )
    shape_and_structure: str = Field(
        description="Exact silhouette, proportions, and product shape that must be preserved."
    )
    distinctive_features: List[str] = Field(
        default_factory=list,
        description="Distinctive visible features observed in the photograph.",
    )
    likely_usage: Optional[str] = Field(
        default=None,
        description="Likely usage when visually clear (marked as suggestion, null if unclear).",
    )
    brand_name: Optional[str] = Field(
        default=None,
        description="Brand name ONLY if visibly printed/identifiable on the product or packaging; otherwise null.",
    )
    branding_and_labels: str = Field(
        description="Any visible logos, brand marks, labels, packaging text, or 'None visible' if absent."
    )
    visual_observations: List[str] = Field(
        default_factory=list,
        description="Other useful visual observations supported by the image.",
    )
    confidence_notes: List[str] = Field(
        default_factory=list,
        description="Notes indicating which attributes are visual suggestions vs. clearly visible.",
    )
    estimated_height: Optional[str] = Field(
        default=None,
        description="Approximate AI-estimated height (e.g., '~25 cm') based on visual proportions when reasonably estimable; null if cannot be reasonably estimated.",
    )
    estimated_width: Optional[str] = Field(
        default=None,
        description="Approximate AI-estimated width (e.g., '~30 cm') based on visual proportions when reasonably estimable; null if cannot be reasonably estimated.",
    )
    estimated_depth: Optional[str] = Field(
        default=None,
        description="Approximate AI-estimated depth/length (e.g., '~12 cm') based on visual proportions when reasonably estimable; null if cannot be reasonably estimated.",
    )
    dimension_confidence: Optional[str] = Field(
        default=None,
        description="Confidence indicator for estimated dimensions: 'High', 'Medium', or 'Low' (null if not estimated).",
    )
    dimension_estimation_note: Optional[str] = Field(
        default=None,
        description="Short transparency note explaining that estimated dimensions are approximate and require user verification.",
    )
    current_photo_issues: List[str] = Field(
        description="Photographic issues observed (e.g., cluttered background, dim lighting, harsh shadows, noise)."
    )
    is_safe_to_edit: bool = Field(
        description="True if requested edits only improve presentation/lighting/background/framing; False if user instructions risk altering the product's identity, shape, branding, colour, or materials."
    )
    identity_risk_warning: Optional[str] = Field(
        default=None,
        description="Clear warning to the user if additional_instructions risk changing the actual product.",
    )


IMAGE_ANALYSIS_SYSTEM_PROMPT = f"""You are a senior computer vision and e-commerce product cataloging specialist.
Analyze the uploaded product photograph carefully to document its visual identity and extract editable product suggestions.

Standard categories: {', '.join(GENERAL_PRODUCT_CATEGORIES)}

STRICT ACCURACY RULES:
1. Extract ONLY information visibly supported by the photograph.
2. NEVER invent product weight, certifications, warranty, or hidden technical specifications, and NEVER present image-based dimension estimates as physically verified measurements.
3. For dimensions (`estimated_height`, `estimated_width`, `estimated_depth`): if visual proportions and category/reference cues allow a reasonable approximate estimate, provide them prefixed with '~' (e.g., '~25 cm') and set `dimension_confidence` to 'High', 'Medium', or 'Low' along with `dimension_estimation_note` = 'AI-estimated dimensions. Please verify before publishing.' If dimensions cannot be reasonably estimated, leave them null.
4. Set `brand_name` ONLY when a brand name or logo is visibly identifiable on the product or packaging; otherwise set it to null.
5. Mark uncertain material/usage inferences in `confidence_notes` as suggestions so the seller can review and edit them.
6. Evaluate `additional_instructions` for PRODUCT IDENTITY RISK:
   - SAFE edits: background removal/cleanup, studio/white/neutral/lifestyle background, lighting, colour balance, noise reduction, sharpening, framing.
   - UNSAFE edits: altering shape/proportions, modifying/removing printed logos or labels, adding fictional components, or changing actual colour/material.
   - Set `is_safe_to_edit = false` and explain in `identity_risk_warning` if instructions are unsafe."""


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


def build_alternate_view_instruction(
    analysis: ImageAnalysisResult,
    product_category: str,
    additional_instructions: Optional[str] = None,
) -> str:
    """Build a preservation-first prompt for Image 2 (Side View / Alternate Angle visualization)."""
    user_extra = (
        f"\nAdditional presentation notes: {additional_instructions.strip()}"
        if additional_instructions and additional_instructions.strip()
        else ""
    )
    return f"""Create a clean e-commerce side-angle / 3/4 alternate view visualization of this exact product on a seamless pure white studio background.

PRODUCT IDENTITY TO PRESERVE:
- Product: {analysis.identified_product} (Category: {product_category})
- Shape & Proportions: {analysis.shape_and_structure}
- Materials & Surface Details: {', '.join(analysis.visible_materials)}; {analysis.surface_and_design_details}
- Actual Colours: {', '.join(analysis.dominant_colours)}
- Branding, Logos & Labels: {analysis.branding_and_labels}{user_extra}

STRICT CONSTRAINTS:
1. Use the uploaded product photograph as the strict reference.
2. Rotate to a clean side / 3/4 alternate perspective while keeping the exact same product, colour, material, and proportions.
3. Do NOT invent fictional ports, buttons, accessories, hidden components, or altered logos.
4. Keep lighting soft, even, and studio-grade on a pure white background with a subtle contact shadow."""
