import { CopyButton } from '../common/CopyButton';
import type { EnhancedProductText } from '../../types/studio';
import { Download } from 'lucide-react';

interface EditableListingOutputProps {
  value: EnhancedProductText;
  onChange: (updated: EnhancedProductText) => void;
  providerMeta?: { provider: string; model: string };
}

export function EditableListingOutput({
  value,
  onChange,
  providerMeta,
}: EditableListingOutputProps) {
  const updateField = <K extends keyof EnhancedProductText>(
    key: K,
    fieldVal: EnhancedProductText[K]
  ) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const fullListingText = [
    `SEO Title: ${value.seo_title}`,
    `\nShort Description:\n${value.short_description}`,
    `\nDetailed Description:\n${value.detailed_description}`,
    `\nKey Highlights:\n${value.key_highlights.map((h) => `- ${h}`).join('\n')}`,
    `\nFeatures & Benefits:\n${value.features_and_benefits.map((f) => `- ${f}`).join('\n')}`,
    `\nSpecifications Summary:\n${value.specifications_summary}`,
    `\nUsage Suggestions:\n${value.usage_suggestions}`,
    `\nTarget Audience:\n${value.target_audience_description}`,
    `\nSEO Keywords: ${value.seo_keywords.join(', ')}`,
    `Search Tags: ${value.search_tags.join(', ')}`,
    `Meta Title: ${value.meta_title}`,
    `Meta Description: ${value.meta_description}`,
  ].join('\n');

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(value, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-listing.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Editable AI-Generated Listing ({value.language})
          </h3>
          {providerMeta && (
            <p className="text-xs text-slate-500">
              Generated via {providerMeta.provider} ({providerMeta.model})
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyButton text={fullListingText} label="Copy All" size="md" />
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              SEO Product Title
            </label>
            <CopyButton text={value.seo_title} />
          </div>
          <input
            type="text"
            value={value.seo_title}
            onChange={(e) => updateField('seo_title', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Short Product Description
            </label>
            <CopyButton text={value.short_description} />
          </div>
          <textarea
            rows={2}
            value={value.short_description}
            onChange={(e) => updateField('short_description', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Detailed Product Description
            </label>
            <CopyButton text={value.detailed_description} />
          </div>
          <textarea
            rows={5}
            value={value.detailed_description}
            onChange={(e) => updateField('detailed_description', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Key Highlights (one per line)
              </label>
              <CopyButton text={value.key_highlights.join('\n')} />
            </div>
            <textarea
              rows={4}
              value={value.key_highlights.join('\n')}
              onChange={(e) =>
                updateField(
                  'key_highlights',
                  e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Features & Benefits (one per line)
              </label>
              <CopyButton text={value.features_and_benefits.join('\n')} />
            </div>
            <textarea
              rows={4}
              value={value.features_and_benefits.join('\n')}
              onChange={(e) =>
                updateField(
                  'features_and_benefits',
                  e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Specifications Summary
              </label>
              <CopyButton text={value.specifications_summary} />
            </div>
            <textarea
              rows={3}
              value={value.specifications_summary}
              onChange={(e) => updateField('specifications_summary', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Usage Suggestions
              </label>
              <CopyButton text={value.usage_suggestions} />
            </div>
            <textarea
              rows={3}
              value={value.usage_suggestions}
              onChange={(e) => updateField('usage_suggestions', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Target Audience Description
            </label>
            <CopyButton text={value.target_audience_description} />
          </div>
          <textarea
            rows={2}
            value={value.target_audience_description}
            onChange={(e) => updateField('target_audience_description', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                SEO Keywords (comma-separated)
              </label>
              <CopyButton text={value.seo_keywords.join(', ')} />
            </div>
            <input
              type="text"
              value={value.seo_keywords.join(', ')}
              onChange={(e) =>
                updateField(
                  'seo_keywords',
                  e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Search Tags (comma-separated)
              </label>
              <CopyButton text={value.search_tags.join(', ')} />
            </div>
            <input
              type="text"
              value={value.search_tags.join(', ')}
              onChange={(e) =>
                updateField(
                  'search_tags',
                  e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
                )
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Meta Title
              </label>
              <CopyButton text={value.meta_title} />
            </div>
            <input
              type="text"
              value={value.meta_title}
              onChange={(e) => updateField('meta_title', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Meta Description
              </label>
              <CopyButton text={value.meta_description} />
            </div>
            <input
              type="text"
              value={value.meta_description}
              onChange={(e) => updateField('meta_description', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {value.missing_info_notes.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Seller Review Notes (Not Invented by AI):</p>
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
