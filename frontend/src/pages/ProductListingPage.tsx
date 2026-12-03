import { useRef, useState } from 'react';
import { AlertTriangle, Loader2, Sparkles } from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { EditableListingOutput } from '../components/description-generator/EditableListingOutput';
import { ImageDropzone } from '../components/image-enhancement/ImageDropzone';
import { ThreeImageGallery } from '../components/image-enhancement/ThreeImageGallery';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { generateCombinedListing } from '../services/descriptionService';
import { analyzeProductImage, enhanceProductImage } from '../services/imageService';
import type { EnhancedProductText, ImageEnhancementData } from '../types/studio';

const inputCls =
  'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

const selectCls =
  'mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function ProductListingPage() {
  const metadata = useStudioMetadata();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Home and Kitchen');
  const [customCategory, setCustomCategory] = useState('');
  const [colour, setColour] = useState('');
  const [material, setMaterial] = useState('');
  const [brandName, setBrandName] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [height, setHeight] = useState('');
  const [width, setWidth] = useState('');
  const [depth, setDepth] = useState('');
  const [weight, setWeight] = useState('');
  const [instructions, setInstructions] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');

  const dirtyRef = useRef<Record<string, boolean>>({});
  const [dimEstimateMeta, setDimEstimateMeta] = useState<{
    isEstimated: boolean;
    confidence?: string;
    note?: string;
  }>({ isEstimated: false });
  const [useEstimatedDimensions, setUseEstimatedDimensions] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imageResult, setImageResult] = useState<ImageEnhancementData | null>(null);
  const [textOutput, setTextOutput] = useState<EnhancedProductText | null>(null);
  const [textMeta, setTextMeta] = useState<{ provider: string; model: string }>();

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const markDirty = (field: string) => {
    dirtyRef.current[field] = true;
  };

  const handleImageSelect = async (selectedFile: File | null, url: string | null) => {
    setFile(selectedFile);
    setPreviewUrl(url);
    setImageResult(null);
    setTextOutput(null);
    setError(null);
    if (!selectedFile) return;

    setExtracting(true);
    try {
      const res = await analyzeProductImage({ file: selectedFile });
      const af = res.autofill;
      if (af.product_name && !dirtyRef.current.productName) setProductName(af.product_name);
      if (af.product_category && !dirtyRef.current.category) setCategory(af.product_category);
      if (af.colour && !dirtyRef.current.colour) setColour(af.colour);
      if (af.material && !dirtyRef.current.material) setMaterial(af.material);
      if (af.brand_name && !dirtyRef.current.brandName) setBrandName(af.brand_name);
      if (af.key_features && !dirtyRef.current.keyFeatures) setKeyFeatures(af.key_features);

      const hasEst = Boolean(af.estimated_height || af.estimated_width || af.estimated_depth);
      if (hasEst) {
        if (!dirtyRef.current.height && af.estimated_height) setHeight(af.estimated_height);
        if (!dirtyRef.current.width && af.estimated_width) setWidth(af.estimated_width);
        if (!dirtyRef.current.depth && af.estimated_depth) setDepth(af.estimated_depth);
        setDimEstimateMeta({
          isEstimated: true,
          confidence: af.dimension_confidence,
          note: af.dimension_estimation_note || 'AI-estimated dimensions. Please verify before publishing.',
        });
      }
    } catch {
      // Allow manual entry if analysis fails
    } finally {
      setExtracting(false);
    }
  };

  const handleGenerateAll = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!file) {
      setError('Please upload a product photograph.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const userEditedDims = Boolean(
        dirtyRef.current.height || dirtyRef.current.width || dirtyRef.current.depth
      );
      const sendHeight = userEditedDims || useEstimatedDimensions ? height : '';
      const sendWidth = userEditedDims || useEstimatedDimensions ? width : '';
      const sendDepth = userEditedDims || useEstimatedDimensions ? depth : '';

      const data = await generateCombinedListing({
        file,
        productName: productName.trim() || undefined,
        productCategory: effectiveCategory,
        enhancementOptions: [
          'E-commerce-ready image enhancement',
          'White background',
          'Brightness and lighting correction',
        ],
        additionalInstructions: instructions,
        brandName,
        material,
        colour,
        height: sendHeight,
        width: sendWidth,
        depth: sendDepth,
        weight,
        keyFeatures,
        preferredLanguage: language,
        writingTone: tone,
      });

      setImageResult(data.image_result);
      setTextOutput(data.text_result.editable_content);
      setTextMeta({
        provider: data.text_result.provider,
        model: data.text_result.model,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Listing generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateImageRole = async (role: 'main' | 'alternate' | 'dimensions') => {
    if (!file || !imageResult) return;
    setLoadingRole(role);
    try {
      const userEditedDims = Boolean(
        dirtyRef.current.height || dirtyRef.current.width || dirtyRef.current.depth
      );
      const updated = await enhanceProductImage({
        file,
        productCategory: effectiveCategory,
        enhancementOptions: [
          'E-commerce-ready image enhancement',
          'White background',
          'Brightness and lighting correction',
        ],
        additionalInstructions: instructions,
        height: userEditedDims || useEstimatedDimensions ? height : '',
        width: userEditedDims || useEstimatedDimensions ? width : '',
        depth: userEditedDims || useEstimatedDimensions ? depth : '',
        weight,
        useEstimatedDimensions: useEstimatedDimensions && !userEditedDims,
        roles: [role],
      });
      setImageResult({
        ...imageResult,
        variants: {
          ...imageResult.variants,
          [role]: updated.variants[role],
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#111827] sm:text-2xl">Product Listing</h1>
        <p className="mt-1 text-sm text-[#4B5563]">
          Upload a photo to auto-fill details, edit any field, generate 3 product images, and
          build your complete listing.
        </p>
      </div>

      <form
        onSubmit={handleGenerateAll}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ImageDropzone
              file={file}
              previewUrl={previewUrl}
              onSelectFile={handleImageSelect}
            />
            {extracting && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Extracting product attributes & dimension estimates...
              </p>
            )}
          </div>

          <div className="space-y-3 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  placeholder="Auto-extracted or enter title"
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
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                  placeholder="Visible material"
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
                  placeholder="Brand name"
                  className={inputCls}
                />
              </div>
            </div>

            {dimEstimateMeta.isEstimated &&
              !(dirtyRef.current.height || dirtyRef.current.width || dirtyRef.current.depth) && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>AI-estimated dimensions</span>
                    {dimEstimateMeta.confidence && (
                      <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px]">
                        Confidence: {dimEstimateMeta.confidence}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px]">{dimEstimateMeta.note}</p>
                  <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useEstimatedDimensions}
                      onChange={(e) => setUseEstimatedDimensions(e.target.checked)}
                      className="rounded border-[#CBD5E1] text-indigo-600"
                    />
                    Approve & use AI-estimated dimensions in Dimension Image
                  </label>
                </div>
              )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Height {dimEstimateMeta.isEstimated && !dirtyRef.current.height ? '(AI est.)' : ''}
                </label>
                <input
                  type="text"
                  value={height}
                  onChange={(e) => {
                    markDirty('height');
                    setHeight(e.target.value);
                  }}
                  placeholder="e.g. 25 cm"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Width {dimEstimateMeta.isEstimated && !dirtyRef.current.width ? '(AI est.)' : ''}
                </label>
                <input
                  type="text"
                  value={width}
                  onChange={(e) => {
                    markDirty('width');
                    setWidth(e.target.value);
                  }}
                  placeholder="e.g. 30 cm"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Depth {dimEstimateMeta.isEstimated && !dirtyRef.current.depth ? '(AI est.)' : ''}
                </label>
                <input
                  type="text"
                  value={depth}
                  onChange={(e) => {
                    markDirty('depth');
                    setDepth(e.target.value);
                  }}
                  placeholder="Optional"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">Weight</label>
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Optional"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Key Features / Visual Notes
                </label>
                <textarea
                  rows={2}
                  value={keyFeatures}
                  onChange={(e) => {
                    markDirty('keyFeatures');
                    setKeyFeatures(e.target.value);
                  }}
                  placeholder="Auto-filled or edit features..."
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Image Enhancement Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Optional image enhancement notes..."
                  className={inputCls}
                />
              </div>
            </div>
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
          disabled={loading || extracting || !file}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating 3 Images & Product Listing...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate 3 Images & Product Listing
            </>
          )}
        </button>
      </form>

      {imageResult && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <ThreeImageGallery
            originalUrl={imageResult.original_image.url}
            variants={imageResult.variants}
            onRegenerateRole={handleRegenerateImageRole}
            loadingRole={loadingRole}
          />
        </section>
      )}

      {textOutput && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <EditableListingOutput
            value={textOutput}
            onChange={setTextOutput}
            onRegenerate={() => handleGenerateAll()}
            loading={loading}
            providerMeta={textMeta}
          />
        </section>
      )}
    </div>
  );
}
