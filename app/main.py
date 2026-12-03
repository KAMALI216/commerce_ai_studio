"""FastAPI application entry point serving API routes, media files, and the React SPA."""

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

app = FastAPI(
    title="CommerceAI Studio — E-commerce Image & Product Description Platform",
    description=(
        "General-purpose E-commerce AI Product Image Enhancement and "
        "SEO Product Description Generator."
    ),
    version="2.0.0",
)

# Allow local Vite dev server during development mode
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
    ],
    allow_credentials=True,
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

if (FRONTEND_DIST_DIR / "assets").exists():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="frontend_assets",
    )


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    """Serve the built React SPA without shadowing API routes or Swagger /docs."""
    if full_path.startswith(("api/", "docs", "redoc", "openapi.json", "health", "input_images/", "output_images/")):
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
            "<h2>CommerceAI Studio Backend Running</h2>"
            "<p>Frontend production build not found at <code>frontend/dist</code>.</p>"
            "<p>Run <code>cd frontend && npm run build</code> to serve the integrated UI at "
            "<a href='/'>http://127.0.0.1:8000/</a>, or use <a href='/docs'>/docs</a>.</p>"
            "</body></html>"
        ),
        status_code=200,
    )
