"""FastAPI routes for Artifex AI Product Image & Text Enhancement Studio."""

from typing import Any, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.image_enhancement.processor import ImageValidationError
from app.image_enhancement.prompts import (
    BackgroundPreference,
    EnhancementType,
    ProductCategory,
)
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


@router.get("/health", response_model=APIResponse)
async def health_check() -> APIResponse:
    """Return service health and non-sensitive provider configuration status."""
    service = _get_service()
    return APIResponse(success=True, data=service.health())


@router.post("/analyze/image", response_model=APIResponse)
async def analyze_image_endpoint(
    image: UploadFile = File(..., description="Original artisan product image (JPG, PNG, WEBP)"),
    product_category: ProductCategory = Form(default=ProductCategory.HANDICRAFTS),
    enhancement_type: EnhancementType = Form(default=EnhancementType.ECOMMERCE_PRO),
    background_preference: BackgroundPreference = Form(default=BackgroundPreference.PURE_WHITE),
    additional_instructions: Optional[str] = Form(default=None),
) -> APIResponse:
    """Analyze an uploaded product image for craft identity, quality, and edit safety."""
    try:
        raw_bytes = await image.read()
        service = _get_service()
        data = service.analyze_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_type=enhancement_type,
            background_preference=background_preference,
            additional_instructions=additional_instructions,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {exc}") from exc


@router.post("/enhance/image", response_model=APIResponse)
async def enhance_image_endpoint(
    image: UploadFile = File(..., description="Original artisan product image (JPG, PNG, WEBP)"),
    product_category: ProductCategory = Form(default=ProductCategory.HANDICRAFTS),
    enhancement_type: EnhancementType = Form(default=EnhancementType.ECOMMERCE_PRO),
    background_preference: BackgroundPreference = Form(default=BackgroundPreference.PURE_WHITE),
    additional_instructions: Optional[str] = Form(default=None),
) -> APIResponse:
    """Analyze and enhance an artisan product photograph while preserving product identity."""
    try:
        raw_bytes = await image.read()
        service = _get_service()
        data = service.enhance_image(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_category=product_category,
            enhancement_type=enhancement_type,
            background_preference=background_preference,
            additional_instructions=additional_instructions,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image enhancement failed: {exc}") from exc


@router.post("/enhance/text", response_model=APIResponse)
async def enhance_text_endpoint(request: TextEnhancementRequest) -> APIResponse:
    """Enhance rough artisan notes into structured, factual, multilingual e-commerce copy."""
    try:
        service = _get_service()
        data = service.enhance_text(request)
        return APIResponse(success=True, data=data)
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Text enhancement failed: {exc}") from exc


@router.post("/enhance/studio", response_model=APIResponse)
async def enhance_studio_endpoint(
    image: UploadFile = File(..., description="Original artisan product image (JPG, PNG, WEBP)"),
    product_name: str = Form(..., min_length=1, max_length=200, description="User-provided product title"),
    product_category: ProductCategory = Form(default=ProductCategory.HANDICRAFTS),
    enhancement_type: EnhancementType = Form(default=EnhancementType.ECOMMERCE_PRO),
    background_preference: BackgroundPreference = Form(default=BackgroundPreference.PURE_WHITE),
    additional_instructions: Optional[str] = Form(default=None),
    original_description: Optional[str] = Form(default=None),
    preferred_language: str = Form(default="English"),
    writing_style: str = Form(default="Warm & Professional E-commerce"),
) -> APIResponse:
    """One-click endpoint: enhance product image and generate AI title & description from user title + image."""
    try:
        raw_bytes = await image.read()
        service = _get_service()
        data = service.enhance_studio(
            raw_bytes=raw_bytes,
            filename=image.filename,
            product_name=product_name,
            product_category=product_category,
            enhancement_type=enhancement_type,
            background_preference=background_preference,
            additional_instructions=additional_instructions,
            original_description=original_description,
            preferred_language=preferred_language,
            writing_style=writing_style,
        )
        return APIResponse(success=True, data=data)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except NoProviderAvailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Studio enhancement failed: {exc}") from exc
