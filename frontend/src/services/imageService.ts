import { apiRequest } from './api';
import type {
  AutoFillData,
  ImageAnalysis,
  ImageEnhancementData,
  ImageQualityReport,
} from '../types/studio';

export function enhanceProductImage(params: {
  file: File;
  productCategory: string;
  enhancementOptions: string[];
  additionalInstructions?: string;
  height?: string;
  width?: string;
  depth?: string;
  weight?: string;
  useEstimatedDimensions?: boolean;
  roles?: Array<'main' | 'alternate' | 'dimensions'>;
}): Promise<ImageEnhancementData> {
  const form = new FormData();
  form.append('image', params.file);
  form.append('product_category', params.productCategory);
  form.append('enhancement_options', JSON.stringify(params.enhancementOptions));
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

  return apiRequest<ImageEnhancementData>('/api/image/enhance', {
    method: 'POST',
    body: form,
  });
}

export function analyzeProductImage(params: {
  file: File;
  productCategory?: string;
  enhancementOptions?: string[];
  additionalInstructions?: string;
}): Promise<{
  original_image: { filename: string; url: string; quality: ImageQualityReport };
  analysis: ImageAnalysis;
  autofill: AutoFillData;
  provider: string;
  model: string;
}> {
  const form = new FormData();
  form.append('image', params.file);
  if (params.productCategory) form.append('product_category', params.productCategory);
  if (params.enhancementOptions?.length) {
    form.append('enhancement_options', JSON.stringify(params.enhancementOptions));
  }
  if (params.additionalInstructions?.trim()) {
    form.append('additional_instructions', params.additionalInstructions.trim());
  }

  return apiRequest('/api/image/analyze', {
    method: 'POST',
    body: form,
  });
}
