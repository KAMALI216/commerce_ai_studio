import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const SHOWCASE_ITEMS: Array<{
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  accent: string;
}> = [
  { icon: 'laptop-outline', label: 'Electronics', accent: '#60A5FA' },
  { icon: 'footsteps-outline', label: 'Footwear', accent: '#FB923C' },
  { icon: 'cafe-outline', label: 'Home & Kitchen', accent: '#FBBF24' },
  { icon: 'headset-outline', label: 'Audio & Tech', accent: '#A78BFA' },
  { icon: 'bag-handle-outline', label: 'Fashion & Bags', accent: '#34D399' },
  { icon: 'sparkles-outline', label: 'AI Studio', accent: '#F59E0B' },
];

export function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 360;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      bounces={false}
    >
      {/* Top glow accent */}
      <View style={styles.topGlow} />

      {/* Branding */}
      <View style={styles.brandBlock}>
        <Image
          source={require('../../assets/images/logo.png')}
          style={[styles.logo, isCompact && { width: 64, height: 64 }]}
          resizeMode="contain"
        />
        <View style={styles.wordmarkRow}>
          <Text style={[styles.wordmarkBazaar, isCompact && { fontSize: 28 }]}>
            BAZAAR{' '}
          </Text>
          <Text style={[styles.wordmarkNova, isCompact && { fontSize: 28 }]}>
            NOVA
          </Text>
        </View>
        <View style={styles.accentArc} />
      </View>

      {/* Headlines */}
      <View style={styles.textBlock}>
        <Text style={[styles.headline, isCompact && { fontSize: 21 }]}>
          Welcome to Bazaar Nova
        </Text>
        <Text style={styles.subheadline}>
          Create better product listings with AI-powered images and compelling descriptions.
        </Text>
      </View>

      {/* Product-Focused Visual Arrangement */}
      <View style={styles.showcaseGrid}>
        {SHOWCASE_ITEMS.map((item) => (
          <View key={item.label} style={styles.showcaseCard}>
            <View style={[styles.showcaseIconWrap, { borderColor: item.accent }]}>
              <Ionicons name={item.icon} size={24} color={item.accent} />
            </View>
            <Text style={styles.showcaseLabel} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Get Started CTA */}
      <TouchableOpacity
        onPress={onGetStarted}
        activeOpacity={0.88}
        style={styles.ctaButton}
      >
        <Text style={styles.ctaText}>Get Started</Text>
        <Ionicons name="arrow-forward" size={20} color="#06142E" />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#06142E' },
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 32,
    gap: 22,
  },
  topGlow: {
    position: 'absolute',
    top: -60,
    left: -40,
    width: 200,
    height: 140,
    borderRadius: 100,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  brandBlock: { alignItems: 'center', gap: 8 },
  logo: { width: 76, height: 76 },
  wordmarkRow: { flexDirection: 'row', alignItems: 'baseline' },
  wordmarkBazaar: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#FFFFFF',
  },
  wordmarkNova: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#F59E0B',
  },
  accentArc: {
    width: 140,
    height: 3,
    borderRadius: 99,
    backgroundColor: '#F59E0B',
  },
  textBlock: { alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  headline: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subheadline: {
    fontSize: 14,
    lineHeight: 21,
    color: '#CBD5E1',
    textAlign: 'center',
    maxWidth: 320,
  },
  showcaseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  showcaseCard: {
    width: '31%',
    backgroundColor: '#0E2247',
    borderWidth: 1,
    borderColor: '#1E3A6E',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 8,
  },
  showcaseIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showcaseLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
    textAlign: 'center',
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F59E0B',
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 28,
    shadowColor: '#F59E0B',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 5,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#06142E',
  },
});
