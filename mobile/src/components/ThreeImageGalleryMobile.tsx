import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { resolveAssetUrl } from '../services/api';
import type { GeneratedVariant } from '../types/studio';

interface ThreeImageGalleryMobileProps {
  variants: {
    main?: GeneratedVariant;
    alternate?: GeneratedVariant;
    dimensions?: GeneratedVariant;
  };
  onRegenerateRole?: (role: 'main' | 'alternate' | 'dimensions') => void;
  onRegenerateAll?: () => void;
  loadingRole?: string | null;
}

async function ensurePhotoWritePermission(): Promise<boolean> {
  // Request photo-only write permission (writeOnly=true, granularPermissions=['photo'])
  // so Android never requests AUDIO or VIDEO permissions.
  const current = await MediaLibrary.getPermissionsAsync(true, ['photo']);
  if (current.granted) {
    return true;
  }

  if (!current.canAskAgain) {
    Alert.alert(
      'Photo Permission Required',
      'CommerceAIStudio needs photo-library permission to save enhanced product images to your gallery. Please enable Photos access in Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]
    );
    return false;
  }

  const requested = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
  if (!requested.granted) {
    Alert.alert(
      'Permission Denied',
      'Photo permission is required to save generated images to your gallery.'
    );
    return false;
  }
  return true;
}

