import { useEffect, useState } from 'react';
import { fetchMetadata } from '../services/api';
import type { StudioMetadata } from '../types/studio';

const FALLBACK_METADATA: StudioMetadata = {
  categories: [
    'Fashion and Clothing',
    'Footwear',
    'Bags and Accessories',
    'Jewellery and Watches',
    'Electronics and Gadgets',
    'Home and Kitchen',
    'Furniture',
    'Beauty and Personal Care',
    'Health and Wellness',
    'Grocery and Food Products',
    'Sports and Fitness',
    'Toys and Baby Products',
    'Books and Stationery',
    'Automotive Accessories',
    'Industrial Products',
    'Handmade and Handicrafts',
    'Other',
  ],
  enhancement_options: [
    'E-commerce-ready image enhancement',
    'Background removal or cleanup',
    'White background',
    'Light neutral background',
    'Professional studio background',
    'Lifestyle background',
    'Brightness and lighting correction',
    'Colour correction',
    'Sharpness and detail improvement',
    'Noise reduction',
    'Product-focused cropping and framing',
    'Premium catalogue presentation',
  ],
  writing_tones: [
    'Professional',
    'Premium',
    'Minimal',
    'Persuasive',
    'Informative',
    'Friendly',
    'Luxury',
    'Technical',
  ],
  languages: ['English', 'Hindi', 'Tamil'],
};

export function useStudioMetadata() {
  const [metadata, setMetadata] = useState<StudioMetadata>(FALLBACK_METADATA);

  useEffect(() => {
    let active = true;
    fetchMetadata()
      .then((data) => {
        if (active) setMetadata(data);
      })
      .catch(() => {
        // Keep fallback metadata if backend is starting up
      });
    return () => {
      active = false;
    };
  }, []);

  return metadata;
}
