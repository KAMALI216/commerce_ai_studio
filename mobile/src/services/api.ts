import { DEFAULT_API_BASE_URL, RUNTIME_ENV } from '../constants/config';
import type {
  APIResponse,
  AutoFillData,
  CombinedListingData,
  DescriptionGenerationData,
  ImageEnhancementData,
  PickedImageAsset,
  StudioMetadata,
} from '../types/studio';

let activeBaseUrl = DEFAULT_API_BASE_URL;

export function setApiBaseUrl(url: string) {
  const cleaned = url.trim().replace(/\/$/, '');
  if (!cleaned) {
    activeBaseUrl = DEFAULT_API_BASE_URL;
    return;
  }
  // Prevent accidentally pointing a physical device at emulator loopback 10.0.2.2
  if (RUNTIME_ENV.isPhysicalDevice && cleaned.includes('10.0.2.2')) {
    activeBaseUrl = DEFAULT_API_BASE_URL;
    return;
  }
  activeBaseUrl = cleaned;
}

export function getApiBaseUrl(): string {
  return activeBaseUrl;
}

export function getRuntimeEnvironmentInfo() {
  return {
    ...RUNTIME_ENV,
    activeUrl: activeBaseUrl,
  };
}

export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${activeBaseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
}

export interface HealthDiagnosticResult {
  ok: boolean;
  url: string;
  environment: string;
  statusText: string;
  detail: string;
}

function buildConnectivityDiagnosticMessage(url: string, reason: string): string {
  const isUnconfiguredPhysical =
    RUNTIME_ENV.isPhysicalDevice && (url.includes('127.0.0.1') || url.includes('10.0.2.2'));
  if (isUnconfiguredPhysical) {
    return (
      `Backend URL (${url}) is not reachable from a physical phone. ` +
      'Start Expo with start-mobile.ps1 or tap the server icon to enter your laptop Wi-Fi IPv4 (e.g. http://<LAPTOP_IP>:8000).'
    );
  }
  return (
    `Cannot reach backend at ${url} (${reason}). ` +
    'Check that: (1) FastAPI is running on 0.0.0.0:8000, ' +
    '(2) your phone and laptop are on the same Wi-Fi network, and ' +
    '(3) Windows Firewall allows inbound TCP port 8000.'
  );
}

export async function checkBackendHealth(): Promise<HealthDiagnosticResult> {
  const url = `${activeBaseUrl}/api/health`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    if (res.status === 404) {
      return {
        ok: false,
        url: activeBaseUrl,
        environment: RUNTIME_ENV.environmentLabel,
        statusText: 'Route Unavailable (404)',
        detail: `Connected to ${activeBaseUrl}, but /api/health was not found. Ensure the latest CommerceAIStudio backend is running.`,
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        url: activeBaseUrl,
        environment: RUNTIME_ENV.environmentLabel,
        statusText: `Backend Error (${res.status})`,
        detail: `Server at ${activeBaseUrl} returned HTTP ${res.status}.`,
      };
    }
    return {
      ok: true,
      url: activeBaseUrl,
      environment: RUNTIME_ENV.environmentLabel,
      statusText: 'Connected',
      detail: `Connected to ${activeBaseUrl} (${RUNTIME_ENV.environmentLabel}).`,
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.name === 'AbortError'
        ? 'timed out'
        : 'connection refused or unreachable';
    return {
      ok: false,
      url: activeBaseUrl,
      environment: RUNTIME_ENV.environmentLabel,
      statusText: 'Unreachable',
      detail: buildConnectivityDiagnosticMessage(activeBaseUrl, reason),
    };
  } finally {
    clearTimeout(timer);
  }
}

function formatServerError(status: number, rawText: string): string {
  try {
    const parsed = JSON.parse(rawText) as APIResponse<unknown>;
    if (parsed.error) return parsed.error;
  } catch {
    // Not JSON
  }
  if (status === 404) return `Backend route not found on ${activeBaseUrl}.`;
  if (status === 413) return 'Selected image is too large. Please choose a smaller image.';
  if (status === 400 || status === 422) return 'Invalid image or request details. Please check your inputs.';
  if (status === 503) return 'AI service is currently unavailable. Please check backend configuration.';
  if (status >= 500) return 'AI processing failed on the server. Please try again.';
  return `Request failed (HTTP ${status}).`;
}