export function ThreeImageGalleryMobile({
  variants,
  onRegenerateRole,
  onRegenerateAll,
  loadingRole,
}: ThreeImageGalleryMobileProps) {
  const { palette } = useTheme();
  const [approvedMap, setApprovedMap] = useState<Record<string, boolean>>({});
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [fullPreview, setFullPreview] = useState<{ label: string; url: string } | null>(null);

  const items: Array<{ key: 'main' | 'alternate' | 'dimensions'; title: string }> = [
    { key: 'main', title: 'Main Image' },
    { key: 'alternate', title: 'Alternate View' },
    { key: 'dimensions', title: 'Dimensions' },
  ];

  const handleSave = async (variant: GeneratedVariant) => {
    if (!variant.url || savingRole) return;
    setSavingRole(variant.role);
    try {
      const allowed = await ensurePhotoWritePermission();
      if (!allowed) return;

      const remoteUrl = resolveAssetUrl(variant.url);
      const uniqueName = `${variant.role}_${Date.now()}_${variant.filename || 'image.jpg'}`;
      const target = new File(Paths.cache, uniqueName);
      const downloaded = await File.downloadFileAsync(remoteUrl, target);
      await MediaLibrary.saveToLibraryAsync(downloaded.uri);
      Alert.alert('Saved to Gallery', `${variant.label} has been saved to your Photos.`);
    } catch (err) {
      if (__DEV__) {
        console.error('[Save Image Error]', err);
      }
      Alert.alert(
        'Save Failed',
        'Could not save this image to your gallery. Please check storage permissions and try again.'
      );
    } finally {
      setSavingRole(null);
    }
  };

  const handleSaveAll = async () => {
    if (savingRole) return;
    const valid = items
      .map((i) => variants[i.key])
      .filter((v): v is GeneratedVariant => Boolean(v && v.success && v.url));
    if (!valid.length) return;

    setSavingRole('all');
    try {
      const allowed = await ensurePhotoWritePermission();
      if (!allowed) return;

      let savedCount = 0;
      for (const v of valid) {
        const remoteUrl = resolveAssetUrl(v.url);
        const uniqueName = `${v.role}_${Date.now()}_${v.filename || 'image.jpg'}`;
        const target = new File(Paths.cache, uniqueName);
        const dl = await File.downloadFileAsync(remoteUrl, target);
        await MediaLibrary.saveToLibraryAsync(dl.uri);
        savedCount += 1;
      }
      Alert.alert('Saved All', `${savedCount} generated images saved to your gallery.`);
    } catch (err) {
      if (__DEV__) {
        console.error('[Save All Error]', err);
      }
      Alert.alert(
        'Save Failed',
        'Could not save all images to your gallery. Please check permissions and retry.'
      );
    } finally {
      setSavingRole(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Generated Images (3)</Text>
        <View style={styles.topActions}>
          {onRegenerateAll && (
            <TouchableOpacity
              disabled={Boolean(loadingRole)}
              onPress={onRegenerateAll}
              style={[styles.topBtn, { borderColor: palette.border, backgroundColor: palette.card }]}
            >
              <Ionicons name="refresh-outline" size={14} color={palette.text} />
              <Text style={[styles.topBtnText, { color: palette.text }]}>Regenerate All</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            disabled={Boolean(savingRole)}
            onPress={handleSaveAll}
            style={[styles.saveAllBtn, Boolean(savingRole) && { opacity: 0.6 }]}
          >
            {savingRole === 'all' ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="download-outline" size={14} color="#ffffff" />
            )}
            <Text style={styles.saveAllText}>
              {savingRole === 'all' ? 'Saving...' : 'Save All'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {items.map(({ key, title }) => {
        const v = variants[key];
        const approved = Boolean(approvedMap[key]);
        return (
          <View key={key} style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>{title}</Text>
              {v?.is_ai_visualization && (
                <View style={styles.badgeAmber}>
                  <Text style={styles.badgeAmberText}>AI Visualization</Text>
                </View>
              )}
              {key === 'dimensions' && v?.dimensions_verified === false && (
                <View style={[styles.badgeGray, { backgroundColor: palette.surface }]}>
                  <Text style={[styles.badgeGrayText, { color: palette.subtext }]}>Placeholder</Text>
                </View>
              )}
            </View>

            {v?.success && v.url ? (
              <TouchableOpacity
                onPress={() => setFullPreview({ label: title, url: v.url! })}
                activeOpacity={0.9}
              >
                <Image
                  source={{ uri: resolveAssetUrl(v.url) }}
                  style={[styles.cardImage, { backgroundColor: palette.surface }]}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ) : (
              <View style={[styles.errorBox, { borderColor: palette.border, backgroundColor: palette.surface }]}>
                <Ionicons name="alert-circle-outline" size={22} color="#d97706" />
                <Text style={[styles.errorText, { color: palette.subtext }]}>
                  {v?.error || 'Could not generate this image'}
                </Text>
              </View>
            )}

            <View style={styles.cardActions}>
              {onRegenerateRole && (
                <TouchableOpacity
                  disabled={Boolean(loadingRole)}
                  onPress={() => onRegenerateRole(key)}
                  style={[styles.actionBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
                >
                  <Ionicons name="refresh-outline" size={14} color={palette.text} />
                  <Text style={[styles.actionText, { color: palette.text }]}>Regenerate</Text>
                </TouchableOpacity>
              )}

              {v?.success && v.url && (
                <TouchableOpacity
                  disabled={Boolean(savingRole)}
                  onPress={() => handleSave(v)}
                  style={[
                    styles.actionBtn,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    savingRole === key && { opacity: 0.6 },
                  ]}
                >
                  {savingRole === key ? (
                    <ActivityIndicator size="small" color={palette.text} />
                  ) : (
                    <Ionicons name="download-outline" size={14} color={palette.text} />
                  )}
                  <Text style={[styles.actionText, { color: palette.text }]}>
                    {savingRole === key ? 'Saving...' : 'Save'}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                disabled={!v?.success}
                onPress={() => setApprovedMap((p) => ({ ...p, [key]: !p[key] }))}
                style={[styles.approveBtn, approved && styles.approvedBtn]}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={14}
                  color={approved ? '#ffffff' : '#059669'}
                />
                <Text style={[styles.approveText, approved && styles.approvedText]}>
                  {approved ? 'Approved' : 'Approve'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      <Modal visible={Boolean(fullPreview)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{fullPreview?.label}</Text>
            <TouchableOpacity onPress={() => setFullPreview(null)} style={styles.closeModalBtn}>
              <Ionicons name="close" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>
          {fullPreview && (
            <Image
              source={{ uri: resolveAssetUrl(fullPreview.url) }}
              style={styles.fullImg}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  topActions: { flexDirection: 'row', gap: 8 },
  topBtn: {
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
  topBtnText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  saveAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#4f46e5',
  },
  saveAllText: { fontSize: 12, fontWeight: '600', color: '#ffffff' },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    padding: 12,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  badgeAmber: { backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeAmberText: { fontSize: 11, fontWeight: '600', color: '#92400e' },
  badgeGray: { backgroundColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeGrayText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  cardImage: { width: '100%', height: 220, borderRadius: 8, backgroundColor: '#f8fafc' },
  errorBox: {
    height: 140,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 6,
  },
  errorText: { fontSize: 12, color: '#64748b', textAlign: 'center' },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
  },
  actionText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#6ee7b7',
    borderRadius: 8,
    paddingVertical: 8,
    backgroundColor: '#ecfdf5',
  },
  approvedBtn: { backgroundColor: '#059669', borderColor: '#059669' },
  approveText: { fontSize: 12, fontWeight: '600', color: '#059669' },
  approvedText: { color: '#ffffff' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.95)', padding: 16, justifyContent: 'center' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  closeModalBtn: { padding: 6 },
  fullImg: { width: '100%', height: '80%' },
});
