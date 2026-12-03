import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

export type TabRoute = 'home' | 'image' | 'describe' | 'listing' | 'settings' | 'terms';

interface HomeScreenProps {
  onNavigate: (tab: TabRoute) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const { palette } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <View
        style={[
          styles.welcomeCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.title, { color: palette.text }]}>AI Product Studio</Text>
        <Text style={[styles.subtitle, { color: palette.subtext }]}>
          Create better product listings with AI-powered images and compelling descriptions.
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => onNavigate('image')}
        style={[
          styles.actionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
        activeOpacity={0.85}
      >
        <View style={[styles.iconBox, { backgroundColor: '#eef2ff' }]}>
          <Ionicons name="image-outline" size={24} color="#4f46e5" />
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Enhance Product Images
          </Text>
          <Text style={[styles.cardSub, { color: palette.subtext }]}>
            Generate Main Image, Alternate View & Dimensions from one photo.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onNavigate('describe')}
        style={[
          styles.actionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
        activeOpacity={0.85}
      >
        <View style={[styles.iconBox, { backgroundColor: '#ecfdf5' }]}>
          <Ionicons name="document-text-outline" size={24} color="#059669" />
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Generate Product Description
          </Text>
          <Text style={[styles.cardSub, { color: palette.subtext }]}>
            Auto-extract details from a photo and generate editable SEO copy.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onNavigate('listing')}
        style={[
          styles.actionCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
        activeOpacity={0.85}
      >
        <View style={[styles.iconBox, { backgroundColor: '#fffbeb' }]}>
          <Ionicons name="layers-outline" size={24} color="#d97706" />
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>
            Create Complete Product Listing
          </Text>
          <Text style={[styles.cardSub, { color: palette.subtext }]}>
            Generate 3 product images and full SEO listing in one workflow.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={palette.subtext} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14 },
  welcomeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 18,
    gap: 6,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  subtitle: { fontSize: 13, color: '#64748b', lineHeight: 19 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    gap: 12,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 3 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  cardSub: { fontSize: 12, color: '#64748b', lineHeight: 17 },
});
