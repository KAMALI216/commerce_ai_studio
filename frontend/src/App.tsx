import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { useActivityHistory } from './hooks/useActivityHistory';
import { DescriptionGeneratorPage } from './pages/DescriptionGeneratorPage';
import { HomePage } from './pages/HomePage';
import { ImageEnhancementPage } from './pages/ImageEnhancementPage';
import { ProductListingPage } from './pages/ProductListingPage';

export function App() {
  const [darkMode, setDarkMode] = useState(false);
  const { items, addActivity, clearActivity } = useActivityHistory();

  return (
    <BrowserRouter>
      <div
        className={`min-h-screen transition-colors ${
          darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <Navbar darkMode={darkMode} onToggleDark={() => setDarkMode((d) => !d)} />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  recentActivity={items}
                  onClearActivity={clearActivity}
                />
              }
            />
            <Route
              path="/image-enhancement"
              element={<ImageEnhancementPage onActivity={addActivity} />}
            />
            <Route
              path="/description-generator"
              element={<DescriptionGeneratorPage onActivity={addActivity} />}
            />
            <Route
              path="/product-listing"
              element={<ProductListingPage onActivity={addActivity} />}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
