"""FastAPI application entry point and standalone testing UI for Artifex AI Studio."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.config import get_settings

settings = get_settings()

app = FastAPI(
    title="Artifex AI Product Image & Text Enhancement Studio",
    description=(
        "Standalone AI Product Image Enhancement and Product Text Enhancement "
        "module for the Artifex artisan marketplace."
    ),
    version="1.0.0",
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


STUDIO_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Artifex AI Product Image & Text Studio</title>
  <style>
    :root {
      --bg: #f7f4ef;
      --card: #ffffff;
      --ink: #221d18;
      --muted: #6c6258;
      --accent: #a64b2a;
      --accent-dark: #84381d;
      --border: #e4dcd1;
    }
    body {
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      margin: 0;
      padding: 24px;
      line-height: 1.5;
    }
    .container { max-width: 1120px; margin: 0 auto; }
    header { margin-bottom: 24px; border-bottom: 1px solid var(--border); padding-bottom: 12px; }
    h1 { margin: 0 0 6px; font-size: 1.75rem; color: var(--accent-dark); }
    h2 { margin: 0 0 14px; font-size: 1.25rem; color: var(--accent-dark); }
    p.sub { margin: 0; color: var(--muted); }
    .panel {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 12px; padding: 20px; margin-bottom: 20px;
    }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
    label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 4px; }
    input, select, textarea {
      width: 100%; box-sizing: border-box; padding: 9px 10px;
      border: 1px solid var(--border); border-radius: 6px; font: inherit; background: #fff;
    }
    textarea { min-height: 76px; resize: vertical; }
    .actions { margin-top: 16px; display: flex; gap: 10px; flex-wrap: wrap; }
    button.primary {
      background: var(--accent); color: #fff; border: none; padding: 12px 22px;
      border-radius: 8px; cursor: pointer; font-weight: 600; font-size: 1rem;
    }
    button.primary:hover { background: var(--accent-dark); }
    button.primary:disabled { opacity: 0.6; cursor: not-allowed; }
    button.secondary {
      background: #efe9e0; color: var(--ink); border: 1px solid var(--border);
      padding: 12px 16px; border-radius: 8px; cursor: pointer; font-weight: 600;
    }
    .status { margin-top: 14px; padding: 10px 12px; border-radius: 6px; display: none; }
    .status.info { display: block; background: #eef4fb; color: #1b4f8a; }
    .status.error { display: block; background: #fdecea; color: #8c1d18; }
    .status.warn { display: block; background: #fff7e6; color: #7a4f01; }
    .compare { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 12px; }
    .compare img { max-width: 100%; border-radius: 8px; border: 1px solid var(--border); background: #fafafa; }
    .editable-group { margin-top: 12px; }
    .meta-tag { font-size: 0.82rem; color: var(--muted); margin-bottom: 10px; }
    pre { background: #f5f2ed; padding: 12px; border-radius: 8px; overflow-x: auto; font-size: 0.82rem; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Artifex AI Product Image & Text Enhancement Studio</h1>
      <p class="sub">Upload your product photo and title — one click enhances the image and generates the AI title & description below it. <a href="/docs" target="_blank">API Docs (/docs)</a></p>
    </header>

    <!-- 1. INPUT + IMAGE ENHANCEMENT -->
    <section class="panel">
      <h2>1. Product Photo & Details</h2>
      <form id="studio-form">
        <div class="grid">
          <div>
            <label for="img-file">Product Photograph (JPG, PNG, WEBP) *</label>
            <input id="img-file" type="file" accept=".jpg,.jpeg,.png,.webp" required />
          </div>
          <div>
            <label for="t-name">Product Title (from User) *</label>
            <input id="t-name" type="text" placeholder="e.g., Handcrafted Terracotta Water Pot" required />
          </div>
          <div>
            <label for="img-category">Product Category</label>
            <select id="img-category">
              <option>Pottery</option><option>Terracotta</option><option>Handloom</option>
              <option>Textiles</option><option>Jewellery</option><option>Woodcraft</option>
              <option>Paintings</option><option selected>Handicrafts</option><option>Other</option>
            </select>
          </div>
          <div>
            <label for="img-enhancement">Enhancement Type</label>
            <select id="img-enhancement">
              <option selected>Professional e-commerce photography</option>
              <option>Background cleanup or replacement</option>
              <option>Lighting and brightness improvement</option>
              <option>Colour correction</option>
              <option>Sharpness and detail improvement</option>
              <option>Premium catalogue presentation</option>
            </select>
          </div>
          <div>
            <label for="img-bg">Background Preference</label>
            <select id="img-bg">
              <option selected>Pure white</option>
              <option>Light neutral</option>
              <option>Natural lifestyle background</option>
              <option>Studio background</option>
              <option>Custom preference</option>
            </select>
          </div>
          <div>
            <label for="t-lang">Preferred Language</label>
            <select id="t-lang">
              <option selected>English</option>
              <option>Hindi</option>
              <option>Tamil</option>
            </select>
          </div>
          <div>
            <label for="t-style">Writing Style</label>
            <select id="t-style">
              <option selected>Warm & Professional E-commerce</option>
              <option>Minimalist & Modern</option>
              <option>Heritage & Cultural Storytelling</option>
              <option>Concise Marketplace Listing</option>
            </select>
          </div>
        </div>
        <div class="grid" style="margin-top: 12px;">
          <div>
            <label for="img-notes">Image Instructions (Optional)</label>
            <textarea id="img-notes" placeholder="e.g., Brighten soft shadows slightly while keeping natural clay texture"></textarea>
          </div>
          <div>
            <label for="t-orig">Rough Artisan Notes (Optional)</label>
            <textarea id="t-orig" placeholder="Optional extra details (dimensions, clay source, heritage)..."></textarea>
          </div>
        </div>
        <div class="actions">
          <button id="run-btn" type="submit" class="primary">Enhance Image & Generate Title + Description</button>
          <button type="button" class="secondary" onclick="analyzeOnly()">Analyze Image Only</button>
        </div>
      </form>
      <div id="studio-status" class="status"></div>
    </section>

    <!-- 2. IMAGE ENHANCEMENT RESULT -->
    <section id="image-result-panel" class="panel" style="display:none;">
      <h2>2. Enhanced Product Image</h2>
      <div id="img-meta" class="meta-tag"></div>
      <div class="compare">
        <div><strong>Original Image</strong><br/><img id="orig-preview" alt="Original" /></div>
        <div><strong>Enhanced Image</strong><br/><img id="enh-preview" alt="Enhanced" /></div>
      </div>
    </section>

    <!-- 3. DESCRIPTION GENERATION RESULT (BELOW IMAGE ENHANCEMENT) -->
    <section id="text-result-panel" class="panel" style="display:none;">
      <h2>3. AI-Generated Title & Description (Editable)</h2>
      <div id="text-meta" class="meta-tag"></div>
      <div class="editable-group"><label>AI-Generated Title</label><input id="out-title" /></div>
      <div class="editable-group"><label>Short Description</label><textarea id="out-short"></textarea></div>
      <div class="editable-group"><label>Detailed Description</label><textarea id="out-detailed" style="min-height:110px;"></textarea></div>
      <div class="editable-group"><label>Key Highlights (one per line)</label><textarea id="out-highlights"></textarea></div>
      <div class="grid">
        <div class="editable-group"><label>Materials & Craftsmanship</label><textarea id="out-craft"></textarea></div>
        <div class="editable-group"><label>Usage Suggestions</label><textarea id="out-usage"></textarea></div>
      </div>
      <div class="editable-group"><label>Artisan Craft Story</label><textarea id="out-story"></textarea></div>
      <div class="grid">
        <div class="editable-group"><label>SEO Keywords (comma-separated)</label><input id="out-seo" /></div>
        <div class="editable-group"><label>Suggested Tags (comma-separated)</label><input id="out-tags" /></div>
      </div>
      <div class="editable-group"><label>Missing Info Notes (for artisan review)</label><textarea id="out-missing"></textarea></div>
    </section>
  </div>

  <script>
    function setStatus(msg, cls) {
      const el = document.getElementById('studio-status');
      el.className = 'status ' + cls;
      el.textContent = msg;
    }

    function buildFormData() {
      const form = new FormData();
      form.append('image', document.getElementById('img-file').files[0]);
      form.append('product_name', document.getElementById('t-name').value.trim());
      form.append('product_category', document.getElementById('img-category').value);
      form.append('enhancement_type', document.getElementById('img-enhancement').value);
      form.append('background_preference', document.getElementById('img-bg').value);
      form.append('additional_instructions', document.getElementById('img-notes').value);
      form.append('original_description', document.getElementById('t-orig').value);
      form.append('preferred_language', document.getElementById('t-lang').value);
      form.append('writing_style', document.getElementById('t-style').value);
      return form;
    }

    async function analyzeOnly() {
      const fileInput = document.getElementById('img-file');
      if (!fileInput.files.length) { setStatus('Please select an image file first.', 'error'); return; }
      setStatus('Analyzing product image...', 'info');
      try {
        const res = await fetch('/analyze/image', { method: 'POST', body: buildFormData() });
        const payload = await res.json();
        if (!res.ok || !payload.success) { setStatus(payload.error || 'Analysis failed.', 'error'); return; }
        const d = payload.data;
        document.getElementById('image-result-panel').style.display = 'block';
        document.getElementById('orig-preview').src = d.original_image.url;
        document.getElementById('enh-preview').src = '';
        document.getElementById('img-meta').textContent =
          `Identified: ${d.analysis.identified_product} | Materials: ${(d.analysis.visible_materials || []).join(', ')} (${d.provider}: ${d.model})`;
        setStatus('Image analysis completed.', 'info');
      } catch (err) {
        setStatus('Network or server error: ' + err.message, 'error');
      }
    }

    document.getElementById('studio-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fileInput = document.getElementById('img-file');
      const titleInput = document.getElementById('t-name').value.trim();
      if (!fileInput.files.length) { setStatus('Please select an image file first.', 'error'); return; }
      if (!titleInput) { setStatus('Please enter a Product Title.', 'error'); return; }

      const btn = document.getElementById('run-btn');
      btn.disabled = true;
      setStatus('Enhancing product image and generating AI title & description... Please wait.', 'info');

      try {
        const res = await fetch('/enhance/studio', { method: 'POST', body: buildFormData() });
        const payload = await res.json();
        if (!res.ok || !payload.success) {
          setStatus(payload.error || 'Studio enhancement failed.', 'error');
          return;
        }

        const imgData = payload.data.image_result;
        const txtData = payload.data.text_result;

        // Render Image Enhancement section
        document.getElementById('image-result-panel').style.display = 'block';
        document.getElementById('orig-preview').src = imgData.original_image.url;
        document.getElementById('enh-preview').src = imgData.enhanced_image ? imgData.enhanced_image.url : '';
        const editProv = imgData.providers && imgData.providers.edit ? `${imgData.providers.edit.provider} (${imgData.providers.edit.model})` : 'not applied';
        document.getElementById('img-meta').textContent =
          `Analysis: ${imgData.providers.analysis.provider} (${imgData.providers.analysis.model}) | Image Edit: ${editProv}`;

        // Render Description Generation section below
        const c = txtData.editable_content;
        document.getElementById('text-result-panel').style.display = 'block';
        document.getElementById('text-meta').textContent =
          `Generated using user title + enhanced image analysis via ${txtData.provider} (${txtData.model})`;
        document.getElementById('out-title').value = c.improved_title || '';
        document.getElementById('out-short').value = c.short_description || '';
        document.getElementById('out-detailed').value = c.detailed_description || '';
        document.getElementById('out-highlights').value = (c.key_highlights || []).join('\\n');
        document.getElementById('out-craft').value = c.materials_and_craftsmanship || '';
        document.getElementById('out-usage').value = c.usage_suggestions || '';
        document.getElementById('out-story').value = c.artisan_craft_story || '';
        document.getElementById('out-seo').value = (c.seo_keywords || []).join(', ');
        document.getElementById('out-tags').value = (c.suggested_tags || []).join(', ');
        document.getElementById('out-missing').value = (c.missing_info_notes || []).join('\\n');

        if (imgData.warning) {
          setStatus('Completed with warning: ' + imgData.warning, 'warn');
        } else {
          setStatus('Image enhanced and AI title & description generated! Review and edit below.', 'info');
        }
      } catch (err) {
        setStatus('Network or server error: ' + err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  </script>
</body>
</html>
"""


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
async def studio_ui() -> HTMLResponse:
    """Serve the standalone Artifex AI Enhancement testing studio UI."""
    return HTMLResponse(content=STUDIO_HTML)
