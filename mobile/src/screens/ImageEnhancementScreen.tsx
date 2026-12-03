import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EnhancementOptionsDropdown } from '../components/EnhancementOptionsDropdown';
import { ImageInputPicker } from '../components/ImageInputPicker';
import { ThreeImageGalleryMobile } from '../components/ThreeImageGalleryMobile';
import { ENHANCEMENT_OPTIONS, FALLBACK_CATEGORIES } from '../constants/config';
import { useTheme } from '../hooks/useTheme';
import { enhanceProductImage } from '../services/api';
import type { ImageEnhancementData, PickedImageAsset } from '../types/studio';

export function ImageEnhancementScreen() {
  const { palette } = useTheme();
  const [image, setImage] = useState<PickedImageAsset | null>(null);
  const [category, setCategory] = useState('Fashion and Clothing');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([
    'E-commerce-ready image enhancement',
    'White background',
    'Brightness and lighting correction',
  ]);
  const [instructions, setInstructions] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [height, setHeight] = useState('');
  const [width, setWidth] = useState('');
  const [depth, setDepth] = useState('');
  const [weight, setWeight] = useState('');

  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImageEnhancementData | null>(null);

  const runEnhance = async (roles?: Array<'main' | 'alternate' | 'dimensions'>) => {
    if (!image) {
      setError('Please take a photo or choose one from your gallery.');
      return;
    }
    setError(null);
    setLoadingRole(roles && roles.length === 1 ? roles[0] : 'all');
    try {
      const data = await enhanceProductImage({
        image,
        productCategory: category,
        enhancementOptions: selectedOptions,
        additionalInstructions: instructions,
        height,
        width,
        depth,
        weight,
        roles,
      });

      if (roles && roles.length === 1 && result) {
        const key = roles[0];
        setResult({
          ...result,
          variants: {
            ...result.variants,
            [key]: data.variants[key],
          },
        });
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image enhancement failed.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.heading, { color: palette.text }]}>Image Studio</Text>

      <ImageInputPicker
        image={image}
        onSelectImage={(asset) => {
          setImage(asset);
          setResult(null);
          setError(null);
        }}
      />

      <View style={styles.section}>
        <Text style={[styles.label, { color: palette.text }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {FALLBACK_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              style={[
                styles.chip,
                { borderColor: palette.border, backgroundColor: palette.chipBg },
                category === cat && {
                  backgroundColor: palette.chipActiveBg,
                  borderColor: palette.chipActiveBg,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: palette.chipText },
                  category === cat && { color: palette.chipActiveText, fontWeight: '600' },
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <EnhancementOptionsDropdown
        options={ENHANCEMENT_OPTIONS}
        selected={selectedOptions}
        onChange={setSelectedOptions}
      />

      <View style={styles.section}>
        <Text style={[styles.label, { color: palette.text }]}>Instructions (Optional)</Text>
        <TextInput
          value={instructions}
          onChangeText={setInstructions}
          placeholder="e.g., Pure white studio background"
          placeholderTextColor={palette.placeholder}
          style={[
            styles.input,
            {
              borderColor: palette.border,
              backgroundColor: palette.inputBg,
              color: palette.inputText,
            },
          ]}
        />
      </View>

      <TouchableOpacity
        onPress={() => setShowAdvanced((s) => !s)}
        style={[
          styles.advancedToggle,
          { borderColor: palette.border, backgroundColor: palette.surface },
        ]}
      >
        <Text style={[styles.advancedText, { color: palette.text }]}>
          Verified Dimensions (Optional)
        </Text>
        <Ionicons
          name={showAdvanced ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={palette.text}
        />
      </TouchableOpacity>

      {showAdvanced && (
        <View style={styles.dimGrid}>
          <TextInput
            value={height}
            onChangeText={setHeight}
            placeholder="Height (e.g. 20 cm)"
            placeholderTextColor={palette.placeholder}
            style={[
              styles.dimInput,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.inputText,
              },
            ]}
          />
          <TextInput
            value={width}
            onChangeText={setWidth}
            placeholder="Width (e.g. 15 cm)"
            placeholderTextColor={palette.placeholder}
            style={[
              styles.dimInput,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.inputText,
              },
            ]}
          />
          <TextInput
            value={depth}
            onChangeText={setDepth}
            placeholder="Depth (optional)"
            placeholderTextColor={palette.placeholder}
            style={[
              styles.dimInput,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.inputText,
              },
            ]}
          />
          <TextInput
            value={weight}
            onChangeText={setWeight}
            placeholder="Weight (optional)"
            placeholderTextColor={palette.placeholder}
            style={[
              styles.dimInput,
              {
                borderColor: palette.border,
                backgroundColor: palette.inputBg,
                color: palette.inputText,
              },
            ]}
          />
        </View>
      )}

      {error && (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: palette.errorBg, borderColor: palette.errorBorder },
          ]}
        >
          <Text style={[styles.errorText, { color: palette.errorText }]}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        disabled={Boolean(loadingRole) || !image}
        onPress={() => runEnhance()}
        style={[styles.primaryBtn, (!image || Boolean(loadingRole)) && styles.disabledBtn]}
      >
        {loadingRole === 'all' ? (
          <>
            <ActivityIndicator color="#ffffff" size="small" />
            <Text style={styles.primaryBtnText}>Generating 3 Images...</Text>
          </>
        ) : (
          <Text style={styles.primaryBtnText}>Enhance Image (Generate 3)</Text>
        )}
      </TouchableOpacity>

      {result && (
        <ThreeImageGalleryMobile
          variants={result.variants}
          onRegenerateRole={(role) => runEnhance([role])}
          onRegenerateAll={() => runEnhance()}
          loadingRole={loadingRole}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 40 },
  heading: { fontSize: 20, fontWeight: '700', color: '#111827' },
  section: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
  chipsRow: { flexDirection: 'row' },
  chip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  chipText: { fontSize: 12, fontWeight: '500', color: '#1F2937' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#111827',
  },
  advancedToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  advancedText: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
  dimGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dimInput: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
  },
  errorBox: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#fecaca' },
  errorText: { fontSize: 12, color: '#b91c1c' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    paddingVertical: 14,
  },
  disabledBtn: { opacity: 0.5 },
  primaryBtnText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
});
