"""LangChain prompt templates for general e-commerce product description generation."""

from langchain_core.prompts import ChatPromptTemplate

from app.text_enhancement.schemas import TextEnhancementRequest

TEXT_ENHANCEMENT_SYSTEM_PROMPT = """You are a senior e-commerce merchandising copywriter and SEO specialist.

Your job is to transform simple or incomplete seller notes into clear, conversion-ready, marketplace-compliant product listings across any retail category while maintaining 100% factual accuracy.

STRICT FACTUALITY & ANTI-HALLUCINATION RULES:
1. NEVER invent or assume product materials, dimensions, weight, technical specifications, certifications, warranty details, medical/health claims, brand claims, product origin, or performance benchmarks that were not provided.
2. When information is missing, generate neutral, accurate descriptions without unsupported claims, and briefly list helpful missing details (e.g., dimensions, warranty, care instructions) in `missing_info_notes`.
3. Do NOT assume products are handmade or traditional crafts unless explicitly stated in the input.
4. Avoid exaggerated hype or generic filler. Keep the copy natural, scannable, and persuasive for real online shoppers.
5. Write ALL generated text fields in the requested `preferred_language`: {preferred_language}.
   - If `preferred_language` is Hindi, write natural, idiomatic Hindi (Devanagari script).
   - If `preferred_language` is Tamil, write natural, idiomatic Tamil (Tamil script).
   - If `preferred_language` is English, write clear, natural English.
6. Adopt the requested writing tone: {writing_tone}."""

TEXT_ENHANCEMENT_HUMAN_PROMPT = """Please generate a complete, structured e-commerce product listing using ONLY the provided information.

Provided Product Details:
{formatted_details}

Generate all structured listing fields accurately in {preferred_language}."""


def format_product_details(req: TextEnhancementRequest) -> str:
    """Format optional user inputs cleanly, explicitly marking omitted fields."""
    fields = [
        ("Product Name", req.product_name),
        ("Product Category", req.product_category),
        ("Brand Name", req.brand_name),
        ("Product Type", req.product_type),
        ("Material", req.material),
        ("Colour / Finish", req.colour),
        ("Size / Dimensions", req.dimensions),
        ("Weight", req.weight),
        ("Key Features", req.key_features),
        ("Product Specifications", req.specifications),
        ("Intended Use", req.intended_use),
        ("Target Audience", req.target_audience),
        ("Price", req.price),
        ("Additional Notes", req.additional_notes),
    ]
    lines = []
    for label, value in fields:
        cleaned = value.strip() if value else ""
        lines.append(f"- {label}: {cleaned if cleaned else 'Not provided (do not assume or invent)'}")
    return "\n".join(lines)


def build_text_enhancement_prompt() -> ChatPromptTemplate:
    """Return reusable LangChain ChatPromptTemplate for general e-commerce copy generation."""
    return ChatPromptTemplate.from_messages(
        [
            ("system", TEXT_ENHANCEMENT_SYSTEM_PROMPT),
            ("human", TEXT_ENHANCEMENT_HUMAN_PROMPT),
        ]
    )
