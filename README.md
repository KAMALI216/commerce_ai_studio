# Artifex AI Product Image & Text Enhancement Studio

Standalone, modular AI backend and testing studio for **Artifex**, focused exclusively on:
- **Feature A: AI Product Image Enhancement** (preserving handmade product identity & craftsmanship)
- **Feature B: AI Product Text Enhancement** (factual, multilingual LangChain copywriting in English, Hindi, and Tamil)

---

## 1. Architecture & Model Selection

| Task | Primary Provider & Model | Fallback Provider & Model | Why this model |
| :--- | :--- | :--- | :--- |
| **Text Enhancement** | OpenRouter (`google/gemini-2.5-flash` via `ChatOpenRouter`) | Google Gemini (`gemini-2.5-flash` via `ChatGoogleGenerativeAI`) | Fast, cost-effective structured JSON output (`with_structured_output`) with strong English, Hindi, and Tamil support. |
| **Image Analysis (Multimodal Understanding)** | Google Gemini (`gemini-2.5-flash` via `ChatGoogleGenerativeAI`) | OpenRouter (`google/gemini-2.5-flash` via `ChatOpenRouter`) | Strong multimodal vision understanding to document materials, textures, colours, shape, and detect identity-altering risks. |
| **Image Editing (Image-to-Image)** | Google Gemini Native Image (`gemini-2.5-flash-image` via `google-genai`) | OpenRouter Image Output (`google/gemini-2.5-flash-image` via `/api/v1/chat/completions` with `modalities: ["image", "text"]`) | Standard chat models cannot edit images; `gemini-2.5-flash-image` natively supports image-to-image editing with `response_modalities=["TEXT", "IMAGE"]`. |

---

## 2. Project Structure

```text
artifex_ai_enhancement/
|-- app/
|   |-- main.py                          # FastAPI app, static mounts, standalone Studio UI (/)
|   |-- config.py                        # Secret-safe settings loaded from .env
|   |-- api/
|   |   |-- routes.py                    # GET /health, POST /analyze/image, POST /enhance/image, POST /enhance/text
|   |-- integrations/
|   |   |-- openrouter_client.py         # ChatOpenRouter + OpenRouter image-editing HTTP client
|   |   |-- gemini_client.py             # ChatGoogleGenerativeAI + google-genai native image editor
|   |   |-- model_selector.py            # Primary/fallback provider orchestration
|   |-- image_enhancement/
|   |   |-- processor.py                 # Pillow + OpenCV validation, EXIF normalization, quality metrics
|   |   |-- prompts.py                   # Analysis prompt, safety rules, & preservation-first edit prompt
|   |   |-- analyzer.py                  # Multimodal LangChain product analyzer
|   |   |-- editor.py                    # End-to-end 9-step image enhancement workflow
|   |-- text_enhancement/
|   |   |-- schemas.py                   # Pydantic input & structured output schemas
|   |   |-- prompts.py                   # Factual, anti-hallucination multilingual LangChain prompts
|   |   |-- generator.py                 # LangChain structured output pipeline
|   |-- services/
|       |-- enhancement_service.py       # Service facade
|-- input_images/                        # Uploaded original photographs
|-- output_images/                       # Validated enhanced photographs
|-- tests/                               # Unit & API tests (pytest)
|-- .env                                 # Local API keys (git-ignored)
|-- .env.example                         # Template for environment variables
|-- .gitignore
|-- requirements.txt
```

---

## 3. Setup & Running (Windows / Existing Virtual Environment)

This project uses the existing Python 3.12 virtual environment at `E:\LangChain-Learning\gen_ai_project`.

### Step 1: Configure API Keys
Edit `.env` in the project root and add your keys:
```env
OPENROUTER_API_KEY=your_new_openrouter_key
GOOGLE_API_KEY=your_new_gemini_key
```

### Step 2: Start the FastAPI Server
```powershell
cd E:\LangChain-Learning\gen_ai_project\artifex_ai_enhancement
E:\LangChain-Learning\gen_ai_project\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- **Testing Studio UI:** http://127.0.0.1:8000/
- **Interactive Swagger Docs:** http://127.0.0.1:8000/docs
- **Health Check:** http://127.0.0.1:8000/health

---

## 4. Testing Commands

### Run Automated Test Suite
```powershell
E:\LangChain-Learning\gen_ai_project\Scripts\python.exe -m pytest tests/ -v
```

### Test Text Enhancement (PowerShell)
```powershell
$body = @{
  product_name = "Terracotta Water Pot"
  original_description = "Handcrafted on potter wheel from natural red clay, unglazed finish."
  product_category = "Terracotta"
  preferred_language = "English"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://127.0.0.1:8000/enhance/text" -Method Post -ContentType "application/json" -Body $body
```

### Test Image Enhancement (curl.exe)
```powershell
curl.exe -X POST "http://127.0.0.1:8000/enhance/image" `
  -F "image=@path\to\terracotta_pot.jpg" `
  -F "product_category=Terracotta" `
  -F "enhancement_type=Professional e-commerce photography" `
  -F "background_preference=Pure white"
```
