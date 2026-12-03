import { apiRequest } from './api';
import type { ImageAnalysis, ImageEnhancementData, ImageQualityReport } from '../types/studio';

export function enhanceProductImage(params: {
  file: File;
  productCategory: string;
  enhancementOptions: string[];
  additionalInstructions?: string;
}): Promise<ImageEnhancementData> {
  const form = new FormData();
  form.append('image', params.file);
  form.append('product_category', params.productCategory);
  form.append('enhancement_options', JSON.stringify(params.enhancementOptions));
  if (params.additionalInstructions?.trim()) {
    form.append('additional_instructions', params.additionalInstructions.trim());
  }

  return apiRequest<ImageEnhancementData>('/api/image/enhance', {
    method: 'POST',
    body: form,
  });
}

export function analyzeProductImage(params: {
  file: File;
  productCategory: string;
  enhancementOptions: string[];
  additionalInstructions?: string;
}): Promise<{
  original_image: { filename: string; url: string; quality: ImageQualityReport };
  analysis: ImageAnalysis;
  provider: string;
  model: string;
}> {
  const form = new FormData();
  form.append('image', params.file);
  form.append('product_category', params.productCategory);
  form.append('enhancement_options', JSON.stringify(params.enhancementOptions));
  if (params.additionalInstructions?.trim()) {
    form.append('additional_instructions', params.additionalInstructions.trim());
  }

  return apiRequest('/api/image/analyze', {
    method: 'POST',
    body: form,
  });
}
