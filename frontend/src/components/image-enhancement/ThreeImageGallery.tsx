import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Maximize2,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { resolveAssetUrl } from '../../services/api';
import type { GeneratedVariant } from '../../types/studio';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface ThreeImageGalleryProps {
  originalUrl: string;
  variants: {
    main?: GeneratedVariant;
    alternate?: GeneratedVariant;
    dimensions?: GeneratedVariant;
  };
  onRegenerateRole?: (role: 'main' | 'alternate' | 'dimensions') => void;
  onRegenerateAll?: () => void;
  loadingRole?: string | null;
}

export function ThreeImageGallery({
  originalUrl,
  variants,
  onRegenerateRole,
  onRegenerateAll,
  loadingRole,
}: ThreeImageGalleryProps) {
  const [approvedMap, setApprovedMap] = useState<Record<string, boolean>>({});
  const [showCompare, setShowCompare] = useState(false);
  const [modalImage, setModalImage] = useState<{ label: string; url: string } | null>(null);

  const orderedList: Array<{ key: 'main' | 'alternate' | 'dimensions'; title: string }> = [
    { key: 'main', title: 'Main Image' },
    { key: 'alternate', title: 'Alternate View' },
    { key: 'dimensions', title: 'Dimensions' },
  ];

  const successfulVariants = orderedList
    .map((item) => variants[item.key])
    .filter((v): v is GeneratedVariant => Boolean(v && v.success && v.url));

  const handleDownloadAll = () => {
    successfulVariants.forEach((v, idx) => {
      if (!v.url) return;
      window.setTimeout(() => {
        const a = document.createElement('a');
        a.href = resolveAssetUrl(v.url!);
        a.download = v.filename || `${v.role}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 250);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          Generated Product Images (3)
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {variants.main?.success && variants.main.url && (
            <button
              type="button"
              onClick={() => setShowCompare((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                showCompare
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showCompare ? 'Hide Before/After' : 'Before / After'}
            </button>
          )}
          {onRegenerateAll && (
            <button
              type="button"
              disabled={Boolean(loadingRole)}
              onClick={onRegenerateAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingRole === 'all' ? 'animate-spin' : ''}`} />
              Regenerate All
            </button>
          )}
          {successfulVariants.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download All ({successfulVariants.length})
            </button>
          )}
        </div>
      </div>

      {showCompare && variants.main?.success && variants.main.url && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <BeforeAfterSlider
            originalUrl={originalUrl}
            enhancedUrl={variants.main.url}
            enhancedFilename={variants.main.filename || 'main-image.png'}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {orderedList.map(({ key, title }) => {
          const variant = variants[key];
          const isApproved = Boolean(approvedMap[key]);
          const isSpinning = loadingRole === key || loadingRole === 'all';

          return (
            <div
              key={key}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">{title}</span>
                  {variant?.is_ai_visualization && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                      AI Visualization
                    </span>
                  )}
                  {key === 'dimensions' && variant?.dimensions_verified === false && (
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                      Placeholder
                    </span>
                  )}
                </div>

                {variant?.success && variant.url ? (
                  <div className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <img
                      src={resolveAssetUrl(variant.url)}
                      alt={title}
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setModalImage({ label: title, url: variant.url! })}
                      className="absolute right-2 top-2 rounded-md bg-slate-900/70 p-1.5 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label={`View ${title} full size`}
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center">
                    <AlertCircle className="mb-1.5 h-5 w-5 text-amber-500" />
                    <p className="text-xs font-medium text-slate-700">
                      {variant?.error ? 'Generation failed' : 'Not generated'}
                    </p>
                    {variant?.error && (
                      <p className="mt-1 line-clamp-3 text-[11px] text-slate-500">
                        {variant.error}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5">
                {onRegenerateRole && (
                  <button
                    type="button"
                    disabled={Boolean(loadingRole)}
                    onClick={() => onRegenerateRole(key)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3 w-3 ${isSpinning ? 'animate-spin' : ''}`} />
                    Regenerate
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  {variant?.success && variant.url && (
                    <a
                      href={resolveAssetUrl(variant.url)}
                      download={variant.filename || `${key}.png`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Download className="h-3 w-3" />
                      Save
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={!variant?.success}
                    onClick={() =>
                      setApprovedMap((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition disabled:opacity-40 ${
                      isApproved
                        ? 'bg-emerald-600 text-white'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {isApproved ? 'Approved' : 'Approve'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full-size Modal */}
      {modalImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => setModalImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">{modalImage.label}</span>
              <button
                type="button"
                onClick={() => setModalImage(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={resolveAssetUrl(modalImage.url)}
              alt={modalImage.label}
              className="max-h-[78vh] w-auto rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
