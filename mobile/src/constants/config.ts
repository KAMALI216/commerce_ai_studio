import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { NativeModules, Platform } from 'react-native';

export interface RuntimeEnvironmentInfo {
  environmentLabel: string;
  isPhysicalDevice: boolean;
  platform: string;
  backendUrl: string;
}

function extractHostFromUri(rawUri?: string | null): string | null {
  if (!rawUri) return null;
  // Matches "10.117.21.94:8081", "exp://10.117.21.94:8081", "http://10.117.21.94:8081/..."
  const cleaned = rawUri.replace(/^[a-zA-Z+.-]+:\/\//, '');
  const host = cleaned.split('/')[0]?.split(':')[0]?.trim();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '10.0.2.2') {
    return null;
  }
  return host;
}

function getMetroLanHost(): string | null {
  const expoConfigHost = extractHostFromUri(Constants.expoConfig?.hostUri);
  if (expoConfigHost) return expoConfigHost;

  const linkingHost = extractHostFromUri(Constants.linkingUri);
  if (linkingHost) return linkingHost;

  const scriptHost = extractHostFromUri(NativeModules?.SourceCode?.scriptURL);
  if (scriptHost) return scriptHost;

  return null;
}

export function detectRuntimeEnvironment(): RuntimeEnvironmentInfo {
  // 1. Web browser
  if (Platform.OS === 'web') {
    let url = 'http://127.0.0.1:8000';
    if (typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        url = `http://${host}:8000`;
      }
    }
    return {
      environmentLabel: 'Web Browser',
      isPhysicalDevice: false,
      platform: 'web',
      backendUrl: url,
    };
  }

  const envUrl = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
  const isPhysical = Device.isDevice === true;

  // 2. Android Emulator (non-physical Android) -> always use 10.0.2.2:8000
  if (Platform.OS === 'android' && !isPhysical) {
    return {
      environmentLabel: 'Android Emulator',
      isPhysicalDevice: false,
      platform: 'android',
      backendUrl: 'http://10.0.2.2:8000',
    };
  }

  // 3. iOS Simulator (non-physical iOS)
  if (Platform.OS === 'ios' && !isPhysical) {
    return {
      environmentLabel: 'iOS Simulator',
      isPhysicalDevice: false,
      platform: 'ios',
      backendUrl: 'http://127.0.0.1:8000',
    };
  }

  // 4. Physical Device (Expo Go on Android / iOS)
  // Prefer dynamic Metro host IP or EXPO_PUBLIC_API_URL; never fall back to 10.0.2.2
  const metroHost = getMetroLanHost();
  const safeEnvUrl =
    envUrl && !envUrl.includes('10.0.2.2') && !envUrl.includes('127.0.0.1')
      ? envUrl
      : null;

  const resolvedUrl =
    safeEnvUrl || (metroHost ? `http://${metroHost}:8000` : 'http://127.0.0.1:8000');

  return {
    environmentLabel: `Physical ${Platform.OS === 'android' ? 'Android' : 'iOS'} Device (Expo Go)`,
    isPhysicalDevice: true,
    platform: Platform.OS,
    backendUrl: resolvedUrl,
  };
}

export const RUNTIME_ENV = detectRuntimeEnvironment();
export const DEFAULT_API_BASE_URL = RUNTIME_ENV.backendUrl;

export const FALLBACK_CATEGORIES = [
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
];

export const LANGUAGES = ['English', 'Hindi', 'Tamil'];

export const ENHANCEMENT_OPTIONS = [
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
];

export const WRITING_TONES = [
  'Professional',
  'Premium',
  'Minimal',
  'Persuasive',
  'Informative',
  'Friendly',
  'Luxury',
  'Technical',
];
