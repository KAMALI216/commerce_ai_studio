import { Link } from 'react-router-dom';
import { Check, ChevronRight, Info, Moon, ShieldCheck, Sun } from 'lucide-react';
import { BazaarNovaWordmark } from '../components/common/BazaarNovaWordmark';
import { useTheme } from '../hooks/useTheme';
import { resolveAssetUrl } from '../services/api';

export function SettingsPage() {
  const { theme, darkMode, setTheme } = useTheme();

  const cardCls = darkMode
    ? 'border-slate-800 bg-slate-900 text-slate-100'
    : 'border-slate-200 bg-white text-[#111827]';

  const mutedCls = darkMode ? 'text-slate-400' : 'text-[#4B5563]';

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2">
      <div>
        <h1 className={`text-xl font-bold sm:text-2xl ${darkMode ? 'text-white' : 'text-[#111827]'}`}>
          Settings
        </h1>
        <p className={`mt-1 text-sm ${mutedCls}`}>
          Manage appearance, application details, and terms of use.
        </p>
      </div>

      {/* A. Appearance */}
      <section className={`rounded-2xl border p-5 shadow-sm space-y-4 ${cardCls}`}>
        <h2 className="text-base font-semibold">Appearance</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              theme === 'light'
                ? 'border-indigo-600 bg-indigo-50 text-[#111827] ring-2 ring-indigo-500/20'
                : darkMode
                  ? 'border-slate-700 bg-slate-800/60 text-slate-200 hover:border-slate-600'
                  : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Sun className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-sm font-semibold">Light Mode</p>
                <p className="text-xs text-[#6B7280]">Bright, clean studio interface</p>
              </div>
            </div>
            {theme === 'light' && <Check className="h-5 w-5 text-indigo-600" />}
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-between rounded-xl border p-4 text-left transition ${
              theme === 'dark'
                ? 'border-indigo-500 bg-indigo-950/60 text-white ring-2 ring-indigo-500/30'
                : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <Moon className="h-5 w-5 text-indigo-400" />
              <div>
                <p className="text-sm font-semibold">Dark Mode</p>
                <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-[#6B7280]'}`}>
                  Low-glare dark workspace
                </p>
              </div>
            </div>
            {theme === 'dark' && <Check className="h-5 w-5 text-indigo-400" />}
          </button>
        </div>
      </section>

      {/* B. About */}
      <section className={`rounded-2xl border p-5 shadow-sm space-y-3 ${cardCls}`}>
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-indigo-500" />
          <h2 className="text-base font-semibold">About</h2>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <img
            src={resolveAssetUrl('/brand/logo.png')}
            alt="BazaarNova Icon"
            className="h-10 w-auto object-contain"
          />
          <BazaarNovaWordmark size="md" darkMode={darkMode} />
        </div>

        <p className={`text-sm ${mutedCls}`}>
          Create better product listings with AI-powered images and compelling descriptions.
        </p>

        <div className={`space-y-1 text-xs ${mutedCls}`}>
          <p>
            <span className="font-semibold">Purpose:</span> Helps online sellers and businesses
            enhance product photography, visualize alternate angles and dimensions, and
            generate accurate, editable e-commerce listings.
          </p>
          <p>
            <span className="font-semibold">Version:</span> 1.0.0
          </p>
        </div>
      </section>

      {/* C. Terms and Conditions */}
      <section className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
        <Link
          to="/terms"
          className="flex items-center justify-between gap-3 group"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-indigo-500" />
            <div>
              <h2 className="text-base font-semibold group-hover:text-indigo-500">
                Terms and Conditions
              </h2>
              <p className={`text-xs ${mutedCls}`}>
                Review guidelines on image uploads, AI-generated content, and verification.
              </p>
            </div>
          </div>
          <ChevronRight className={`h-5 w-5 ${mutedCls}`} />
        </Link>
      </section>
    </div>
  );
}
