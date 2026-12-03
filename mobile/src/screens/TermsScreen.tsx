import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

interface TermsScreenProps {
  onBack: () => void;
}

export function TermsScreen({ onBack }: TermsScreenProps) {
  const { palette } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={18} color="#4F46E5" />
        <Text style={styles.backText}>Back to Settings</Text>
      </TouchableOpacity>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.title, { color: palette.text }]}>
          Terms and Conditions
        </Text>

        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            1. Image Uploads & Ownership
          </Text>
          <Text style={[styles.body, { color: palette.subtext }]}>
            You retain full ownership of the product photographs you upload. By uploading
            an image, you confirm that you have the right to process it for your product
            listings. Original photographs are preserved separately without overwriting.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            2. AI-Generated Images & Visualizations
          </Text>
          <Text style={[styles.body, { color: palette.subtext }]}>
            Enhanced images and alternate-angle visualizations are generated using AI
            models based on your uploaded reference image. Alternate views are AI
            visualizations and may not depict unseen sides with photographic accuracy.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            3. AI-Estimated Dimensions & Product Details
          </Text>
          <Text style={[styles.body, { color: palette.subtext }]}>
            Auto-extracted attributes and AI-estimated dimensions are suggestions only.
            Image-based dimension estimates are approximate and are not physically verified
            measurements. Verify all measurements, materials, and specifications before
            publishing.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeading, { color: palette.text }]}>
            4. Generated Descriptions & User Responsibility
          </Text>
          <Text style={[styles.body, { color: palette.subtext }]}>
            Generated titles, descriptions, highlights, and SEO tags are editable drafts.
            You are responsible for reviewing and ensuring the accuracy of all published
            product listings.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 40 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  backText: { fontSize: 14, fontWeight: '600', color: '#4F46E5' },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 14 },
  title: { fontSize: 20, fontWeight: '700' },
  section: { gap: 4 },
  sectionHeading: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 19 },
});
