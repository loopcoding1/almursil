import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Flame, Home, LayoutGrid, Mail, Plus } from 'lucide-react';

interface AppNavbarProps {
  variant?: 'light' | 'dark';
}

const NAV_ITEMS = [
  { path: '/', label: 'الرئيسية', icon: Home },
  { path: '/templates', label: 'المعرض', icon: LayoutGrid },
  { path: '/letters', label: 'رسائلي', icon: Mail },
  { path: '/insights', label: 'التفاعل', icon: Activity },
  { path: '/catharsis', label: 'المدفأة', icon: Flame },
] as const;

export const AppNavbar: React.FC<AppNavbarProps> = ({ variant = 'light' }) => {
  const { pathname } = useLocation();
  const isDark = variant === 'dark';

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="relative z-30 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-4 pb-3 flex items-center justify-between gap-3">
        {/* Brand Identity */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform hover:scale-105 ${
              isDark
                ? 'bg-white text-[#141517]'
                : 'bg-[#141517] text-white shadow-[0_6px_18px_rgba(0,0,0,0.12)]'
            }`}
          >
            <Mail className="w-4 h-4" strokeWidth={1.8} />
          </div>
          <div className="leading-tight">
            <span
              className={`font-bold text-base tracking-tight block ${
                isDark ? 'text-white' : 'text-[#141517]'
              }`}
            >
              مِرسال
            </span>
            <span
              className={`text-[10px] block ${
                isDark ? 'text-white/60' : 'text-[#78716C]'
              }`}
            >
              رسائل ثلاثية الأبعاد
            </span>
          </div>
        </Link>

        {/* Desktop Centered Pill Navigation Bar */}
        <nav
          aria-label="التنقل الرئيسي"
          className={`hidden md:flex items-center gap-1 p-1.5 rounded-full border backdrop-blur-xl ${
            isDark
              ? 'bg-white/10 border-white/15 text-white'
              : 'bg-white/90 border-black/[0.06] text-[#57534E] shadow-[0_8px_30px_rgba(0,0,0,0.04)]'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-all ${
                  active
                    ? isDark
                      ? 'bg-white text-[#141517] shadow-sm'
                      : 'bg-[#141517] text-white shadow-sm'
                    : isDark
                    ? 'text-white/75 hover:text-white hover:bg-white/10'
                    : 'text-[#6E6A63] hover:text-[#141517] hover:bg-black/[0.04]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Primary Studio Action */}
        <Link
          to="/studio/new"
          className={`h-10 px-4 sm:px-5 rounded-full text-xs font-semibold inline-flex items-center gap-2 transition-all shrink-0 ${
            isDark
              ? 'bg-white text-[#141517] hover:bg-white/90 shadow-lg'
              : 'bg-[#141517] text-white hover:bg-black/85 shadow-[0_8px_24px_rgba(20,21,23,0.18)]'
          }`}
        >
          <Plus className="w-4 h-4" strokeWidth={1.9} />
          <span>رسالة جديدة</span>
        </Link>
      </header>

      {/* Mobile Signature Floating Bottom Dock */}
      <nav
        aria-label="التنقل على الهاتف"
        className={`md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-2 py-1.5 rounded-full flex items-center gap-1 shadow-[0_18px_45px_rgba(0,0,0,0.32)] border ${
          isDark
            ? 'bg-black/80 backdrop-blur-xl border-white/15 text-white'
            : 'bg-[#141517] border-white/10 text-white'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-label={item.label}
              className={`h-10 rounded-full inline-flex items-center justify-center gap-1.5 transition-all ${
                active
                  ? 'px-3.5 bg-white text-[#141517] text-xs font-bold shadow-xs'
                  : 'w-10 text-white/70 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 1.9 : 1.7} />
              {active && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </>
  );
};
