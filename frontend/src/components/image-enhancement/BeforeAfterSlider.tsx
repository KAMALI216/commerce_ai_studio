import { useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Download,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { resolveAssetUrl } from '../../services/api';

interface BeforeAfterSliderProps {
  originalUrl: string;
  enhancedUrl: string;
  enhancedFilename?: string;
  onRegenerate?: () => void;
  onApprove?: () => void;
  approved?: boolean;
  loading?: boolean;
}

export function BeforeAfterSlider({
  originalUrl,
  enhancedUrl,
  enhancedFilename = 'enhanced-product.jpg',
  onRegenerate,
  onApprove,
  approved = false,
  loading = false,
}: BeforeAfterSliderProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [viewMode, setViewMode] = useState<'slider' | 'split'>('slider');

  const resolvedOrig = resolveAssetUrl(originalUrl);
  const resolvedEnh = resolveAssetUrl(enhancedUrl);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewMode('slider')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'slider'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Comparison Slider
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'split'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Side by Side
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRegenerate && (
            <button
              type="button"
              disabled={loading}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
          )}
          <a
            href={resolvedEnh}
            download={enhancedFilename}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Enhanced
          </a>
          {onApprove && (
            <button
              type="button"
              onClick={onApprove}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                approved
                  ? 'bg-emerald-600 text-white'
                  : 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {approved ? 'Approved' : 'Approve'}
            </button>
          )}
        </div>
      </div>

      {viewMode === 'slider' ? (
        <div className="space-y-2">
          <div className="relative mx-auto aspect-square max-h-[460px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 select-none">
            <img
              src={resolvedEnh}
              alt="Enhanced product"
              className="h-full w-full object-contain"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <img
                src={resolvedOrig}
                alt="Original product"
                className="h-full w-full object-contain bg-slate-100"
              />
            </div>

            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-indigo-600 shadow"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -left-3 -translate-y-1/2 rounded-full border border-indigo-600 bg-white px-1.5 py-1 text-[10px] font-bold text-indigo-600 shadow">
                ↔
              </div>
            </div>

            <span className="absolute top-3 left-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white">
              Original
            </span>
            <span className="absolute top-3 right-3 rounded-md bg-indigo-600/90 px-2 py-0.5 text-[11px] font-medium text-white">
              Enhanced
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label="Before and after comparison slider"
            className="w-full accent-indigo-600"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Original
            </p>
            <img
              src={resolvedOrig}
              alt="Original product"
              className="mx-auto max-h-80 rounded-lg object-contain"
            />
          </div>
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Enhanced
            </p>
            <img
              src={resolvedEnh}
              alt="Enhanced product"
              className="mx-auto max-h-80 rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
