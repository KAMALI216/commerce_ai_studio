# CommerceAI Studio — General E-commerce AI Image & Description Platform

A full-stack **React + Vite + TypeScript + Tailwind CSS** and **FastAPI + LangChain** platform for online sellers, D2C brands, and marketplace vendors.

## Core Capabilities

1. **AI Product Image Enhancement (`/image-enhancement`)**
   - Drag-and-drop upload (`JPG`, `JPEG`, `PNG`, `WEBP`, up to 10 MB) with Pillow/OpenCV quality inspection.
   - Supports 17 general e-commerce categories + custom category input.
   - Multi-select enhancement options (white/neutral/studio/lifestyle background, lighting/colour correction, sharpness, noise reduction, framing, catalogue presentation).
   - Preserves product shape, materials, colour, and printed branding/logos/labels.
   - Interactive **Before/After Comparison Slider**, side-by-side view, Download, Regenerate, and Approve actions.

2. **AI Product Description Generator (`/description-generator`)**
   - Flexible inputs (all optional except product name/context).
   - Generates 12 structured SEO sections (SEO title, short & detailed descriptions, highlights, features & benefits, specifications summary, usage suggestions, target audience, SEO keywords, search tags, meta title, meta description).
   - Supports **8 writing tones** and **English, Hindi, Tamil**.
   - Strict anti-hallucination guardrails (never invents dimensions, materials, warranties, or certifications).
   - Fully editable fields with individual copy buttons, **Copy All**, and **Export JSON**.

3. **Combined Product Listing Workflow (`/product-listing`)**
   - Upload photo + enter product details to enhance the image and generate matching SEO copy grounded in both user inputs and AI visual analysis.

---

## Running Locally

### Option A: Integrated Local Mode (Recommended — Single URL)
Build the frontend once, then serve both frontend and backend from FastAPI at `http://127.0.0.1:8000/`:

```powershell
cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement\frontend
npm run build

cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement
E:\LangChain-Learning\gen_ai_project\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- **App UI:** `http://127.0.0.1:8000/`
- **Swagger API Docs:** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/health`

### Option B: Development Mode (Hot Reload)
Run FastAPI and Vite in two terminals:

**Terminal 1 (Backend):**
```powershell
cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement
E:\LangChain-Learning\gen_ai_project\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 (Frontend):**
```powershell
cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement\frontend
npm run dev -- --host 127.0.0.1
```
Open `http://127.0.0.1:5173/`.

---

## Running Tests
```powershell
cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement
E:\LangChain-Learning\gen_ai_project\Scripts\python.exe -m pytest tests/ -v
```
