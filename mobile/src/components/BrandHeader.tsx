import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import {
  checkBackendHealth,
  getApiBaseUrl,
  getRuntimeEnvironmentInfo,
  setApiBaseUrl,
  type HealthDiagnosticResult,
} from '../services/api';
import { BazaarNovaWordmark } from './BazaarNovaWordmark';

interface BrandHeaderProps {
  onOpenSettings: () => void;
  settingsActive?: boolean;
}

export function BrandHeader({ onOpenSettings, settingsActive = false }: BrandHeaderProps) {
  const { palette } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<HealthDiagnosticResult | null>(null);

  const envInfo = getRuntimeEnvironmentInfo();
  const { width: screenWidth } = useWindowDimensions();
  const isNarrow = screenWidth < 375;
  const logoSize = isNarrow ? 44 : 52;
  const wordmarkSize = isNarrow ? 20 : 24;

  const handleOpen = async () => {
    setUrlInput(getApiBaseUrl());
    setModalVisible(true);
    setChecking(true);
    const res = await checkBackendHealth();
    setHealth(res);
    setChecking(false);
  };

  const handleSaveAndTest = async () => {
    setApiBaseUrl(urlInput);
    setChecking(true);
    const res = await checkBackendHealth();
    setHealth(res);
    setChecking(false);
  };

  return (
    <View
      style={[
        styles.header,
        { backgroundColor: palette.headerBg, borderBottomColor: palette.border },
      ]}
    >
      <View style={[styles.brandRow, isNarrow && { gap: 8 }]}>
        <Image
          source={require('../../assets/images/logo.png')}
          style={{ width: logoSize, height: logoSize }}
          resizeMode="contain"
        />
        <BazaarNovaWordmark fontSize={wordmarkSize} darkMode={palette.darkMode} />
      </View>

      <View style={styles.rightActions}>
        <TouchableOpacity
          onPress={onOpenSettings}
          style={[
            styles.iconBtn,
            {
              borderColor: settingsActive ? '#4F46E5' : palette.border,
              backgroundColor: settingsActive ? '#4F46E5' : palette.bg,
            },
          ]}
          accessibilityLabel="Open Settings"
        >
          <Ionicons
            name="settings-outline"
            size={18}
            color={settingsActive ? '#FFFFFF' : palette.text}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleOpen}
          style={[
            styles.iconBtn,
            { borderColor: palette.border, backgroundColor: palette.bg },
          ]}
          accessibilityLabel="Configure Backend URL"
        >
          <Ionicons name="server-outline" size={18} color={palette.text} />
        </TouchableOpacity>
      </View>

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.card, borderColor: palette.border, borderWidth: 1 },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.text }]}>Backend Connection</Text>
            <View style={[styles.envBadgeWrap, { backgroundColor: palette.infoBg }]}>
              <Text style={[styles.envBadge, { color: palette.infoText }]}>
                Detected: {envInfo.environmentLabel}
              </Text>
            </View>
            <Text style={[styles.modalHint, { color: palette.subtext }]}>
              Physical phone: use your laptop Wi-Fi IPv4 (e.g. http://10.x.x.x:8000).
              Android emulator: http://10.0.2.2:8000.
            </Text>

            <TextInput
              value={urlInput}
              onChangeText={setUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="http://192.168.1.25:8000"
              placeholderTextColor={palette.placeholder}
              style={[
                styles.input,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: palette.border,
                  color: palette.inputText,
                },
              ]}
            />

            {checking ? (
              <View
                style={[
                  styles.diagBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <ActivityIndicator size="small" color={palette.primaryBtnBg} />
                <Text style={[styles.diagText, { color: palette.text }]}>
                  Checking backend health...
                </Text>
              </View>
            ) : health ? (
              <View
                style={[
                  styles.diagBox,
                  health.ok
                    ? { backgroundColor: palette.darkMode ? '#064E3B' : '#ECFDF5', borderColor: '#10B981' }
                    : { backgroundColor: palette.errorBg, borderColor: palette.errorBorder },
                ]}
              >
                <Text style={[styles.diagStatus, { color: health.ok ? (palette.darkMode ? '#ECFDF5' : '#065F46') : palette.errorText }]}>
                  {health.ok ? '✓ ' : '✕ '}
                  {health.statusText}
                </Text>
                <Text style={[styles.diagText, { color: health.ok ? (palette.darkMode ? '#D1FAE5' : '#047857') : palette.errorText }]}>
                  {health.detail}
                </Text>
              </View>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.cancelBtn}
              >
                <Text style={[styles.cancelText, { color: palette.subtext }]}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveAndTest}
                style={[styles.saveBtn, { backgroundColor: palette.primaryBtnBg }]}
              >
                <Text style={styles.saveText}>Save & Test</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  rightActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  envBadgeWrap: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  envBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalHint: { fontSize: 12, color: '#4B5563' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  diagBox: {
    borderRadius: 8,
    padding: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  diagOk: { backgroundColor: '#ecfdf5', borderColor: '#6ee7b7' },
  diagErr: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  diagStatus: { fontSize: 12, fontWeight: '700', color: '#111827' },
  diagText: { fontSize: 11, color: '#1F2937' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 8 },
  cancelText: { color: '#4B5563', fontWeight: '600' },
  saveBtn: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveText: { color: '#ffffff', fontWeight: '600' },
});
