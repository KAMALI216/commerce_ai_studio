"""Application configuration and API key management for Artifex AI Studio."""

from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from pydantic import SecretStr

# Load .env from project root if present
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env", override=False)


class Settings:
    """Centralized, secret-safe configuration loaded from environment variables."""

    def __init__(self) -> None:
        import os

        self.project_root: Path = PROJECT_ROOT

        # API Keys (stored as SecretStr so they are never accidentally logged/serialized)
        raw_openrouter = os.getenv("OPENROUTER_API_KEY", "").strip()
        raw_google = os.getenv("GOOGLE_API_KEY", "").strip()
        raw_google_fallbacks = os.getenv("GOOGLE_API_KEYS_FALLBACK", "").strip()
        raw_pollinations = os.getenv("POLLINATIONS_API_KEY", "").strip()
        raw_cf_token = os.getenv("CLOUDFLARE_API_TOKEN", "").strip()
        raw_cf_account = os.getenv("CLOUDFLARE_ACCOUNT_ID", "").strip()

        self.openrouter_api_key: Optional[SecretStr] = (
            SecretStr(raw_openrouter)
            if raw_openrouter and not raw_openrouter.startswith("your_")
            else None
        )
        self.google_api_key: Optional[SecretStr] = (
            SecretStr(raw_google)
            if raw_google and not raw_google.startswith("your_")
            else None
        )
        self.google_fallback_keys: List[SecretStr] = [
            SecretStr(k.strip())
            for k in raw_google_fallbacks.split(",")
            if k.strip() and not k.strip().startswith("your_")
        ]
        self.pollinations_api_key: Optional[SecretStr] = (
            SecretStr(raw_pollinations)
            if raw_pollinations and not raw_pollinations.startswith("your_")
            else None
        )
        self.cloudflare_api_token: Optional[SecretStr] = (
            SecretStr(raw_cf_token)
            if raw_cf_token and not raw_cf_token.startswith("your_")
            else None
        )
        self.cloudflare_account_id: Optional[str] = (
            raw_cf_account if raw_cf_account and not raw_cf_account.startswith("your_") else None
        )

        # Provider & Model Selection (Priority: Pollinations -> Cloudflare -> OpenRouter -> Gemini)
        self.enable_openrouter_fallback: bool = os.getenv(
            "ENABLE_OPENROUTER_FALLBACK", "false"
        ).lower() in ("1", "true", "yes")
        self.enable_gemini_fallback: bool = os.getenv(
            "ENABLE_GEMINI_FALLBACK", "false"
        ).lower() in ("1", "true", "yes")

        self.text_primary_provider: str = os.getenv("TEXT_PRIMARY_PROVIDER", "pollinations").lower()
        self.text_pollinations_model: str = os.getenv(
            "TEXT_POLLINATIONS_MODEL", "openai/gpt-5.4-nano"
        )
        self.text_cloudflare_model: str = os.getenv(
            "TEXT_CLOUDFLARE_MODEL", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
        )
        self.text_openrouter_model: str = os.getenv(
            "TEXT_OPENROUTER_MODEL", "google/gemini-3.8-flash"
        )
        self.text_gemini_model: str = os.getenv("TEXT_GEMINI_MODEL", "gemini-3.8-flash")

        self.image_analysis_provider: str = os.getenv(
            "IMAGE_ANALYSIS_PROVIDER", "pollinations"
        ).lower()
        self.image_analysis_pollinations_model: str = os.getenv(
            "IMAGE_ANALYSIS_POLLINATIONS_MODEL", "openai/gpt-5.4-nano"
        )
        self.image_analysis_cloudflare_model: str = os.getenv(
            "IMAGE_ANALYSIS_CLOUDFLARE_MODEL", "@cf/meta/llama-4-scout-17b-16e-instruct"
        )
        self.image_analysis_gemini_model: str = os.getenv(
            "IMAGE_ANALYSIS_GEMINI_MODEL", "gemini-3.8-flash"
        )
        self.image_analysis_openrouter_model: str = os.getenv(
            "IMAGE_ANALYSIS_OPENROUTER_MODEL", "google/gemini-3.8-flash"
        )

        self.image_edit_provider: str = os.getenv("IMAGE_EDIT_PROVIDER", "pollinations").lower()
        self.image_edit_pollinations_model: str = os.getenv(
            "IMAGE_EDIT_POLLINATIONS_MODEL", "black-forest-labs/flux.2-klein-4b"
        )
        self.image_edit_cloudflare_model: str = os.getenv(
            "IMAGE_EDIT_CLOUDFLARE_MODEL", "@cf/black-forest-labs/flux-2-klein-4b"
        )
        self.image_edit_gemini_model: str = os.getenv(
            "IMAGE_EDIT_GEMINI_MODEL", "gemini-3.1-flash-image"
        )
        self.image_edit_openrouter_model: str = os.getenv(
            "IMAGE_EDIT_OPENROUTER_MODEL", "google/gemini-3.1-flash-image"
        )

        # Environment & Docs
        self.environment: str = os.getenv("ENVIRONMENT", "development").lower()
        self.enable_docs: bool = os.getenv(
            "ENABLE_DOCS",
            "false" if self.environment == "production" else "true",
        ).lower() in ("1", "true", "yes")

        # Storage & Limits
        self.max_image_size_mb: int = int(os.getenv("MAX_IMAGE_SIZE_MB", "10"))
        self.max_process_dimension: int = int(os.getenv("MAX_PROCESS_DIMENSION", "1600"))
        self.input_images_dir: Path = PROJECT_ROOT / os.getenv(
            "INPUT_IMAGES_DIR", "input_images"
        )
        self.output_images_dir: Path = PROJECT_ROOT / os.getenv(
            "OUTPUT_IMAGES_DIR", "output_images"
        )
        self.request_timeout_seconds: int = int(os.getenv("REQUEST_TIMEOUT_SECONDS", "90"))

        # Ensure directories exist
        self.input_images_dir.mkdir(parents=True, exist_ok=True)
        self.output_images_dir.mkdir(parents=True, exist_ok=True)

    @property
    def has_openrouter(self) -> bool:
        return self.openrouter_api_key is not None

    @property
    def has_gemini(self) -> bool:
        return self.google_api_key is not None or len(self.google_fallback_keys) > 0

    @property
    def has_pollinations(self) -> bool:
        return self.pollinations_api_key is not None

    @property
    def has_cloudflare(self) -> bool:
        return self.cloudflare_api_token is not None and self.cloudflare_account_id is not None

    def get_all_google_keys(self) -> List[str]:
        """Return ordered list of configured Google API keys (primary first)."""
        keys: List[str] = []
        if self.google_api_key is not None:
            keys.append(self.google_api_key.get_secret_value())
        for fk in self.google_fallback_keys:
            val = fk.get_secret_value()
            if val not in keys:
                keys.append(val)
        return keys

    def safe_summary(self) -> dict:
        """Return non-sensitive configuration summary for health/status endpoints."""
        return {
            "providers_configured": {
                "openrouter": self.has_openrouter,
                "gemini": self.has_gemini,
                "pollinations": self.has_pollinations,
                "cloudflare": self.has_cloudflare,
            },
            "models": {
                "text_primary_provider": self.text_primary_provider,
                "text_openrouter_model": self.text_openrouter_model,
                "text_gemini_model": self.text_gemini_model,
                "image_analysis_provider": self.image_analysis_provider,
                "image_analysis_gemini_model": self.image_analysis_gemini_model,
                "image_analysis_openrouter_model": self.image_analysis_openrouter_model,
                "image_edit_provider": self.image_edit_provider,
                "image_edit_gemini_model": self.image_edit_gemini_model,
                "image_edit_openrouter_model": self.image_edit_openrouter_model,
            },
            "limits": {
                "max_image_size_mb": self.max_image_size_mb,
                "request_timeout_seconds": self.request_timeout_seconds,
            },
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
