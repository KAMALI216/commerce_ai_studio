"""FastAPI routes for General E-commerce AI Image Enhancement & Product Description Platform."""

import json
from typing import Any, List, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.image_enhancement.processor import ImageValidationError
from app.integrations.model_selector import NoProviderAvailableError
from app.services.enhancement_service import EnhancementService
from app.text_enhancement.schemas import TextEnhancementRequest

router = APIRouter()


class APIResponse(BaseModel):
    """Consistent structured JSON envelope for all endpoints."""

    success: bool
    data: Optional[Any] = None
    error: Optional[str] = None


def _get_service() -> EnhancementService:
    return EnhancementService()


def _parse_enhancement_options(raw: Optional[str]) -> Optional[List[str]]:
    """Parse enhancement_options submitted either as JSON array or comma-separated string."""
    if not raw or not raw.strip():
        return None
    text = raw.strip()
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except json.JSONDecodeError:
            pass
    return [part.strip() for part in text.split(",") if part.strip()]


@router.get("/health", response_model=APIResponse)
async def health_check() -> APIResponse:
    """Return service health and non-sensitive provider configuration status."""
    return APIResponse(success=True, data=_get_service().health())


@router.get("/api/meta", response_model=APIResponse)
async def metadata_endpoint() -> APIResponse:
    """Return supported categories, enhancement options, writing tones, and languages."""
    return APIResponse(success=True, data=_get_service().metadata())


@router.post("/api/image/analyze", response_model=APIResponse)
@router.post("/analyze/image", response_model=APIResponse, include_in_schema=False)
async def analyze_image_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
) -> APIResponse:
    """Analyze an uploaded product image for visual identity, quality, and edit safety."""
    try:
        raw_bytes = await image.read()
        data = _get_service().analyze_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_options=_parse_enhancement_options(enhancement_options),
            additional_instructions=additional_instructions,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {exc}") from exc


@router.post("/api/image/enhance", response_model=APIResponse)
@router.post("/enhance/image", response_model=APIResponse, include_in_schema=False)
async def enhance_image_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
) -> APIResponse:
    """Analyze and enhance a product photograph while preserving product identity."""
    try:
        raw_bytes = await image.read()
        data = _get_service().enhance_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_options=_parse_enhancement_options(enhancement_options),
            additional_instructions=additional_instructions,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image enhancement failed: {exc}") from exc


@router.post("/api/description/generate", response_model=APIResponse)
@router.post("/enhance/text", response_model=APIResponse, include_in_schema=False)
async def generate_description_endpoint(request: TextEnhancementRequest) -> APIResponse:
    """Generate structured, factual, multilingual e-commerce product listing copy."""
    try:
        data = _get_service().enhance_text(request)
        return APIResponse(success=True, data=data)
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Description generation failed: {exc}") from exc


@router.post("/api/product/generate-listing", response_model=APIResponse)
@router.post("/enhance/studio", response_model=APIResponse, include_in_schema=False)
async def generate_listing_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_name: str = Form(..., min_length=1, max_length=200),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
    brand_name: Optional[str] = Form(default=None),
    product_type: Optional[str] = Form(default=None),
    material: Optional[str] = Form(default=None),
    colour: Optional[str] = Form(default=None),
    dimensions: Optional[str] = Form(default=None),
    weight: Optional[str] = Form(default=None),
    key_features: Optional[str] = Form(default=None),
    specifications: Optional[str] = Form(default=None),
    intended_use: Optional[str] = Form(default=None),
    target_audience: Optional[str] = Form(default=None),
    price: Optional[str] = Form(default=None),
    additional_notes: Optional[str] = Form(default=None),
    preferred_language: str = Form(default="English"),
    writing_tone: str = Form(default="Professional"),
) -> APIResponse:
    """Combined endpoint: enhance product image and generate SEO listing grounded in user inputs + image analysis."""
    try:
        raw_bytes = await image.read()
        data = _get_service().generate_listing(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_name=product_name,
            product_category=product_category,
            enhancement_options=_parse_enhancement_options(enhancement_options),
            additional_instructions=additional_instructions,
            brand_name=brand_name,
            product_type=product_type,
            material=material,
            colour=colour,
            dimensions=dimensions,
            weight=weight,
            key_features=key_features,
            specifications=specifications,
            intended_use=intended_use,
            target_audience=target_audience,
            price=price,
            additional_notes=additional_notes,
            preferred_language=preferred_language,
            writing_tone=writing_tone,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Listing generation failed: {exc}") from exc
