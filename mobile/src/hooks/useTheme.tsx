import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { File, Paths } from 'expo-file-system';

export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  darkMode: boolean;
  bg: string;
  card: string;
  surface: string;
  text: string;
  subtext: string;
  border: string;
  inputBg: string;
  inputText: string;
  placeholder: string;
  disabledText: string;
  headerBg: string;
  tabBg: string;
  chipBg: string;
  chipText: string;
  chipActiveBg: string;
  chipActiveText: string;
  primaryBtnBg: string;
  primaryBtnText: string;
  accentOrange: string;
  errorBg: string;
  errorBorder: string;
  errorText: string;
  infoBg: string;
  infoText: string;
  noticeBg: string;
  noticeBorder: string;
  noticeText: string;
}

const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  darkMode: false,
  bg: '#F8FAFC',
  card: '#FFFFFF',
  surface: '#F1F5F9',
  text: '#111827',
  subtext: '#4B5563',
  border: '#CBD5E1',
  inputBg: '#FFFFFF',
  inputText: '#111827',
  placeholder: '#6B7280',
  disabledText: '#9CA3AF',
  headerBg: '#FFFFFF',
  tabBg: '#FFFFFF',
  chipBg: '#FFFFFF',
  chipText: '#1F2937',
  chipActiveBg: '#4F46E5',
  chipActiveText: '#FFFFFF',
  primaryBtnBg: '#4F46E5',
  primaryBtnText: '#FFFFFF',
  accentOrange: '#F59E0B',
  errorBg: '#FEF2F2',
  errorBorder: '#FECACA',
  errorText: '#B91C1C',
  infoBg: '#EEF2FF',
  infoText: '#4338CA',
  noticeBg: '#FFFBEB',
  noticeBorder: '#FDE68A',
  noticeText: '#92400E',
};

const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  darkMode: true,
  bg: '#071124',
  card: '#0F1B33',
  surface: '#162442',
  text: '#F8FAFC',
  subtext: '#CBD5E1',
  border: '#273A5E',
  inputBg: '#111E38',
  inputText: '#F8FAFC',
  placeholder: '#94A3B8',
  disabledText: '#64748B',
  headerBg: '#0B1528',
  tabBg: '#0B1528',
  chipBg: '#162442',
  chipText: '#E2E8F0',
  chipActiveBg: '#6366F1',
  chipActiveText: '#FFFFFF',
  primaryBtnBg: '#6366F1',
  primaryBtnText: '#FFFFFF',
  accentOrange: '#F59E0B',
  errorBg: '#450A0A',
  errorBorder: '#991B1B',
  errorText: '#FECACA',
  infoBg: '#1E1B4B',
  infoText: '#C7D2FE',
  noticeBg: '#422006',
  noticeBorder: '#92400E',
  noticeText: '#FDE68A',
};

interface ThemeContextValue {
  theme: ThemeMode;
  palette: ThemePalette;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getThemeFile() {
  return new File(Paths.document, 'bazaarnova_theme.json');
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const f = getThemeFile();
        if (f.exists) {
          const raw = await f.text();
          const parsed = JSON.parse(raw) as { theme?: ThemeMode };
          if (active && (parsed.theme === 'light' || parsed.theme === 'dark')) {
            setThemeState(parsed.theme);
          }
        }
      } catch {
        // Keep system preference
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      const f = getThemeFile();
      f.write(JSON.stringify({ theme: mode }));
    } catch {
      // Ignore write errors
    }
  };

  const palette = theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;

  return (
    <ThemeContext.Provider value={{ theme, palette, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
