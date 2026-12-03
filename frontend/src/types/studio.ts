export interface APIResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

export interface StudioMetadata {
  categories: string[];
  enhancement_options: string[];
  writing_tones: string[];
  languages: string[];
}

export interface ImageQualityReport {
  width: number;
  height: number;
  format: string;
  mime_type: string;
  file_size_bytes: number;
  aspect_ratio: number;
  sharpness_score: number;
  mean_brightness: number;
  contrast_std: number;
  warnings: string[];
}

export interface ImageAnalysis {
  identified_product: string;
  visible_materials: string[];
  dominant_colours: string[];
  surface_and_design_details: string;
  branding_and_labels: string;
  shape_and_structure: string;
  current_photo_issues: string[];
  is_safe_to_edit: boolean;
  identity_risk_warning: string | null;
}

export interface ImageAsset {
  filename: string;
  url: string;
  quality: ImageQualityReport | null;
}

export interface ImageEnhancementData {
  enhanced_applied: boolean;
  original_image: ImageAsset;
  enhanced_image: ImageAsset | null;
  analysis: ImageAnalysis;
  editing_instruction: string;
  editor_notes: string | null;
  warning: string | null;
  providers: {
    analysis: { provider: string; model: string };
    edit: { provider: string; model: string } | null;
  };
}

export interface DescriptionRequest {
  product_name?: string;
  product_category?: string;
  brand_name?: string;
  product_type?: string;
  material?: string;
  colour?: string;
  dimensions?: string;
  weight?: string;
  key_features?: string;
  specifications?: string;
  intended_use?: string;
  target_audience?: string;
  price?: string;
  additional_notes?: string;
  preferred_language: string;
  writing_tone: string;
}

export interface EnhancedProductText {
  seo_title: string;
  short_description: string;
  detailed_description: string;
  key_highlights: string[];
  features_and_benefits: string[];
  specifications_summary: string;
  usage_suggestions: string;
  target_audience_description: string;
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

export interface ActivityItem {
  id: string;
  type: 'image' | 'description' | 'listing';
  title: string;
  category: string;
  timestamp: string;
  previewUrl?: string;
}