async function apiRequest<T>(path: string, options: RequestInit = {}, timeoutMs = 110000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${activeBaseUrl}${path}`, {
      ...options,
      signal: controller.signal,
    });
    const text = await res.text();
    let payload: APIResponse<T>;
    try {
      payload = JSON.parse(text) as APIResponse<T>;
    } catch {
      throw new Error(formatServerError(res.status, text));
    }
    if (!res.ok || !payload.success || payload.data === null) {
      throw new Error(payload.error || formatServerError(res.status, text));
    }
    return payload.data;
  } catch (err) {
    if (__DEV__) {
      console.error(`[API Error] ${activeBaseUrl}${path}:`, err);
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(buildConnectivityDiagnosticMessage(activeBaseUrl, 'request timed out'));
    }
    if (err instanceof TypeError && err.message.toLowerCase().includes('network')) {
      throw new Error(buildConnectivityDiagnosticMessage(activeBaseUrl, 'network unreachable'));
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function uploadMultipart<T>(path: string, formData: FormData, timeoutMs = 120000): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${activeBaseUrl}${path}`);
    xhr.timeout = timeoutMs;

    xhr.onload = () => {
      const text = xhr.responseText || '';
      try {
        const payload = JSON.parse(text) as APIResponse<T>;
        if (xhr.status >= 200 && xhr.status < 300 && payload.success && payload.data !== null) {
          resolve(payload.data);
        } else {
          reject(new Error(payload.error || formatServerError(xhr.status, text)));
        }
      } catch {
        reject(new Error(formatServerError(xhr.status, text)));
      }
    };

    xhr.onerror = () => {
      if (__DEV__) {
        console.error(`[Upload Network Error] ${activeBaseUrl}${path}`);
      }
      reject(new Error(buildConnectivityDiagnosticMessage(activeBaseUrl, 'network connection failed')));
    };

    xhr.ontimeout = () => {
      reject(new Error(buildConnectivityDiagnosticMessage(activeBaseUrl, 'upload timed out')));
    };

    xhr.send(formData);
  });
}

function inferMimeType(image: PickedImageAsset): string {
  if (image.mimeType) {
    const normalized = image.mimeType.toLowerCase();
    return normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  }
  const source = (image.fileName || image.uri).toLowerCase();
  if (source.endsWith('.png')) return 'image/png';
  if (source.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function inferFileName(image: PickedImageAsset, mime: string): string {
  if (image.fileName && image.fileName.trim()) {
    return image.fileName.trim();
  }
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return `product_${Date.now()}.${ext}`;
}

function appendImageToForm(formData: FormData, image: PickedImageAsset) {
  const mime = inferMimeType(image);
  const name = inferFileName(image, mime);

  formData.append(
    'image',
    {
      uri: image.uri,
      name,
      type: mime,
    } as any
  );
}

export function fetchMetadata(): Promise<StudioMetadata> {
  return apiRequest<StudioMetadata>('/api/meta', { method: 'GET' }, 10000);
}

export function analyzeProductImage(params: {
  image: PickedImageAsset;
  productCategory?: string;
}): Promise<{ autofill: AutoFillData }> {
  const form = new FormData();
  appendImageToForm(form, params.image);
  if (params.productCategory) {
    form.append('product_category', params.productCategory);
  }
  return uploadMultipart('/api/image/analyze', form);
}

export function enhanceProductImage(params: {
  image: PickedImageAsset;
  productCategory: string;
  enhancementOptions?: string[];
  additionalInstructions?: string;
  height?: string;
  width?: string;
  depth?: string;
  weight?: string;
  useEstimatedDimensions?: boolean;
  roles?: Array<'main' | 'alternate' | 'dimensions'>;
}): Promise<ImageEnhancementData> {
  const form = new FormData();
  appendImageToForm(form, params.image);
  form.append('product_category', params.productCategory);
  if (params.enhancementOptions?.length) {
    form.append('enhancement_options', JSON.stringify(params.enhancementOptions));
  }
  if (params.additionalInstructions?.trim()) {
    form.append('additional_instructions', params.additionalInstructions.trim());
  }
  if (params.height?.trim()) form.append('height', params.height.trim());
  if (params.width?.trim()) form.append('width', params.width.trim());
  if (params.depth?.trim()) form.append('depth', params.depth.trim());
  if (params.weight?.trim()) form.append('weight', params.weight.trim());
  if (params.useEstimatedDimensions) {
    form.append('use_estimated_dimensions', 'true');
  }
  if (params.roles?.length) form.append('roles', JSON.stringify(params.roles));

  return uploadMultipart<ImageEnhancementData>('/api/image/enhance', form);
}

export function generateProductDescription(payload: {
  product_name?: string;
  product_category?: string;
  brand_name?: string;
  product_type?: string;
  material?: string;
  colour?: string;
  key_features?: string;
  additional_notes?: string;
  preferred_language: string;
  writing_tone: string;
}): Promise<DescriptionGenerationData> {
  return apiRequest<DescriptionGenerationData>('/api/description/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function generateCombinedListing(params: {
  image: PickedImageAsset;
  productName?: string;
  productCategory: string;
  brandName?: string;
  material?: string;
  colour?: string;
  height?: string;
  width?: string;
  weight?: string;
  keyFeatures?: string;
  additionalInstructions?: string;
  preferredLanguage: string;
  writingTone: string;
}): Promise<CombinedListingData> {
  const form = new FormData();
  appendImageToForm(form, params.image);
  form.append('product_category', params.productCategory);
  form.append('preferred_language', params.preferredLanguage);
  form.append('writing_tone', params.writingTone);

  const optional: Array<[string, string | undefined]> = [
    ['product_name', params.productName],
    ['brand_name', params.brandName],
    ['material', params.material],
    ['colour', params.colour],
    ['height', params.height],
    ['width', params.width],
    ['weight', params.weight],
    ['key_features', params.keyFeatures],
    ['additional_instructions', params.additionalInstructions],
  ];
  for (const [k, v] of optional) {
    if (v && v.trim()) form.append(k, v.trim());
  }

  return uploadMultipart<CombinedListingData>('/api/product/generate-listing', form);
}
