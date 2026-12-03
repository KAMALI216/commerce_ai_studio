import {
  Alert,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import type { PickedImageAsset } from '../types/studio';

interface ImageInputPickerProps {
  image: PickedImageAsset | null;
  onSelectImage: (asset: PickedImageAsset | null) => void;
}

function toPickedAsset(asset: ImagePicker.ImagePickerAsset): PickedImageAsset {
  return {
    uri: asset.uri,
    fileName: asset.fileName ?? null,
    mimeType: asset.mimeType ?? null,
  };
}

export function ImageInputPicker({ image, onSelectImage }: ImageInputPickerProps) {
  const { palette } = useTheme();

  const handleTakePhoto = async () => {
    const existing = await ImagePicker.getCameraPermissionsAsync();
    let granted = existing.granted;

    if (!granted) {
      if (!existing.canAskAgain) {
        Alert.alert(
          'Camera Permission Needed',
          'BazaarNova needs camera access to capture product photos. Please enable Camera permission in your device settings, or choose a photo from your gallery.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }

      const requested = await ImagePicker.requestCameraPermissionsAsync();
      granted = requested.granted;
      if (!granted) {
        Alert.alert(
          'Camera Access Denied',
          'You can still select product photos from your Gallery.'
        );
        return;
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      onSelectImage(toPickedAsset(result.assets[0]));
    }
  };

  const handlePickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets?.[0]?.uri) {
      onSelectImage(toPickedAsset(result.assets[0]));
    }
  };

  if (image?.uri) {
    return (
      <View
        style={[
          styles.previewCard,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Image
          source={{ uri: image.uri }}
          style={[styles.previewImg, { backgroundColor: palette.surface }]}
          resizeMode="contain"
        />
        <View style={styles.previewActions}>
          <TouchableOpacity
            onPress={handleTakePhoto}
            style={[
              styles.smallBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="camera-outline" size={16} color={palette.text} />
            <Text style={[styles.smallBtnText, { color: palette.text }]}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handlePickGallery}
            style={[
              styles.smallBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Ionicons name="images-outline" size={16} color={palette.text} />
            <Text style={[styles.smallBtnText, { color: palette.text }]}>Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => onSelectImage(null)}
            style={[
              styles.smallBtn,
              { backgroundColor: palette.errorBg, borderColor: palette.errorBorder },
            ]}
          >
            <Ionicons name="close-outline" size={16} color={palette.errorText} />
            <Text style={[styles.smallBtnText, { color: palette.errorText }]}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.pickerBox,
        { backgroundColor: palette.card, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.pickerTitle, { color: palette.text }]}>Add Product Photo</Text>
      <Text style={[styles.pickerSub, { color: palette.subtext }]}>
        Capture a new photo or choose one from your phone gallery.
      </Text>
      <View style={styles.btnRow}>
        <TouchableOpacity
          onPress={handleTakePhoto}
          style={[styles.primaryChoice, { backgroundColor: palette.primaryBtnBg }]}
        >
          <Ionicons name="camera" size={20} color="#ffffff" />
          <Text style={styles.primaryChoiceText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handlePickGallery}
          style={[
            styles.secondaryChoice,
            { backgroundColor: palette.infoBg, borderColor: palette.border },
          ]}
        >
          <Ionicons name="images" size={20} color={palette.infoText} />
          <Text style={[styles.secondaryChoiceText, { color: palette.infoText }]}>
            Choose from Gallery
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pickerBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  pickerTitle: { fontSize: 15, fontWeight: '700' },
  pickerSub: { fontSize: 12, textAlign: 'center' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6, width: '100%' },
  primaryChoice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryChoiceText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  secondaryChoice: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    paddingVertical: 12,
    borderRadius: 10,
  },
  secondaryChoiceText: { fontWeight: '600', fontSize: 13 },
  previewCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 10,
  },
  previewImg: { width: '100%', height: 220, borderRadius: 10 },
  previewActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  smallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
  },
  smallBtnText: { fontSize: 12, fontWeight: '600' },
});
