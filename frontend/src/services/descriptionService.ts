import { apiRequest } from './api';
import type {
  CombinedListingData,
  DescriptionGenerationData,
  DescriptionRequest,
} from '../types/studio';

export function generateProductDescription(
  payload: DescriptionRequest
): Promise<DescriptionGenerationData> {
  return apiRequest<DescriptionGenerationData>('/api/description/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function generateCombinedListing(params: {
  file: File;
  productName?: string;
  productCategory: string;
  enhancementOptions: string[];
  additionalInstructions?: string;
  brandName?: string;
  productType?: string;
  material?: string;
  colour?: string;
  dimensions?: string;
  height?: string;
  width?: string;
  depth?: string;
  weight?: string;
  keyFeatures?: string;
  additionalNotes?: string;
  preferredLanguage: string;
  writingTone: string;
}): Promise<CombinedListingData> {
  const form = new FormData();
  form.append('image', params.file);
  form.append('product_category', params.productCategory);
  form.append('enhancement_options', JSON.stringify(params.enhancementOptions));

  const optionalEntries: Array<[string, string | undefined]> = [
    ['product_name', params.productName],
    ['additional_instructions', params.additionalInstructions],
    ['brand_name', params.brandName],
    ['product_type', params.productType],
    ['material', params.material],
    ['colour', params.colour],
    ['dimensions', params.dimensions],
    ['height', params.height],
    ['width', params.width],
    ['depth', params.depth],
    ['weight', params.weight],
    ['key_features', params.keyFeatures],
    ['additional_notes', params.additionalNotes],
  ];

  for (const [key, val] of optionalEntries) {
    if (val && val.trim()) {
      form.append(key, val.trim());
    }
  }

  form.append('preferred_language', params.preferredLanguage);
  form.append('writing_tone', params.writingTone);

  return apiRequest<CombinedListingData>('/api/product/generate-listing', {
    method: 'POST',
    body: form,
  });
}
