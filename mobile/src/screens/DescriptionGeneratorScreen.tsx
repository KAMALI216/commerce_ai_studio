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
import { FALLBACK_CATEGORIES, LANGUAGES, WRITING_TONES } from '../constants/config';
import { useTheme } from '../hooks/useTheme';
import { analyzeProductImage, generateProductDescription } from '../services/api';
import type { EnhancedProductText, PickedImageAsset } from '../types/studio';

export function DescriptionGeneratorScreen() {
  const { palette } = useTheme();
  const [image, setImage] = useState<PickedImageAsset | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Electronics and Gadgets');
  const [colour, setColour] = useState('');
  const [material, setMaterial] = useState('');
  const [brandName, setBrandName] = useState('');
  const [productType, setProductType] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');

  const dirtyRef = useRef<Record<string, boolean>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<EnhancedProductText | null>(null);

  const markDirty = (field: string) => {
    dirtyRef.current[field] = true;
  };

  const handleImagePick = async (asset: PickedImageAsset | null) => {
    setImage(asset);
    if (!asset) return;
    setExtracting(true);
    setError(null);
    try {
      const res = await analyzeProductImage({ image: asset });
      const af = res.autofill;
      if (af.product_name && !dirtyRef.current.productName) setProductName(af.product_name);
      if (af.product_category && !dirtyRef.current.category) setCategory(af.product_category);
      if (af.colour && !dirtyRef.current.colour) setColour(af.colour);
      if (af.material && !dirtyRef.current.material) setMaterial(af.material);
      if (af.brand_name && !dirtyRef.current.brandName) setBrandName(af.brand_name);
      if (af.product_type && !dirtyRef.current.productType) setProductType(af.product_type);
      if (af.key_features && !dirtyRef.current.keyFeatures) setKeyFeatures(af.key_features);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auto-extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const runGenerate = async () => {
    if (!productName.trim() && !keyFeatures.trim() && !additionalNotes.trim()) {
      setError('Upload a photo or enter a Product Name / Key Features.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await generateProductDescription({
        product_name: productName || undefined,
        product_category: category,
        brand_name: brandName || undefined,
        product_type: productType || undefined,
        colour: colour || undefined,
        material: material || undefined,
        key_features: keyFeatures || undefined,
        additional_notes: additionalNotes || undefined,
        preferred_language: language,
        writing_tone: tone,
      });
      setOutput(data.editable_content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Description generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: palette.bg }}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.heading, { color: palette.text }]}>Description Generator</Text>

      <ImageInputPicker image={image} onSelectImage={handleImagePick} />

      {extracting && (
        <View style={[styles.infoRow, { backgroundColor: palette.infoBg }]}>
          <ActivityIndicator size="small" color={palette.infoText} />
          <Text style={[styles.infoText, { color: palette.infoText }]}>
            Auto-extracting product details...
          </Text>
        </View>
      )}

      <Text style={[styles.label, { color: palette.text }]}>Product Name</Text>
      <TextInput
        value={productName}
        onChangeText={(t) => {
          markDirty('productName');
          setProductName(t);
        }}
        placeholder="Auto-filled or type here"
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

      <View style={styles.twoCol}>
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: palette.text }]}>Brand (Optional)</Text>
          <TextInput
            value={brandName}
            onChangeText={(t) => {
              markDirty('brandName');
              setBrandName(t);
            }}
            placeholder="Brand"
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
          <Text style={[styles.label, { color: palette.text }]}>Product Type</Text>
          <TextInput
            value={productType}
            onChangeText={(t) => {
              markDirty('productType');
              setProductType(t);
            }}
            placeholder="Product Type"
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

      <Text style={[styles.label, { color: palette.text }]}>Key Features / Visual Notes</Text>
      <TextInput
        value={keyFeatures}
        onChangeText={(t) => {
          markDirty('keyFeatures');
          setKeyFeatures(t);
        }}
        placeholder="Key features or notes..."
        placeholderTextColor={palette.placeholder}
        multiline
        style={[
          styles.input,
          {
            borderColor: palette.border,
            backgroundColor: palette.inputBg,
            color: palette.inputText,
            minHeight: 68,
            textAlignVertical: 'top',
          },
        ]}
      />

      <Text style={[styles.label, { color: palette.text }]}>Additional Notes (Optional)</Text>
      <TextInput
        value={additionalNotes}
        onChangeText={setAdditionalNotes}
        placeholder="Extra context..."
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

      <Text style={[styles.label, { color: palette.text }]}>Language</Text>
      <View style={styles.rowWrap}>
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

      <Text style={[styles.label, { color: palette.text }]}>Writing Tone</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {WRITING_TONES.map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTone(t)}
            style={[
              styles.chip,
              { borderColor: palette.border, backgroundColor: palette.chipBg },
              tone === t && {
                backgroundColor: palette.chipActiveBg,
                borderColor: palette.chipActiveBg,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                { color: palette.chipText },
                tone === t && { color: palette.chipActiveText, fontWeight: '600' },
              ]}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {error && (
        <View
          style={[
            styles.errorBox,
            { backgroundColor: palette.errorBg, borderColor: palette.errorBorder },
          ]}
        >
          <Text style={[styles.errorText, { color: palette.errorText }]}>{error}</Text>
          {image && (
            <TouchableOpacity
              onPress={() => handleImagePick(image)}
              style={[
                styles.retryBtn,
                { backgroundColor: palette.card, borderColor: palette.errorBorder },
              ]}
            >
              <Text style={[styles.retryText, { color: palette.errorText }]}>Retry Analysis</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <TouchableOpacity
        disabled={loading || extracting}
        onPress={runGenerate}
        style={[styles.primaryBtn, (loading || extracting) && styles.disabledBtn]}
      >
        {loading ? (
          <>
            <ActivityIndicator color="#ffffff" size="small" />
            <Text style={styles.primaryBtnText}>Generating...</Text>
          </>
        ) : (
          <Text style={styles.primaryBtnText}>Generate Description</Text>
        )}
      </TouchableOpacity>

      {output && (
        <EditableListingMobile
          value={output}
          onChange={setOutput}
          onRegenerate={runGenerate}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10, paddingBottom: 40 },
  heading: { fontSize: 20, fontWeight: '700', color: '#111827' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#eef2ff', padding: 10, borderRadius: 8 },
  infoText: { fontSize: 12, fontWeight: '600', color: '#4f46e5' },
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
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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
  errorBox: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#fecaca', gap: 8 },
  errorText: { fontSize: 12, color: '#b91c1c' },
  retryBtn: { alignSelf: 'flex-start', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#fca5a5', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  retryText: { fontSize: 12, fontWeight: '600', color: '#b91c1c' },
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
