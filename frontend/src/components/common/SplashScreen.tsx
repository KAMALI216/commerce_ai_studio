import { resolveAssetUrl } from '../../services/api';
import { BazaarNovaWordmark } from './BazaarNovaWordmark';

interface SplashScreenProps {
  darkMode?: boolean;
}

export function SplashScreen({ darkMode = false }: SplashScreenProps) {
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center transition-colors ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-[#111827]'
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <img
          src={resolveAssetUrl('/brand/logo.png')}
          alt="BazaarNova Logo"
          className="h-20 w-20 sm:h-24 sm:w-24 object-contain"
        />
        <BazaarNovaWordmark size="lg" darkMode={darkMode} />
        <p
          className={`max-w-sm text-sm ${
            darkMode ? 'text-slate-300' : 'text-[#4B5563]'
          }`}
        >
          Create better product listings with AI-powered images and compelling descriptions.
        </p>
        <div className="mt-2 h-1 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-indigo-600" />
        </div>
      </div>
    </div>
  );
}
