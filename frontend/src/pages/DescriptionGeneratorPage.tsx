import { useRef, useState } from 'react';
import { AlertTriangle, FileText, Loader2, Sparkles } from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { EditableListingOutput } from '../components/description-generator/EditableListingOutput';
import { ImageDropzone } from '../components/image-enhancement/ImageDropzone';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { generateProductDescription } from '../services/descriptionService';
import { analyzeProductImage } from '../services/imageService';
import type { EnhancedProductText } from '../types/studio';

const inputCls =
  'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

const selectCls =
  'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function DescriptionGeneratorPage() {
  const metadata = useStudioMetadata();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [confidenceNotes, setConfidenceNotes] = useState<string[]>([]);

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Electronics and Gadgets');
  const [customCategory, setCustomCategory] = useState('');
  const [brandName, setBrandName] = useState('');
  const [productType, setProductType] = useState('');
  const [material, setMaterial] = useState('');
  const [colour, setColour] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');

  // Ref tracks manually edited fields so async AI extraction never overwrites user edits
  const dirtyRef = useRef<Record<string, boolean>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<EnhancedProductText | null>(null);
  const [providerMeta, setProviderMeta] = useState<{ provider: string; model: string }>();

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const markDirty = (field: string) => {
    dirtyRef.current[field] = true;
  };

  const handleImageSelect = async (selectedFile: File | null, url: string | null) => {
    setFile(selectedFile);
    setPreviewUrl(url);
    setConfidenceNotes([]);
    if (!selectedFile) return;

    setExtracting(true);
    setError(null);
    try {
      const res = await analyzeProductImage({ file: selectedFile });
      const af = res.autofill;
      if (af.product_name && !dirtyRef.current.productName) setProductName(af.product_name);
      if (af.product_category && !dirtyRef.current.category) setCategory(af.product_category);
      if (af.product_type && !dirtyRef.current.productType) setProductType(af.product_type);
      if (af.colour && !dirtyRef.current.colour) setColour(af.colour);
      if (af.material && !dirtyRef.current.material) setMaterial(af.material);
      if (af.brand_name && !dirtyRef.current.brandName) setBrandName(af.brand_name);
      if (af.key_features && !dirtyRef.current.keyFeatures) setKeyFeatures(af.key_features);
      if (af.confidence_notes?.length) setConfidenceNotes(af.confidence_notes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Auto-extraction failed. You can still enter fields manually.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const runGenerate = async () => {
    if (!productName.trim() && !keyFeatures.trim() && !additionalNotes.trim()) {
      setError('Please upload a product image or enter a Product Name / Key Features.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await generateProductDescription({
        product_name: productName || undefined,
        product_category: effectiveCategory,
        brand_name: brandName || undefined,
        product_type: productType || undefined,
        material: material || undefined,
        colour: colour || undefined,
        key_features: keyFeatures || undefined,
        additional_notes: additionalNotes || undefined,
        preferred_language: language,
        writing_tone: tone,
      });

      setOutput(data.editable_content);
      setProviderMeta({ provider: data.provider, model: data.model });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Description generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#111827] sm:text-2xl">
          Description Generator
        </h1>
        <p className="mt-1 text-sm text-[#4B5563]">
          Upload a product photo to auto-extract details, edit any field, and generate SEO
          listing copy.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runGenerate();
          }}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
        >
          <ImageDropzone
            file={file}
            previewUrl={previewUrl}
            onSelectFile={handleImageSelect}
          />

          {extracting && (
            <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Analyzing image and auto-filling product details...
            </div>
          )}

          {confidenceNotes.length > 0 && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-xs text-indigo-900">
              <p className="font-semibold">AI Visual Suggestions (Editable):</p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5">
                {confidenceNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#1F2937]">
              Product Name
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => {
                markDirty('productName');
                setProductName(e.target.value);
              }}
              placeholder="Auto-filled from photo or enter manually"
              className={inputCls}
            />
          </div>

          <CategorySelector
            categories={metadata.categories}
            value={category}
            customCategory={customCategory}
            onChange={(val) => {
              markDirty('category');
              setCategory(val);
            }}
            onCustomChange={setCustomCategory}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Colour</label>
              <input
                type="text"
                value={colour}
                onChange={(e) => {
                  markDirty('colour');
                  setColour(e.target.value);
                }}
                placeholder="Visible colour"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Material</label>
              <input
                type="text"
                value={material}
                onChange={(e) => {
                  markDirty('material');
                  setMaterial(e.target.value);
                }}
                placeholder="Material (if known)"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Brand (Optional)</label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => {
                  markDirty('brandName');
                  setBrandName(e.target.value);
                }}
                placeholder="Visible brand name"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Product Type</label>
              <input
                type="text"
                value={productType}
                onChange={(e) => {
                  markDirty('productType');
                  setProductType(e.target.value);
                }}
                placeholder="e.g. Wireless Headset"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937]">
              Key Features / Visual Notes
            </label>
            <textarea
              rows={3}
              value={keyFeatures}
              onChange={(e) => {
                markDirty('keyFeatures');
                setKeyFeatures(e.target.value);
              }}
              placeholder="Visible features or seller notes..."
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={selectCls}
              >
                {metadata.languages.map((l) => (
                  <option key={l} value={l} className="text-[#1F2937]">
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2937]">Writing Style</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className={selectCls}
              >
                {metadata.writing_tones.map((t) => (
                  <option key={t} value={t} className="text-[#1F2937]">
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2937]">
              Additional Notes (Optional)
            </label>
            <input
              type="text"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Any extra context..."
              className={inputCls}
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || extracting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Description...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Description
              </>
            )}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          {!output ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
              <FileText className="mb-3 h-9 w-9 text-slate-300" />
              <p className="text-sm font-medium text-[#1F2937]">
                Editable product description will appear here
              </p>
              <p className="mt-1 text-xs text-[#4B5563]">
                Upload a photo or enter details on the left and click Generate Description.
              </p>
            </div>
          ) : (
            <EditableListingOutput
              value={output}
              onChange={setOutput}
              onRegenerate={runGenerate}
              loading={loading}
              providerMeta={providerMeta}
            />
          )}
        </div>
      </div>
    </div>
  );
}
