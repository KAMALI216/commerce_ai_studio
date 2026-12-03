import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Image as ImageIcon, Layers } from 'lucide-react';
import { BazaarNovaWordmark } from '../components/common/BazaarNovaWordmark';
import { useTheme } from '../hooks/useTheme';
import { resolveAssetUrl } from '../services/api';

export function HomePage() {
  const { darkMode } = useTheme();
  const cardCls = darkMode
    ? 'border-slate-800 bg-slate-900 text-slate-100 hover:border-indigo-500'
    : 'border-slate-200 bg-white text-[#111827] hover:border-indigo-300';

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-4">
      <section
        className={`rounded-2xl border p-6 shadow-sm sm:p-8 ${
          darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <img
            src={resolveAssetUrl('/brand/logo.png')}
            alt="BazaarNova Icon"
            className="h-11 w-auto object-contain"
          />
          <BazaarNovaWordmark size="lg" darkMode={darkMode} />
        </div>
        <h1
          className={`mt-4 text-2xl font-bold tracking-tight sm:text-3xl ${
            darkMode ? 'text-white' : 'text-[#111827]'
          }`}
        >
          AI Product Image & Listing Studio
        </h1>
        <p className={`mt-2 max-w-2xl text-sm ${darkMode ? 'text-slate-300' : 'text-[#4B5563]'}`}>
          Create better product listings with AI-powered images and compelling descriptions.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          to="/image-enhancement"
          className={`group flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${cardCls}`}
        >
          <div>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ImageIcon className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold group-hover:text-indigo-500">
              Enhance Product Images
            </h2>
            <p className={`mt-1.5 text-xs ${darkMode ? 'text-slate-400' : 'text-[#4B5563]'}`}>
              Generate Main Image, Alternate View, and Dimension diagram from one upload.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-500">
            Open Studio <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/description-generator"
          className={`group flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${cardCls}`}
        >
          <div>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold group-hover:text-indigo-500">
              Generate Product Description
            </h2>
            <p className={`mt-1.5 text-xs ${darkMode ? 'text-slate-400' : 'text-[#4B5563]'}`}>
              Auto-extract details from a photo and generate editable SEO copy.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-500">
            Open Generator <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/product-listing"
          className={`group flex flex-col justify-between rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${cardCls}`}
        >
          <div>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold group-hover:text-indigo-500">
              Create Complete Product Listing
            </h2>
            <p className={`mt-1.5 text-xs ${darkMode ? 'text-slate-400' : 'text-[#4B5563]'}`}>
              Generate all 3 product images and complete SEO listing together.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-500">
            Create Listing <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>
    </div>
  );
}
