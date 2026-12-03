export interface APIResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface PickedImageAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export interface StudioMetadata {
  categories: string[];
  enhancement_options: string[];
  writing_tones: string[];
  languages: string[];
}

export interface AutoFillData {
  product_name: string;
  product_category: string;
  product_type: string;
  colour: string;
  material: string;
  brand_name: string;
  key_features: string;
  design_and_pattern: string;
  product_shape: string;
  likely_usage: string;
  visible_text_or_labels: string;
  visual_observations: string[];
  confidence_notes: string[];
  estimated_height?: string;
  estimated_width?: string;
  estimated_depth?: string;
  dimension_confidence?: string;
  dimension_estimation_note?: string;
}

export interface GeneratedVariant {
  role: 'main' | 'alternate' | 'dimensions';
  label: string;
  success: boolean;
  filename: string | null;
  url: string | null;
  provider: string | null;
  model: string | null;
  notes: string | null;
  error: string | null;
  is_ai_visualization: boolean;
  dimensions_verified: boolean | null;
}

export interface ImageEnhancementData {
  enhanced_applied: boolean;
  original_image: { filename: string; url: string };
  enhanced_image: { filename: string; url: string } | null;
  variants: {
    main?: GeneratedVariant;
    alternate?: GeneratedVariant;
    dimensions?: GeneratedVariant;
  };
  autofill: AutoFillData;
  warning: string | null;
}

export interface EnhancedProductText {
  seo_title: string;
  short_description: string;
  detailed_description: string;
  key_highlights: string[];
  features_and_benefits: string[];
  materials_and_details: string;
  seo_keywords: string[];
  search_tags: string[];
  meta_title: string;
  meta_description: string;
  missing_info_notes: string[];
  language: string;
}

export interface DescriptionGenerationData {
  editable_content: EnhancedProductText;
  provider: string;
  model: string;
}

export interface CombinedListingData {
  image_result: ImageEnhancementData;
  text_result: DescriptionGenerationData;
}
