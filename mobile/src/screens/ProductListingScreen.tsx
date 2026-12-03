import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { EditableListingMobile } from '../components/EditableListingMobile';
import { ImageInputPicker } from '../components/ImageInputPicker';
import { ThreeImageGalleryMobile } from '../components/ThreeImageGalleryMobile';
import { FALLBACK_CATEGORIES, LANGUAGES } from '../constants/config';
import { useTheme } from '../hooks/useTheme';
import { analyzeProductImage, enhanceProductImage, generateCombinedListing } from '../services/api';
import type { EnhancedProductText, ImageEnhancementData, PickedImageAsset } from '../types/studio';

export function ProductListingScreen() {
  const { palette } = useTheme();
  const [image, setImage] = useState<PickedImageAsset | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Home and Kitchen');
  const [colour, setColour] = useState('');
  const [material, setMaterial] = useState('');
  const [height, setHeight] = useState('');
  const [width, setWidth] = useState('');
  const [language, setLanguage] = useState('English');

  const dirtyRef = useRef<Record<string, boolean>>({});
  const [dimNotice, setDimNotice] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imageResult, setImageResult] = useState<ImageEnhancementData | null>(null);
  const [textOutput, setTextOutput] = useState<EnhancedProductText | null>(null);

  const markDirty = (f: string) => {
    dirtyRef.current[f] = true;
  };

  const handleImagePick = async (asset: PickedImageAsset | null) => {
    setImage(asset);
    setImageResult(null);
    setTextOutput(null);
    setDimNotice(null);
    if (!asset) return;
    setExtracting(true);
    try {
      const res = await analyzeProductImage({ image: asset });
      const af = res.autofill;
      if (af.product_name && !dirtyRef.current.productName) setProductName(af.product_name);
      if (af.product_category && !dirtyRef.current.category) setCategory(af.product_category);
      if (af.colour && !dirtyRef.current.colour) setColour(af.colour);
      if (af.material && !dirtyRef.current.material) setMaterial(af.material);
      if ((af.estimated_height || af.estimated_width) && !dirtyRef.current.height && !dirtyRef.current.width) {
        if (af.estimated_height) setHeight(af.estimated_height);
        if (af.estimated_width) setWidth(af.estimated_width);
        setDimNotice(
          af.dimension_estimation_note || 'AI-estimated dimensions. Please verify before publishing.'
        );
      }
    } catch {
      // Allow manual entry
    } finally {
      setExtracting(false);
    }
  };

  const runAll = async () => {
    if (!image) {
      setError('Please capture or choose a product photograph.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const userEditedDims = Boolean(dirtyRef.current.height || dirtyRef.current.width);
      const data = await generateCombinedListing({
        image,
        productName: productName.trim() || undefined,
        productCategory: category,
        colour: colour || undefined,
        material: material || undefined,
        height: userEditedDims ? height : '',
        width: userEditedDims ? width : '',
        preferredLanguage: language,
        writingTone: 'Professional',
      });
      setImageResult(data.image_result);
      setTextOutput(data.text_result.editable_content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Listing generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const regenerateRole = async (role: 'main' | 'alternate' | 'dimensions') => {
    if (!image || !imageResult) return;
    setLoadingRole(role);
    try {
      const userEditedDims = Boolean(dirtyRef.current.height || dirtyRef.current.width);
      const data = await enhanceProductImage({
        image,
        productCategory: category,
        height: userEditedDims ? height : '',
        width: userEditedDims ? width : '',
        roles: [role],
      });
      setImageResult({
        ...imageResult,
        variants: {
          ...imageResult.variants,
          [role]: data.variants[role],
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.heading, { color: palette.text }]}>Product Listing</Text>

      <ImageInputPicker image={image} onSelectImage={handleImagePick} />

      {extracting && (
        <Text style={[styles.extractingText, { color: palette.infoText }]}>
          Extracting product details from photo...
        </Text>
      )}

      <Text style={[styles.label, { color: palette.text }]}>Product Name</Text>
      <TextInput
        value={productName}
        onChangeText={(t) => {
          markDirty('productName');
          setProductName(t);
        }}
        placeholder="Product Name (auto-filled or enter title)"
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

      <Text style={[styles.label, { color: palette.text }]}>Product Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {FALLBACK_CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => {
              markDirty('category');
              setCategory(cat);
            }}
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

      <View style={styles.twoCol}>
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: palette.text }]}>Colour</Text>
          <TextInput
            value={colour}
            onChangeText={(t) => {
              markDirty('colour');
              setColour(t);
            }}
            placeholder="Colour"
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
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: palette.text }]}>Material</Text>
          <TextInput
            value={material}
            onChangeText={(t) => {
              markDirty('material');
              setMaterial(t);
            }}
            placeholder="Material"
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
      </View>

      {dimNotice && (
        <View
          style={[
            styles.noticeBox,
            { backgroundColor: palette.noticeBg, borderColor: palette.noticeBorder },
          ]}
        >
          <Text style={[styles.noticeText, { color: palette.noticeText }]}>{dimNotice}</Text>
        </View>
      )}

      <View style={styles.twoCol}>
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: palette.text }]}>Height</Text>
          <TextInput
            value={height}
            onChangeText={(t) => {
              markDirty('height');
              setHeight(t);
            }}
            placeholder="Height (optional)"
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
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: palette.text }]}>Width</Text>
          <TextInput
            value={width}
            onChangeText={(t) => {
              markDirty('width');
              setWidth(t);
            }}
            placeholder="Width (optional)"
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
      </View>

      <Text style={[styles.label, { color: palette.text }]}>Language</Text>
      <View style={styles.langRow}>
        {LANGUAGES.map((l) => (
          <TouchableOpacity
            key={l}
            onPress={() => setLanguage(l)}
            style={[
              styles.chip,
              { borderColor: palette.border, backgroundColor: palette.chipBg },
              language === l && {
                backgroundColor: palette.chipActiveBg,
                borderColor: palette.chipActiveBg,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: palette.chipText },
                language === l && { color: palette.chipActiveText, fontWeight: '600' },
              ]}
            >
              {l}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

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
        disabled={loading || extracting || !image}
        onPress={runAll}
        style={[styles.primaryBtn, (loading || extracting || !image) && styles.disabledBtn]}
      >
        {loading ? (
          <>
            <ActivityIndicator color="#ffffff" size="small" />
            <Text style={styles.primaryBtnText}>Generating 3 Images & Listing...</Text>
          </>
        ) : (
          <Text style={styles.primaryBtnText}>Generate 3 Images & Listing</Text>
        )}
      </TouchableOpacity>

      {imageResult && (
        <ThreeImageGalleryMobile
          variants={imageResult.variants}
          onRegenerateRole={regenerateRole}
          loadingRole={loadingRole}
        />
      )}

      {textOutput && (
        <EditableListingMobile
          value={textOutput}
          onChange={setTextOutput}
          onRegenerate={runAll}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, paddingBottom: 40 },
  heading: { fontSize: 20, fontWeight: '700', color: '#111827' },
  extractingText: { fontSize: 12, color: '#4F46E5', fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', color: '#1F2937' },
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
  twoCol: { flexDirection: 'row', gap: 8 },
  halfCol: { flex: 1, gap: 4 },
  noticeBox: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 8, padding: 8 },
  noticeText: { fontSize: 11, color: '#92400e', fontWeight: '500' },
  langRow: { flexDirection: 'row', gap: 6 },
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
  errorBox: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#fecaca' },
  errorText: { fontSize: 12, color: '#b91c1c' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 14,
  },
  disabledBtn: { opacity: 0.5 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
