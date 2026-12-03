"""Image validation, preprocessing, quality inspection, and output verification using Pillow & OpenCV."""

import io
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import Settings, get_settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
FORMAT_TO_MIME = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}


class ImageValidationError(ValueError):
    """Raised when an uploaded or generated image fails validation."""


@dataclass
class ImageQualityReport:
    """Technical quality metrics extracted from an image."""

    width: int
    height: int
    format: str
    mime_type: str
    file_size_bytes: int
    aspect_ratio: float
    sharpness_score: float
    mean_brightness: float
    contrast_std: float
    warnings: List[str]

    def to_dict(self) -> Dict[str, object]:
        return {
            "width": self.width,
            "height": self.height,
            "format": self.format,
            "mime_type": self.mime_type,
            "file_size_bytes": self.file_size_bytes,
            "aspect_ratio": round(self.aspect_ratio, 3),
            "sharpness_score": round(self.sharpness_score, 2),
            "mean_brightness": round(self.mean_brightness, 2),
            "contrast_std": round(self.contrast_std, 2),
            "warnings": self.warnings,
        }


def validate_and_preprocess_image(
    raw_bytes: bytes,
    filename: Optional[str] = None,
    settings: Optional[Settings] = None,
) -> Tuple[bytes, ImageQualityReport, Path]:
    """Validate format, size, and integrity; normalize orientation; compute quality metrics; and save original."""
    cfg = settings or get_settings()

    if not raw_bytes:
        raise ImageValidationError("Uploaded image file is empty.")

    max_bytes = cfg.max_image_size_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise ImageValidationError(
            f"Image size ({len(raw_bytes) / (1024 * 1024):.2f} MB) exceeds the "
            f"maximum allowed limit of {cfg.max_image_size_mb} MB."
        )

    if filename:
        ext = Path(filename).suffix.lower()
        if ext and ext not in ALLOWED_EXTENSIONS:
            raise ImageValidationError(
                f"Unsupported file extension '{ext}'. Allowed formats: JPG, JPEG, PNG, WEBP."
            )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            detected_format = (img.format or "").upper()
            if detected_format not in ALLOWED_FORMATS:
                raise ImageValidationError(
                    f"Unsupported image format '{detected_format or 'unknown'}'. "
                    "Allowed formats: JPEG, PNG, WEBP."
                )
            normalized = ImageOps.exif_transpose(img)
            if normalized.mode not in ("RGB", "RGBA"):
                normalized = normalized.convert("RGB")

            # Resize oversized photos (e.g. 4000px smartphone shots) to speed up AI
            # analysis & editing while preserving aspect ratio and e-commerce clarity.
            max_dim = cfg.max_process_dimension
            if max(normalized.size) > max_dim:
                normalized.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

            out_buf = io.BytesIO()
            save_format = "PNG" if normalized.mode == "RGBA" and detected_format == "JPEG" else detected_format
            normalized.save(out_buf, format=save_format)
            processed_bytes = out_buf.getvalue()
            width, height = normalized.size
    except ImageValidationError:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError(f"Invalid or corrupted image file: {exc}") from exc

    report = inspect_image_quality(
        image_bytes=processed_bytes,
        detected_format=save_format,
        width=width,
        height=height,
    )

    ext_out = ".png" if save_format == "PNG" else (".webp" if save_format == "WEBP" else ".jpg")
    saved_name = f"orig_{uuid.uuid4().hex[:12]}{ext_out}"
    saved_path = cfg.input_images_dir / saved_name
    saved_path.write_bytes(processed_bytes)

    return processed_bytes, report, saved_path


def inspect_image_quality(
    image_bytes: bytes,
    detected_format: str,
    width: int,
    height: int,
) -> ImageQualityReport:
    """Compute sharpness, brightness, contrast, and resolution warnings via OpenCV."""
    np_arr = np.frombuffer(image_bytes, dtype=np.uint8)
    bgr = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise ImageValidationError("OpenCV failed to decode the image.")

    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    sharpness_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))
    contrast_std = float(np.std(gray))

    warnings: List[str] = []
    if width < 400 or height < 400:
        warnings.append(
            f"Low resolution ({width}x{height}px). For best e-commerce results, use at least 800x800px."
        )
    if sharpness_score < 50.0:
        warnings.append(
            "Image appears slightly blurry or soft; detail enhancement is recommended."
        )
    if mean_brightness < 60.0:
        warnings.append("Image is underexposed/dark; lighting improvement is recommended.")
    elif mean_brightness > 215.0:
        warnings.append("Image appears overexposed/bright; highlights may be washed out.")
    if contrast_std < 28.0:
        warnings.append("Image has low contrast; colour/lighting balance can be improved.")

    return ImageQualityReport(
        width=width,
        height=height,
        format=detected_format,
        mime_type=FORMAT_TO_MIME.get(detected_format, "image/jpeg"),
        file_size_bytes=len(image_bytes),
        aspect_ratio=width / max(height, 1),
        sharpness_score=sharpness_score,
        mean_brightness=mean_brightness,
        contrast_std=contrast_std,
        warnings=warnings,
    )


def validate_and_save_output_image(
    edited_bytes: bytes,
    settings: Optional[Settings] = None,
) -> Tuple[Path, ImageQualityReport]:
    """Validate generated image bytes from AI editor and save to output_images/."""
    cfg = settings or get_settings()
    if not edited_bytes:
        raise ImageValidationError("Image editor returned empty output.")

    try:
        with Image.open(io.BytesIO(edited_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(edited_bytes)) as img:
            fmt = (img.format or "PNG").upper()
            if fmt not in ALLOWED_FORMATS:
                img = img.convert("RGB")
                buf = io.BytesIO()
                img.save(buf, format="PNG")
                edited_bytes = buf.getvalue()
                fmt = "PNG"
            width, height = img.size
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ImageValidationError(f"Generated output is not a valid image: {exc}") from exc

    report = inspect_image_quality(
        image_bytes=edited_bytes,
        detected_format=fmt,
        width=width,
        height=height,
    )

    ext = ".png" if fmt == "PNG" else (".webp" if fmt == "WEBP" else ".jpg")
    out_name = f"enhanced_{uuid.uuid4().hex[:12]}{ext}"
    out_path = cfg.output_images_dir / out_name
    out_path.write_bytes(edited_bytes)

    return out_path, report
