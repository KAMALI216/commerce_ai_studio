import { useState } from 'react';
import { AlertTriangle, FileText, Loader2, Sparkles } from 'lucide-react';
import { CategorySelector } from '../components/common/CategorySelector';
import { EditableListingOutput } from '../components/description-generator/EditableListingOutput';
import { useStudioMetadata } from '../hooks/useStudioMetadata';
import { generateProductDescription } from '../services/descriptionService';
import type { ActivityItem, EnhancedProductText } from '../types/studio';

interface DescriptionGeneratorPageProps {
  onActivity: (item: Omit<ActivityItem, 'id' | 'timestamp'>) => void;
}

export function DescriptionGeneratorPage({ onActivity }: DescriptionGeneratorPageProps) {
  const metadata = useStudioMetadata();

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Electronics and Gadgets');
  const [customCategory, setCustomCategory] = useState('');
  const [brandName, setBrandName] = useState('');
  const [productType, setProductType] = useState('');
  const [material, setMaterial] = useState('');
  const [colour, setColour] = useState('');
  const [dimensions, setDimensions] = useState('');
  const [weight, setWeight] = useState('');
  const [keyFeatures, setKeyFeatures] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [intendedUse, setIntendedUse] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [price, setPrice] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Professional');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<EnhancedProductText | null>(null);
  const [providerMeta, setProviderMeta] = useState<{ provider: string; model: string }>();

  const effectiveCategory =
    category === 'Other' && customCategory.trim() ? customCategory.trim() : category;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() && !keyFeatures.trim() && !additionalNotes.trim()) {
      setError('Please enter at least a Product Name, Key Features, or Additional Notes.');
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
        dimensions: dimensions || undefined,
        weight: weight || undefined,
        key_features: keyFeatures || undefined,
        specifications: specifications || undefined,
        intended_use: intendedUse || undefined,
        target_audience: targetAudience || undefined,
        price: price || undefined,
        additional_notes: additionalNotes || undefined,
        preferred_language: language,
        writing_tone: tone,
      });

      setOutput(data.editable_content);
      setProviderMeta({ provider: data.provider, model: data.model });
      onActivity({
        type: 'description',
        title: data.editable_content.seo_title || productName || 'Product Listing',
        category: effectiveCategory,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Description generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Product Description Generator</h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate accurate, SEO-optimized product titles, descriptions, highlights, and
          meta tags in English, Hindi, or Tamil—without invented claims.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Product Name *
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., Wireless Noise-Cancelling Headphones"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Output Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {metadata.languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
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
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {metadata.writing_tones.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Brand Name (Optional)
              </label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g., SoundPeak"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Product Type (Optional)
              </label>
              <input
                type="text"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                placeholder="e.g., Over-ear Bluetooth headset"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Material (Optional)
              </label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g., ABS plastic, memory foam"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Colour (Optional)
              </label>
              <input
                type="text"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                placeholder="e.g., Matte Black"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Dimensions (Optional)
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="e.g., 19 x 16 x 8 cm"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Weight / Price (Optional)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="240g"
                  className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="$79"
                  className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Key Features (Optional)
            </label>
            <textarea
              rows={2}
              value={keyFeatures}
              onChange={(e) => setKeyFeatures(e.target.value)}
              placeholder="e.g., Active noise cancellation, 30-hour battery, USB-C fast charging"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Intended Use (Optional)
              </label>
              <input
                type="text"
                value={intendedUse}
                onChange={(e) => setIntendedUse(e.target.value)}
                placeholder="e.g., Travel, work calls, music"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Target Audience (Optional)
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Remote workers, travelers"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Specifications / Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={additionalNotes || specifications}
              onChange={(e) => {
                setAdditionalNotes(e.target.value);
                setSpecifications(e.target.value);
              }}
              placeholder="Any extra specs, warranty, or seller notes..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Listing...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Product Description
              </>
            )}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {!output ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center text-slate-400">
              <FileText className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">
                Editable AI-generated listing will appear here
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Fill in your product details on the left and click Generate Product
                Description.
              </p>
            </div>
          ) : (
            <EditableListingOutput
              value={output}
              onChange={setOutput}
              providerMeta={providerMeta}
            />
          )}
        </div>
      </div>
    </div>
  );
}
