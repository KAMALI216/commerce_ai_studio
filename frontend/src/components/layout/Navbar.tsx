import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FileText,
  Home,
  Image as ImageIcon,
  Layers,
  Menu,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { resolveAssetUrl } from '../../services/api';
import { BazaarNovaWordmark } from '../common/BazaarNovaWordmark';

interface NavbarProps {
  darkMode: boolean;
  onToggleDark: () => void;
}

const navItems = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/image-enhancement', label: 'Image Studio', icon: ImageIcon },
  { to: '/description-generator', label: 'Description Generator', icon: FileText },
  { to: '/product-listing', label: 'Product Listing', icon: Layers },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Navbar({ darkMode, onToggleDark }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
        darkMode
          ? 'border-slate-800 bg-slate-900/95 text-slate-100'
          : 'border-slate-200 bg-white/95 text-[#111827]'
      }`}
    >
      <div className="mx-auto flex min-h-[64px] md:min-h-[72px] lg:min-h-[80px] max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        <NavLink
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-2.5"
        >
          <img
            src={resolveAssetUrl('/brand/logo.png')}
            alt="BazaarNova Icon"
            className="h-10 md:h-11 lg:h-12 w-auto object-contain"
          />
          <BazaarNovaWordmark size="md" darkMode={darkMode} />
        </NavLink>

        {/* Desktop & Laptop Navigation */}
        <nav className="hidden items-center gap-1 md:flex lg:gap-1.5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs lg:px-3.5 lg:py-2.5 lg:text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : darkMode
                      ? 'text-slate-200 hover:bg-slate-800 hover:text-white'
                      : 'text-[#1F2937] hover:bg-slate-100 hover:text-[#111827]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle theme"
            className={`rounded-xl border p-2.5 transition ${
              darkMode
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-[#CBD5E1] text-[#1F2937] hover:bg-slate-100'
            }`}
          >
            {darkMode ? <Sun className="h-4 w-4 lg:h-5 lg:w-5" /> : <Moon className="h-4 w-4 lg:h-5 lg:w-5" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className={`inline-flex items-center justify-center rounded-xl border p-2.5 transition md:hidden ${
              darkMode
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-[#CBD5E1] text-[#1F2937] hover:bg-slate-100'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <nav
          className={`border-t px-4 py-3 md:hidden ${
            darkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-col gap-1.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : darkMode
                        ? 'text-slate-200 hover:bg-slate-800'
                        : 'text-[#1F2937] hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
