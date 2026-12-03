import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';

interface EnhancementOptionsDropdownProps {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export function EnhancementOptionsDropdown({
  options,
  selected,
  onChange,
}: EnhancementOptionsDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-2">
      <label className="block text-sm font-medium text-[#1F2937]">
        Enhancement Options
      </label>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-left text-sm text-[#1F2937] shadow-sm transition hover:border-indigo-400 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <span className="truncate font-medium">
          {selected.length > 0
            ? `${selected.length} option${selected.length > 1 ? 's' : ''} selected`
            : 'Select enhancement options'}
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#4B5563]" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#4B5563]" />
        )}
      </button>

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((opt) => (
            <span
              key={opt}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800"
            >
              {opt}
              <button
                type="button"
                onClick={() => toggleOption(opt)}
                aria-label={`Remove ${opt}`}
                className="rounded-full p-0.5 hover:bg-indigo-200/70"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Expandable dropdown panel */}
      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-2 shadow-lg">
          <div className="space-y-1">
            {options.map((opt) => {
              const active = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs sm:text-sm transition ${
                    active
                      ? 'bg-indigo-50 font-medium text-indigo-900'
                      : 'text-[#1F2937] hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-end border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
