"""FastAPI application entry point serving API routes, media/brand assets, and the React SPA."""

from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.config import get_settings

settings = get_settings()
FRONTEND_DIST_DIR = settings.project_root / "frontend" / "dist"
BRAND_ASSETS_DIR = settings.project_root / "src_image"

app = FastAPI(
    title="CommerceAIStudio API",
    description="AI-powered E-commerce Product Image Enhancement & Listing Platform.",
    version="3.0.0",
    docs_url="/docs" if settings.enable_docs else None,
    redoc_url="/redoc" if settings.enable_docs else None,
    openapi_url="/openapi.json" if settings.enable_docs else None,
)

# Allow local Vite dev server and Expo mobile devices on LAN
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "data": None, "error": str(exc.detail)},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    messages = [
        f"{'.'.join(str(loc) for loc in err['loc'])}: {err['msg']}"
        for err in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content={"success": False, "data": None, "error": "; ".join(messages)},
    )


app.include_router(router)

app.mount(
    "/input_images",
    StaticFiles(directory=str(settings.input_images_dir)),
    name="input_images",
)
app.mount(
    "/output_images",
    StaticFiles(directory=str(settings.output_images_dir)),
    name="output_images",
)

if BRAND_ASSETS_DIR.exists():
    app.mount(
        "/brand",
        StaticFiles(directory=str(BRAND_ASSETS_DIR)),
        name="brand_assets",
    )

if (FRONTEND_DIST_DIR / "assets").exists():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="frontend_assets",
    )


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    """Serve the built React SPA without shadowing API routes."""
    if full_path.startswith(
        ("api/", "docs", "redoc", "openapi.json", "health", "input_images/", "output_images/", "brand/")
    ):
        raise HTTPException(status_code=404, detail="Not found")

    if FRONTEND_DIST_DIR.exists():
        candidate: Path = FRONTEND_DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        index_file = FRONTEND_DIST_DIR / "index.html"
        if index_file.exists():
            return FileResponse(index_file)

    return HTMLResponse(
        content=(
            "<html><body style='font-family:system-ui;padding:40px;max-width:640px;margin:auto'>"
            "<h2>CommerceAIStudio Backend Running</h2>"
            "<p>Build the web frontend with <code>cd frontend && npm run build</code> "
            "to load CommerceAIStudio at <a href='/'>http://127.0.0.1:8000/</a>.</p>"
            "</body></html>"
        ),
        status_code=200,
    )
