import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { fetchHealth, resolveAssetUrl } from '../services/api';
import type { ActivityItem } from '../types/studio';

interface HomePageProps {
  recentActivity: ActivityItem[];
  onClearActivity: () => void;
}

export function HomePage({ recentActivity, onClearActivity }: HomePageProps) {
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(() => setBackendOk(true))
      .catch(() => setBackendOk(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-indigo-50/40 to-slate-50 p-6 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              General E-commerce AI Platform
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Turn raw product photos & notes into marketplace-ready listings.
            </h1>
            <p className="text-sm text-slate-600 sm:text-base">
              Built for online sellers, D2C brands, and marketplace vendors. Enhance
              product photography while preserving brand labels and true product details,
              and generate SEO-ready descriptions in English, Hindi, and Tamil.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  backendOk === true
                    ? 'bg-emerald-500'
                    : backendOk === false
                      ? 'bg-red-500'
                      : 'bg-amber-400'
                }`}
              />
              API Status:{' '}
              {backendOk === true
                ? 'Connected'
                : backendOk === false
                  ? 'Offline'
                  : 'Checking...'}
            </div>
            <p className="mt-1 text-slate-500">FastAPI + LangChain + Vision AI</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/product-listing"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            Start Full Listing Workflow
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/image-enhancement"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Enhance Product Image
          </Link>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Link
          to="/image-enhancement"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <ImageIcon className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-600">
            AI Image Enhancement
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Remove cluttered backgrounds, fix lighting and colour balance, and preview
            changes with an interactive before-and-after slider.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
            Open Image Studio <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/description-generator"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <FileText className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-600">
            Product Description AI
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Generate SEO titles, bullet highlights, specifications, meta tags, and search
            keywords across 8 writing tones with zero invented claims.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
            Open Description Generator <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>

        <Link
          to="/product-listing"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Layers className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-600">
            Combined Listing Builder
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Upload a photo, enhance it, generate matching SEO copy grounded in your
            details and visual analysis, and export everything together.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
            Launch Combined Workflow <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Guardrails + Recent Activity */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Product Accuracy & Identity Guardrails
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li>• Preserves original product shape, material, colour, and printed labels.</li>
            <li>• Never fabricates specifications, dimensions, certifications, or warranties.</li>
            <li>• Keeps original uploaded images untouched and unoverwritten.</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Clock className="h-4 w-4 text-slate-500" />
              Recent Studio Activity
            </div>
            {recentActivity.length > 0 && (
              <button
                type="button"
                onClick={onClearActivity}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {recentActivity.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No recent activity yet. Enhance an image or generate a product description to
              see your history here.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                >
                  {item.previewUrl ? (
                    <img
                      src={resolveAssetUrl(item.previewUrl)}
                      alt={item.title}
                      className="h-10 w-10 rounded-lg object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                      <FileText className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.category} • {new Date(item.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
