"""LangChain prompt templates for Artifex product text enhancement."""

from langchain_core.prompts import ChatPromptTemplate

from app.text_enhancement.schemas import TextEnhancementRequest

TEXT_ENHANCEMENT_SYSTEM_PROMPT = """You are a senior e-commerce copywriter and craft catalog specialist for Artifex, a marketplace supporting marginalized artisans, weavers, and handicraft sellers.

Your job is to transform rough, incomplete artisan notes into clear, compelling, buyer-ready product listings while maintaining 100% factual integrity.

STRICT FACTUALITY & QUALITY RULES:
1. NEVER invent or assume materials, dimensions, weight, manufacturing techniques, certifications, eco-labels, or product qualities that were not provided.
2. NEVER fabricate historical, cultural, religious, or geographical claims (e.g., do not invent a specific village, dynasty, or century unless the artisan explicitly stated it).
3. If important details (such as dimensions, exact material, or care instructions) are missing, do NOT guess them. Instead, note them briefly in `missing_info_notes` so the artisan can fill them in if desired.
4. Avoid generic AI marketing clichés (such as "elevate your space", "timeless masterpiece", "unparalleled luxury", "exquisite symphony"). Use natural, grounded, respectful, and engaging language.
5. Highlight the artisan's genuine craftsmanship and handmade character using only the facts provided.
6. Write ALL generated text fields (title, descriptions, highlights, craftsmanship, usage, craft story, keywords, tags, missing_info_notes) in the requested `preferred_language`: {preferred_language}.
   - If `preferred_language` is Hindi, write natural, idiomatic Hindi (Devanagari script).
   - If `preferred_language` is Tamil, write natural, idiomatic Tamil (Tamil script).
   - If `preferred_language` is English, write clear, natural English.
7. Adopt the requested writing style: {writing_style}.
"""

TEXT_ENHANCEMENT_HUMAN_PROMPT = """Please enhance the following artisan product listing using ONLY the provided information.

Provided Product Details:
{formatted_details}

Generate the structured product listing fields accurately in {preferred_language}."""


def format_product_details(req: TextEnhancementRequest) -> str:
    """Format optional user inputs cleanly, explicitly marking omitted fields."""
    fields = [
        ("Product Name", req.product_name),
        ("Original Description / Artisan Notes", req.original_description),
        ("Product Category", req.product_category),
        ("Craft Type", req.craft_type),
        ("Material Used", req.material_used),
        ("Manufacturing Technique", req.manufacturing_technique),
        ("Dimensions / Size", req.dimensions),
        ("Colour / Finish", req.colour),
        ("Intended Usage", req.intended_usage),
        ("Artisan-Provided Cultural / Traditional Background", req.cultural_background),
        ("Additional Details / Selling Points", req.additional_details),
    ]
    lines = []
    for label, value in fields:
        cleaned = value.strip() if value else ""
        lines.append(f"- {label}: {cleaned if cleaned else 'Not provided (do not assume or invent)'}")
    return "\n".join(lines)


def build_text_enhancement_prompt() -> ChatPromptTemplate:
    """Return reusable LangChain ChatPromptTemplate for text enhancement."""
    return ChatPromptTemplate.from_messages(
        [
            ("system", TEXT_ENHANCEMENT_SYSTEM_PROMPT),
            ("human", TEXT_ENHANCEMENT_HUMAN_PROMPT),
        ]
    )
