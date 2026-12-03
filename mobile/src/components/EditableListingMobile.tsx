import { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import type { EnhancedProductText } from '../types/studio';

interface EditableListingMobileProps {
  value: EnhancedProductText;
  onChange: (updated: EnhancedProductText) => void;
  onRegenerate?: () => void;
}

export function EditableListingMobile({
  value,
  onChange,
  onRegenerate,
}: EditableListingMobileProps) {
  const { palette } = useTheme();
  const [approved, setApproved] = useState(false);
  const [highlightsText, setHighlightsText] = useState(value.key_highlights.join('\n'));
  const [benefitsText, setBenefitsText] = useState(value.features_and_benefits.join('\n'));
  const [keywordsText, setKeywordsText] = useState(value.seo_keywords.join(', '));
  const [tagsText, setTagsText] = useState(value.search_tags.join(', '));

  useEffect(() => {
    setHighlightsText(value.key_highlights.join('\n'));
    setBenefitsText(value.features_and_benefits.join('\n'));
    setKeywordsText(value.seo_keywords.join(', '));
    setTagsText(value.search_tags.join(', '));
  }, [value.language, value.seo_title]);

  const copyText = async (label: string, text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', `${label} copied to clipboard.`);
  };

  const fullText = [
    `SEO Title: ${value.seo_title}`,
    `\nShort Description:\n${value.short_description}`,
    `\nDetailed Description:\n${value.detailed_description}`,
    `\nKey Highlights:\n${value.key_highlights.map((h) => `- ${h}`).join('\n')}`,
    `\nFeatures & Benefits:\n${value.features_and_benefits.map((f) => `- ${f}`).join('\n')}`,
    `\nMaterials & Details:\n${value.materials_and_details}`,
    `\nSEO Keywords: ${value.seo_keywords.join(', ')}`,
    `Search Tags: ${value.search_tags.join(', ')}`,
    `Meta Title: ${value.meta_title}`,
    `Meta Description: ${value.meta_description}`,
  ].join('\n');

  const update = <K extends keyof EnhancedProductText>(k: K, v: EnhancedProductText[K]) => {
    setApproved(false);
    onChange({ ...value, [k]: v });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.headerRow, { borderBottomColor: palette.border }]}>
        <Text style={[styles.heading, { color: palette.text }]}>Product Listing ({value.language})</Text>
        <View style={styles.headerActions}>
          {onRegenerate && (
            <TouchableOpacity
              onPress={onRegenerate}
              style={[styles.smallBtn, { borderColor: palette.border, backgroundColor: palette.card }]}
            >
              <Ionicons name="refresh-outline" size={14} color={palette.text} />
              <Text style={[styles.smallBtnText, { color: palette.text }]}>Regenerate</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => copyText('Full Listing', fullText)}
            style={styles.copyAllBtn}
          >
            <Ionicons name="copy-outline" size={14} color="#ffffff" />
            <Text style={styles.copyAllText}>Copy All</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setApproved((p) => !p)}
            style={[styles.approveBtn, approved && styles.approvedBtn]}
          >
            <Text style={[styles.approveText, approved && styles.approvedText]}>
              {approved ? 'Approved' : 'Approve'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FieldBlock
        label="SEO Product Title"
        value={value.seo_title}
        onChangeText={(t) => update('seo_title', t)}
        onCopy={() => copyText('SEO Title', value.seo_title)}
      />
      <FieldBlock
        label="Short Description"
        value={value.short_description}
        multiline
        onChangeText={(t) => update('short_description', t)}
        onCopy={() => copyText('Short Description', value.short_description)}
      />
      <FieldBlock
        label="Detailed Description"
        value={value.detailed_description}
        multiline
        onChangeText={(t) => update('detailed_description', t)}
        onCopy={() => copyText('Detailed Description', value.detailed_description)}
      />
      <FieldBlock
        label="Key Highlights"
        value={highlightsText}
        multiline
        onChangeText={(t) => {
          setHighlightsText(t);
          update('key_highlights', t.split('\n').map((s) => s.trim()).filter(Boolean));
        }}
        onCopy={() => copyText('Key Highlights', highlightsText)}
      />
      <FieldBlock
        label="Features & Benefits"
        value={benefitsText}
        multiline
        onChangeText={(t) => {
          setBenefitsText(t);
          update('features_and_benefits', t.split('\n').map((s) => s.trim()).filter(Boolean));
        }}
        onCopy={() => copyText('Features & Benefits', benefitsText)}
      />
      <FieldBlock
        label="Materials & Product Details"
        value={value.materials_and_details}
        multiline
        onChangeText={(t) => update('materials_and_details', t)}
        onCopy={() => copyText('Materials & Details', value.materials_and_details)}
      />
      <FieldBlock
        label="SEO Keywords"
        value={keywordsText}
        onChangeText={(t) => {
          setKeywordsText(t);
          update('seo_keywords', t.split(',').map((s) => s.trim()).filter(Boolean));
        }}
        onCopy={() => copyText('SEO Keywords', keywordsText)}
      />
      <FieldBlock
        label="Search Tags"
        value={tagsText}
        onChangeText={(t) => {
          setTagsText(t);
          update('search_tags', t.split(',').map((s) => s.trim()).filter(Boolean));
        }}
        onCopy={() => copyText('Search Tags', tagsText)}
      />
      <FieldBlock
        label="Meta Title"
        value={value.meta_title}
        onChangeText={(t) => update('meta_title', t)}
        onCopy={() => copyText('Meta Title', value.meta_title)}
      />
      <FieldBlock
        label="Meta Description"
        value={value.meta_description}
        multiline
        onChangeText={(t) => update('meta_description', t)}
        onCopy={() => copyText('Meta Description', value.meta_description)}
      />
    </View>
  );
}

function FieldBlock({
  label,
  value,
  multiline = false,
  onChangeText,
  onCopy,
}: {
  label: string;
  value: string;
  multiline?: boolean;
  onChangeText: (t: string) => void;
  onCopy: () => void;
}) {
  const { palette } = useTheme();
  return (
    <View style={styles.fieldBlock}>
      <View style={styles.fieldHeader}>
        <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
        <TouchableOpacity onPress={onCopy} style={styles.copyBtn}>
          <Ionicons name="copy-outline" size={12} color={palette.infoText} />
          <Text style={[styles.copyBtnText, { color: palette.infoText }]}>Copy</Text>
        </TouchableOpacity>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholderTextColor={palette.placeholder}
        style={[
          styles.input,
          {
            borderColor: palette.border,
            backgroundColor: palette.inputBg,
            color: palette.inputText,
          },
          multiline && styles.inputMultiline,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerRow: { gap: 8, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 10 },
  heading: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  headerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
  },
  smallBtnText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  copyAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#4f46e5',
  },
  copyAllText: { fontSize: 12, fontWeight: '600', color: '#ffffff' },
  approveBtn: {
    borderWidth: 1,
    borderColor: '#6ee7b7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#ecfdf5',
  },
  approvedBtn: { backgroundColor: '#059669', borderColor: '#059669' },
  approveText: { fontSize: 12, fontWeight: '600', color: '#059669' },
  approvedText: { color: '#ffffff' },
  fieldBlock: { gap: 4 },
  fieldHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#475569' },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  copyBtnText: { fontSize: 11, fontWeight: '600', color: '#4f46e5' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
  },
  inputMultiline: { minHeight: 72, textAlignVertical: 'top' },
});
