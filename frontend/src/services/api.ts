import type { APIResponse, StudioMetadata } from '../types/studio';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function resolveAssetUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 110000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: APIResponse<T>;
    try {
      payload = JSON.parse(text) as APIResponse<T>;
    } catch {
      throw new Error(`Unexpected server response (${response.status}): ${text.slice(0, 180)}`);
    }

    if (!response.ok || !payload.success || payload.data === null) {
      throw new Error(payload.error || `Request failed with HTTP ${response.status}`);
    }

    return payload.data;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again with a smaller image or simpler options.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export function fetchHealth() {
  return apiRequest<{
    status: string;
    service: string;
    config: { providers_configured: Record<string, boolean> };
  }>('/health', { method: 'GET' }, 15000);
}

export function fetchMetadata() {
  return apiRequest<StudioMetadata>('/api/meta', { method: 'GET' }, 15000);
}
