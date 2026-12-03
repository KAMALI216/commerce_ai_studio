import { useState } from 'react';
import { AlertTriangle, Check, Loader2, Sparkles } from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { EditableListingOutput } from '../components/description-generator/EditableListingOutput';
import { BeforeAfterSlider } from '../components/image-enhancement/BeforeAfterSlider';
import { ImageDropzone } from '../components/image-enhancement/ImageDropzone';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { generateCombinedListing } from '../services/descriptionService';
import type {
  ActivityItem,
  EnhancedProductText,
  ImageEnhancementData,
} from '../types/studio';

interface ProductListingPageProps {
  onActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
}

export function ProductListingPage({ onActivity }: ProductListingPageProps) {
  const metadata = useStudioMetadata();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Home and Kitchen');
  const [customCategory, setCustomCategory] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<string[]>([
    'E-commerce-ready image enhancement',
    'White background',
    'Brightness and lighting correction',
  ]);
  const [instructions, setInstructions] = useState('');
  const [brandName, setBrandName] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [intendedUse, setIntendedUse] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageResult, setImageResult] = useState<ImageEnhancementData | null>(null);
  const [textOutput, setTextOutput] = useState<EnhancedProductText | null>(null);
  const [textMeta, setTextMeta] = useState<{ provider: string; model: string }>();
  const [approved, setApproved] = useState(false);

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const toggleOption = (option: string) => {
    setSelectedOptions((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  const handleGenerateAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please upload a product photograph.');
      return;
    }
    if (!productName.trim()) {
      setError('Please enter a Product Name.');
      return;
    }

    setError(null);
    setApproved(false);
    setLoading(true);
    try {
      const data = await generateCombinedListing({
        file,
        productName: productName.trim(),
        productCategory: effectiveCategory,
        enhancementOptions: selectedOptions,
        additionalInstructions: instructions,
        brandName,
        keyFeatures,
        intendedUse,
        additionalNotes,
        preferredLanguage: language,
        writingTone: tone,
      });

      setImageResult(data.image_result);
      setTextOutput(data.text_result.editable_content);
      setTextMeta({
        provider: data.text_result.provider,
        model: data.text_result.model,
      });

      onActivity({
        type: 'listing',
        title: data.text_result.editable_content.seo_title || productName,
        category: effectiveCategory,
        previewUrl:
          data.image_result.enhanced_image?.url ||
          data.image_result.original_image.url,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Combined listing generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Combined Product Listing Workflow
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload a product photo and enter basic details. One click enhances the image
          and generates an editable SEO title & description grounded in your photo.
        </p>
      </div>

      {/* Step 1: Input Form */}
      <form
        onSubmit={handleGenerateAll}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ImageDropzone
            file={file}
            previewUrl={previewUrl}
            onSelectFile={(f, url) => {
              setFile(f);
              setPreviewUrl(url);
              setError(null);
            }}
          />

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Product Name *
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Stainless Steel Espresso Maker"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <CategorySelector
              categories={metadata.categories}
              value={category}
              customCategory={customCategory}
              onChange={setCategory}
              onCustomChange={setCustomCategory}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Brand (Optional)
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Brand name"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {metadata.languages.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Writing Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {metadata.writing_tones.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Enhancement Options */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <label className="block text-sm font-medium text-slate-700">
            Image Enhancement Options
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Image Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Clean white background with soft shadow"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Key Features (Optional)
            </label>
            <textarea
              rows={2}
              value={keyFeatures}
              onChange={(e) => setKeyFeatures(e.target.value)}
              placeholder="Main product features..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Intended Use & Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={additionalNotes || intendedUse}
              onChange={(e) => {
                setAdditionalNotes(e.target.value);
                setIntendedUse(e.target.value);
              }}
              placeholder="Usage, dimensions, or extra notes..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Enhancing Image & Generating SEO Listing...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Enhance Image & Generate Product Listing
            </>
          )}
        </button>
      </form>

      {/* Step 2: Enhanced Image Result */}
      {imageResult && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Enhanced Product Image
          </h2>
          {imageResult.warning && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{imageResult.warning}</span>
            </div>
          )}
          {imageResult.enhanced_applied && imageResult.enhanced_image && (
            <BeforeAfterSlider
              originalUrl={imageResult.original_image.url}
              enhancedUrl={imageResult.enhanced_image.url}
              enhancedFilename={imageResult.enhanced_image.filename}
              onApprove={() => setApproved((p) => !p)}
              approved={approved}
              loading={loading}
            />
          )}
        </section>
      )}

      {/* Step 3: Generated Description Below Image Enhancement */}
      {textOutput && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <EditableListingOutput
            value={textOutput}
            onChange={setTextOutput}
            providerMeta={textMeta}
          />
        </section>
      )}
    </div>
  );
}
