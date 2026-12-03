"""FastAPI routes for CommerceAIStudio Web & Mobile backends."""

import json
from typing import Any, List, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.image_enhancement.processor import ImageValidationError
from app.integrations.model_selector import (
    NoProviderAvailableError,
    check_provider_statuses,
)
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


def _parse_list_param(raw: Optional[str]) -> Optional[List[str]]:
    """Parse list submitted either as JSON array or comma-separated string."""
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


@router.get("/api/health", response_model=APIResponse)
@router.get("/health", response_model=APIResponse, include_in_schema=False)
async def health_check() -> APIResponse:
    """Return service health and non-sensitive provider configuration status."""
    return APIResponse(success=True, data=_get_service().health())


@router.get("/api/meta", response_model=APIResponse)
async def metadata_endpoint() -> APIResponse:
    """Return supported categories, enhancement options, writing tones, and languages."""
    return APIResponse(success=True, data=_get_service().metadata())


@router.get("/api/providers/status", response_model=APIResponse)
async def provider_status_endpoint() -> APIResponse:
    """Return live availability status for configured AI providers without exposing secrets."""
    return APIResponse(success=True, data=check_provider_statuses())


@router.post("/api/image/analyze", response_model=APIResponse)
async def analyze_image_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
) -> APIResponse:
    """Analyze an uploaded product image and return structured auto-fill product attributes."""
    try:
        raw_bytes = await image.read()
        data = _get_service().analyze_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_options=_parse_list_param(enhancement_options),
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
async def enhance_image_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
    height: Optional[str] = Form(default=None),
    width: Optional[str] = Form(default=None),
    depth: Optional[str] = Form(default=None),
    weight: Optional[str] = Form(default=None),
    use_estimated_dimensions: bool = Form(default=False),
    roles: Optional[str] = Form(default=None, description="Optional subset: main, alternate, dimensions"),
) -> APIResponse:
    """Generate up to three e-commerce images (Main, Alternate View, Dimensions) from one upload."""
    try:
        raw_bytes = await image.read()
        data = _get_service().enhance_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_options=_parse_list_param(enhancement_options),
            additional_instructions=additional_instructions,
            height=height,
            width=width,
            depth=depth,
            weight=weight,
            use_estimated_dimensions=use_estimated_dimensions,
            roles=_parse_list_param(roles),
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image enhancement failed: {exc}") from exc


@router.post("/api/description/generate", response_model=APIResponse)
async def generate_description_endpoint(request: TextEnhancementRequest) -> APIResponse:
    """Generate simplified 10-section SEO e-commerce product listing copy."""
    try:
        data = _get_service().enhance_text(request)
        return APIResponse(success=True, data=data)
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Description generation failed: {exc}") from exc


@router.post("/api/product/generate-listing", response_model=APIResponse)
async def generate_listing_endpoint(
    image: UploadFile = File(..., description="Original product image (JPG, PNG, WEBP)"),
    product_name: Optional[str] = Form(default=None),
    product_category: str = Form(default="Other"),
    enhancement_options: Optional[str] = Form(default=None),
    additional_instructions: Optional[str] = Form(default=None),
    brand_name: Optional[str] = Form(default=None),
    product_type: Optional[str] = Form(default=None),
    material: Optional[str] = Form(default=None),
    colour: Optional[str] = Form(default=None),
    dimensions: Optional[str] = Form(default=None),
    height: Optional[str] = Form(default=None),
    width: Optional[str] = Form(default=None),
    depth: Optional[str] = Form(default=None),
    weight: Optional[str] = Form(default=None),
    key_features: Optional[str] = Form(default=None),
    additional_notes: Optional[str] = Form(default=None),
    preferred_language: str = Form(default="English"),
    writing_tone: str = Form(default="Professional"),
) -> APIResponse:
    """Combined endpoint: generate 3 product images + auto-extract details + generate SEO listing."""
    try:
        raw_bytes = await image.read()
        data = _get_service().generate_listing(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_name=product_name,
            product_category=product_category,
            enhancement_options=_parse_list_param(enhancement_options),
            additional_instructions=additional_instructions,
            brand_name=brand_name,
            product_type=product_type,
            material=material,
            colour=colour,
            dimensions=dimensions,
            height=height,
            width=width,
            depth=depth,
            weight=weight,
            key_features=key_features,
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
