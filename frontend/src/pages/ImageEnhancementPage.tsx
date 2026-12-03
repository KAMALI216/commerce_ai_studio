import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { EnhancementOptionsDropdown } from '../components/image-enhancement/EnhancementOptionsDropdown';
import { ImageDropzone } from '../components/image-enhancement/ImageDropzone';
import { ThreeImageGallery } from '../components/image-enhancement/ThreeImageGallery';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { useTheme } from '../hooks/useTheme';
import { resolveAssetUrl } from '../services/api';
import { analyzeProductImage, enhanceProductImage } from '../services/imageService';
import type { ImageEnhancementData } from '../types/studio';

const inputCls =
  'w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function ImageEnhancementPage() {
  const metadata = useStudioMetadata();
  const { darkMode } = useTheme();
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
  const [height, setHeight] = useState('');
  const [width, setWidth] = useState('');
  const [depth, setDepth] = useState('');
  const [weight, setWeight] = useState('');
  const [dirtyFields, setDirtyFields] = useState<Record<string, boolean>>({});
  const [estimatedDims, setEstimatedDims] = useState<{
    confidence?: string;
    note?: string;
    isEstimated: boolean;
  }>({ isEstimated: false });
  const [useEstimatedDimensions, setUseEstimatedDimensions] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [extracting, setExtracting] = useState(false);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImageEnhancementData | null>(null);

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const handleSelectFile = async (selectedFile: File | null, url: string | null) => {
    setFile(selectedFile);
    setPreviewUrl(url);
    setResult(null);
    setError(null);
    if (!selectedFile) return;

    setExtracting(true);
    try {
      const res = await analyzeProductImage({ file: selectedFile });
      const af = res.autofill;
      if (af.product_category && !dirtyFields.category) {
        setCategory(af.product_category);
      }
      const hasEstimates = Boolean(af.estimated_height || af.estimated_width || af.estimated_depth);
      if (hasEstimates) {
        if (!dirtyFields.height && af.estimated_height) setHeight(af.estimated_height);
        if (!dirtyFields.width && af.estimated_width) setWidth(af.estimated_width);
        if (!dirtyFields.depth && af.estimated_depth) setDepth(af.estimated_depth);
        setEstimatedDims({
          confidence: af.dimension_confidence,
          note: af.dimension_estimation_note || 'AI-estimated dimensions. Please verify before publishing.',
          isEstimated: true,
        });
        setShowAdvanced(true);
      }
    } catch {
      // Allow manual entry even if pre-analysis fails
    } finally {
      setExtracting(false);
    }
  };

  const runEnhance = async (roles?: Array<'main' | 'alternate' | 'dimensions'>) => {
    if (!file) {
      setError('Please upload a product photograph first.');
      return;
    }
    setError(null);
    setLoadingRole(roles && roles.length === 1 ? roles[0] : 'all');
    try {
      const userEditedDims = Boolean(dirtyFields.height || dirtyFields.width || dirtyFields.depth);
      const sendHeight = userEditedDims || useEstimatedDimensions ? height : '';
      const sendWidth = userEditedDims || useEstimatedDimensions ? width : '';
      const sendDepth = userEditedDims || useEstimatedDimensions ? depth : '';

      const data = await enhanceProductImage({
        file,
        productCategory: effectiveCategory,
        enhancementOptions: selectedOptions,
        additionalInstructions: instructions,
        height: sendHeight,
        width: sendWidth,
        depth: sendDepth,
        weight,
        useEstimatedDimensions: useEstimatedDimensions && !userEditedDims,
        roles,
      });

      if (roles && roles.length === 1 && result) {
        const key = roles[0];
        setResult({
          ...result,
          variants: {
            ...result.variants,
            [key]: data.variants[key],
          },
        });
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image enhancement failed.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className={`text-xl font-bold sm:text-2xl ${darkMode ? 'text-white' : 'text-[#111827]'}`}>
          Image Studio
        </h1>
        <p className={`mt-1 text-sm ${darkMode ? 'text-slate-300' : 'text-[#4B5563]'}`}>
          Upload one product photo to generate Main Image, Alternate View, and Dimensions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4 text-[#111827]">
          <ImageDropzone
            file={file}
            previewUrl={previewUrl}
            onSelectFile={handleSelectFile}
          />

          {extracting && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Analyzing product category & estimating dimensions...
            </div>
          )}

          <CategorySelector
            categories={metadata.categories}
            value={category}
            customCategory={customCategory}
            onChange={(val) => {
              setDirtyFields((d) => ({ ...d, category: true }));
              setCategory(val);
            }}
            onCustomChange={setCustomCategory}
          />

          <EnhancementOptionsDropdown
            options={metadata.enhancement_options}
            selected={selectedOptions}
            onChange={setSelectedOptions}
          />

          <div>
            <label className="mb-1 block text-sm font-medium text-[#1F2937]">
              Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Soft shadow on pure white background"
              className={inputCls}
            />
          </div>

          <div className="rounded-xl border border-[#CBD5E1] bg-slate-50">
            <button
              type="button"
              onClick={() => setShowAdvanced((s) => !s)}
              className="flex w-full items-center justify-between px-3 py-2.5 text-xs font-semibold text-[#1F2937]"
            >
              <span>Verified Dimensions (Optional)</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="space-y-3 border-t border-slate-200 p-3">
                {estimatedDims.isEstimated && !(dirtyFields.height || dirtyFields.width || dirtyFields.depth) && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 space-y-1.5">
                    <div className="flex items-center justify-between font-semibold">
                      <span>AI-estimated dimensions</span>
                      {estimatedDims.confidence && (
                        <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px]">
                          Confidence: {estimatedDims.confidence}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px]">{estimatedDims.note}</p>
                    <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useEstimatedDimensions}
                        onChange={(e) => setUseEstimatedDimensions(e.target.checked)}
                        className="rounded border-[#CBD5E1] text-indigo-600 focus:ring-indigo-500"
                      />
                      Approve & use AI-estimated dimensions in Dimension Image
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1F2937]">
                      Height {estimatedDims.isEstimated && !dirtyFields.height ? '(AI-estimated)' : ''}
                    </label>
                    <input
                      type="text"
                      value={height}
                      onChange={(e) => {
                        setDirtyFields((d) => ({ ...d, height: true }));
                        setHeight(e.target.value);
                      }}
                      placeholder="e.g. 20 cm"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1F2937]">
                      Width {estimatedDims.isEstimated && !dirtyFields.width ? '(AI-estimated)' : ''}
                    </label>
                    <input
                      type="text"
                      value={width}
                      onChange={(e) => {
                        setDirtyFields((d) => ({ ...d, width: true }));
                        setWidth(e.target.value);
                      }}
                      placeholder="e.g. 15 cm"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1F2937]">
                      Depth {estimatedDims.isEstimated && !dirtyFields.depth ? '(AI-estimated)' : ''}
                    </label>
                    <input
                      type="text"
                      value={depth}
                      onChange={(e) => {
                        setDirtyFields((d) => ({ ...d, depth: true }));
                        setDepth(e.target.value);
                      }}
                      placeholder="Optional"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#1F2937]">
                      Weight
                    </label>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="Optional"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={Boolean(loadingRole) || !file}
            onClick={() => runEnhance()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loadingRole === 'all' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating 3 Product Images...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Enhance Image (Generate 3)
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          {loadingRole === 'all' && !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-center">
              <img
                src={resolveAssetUrl('/brand/logo.png')}
                alt="Loading"
                className="h-12 w-auto animate-pulse object-contain"
              />
              <p className="text-sm font-medium text-[#1F2937]">
                Generating Main Image, Alternate View & Dimensions...
              </p>
            </div>
          ) : !result ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
              <Sparkles className="mb-3 h-9 w-9 text-slate-300" />
              <p className="text-sm font-medium text-[#1F2937]">
                Your 3 enhanced product images will appear here
              </p>
              <p className="mt-1 text-xs text-[#4B5563]">
                Upload a product photo and click Enhance Image (Generate 3).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {result.warning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{result.warning}</span>
                </div>
              )}

              <ThreeImageGallery
                originalUrl={result.original_image.url}
                variants={result.variants}
                onRegenerateRole={(role) => runEnhance([role])}
                onRegenerateAll={() => runEnhance()}
                loadingRole={loadingRole}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
