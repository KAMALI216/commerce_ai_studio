import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { BazaarNovaWordmark } from './BazaarNovaWordmark';
import { useTheme } from '../hooks/useTheme';

export function SplashScreen() {
  const { palette } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <Image
        source={require('../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <BazaarNovaWordmark fontSize={30} darkMode={palette.darkMode} />
      <Text style={[styles.tagline, { color: palette.subtext }]}>
        Create better product listings with AI-powered images and compelling descriptions.
      </Text>
      <ActivityIndicator size="small" color="#4F46E5" style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  logo: { width: 88, height: 88 },
  tagline: { fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 300 },
  spinner: { marginTop: 10 },
});
