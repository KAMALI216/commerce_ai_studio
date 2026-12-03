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
  const isKnown = categories.includes(value);
  const selectValue = isKnown ? value : 'Other';
  const isCustom = selectValue === 'Other';

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[#1F2937]">
        Product Category
      </label>
      <select
        value={selectValue}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#1F2937] shadow-sm focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        {categories.map((cat) => (
          <option key={cat} value={cat} className="text-[#1F2937]">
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
          className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#6B7280] shadow-sm focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      )}
    </div>
  );
}
