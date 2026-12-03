import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  ScanSearch,
  Sparkles,
} from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { BeforeAfterSlider } from '../components/image-enhancement/BeforeAfterSlider';
import { ImageDropzone } from '../components/image-enhancement/ImageDropzone';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { analyzeProductImage, enhanceProductImage } from '../services/imageService';
import type { ActivityItem, ImageEnhancementData } from '../types/studio';

interface ImageEnhancementPageProps {
  onActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
}

export function ImageEnhancementPage({ onActivity }: ImageEnhancementPageProps) {
  const metadata = useStudioMetadata();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [category, setCategory] = useState('Fashion and Clothing');
  const [customCategory, setCustomCategory] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([
    'E-commerce-ready image enhancement',
    'White background',
    'Brightness and lighting correction',
  ]);
  const [instructions, setInstructions] = useState('');

  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImageEnhancementData | null>(null);
  const [approved, setApproved] = useState(false);

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const toggleOption = (option: string) => {
    setSelectedOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const handleEnhance = async () => {
    if (!file) {
      setError('Please upload a product photograph first.');
      return;
    }
    setError(null);
    setApproved(false);
    setLoading(true);
    try {
      const data = await enhanceProductImage({
        file,
        productCategory: effectiveCategory,
        enhancementOptions: selectedOptions,
        additionalInstructions: instructions,
      });
      setResult(data);
      onActivity({
        type: 'image',
        title: data.analysis.identified_product || file.name,
        category: effectiveCategory,
        previewUrl: data.enhanced_image?.url || data.original_image.url,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image enhancement failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeOnly = async () => {
    if (!file) {
      setError('Please upload a product photograph first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    try {
      const data = await analyzeProductImage({
        file,
        productCategory: effectiveCategory,
        enhancementOptions: selectedOptions,
        additionalInstructions: instructions,
      });
      setResult({
        enhanced_applied: false,
        original_image: data.original_image,
        enhanced_image: null,
        analysis: data.analysis,
        editing_instruction: '',
        editor_notes: null,
        warning: data.analysis.identity_risk_warning,
        providers: {
          analysis: { provider: data.provider, model: data.model },
          edit: null,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Product Image Enhancement</h1>
        <p className="mt-1 text-sm text-slate-600">
          Transform raw product photos into marketplace-ready visuals while preserving shape,
          materials, colour, and branding.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <ImageDropzone
            file={file}
            previewUrl={previewUrl}
            onSelectFile={(f, url) => {
              setFile(f);
              setPreviewUrl(url);
              setResult(null);
              setError(null);
            }}
          />

          <CategorySelector
            categories={metadata.categories}
            value={category}
            customCategory={customCategory}
            onChange={setCategory}
            onCustomChange={setCustomCategory}
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Enhancement Options (combine multiple)
            </label>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {metadata.enhancement_options.map((opt) => {
                const active = selectedOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <span className="leading-tight">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
              Additional Enhancement Instructions (Optional)
            </label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Soften harsh shadows under the product, keep matte texture natural"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              disabled={loading || analyzing || !file}
              onClick={handleEnhance}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enhancing Image...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Enhance Image
                </>
              )}
            </button>

            <button
              type="button"
              disabled={loading || analyzing || !file}
              onClick={handleAnalyzeOnly}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ScanSearch className="h-4 w-4" />
              )}
              Analyze
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {!result ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-slate-400">
              <Sparkles className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">
                Enhanced image & comparison slider will appear here
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Upload a product photograph on the left, choose your enhancement options, and
                click Enhance Image.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {result.warning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{result.warning}</span>
                </div>
              )}

              {result.enhanced_applied && result.enhanced_image ? (
                <BeforeAfterSlider
                  originalUrl={result.original_image.url}
                  enhancedUrl={result.enhanced_image.url}
                  enhancedFilename={result.enhanced_image.filename}
                  onRegenerate={handleEnhance}
                  onApprove={() => setApproved((prev) => !prev)}
                  approved={approved}
                  loading={loading}
                />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <p className="text-xs font-medium text-slate-600">
                    Image analyzed (no enhancement image generated).
                  </p>
                </div>
              )}

              {/* AI Visual Identity Breakdown */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    AI Product Identity Analysis: {result.analysis.identified_product}
                  </span>
                  <span className="text-slate-500">
                    {result.providers.analysis.provider}
                    {result.providers.edit ? ` → ${result.providers.edit.provider}` : ''}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-700">Materials: </span>
                    {result.analysis.visible_materials.join(', ') || 'Not specified'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Colours: </span>
                    {result.analysis.dominant_colours.join(', ') || 'Not specified'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Branding/Labels: </span>
                    {result.analysis.branding_and_labels}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Detected Issues: </span>
                    {result.analysis.current_photo_issues.join(', ') || 'None'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
