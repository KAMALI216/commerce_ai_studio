interface BazaarNovaWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  darkMode?: boolean;
}

export function BazaarNovaWordmark({
  size = 'md',
  darkMode = false,
}: BazaarNovaWordmarkProps) {
  const sizeCls =
    size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl sm:text-2xl';

  return (
    <span
      className={`inline-flex items-baseline font-extrabold tracking-tight leading-none whitespace-nowrap select-none ${sizeCls}`}
    >
      <span className={darkMode ? 'text-[#93C5FD]' : 'text-[#0B1F4D]'}>Bazaar</span>
      <span className="text-[#EAB308]">Nova</span>
    </span>
  );
}
