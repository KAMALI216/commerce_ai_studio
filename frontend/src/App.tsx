import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SplashScreen } from './components/common/SplashScreen';
import { Navbar } from './components/layout/Navbar';
import { ThemeProvider, useTheme } from './hooks/useTheme';
import { DescriptionGeneratorPage } from './pages/DescriptionGeneratorPage';
import { HomePage } from './pages/HomePage';
import { ImageEnhancementPage } from './pages/ImageEnhancementPage';
import { ProductListingPage } from './pages/ProductListingPage';
import { SettingsPage } from './pages/SettingsPage';
import { TermsPage } from './pages/TermsPage';

function AppShell() {
  const { darkMode, toggleTheme } = useTheme();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, []);

  if (showSplash) {
    return <SplashScreen darkMode={darkMode} />;
  }

  return (
    <BrowserRouter>
      <div
        className={`min-h-screen transition-colors ${
          darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-[#111827]'
        }`}
      >
        <Navbar darkMode={darkMode} onToggleDark={toggleTheme} />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/image-enhancement" element={<ImageEnhancementPage />} />
            <Route path="/description-generator" element={<DescriptionGeneratorPage />} />
            <Route path="/product-listing" element={<ProductListingPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/terms" element={<TermsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}

export default App;
