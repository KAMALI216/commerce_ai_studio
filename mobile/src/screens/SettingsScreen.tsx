import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BazaarNovaWordmark } from '../components/BazaarNovaWordmark';
import { useTheme } from '../hooks/useTheme';

interface SettingsScreenProps {
  onOpenTerms: () => void;
}

export function SettingsScreen({ onOpenTerms }: SettingsScreenProps) {
  const { theme, palette, setTheme } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.heading, { color: palette.text }]}>Settings</Text>

      {/* A. Appearance */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Appearance</Text>
        <View style={styles.themeRow}>
          <TouchableOpacity
            onPress={() => setTheme('light')}
            style={[
              styles.themeBtn,
              {
                borderColor: theme === 'light' ? '#4F46E5' : palette.border,
                backgroundColor: theme === 'light' ? '#EEF2FF' : palette.bg,
              },
            ]}
          >
            <Ionicons name="sunny-outline" size={20} color="#D97706" />
            <Text
              style={[
                styles.themeLabel,
                { color: theme === 'light' ? '#111827' : palette.text },
              ]}
            >
              Light Mode
            </Text>
            {theme === 'light' && (
              <Ionicons name="checkmark-circle" size={18} color="#4F46E5" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setTheme('dark')}
            style={[
              styles.themeBtn,
              {
                borderColor: theme === 'dark' ? '#6366F1' : palette.border,
                backgroundColor: theme === 'dark' ? '#1E1B4B' : palette.bg,
              },
            ]}
          >
            <Ionicons name="moon-outline" size={20} color="#818CF8" />
            <Text
              style={[
                styles.themeLabel,
                { color: theme === 'dark' ? '#FFFFFF' : palette.text },
              ]}
            >
              Dark Mode
            </Text>
            {theme === 'dark' && (
              <Ionicons name="checkmark-circle" size={18} color="#818CF8" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* B. About */}
      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: palette.text }]}>About</Text>
        <View style={styles.aboutBrand}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.aboutLogo}
            resizeMode="contain"
          />
          <BazaarNovaWordmark fontSize={22} darkMode={palette.darkMode} />
        </View>
        <Text style={[styles.bodyText, { color: palette.subtext }]}>
          Create better product listings with AI-powered images and compelling descriptions.
        </Text>
        <Text style={[styles.metaText, { color: palette.subtext }]}>
          Purpose: Helps online sellers enhance product photographs, generate alternate
          angle and dimension visuals, and build editable SEO product descriptions.
        </Text>
        <Text style={[styles.metaText, { color: palette.subtext }]}>
          Version: 1.0.0
        </Text>
      </View>

      {/* C. Terms and Conditions */}
      <TouchableOpacity
        onPress={onOpenTerms}
        style={[
          styles.termsCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <View style={styles.termsLeft}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#4F46E5" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: palette.text }]}>
              Terms and Conditions
            </Text>
            <Text style={[styles.metaText, { color: palette.subtext }]}>
              Image uploads, AI content, and verification guidelines
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  themeRow: { flexDirection: 'row', gap: 10 },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  themeLabel: { fontSize: 13, fontWeight: '600' },
  aboutBrand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  aboutLogo: { width: 38, height: 38 },
  bodyText: { fontSize: 13, lineHeight: 19 },
  metaText: { fontSize: 12, lineHeight: 18 },
  termsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  termsLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
});
