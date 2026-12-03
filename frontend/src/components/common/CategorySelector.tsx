interface CategorySelectorProps {
  categories: string[];
  value: string;
  customCategory: string;
  onChange: (category: string) => void;
  onCustomChange: (custom: string) => void;
}

export function CategorySelector({
  categories,
  value,
  customCategory,
  onChange,
  onCustomChange,
}: CategorySelectorProps) {
  const isCustom = value === 'Other';

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Product Category
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        {categories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      {isCustom && (
        <input
          type="text"
          value={customCategory}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder="Enter custom product category (e.g., Pet Supplies, Musical Instruments)"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      )}
    </div>
  );
}
