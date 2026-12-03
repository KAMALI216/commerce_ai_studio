import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { CopyButton } from '../common/CopyButton';
import type { EnhancedProductText } from '../../types/studio';

interface EditableListingOutputProps {
  value: EnhancedProductText;
  onChange: (updated: EnhancedProductText) => void;
  onRegenerate?: () => void;
  loading?: boolean;
  providerMeta?: { provider: string; model: string };
}

const inputCls =
  'w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function EditableListingOutput({
  value,
  onChange,
  onRegenerate,
  loading = false,
  providerMeta,
}: EditableListingOutputProps) {
  const [approved, setApproved] = useState(false);

  // Keep raw text buffers for list fields so typing newlines, spaces, or commas is never stripped mid-keystroke
  const [highlightsText, setHighlightsText] = useState(value.key_highlights.join('\n'));
  const [benefitsText, setBenefitsText] = useState(value.features_and_benefits.join('\n'));
  const [keywordsText, setKeywordsText] = useState(value.seo_keywords.join(', '));
  const [tagsText, setTagsText] = useState(value.search_tags.join(', '));

  useEffect(() => {
    setHighlightsText(value.key_highlights.join('\n'));
    setBenefitsText(value.features_and_benefits.join('\n'));
    setKeywordsText(value.seo_keywords.join(', '));
    setTagsText(value.search_tags.join(', '));
  }, [providerMeta?.model, value.language, value.seo_title]);

  const updateField = <K extends keyof EnhancedProductText>(
    key: K,
    fieldVal: EnhancedProductText[K]
  ) => {
    setApproved(false);
    onChange({ ...value, [key]: fieldVal });
  };

  const fullListingText = [
    `SEO Title: ${value.seo_title}`,
    `\nShort Description:\n${value.short_description}`,
    `\nDetailed Description:\n${value.detailed_description}`,
    `\nKey Highlights:\n${value.key_highlights.map((h) => `- ${h}`).join('\n')}`,
    `\nFeatures & Benefits:\n${value.features_and_benefits.map((f) => `- ${f}`).join('\n')}`,
    `\nMaterials & Product Details:\n${value.materials_and_details}`,
    `\nSEO Keywords: ${value.seo_keywords.join(', ')}`,
    `Search Tags: ${value.search_tags.join(', ')}`,
    `Meta Title: ${value.meta_title}`,
    `Meta Description: ${value.meta_description}`,
  ].join('\n');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            Generated Product Listing ({value.language})
          </h3>
          {providerMeta && (
            <p className="text-xs text-[#4B5563]">
              {providerMeta.provider} • {providerMeta.model}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRegenerate && (
            <button
              type="button"
              disabled={loading}
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
          )}
          <CopyButton text={fullListingText} label="Copy All" size="sm" />
          <button
            type="button"
            onClick={() => setApproved((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              approved
                ? 'bg-emerald-600 text-white'
                : 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {approved ? 'Approved' : 'Approve'}
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1F2937]">SEO Product Title</label>
            <CopyButton text={value.seo_title} />
          </div>
          <input
            type="text"
            value={value.seo_title}
            onChange={(e) => updateField('seo_title', e.target.value)}
            className={`${inputCls} font-medium`}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1F2937]">Short Description</label>
            <CopyButton text={value.short_description} />
          </div>
          <textarea
            rows={2}
            value={value.short_description}
            onChange={(e) => updateField('short_description', e.target.value)}
            className={inputCls}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1F2937]">Detailed Description</label>
            <CopyButton text={value.detailed_description} />
          </div>
          <textarea
            rows={4}
            value={value.detailed_description}
            onChange={(e) => updateField('detailed_description', e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">Key Highlights (one per line)</label>
              <CopyButton text={highlightsText} />
            </div>
            <textarea
              rows={4}
              value={highlightsText}
              onChange={(e) => {
                const raw = e.target.value;
                setHighlightsText(raw);
                updateField(
                  'key_highlights',
                  raw.split('\n').map((s) => s.trim()).filter(Boolean)
                );
              }}
              className={inputCls}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">Features & Benefits (one per line)</label>
              <CopyButton text={benefitsText} />
            </div>
            <textarea
              rows={4}
              value={benefitsText}
              onChange={(e) => {
                const raw = e.target.value;
                setBenefitsText(raw);
                updateField(
                  'features_and_benefits',
                  raw.split('\n').map((s) => s.trim()).filter(Boolean)
                );
              }}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1F2937]">
              Materials & Product Details
            </label>
            <CopyButton text={value.materials_and_details} />
          </div>
          <textarea
            rows={2}
            value={value.materials_and_details}
            onChange={(e) => updateField('materials_and_details', e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">SEO Keywords (comma-separated)</label>
              <CopyButton text={keywordsText} />
            </div>
            <input
              type="text"
              value={keywordsText}
              onChange={(e) => {
                const raw = e.target.value;
                setKeywordsText(raw);
                updateField(
                  'seo_keywords',
                  raw.split(',').map((s) => s.trim()).filter(Boolean)
                );
              }}
              className={inputCls}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">Search Tags (comma-separated)</label>
              <CopyButton text={tagsText} />
            </div>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => {
                const raw = e.target.value;
                setTagsText(raw);
                updateField(
                  'search_tags',
                  raw.split(',').map((s) => s.trim()).filter(Boolean)
                );
              }}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">Meta Title</label>
              <CopyButton text={value.meta_title} />
            </div>
            <input
              type="text"
              value={value.meta_title}
              onChange={(e) => updateField('meta_title', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1F2937]">Meta Description</label>
              <CopyButton text={value.meta_description} />
            </div>
            <input
              type="text"
              value={value.meta_description}
              onChange={(e) => updateField('meta_description', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        {value.missing_info_notes.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Missing Details (Not Invented):</p>
            <ul className="mt-1 list-disc pl-4 space-y-0.5">
              {value.missing_info_notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
