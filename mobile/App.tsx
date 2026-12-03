import { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BrandHeader } from './src/components/BrandHeader';
import { SplashScreen } from './src/components/SplashScreen';
import { ThemeProvider, useTheme } from './src/hooks/useTheme';
import { DescriptionGeneratorScreen } from './src/screens/DescriptionGeneratorScreen';
import { HomeScreen, type TabRoute } from './src/screens/HomeScreen';
import { ImageEnhancementScreen } from './src/screens/ImageEnhancementScreen';
import { ProductListingScreen } from './src/screens/ProductListingScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TermsScreen } from './src/screens/TermsScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';

const TABS: Array<{
  key: 'home' | 'image' | 'describe' | 'listing';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'home', label: 'Home', icon: 'home-outline' },
  { key: 'image', label: 'Image', icon: 'image-outline' },
  { key: 'describe', label: 'Describe', icon: 'document-text-outline' },
  { key: 'listing', label: 'Listing', icon: 'layers-outline' },
];

function MainAppShell() {
  const { palette } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [activeTab, setActiveTab] = useState<TabRoute>('home');

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top', 'bottom']}>
        <StatusBar style={palette.darkMode ? 'light' : 'dark'} />
        <SplashScreen />
      </SafeAreaView>
    );
  }

  if (showWelcome) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: '#06142E' }]} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <WelcomeScreen
          onGetStarted={() => {
            setActiveTab('home');
            setShowWelcome(false);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top', 'bottom']}>
      <StatusBar style={palette.darkMode ? 'light' : 'dark'} />
      <BrandHeader
        onOpenSettings={() => setActiveTab('settings')}
        settingsActive={activeTab === 'settings' || activeTab === 'terms'}
      />

      <View style={styles.content}>
        {activeTab === 'home' && <HomeScreen onNavigate={setActiveTab} />}
        {activeTab === 'image' && <ImageEnhancementScreen />}
        {activeTab === 'describe' && <DescriptionGeneratorScreen />}
        {activeTab === 'listing' && <ProductListingScreen />}
        {activeTab === 'settings' && (
          <SettingsScreen onOpenTerms={() => setActiveTab('terms')} />
        )}
        {activeTab === 'terms' && (
          <TermsScreen onBack={() => setActiveTab('settings')} />
        )}
      </View>

      <View
        style={[
          styles.tabBar,
          { backgroundColor: palette.tabBg, borderTopColor: palette.border },
        ]}
      >
        {TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={styles.tabItem}
            >
              <Ionicons
                name={t.icon}
                size={20}
                color={active ? '#4F46E5' : palette.subtext}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: active ? '#4F46E5' : palette.subtext },
                  active && styles.tabLabelActive,
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MainAppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: { fontSize: 11, fontWeight: '500' },
  tabLabelActive: { fontWeight: '700' },
});
