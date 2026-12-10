import { useState } from 'react';
import { LogOut, Menu, ShieldCheck, User, X } from 'lucide-react';
import type { AuthUser } from '../types';

export type NavDestination =
  | { view: 'home' }
  | { view: 'stories'; storyId?: string }
  | { view: 'videos' }
  | { view: 'cities' }
  | { view: 'latest' }
  | { view: 'city'; cityId: string }
  | { view: 'martyr'; martyrId: string }
  | { view: 'add' }
  | { view: 'my-posts' }
  | { view: 'review' }
  | { view: 'profile' }
  | { view: 'contact' };

interface HeaderProps {
  currentView: NavDestination;
  user: AuthUser | null;
  pendingCount: number;
  onNavigate: (dest: NavDestination) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Header({
  currentView,
  user,
  pendingCount,
  onNavigate,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (dest: NavDestination) => {
    setMobileMenuOpen(false);
    onNavigate(dest);
  };

  const isActive = (dest: NavDestination): boolean => {
    if (dest.view === 'city' && currentView.view === 'city') {
      return dest.cityId === currentView.cityId;
    }
    return dest.view === currentView.view;
  };

  const navItems: Array<{ label: string; dest: NavDestination }> = [
    { label: 'الرئيسية', dest: { view: 'home' } },
    { label: 'قسم عربين', dest: { view: 'city', cityId: 'arbin' } },
    { label: 'قصص وشهادات', dest: { view: 'stories' } },
    { label: 'فيديوهات وثائقية', dest: { view: 'videos' } },
    { label: 'مدن الغوطة', dest: { view: 'cities' } },
    { label: 'أحدث السِّير', dest: { view: 'latest' } },
    { label: 'إضافة سيرة', dest: { view: 'add' } },
    { label: 'تواصل معنا', dest: { view: 'contact' } },
  ];

  const userInitial = (user?.name?.trim().charAt(0) || 'م').toUpperCase();

  return (
    <header className="sticky top-0 z-40 bg-[#0A0A0C]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Title */}
        <button
          type="button"
          onClick={() => handleNav({ view: 'home' })}
          className="font-editorial text-lg sm:text-2xl font-bold text-[#F4F4F6] hover:text-[#C5A47E] transition-colors whitespace-nowrap shrink-0"
        >
          سِجلّ الغوطة الشرقية
        </button>

        {/* Desktop Navigation */}
        <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-5 text-sm">
          {navItems.map((item) => {
            const active = isActive(item.dest);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.dest)}
                className={`transition-colors whitespace-nowrap ${
                  active
                    ? 'text-[#C5A47E] font-semibold'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {user && (
            <button
              type="button"
              onClick={() => handleNav({ view: 'my-posts' })}
              className={`transition-colors whitespace-nowrap ${
                currentView.view === 'my-posts'
                  ? 'text-[#C5A47E] font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
              }`}
            >
              منشوراتي
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => handleNav({ view: 'review' })}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                currentView.view === 'review'
                  ? 'text-[#C5A47E] font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
              }`}
            >
              <span>المراجعة</span>
              {pendingCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#C5A47E] text-[#0A0A0C] tabular-nums">
                  {pendingCount}
                </span>
              )}
            </button>
          )}
        </nav>

        {/* Desktop User / Auth Controls */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav({ view: 'profile' })}
                title="ملفي الشخصي"
                className={`inline-flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full border transition-colors ${
                  currentView.view === 'profile'
                    ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                    : 'bg-[#131316] border-[#C5A47E]/45 hover:border-[#C5A47E] text-[#F4F4F6]'
                }`}
              >
                <span className="text-xs font-semibold max-w-[140px] truncate">{user.name}</span>
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#C5A47E]/50"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#C5A47E]/20 border border-[#C5A47E]/40 text-[#C5A47E] text-xs font-bold inline-flex items-center justify-center">
                    {userInitial}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onLogout}
                aria-label="تسجيل الخروج"
                title="تسجيل الخروج"
                className="w-9 h-9 rounded-full bg-[#131316] border border-white/10 hover:border-rose-500/50 text-[#A1A1AA] hover:text-rose-300 inline-flex items-center justify-center transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1C1C21] border border-[#C5A47E]/45 hover:border-[#C5A47E] text-[#F4F4F6] text-xs font-semibold transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#C5A47E]" />
              <span>تسجيل الدخول / إنشاء حساب</span>
            </button>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => handleNav({ view: 'profile' })}
              title="ملفي الشخصي"
              className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border transition-colors ${
                currentView.view === 'profile'
                  ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                  : 'bg-[#131316] border-[#C5A47E]/45 hover:border-[#C5A47E] text-[#F4F4F6]'
              }`}
            >
              <span className="text-xs font-semibold max-w-[105px] truncate">{user.name}</span>
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-6 h-6 rounded-full object-cover border border-[#C5A47E]/50 shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#C5A47E]/20 border border-[#C5A47E]/40 text-[#C5A47E] text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                  {userInitial}
                </span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1C21] border border-[#C5A47E]/45 hover:border-[#C5A47E] text-[#F4F4F6] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <User className="w-3.5 h-3.5 text-[#C5A47E] shrink-0" />
              <span>دخول / حساب</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            className="w-9 h-9 rounded-lg bg-[#131316] border border-white/10 hover:border-white/25 text-[#F4F4F6] inline-flex items-center justify-center transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#131316] border-b border-white/10 px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const active = isActive(item.dest);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.dest)}
                className={`w-full text-right px-3.5 py-2.5 rounded-lg text-sm transition-colors block ${
                  active
                    ? 'bg-[#C5A47E]/15 text-[#C5A47E] font-semibold'
                    : 'text-[#D4D4D8] hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {user ? (
            <>
              <div className="my-2 border-t border-white/10" />
              <button
                type="button"
                onClick={() => handleNav({ view: 'profile' })}
                className={`w-full text-right px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-colors ${
                  currentView.view === 'profile'
                    ? 'bg-[#C5A47E]/15 text-[#C5A47E] font-semibold'
                    : 'text-[#D4D4D8] hover:bg-white/5'
                }`}
              >
                <span>ملفي الشخصي ({user.name})</span>
                <User className="w-4 h-4 text-[#C5A47E]" />
              </button>

              <button
                type="button"
                onClick={() => handleNav({ view: 'my-posts' })}
                className={`w-full text-right px-3.5 py-2.5 rounded-lg text-sm block transition-colors ${
                  currentView.view === 'my-posts'
                    ? 'bg-[#C5A47E]/15 text-[#C5A47E] font-semibold'
                    : 'text-[#D4D4D8] hover:bg-white/5'
                }`}
              >
                منشوراتي
              </button>

              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => handleNav({ view: 'review' })}
                  className={`w-full text-right px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-colors ${
                    currentView.view === 'review'
                      ? 'bg-[#C5A47E]/15 text-[#C5A47E] font-semibold'
                      : 'text-[#D4D4D8] hover:bg-white/5'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#C5A47E]" />
                    <span>لوحة المراجعة</span>
                  </span>
                  {pendingCount > 0 && (
                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#C5A47E] text-[#0A0A0C] tabular-nums">
                      {pendingCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full text-right px-3.5 py-2.5 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 flex items-center justify-between transition-colors"
              >
                <span>تسجيل الخروج</span>
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <div className="my-2 border-t border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm text-center transition-colors"
              >
                تسجيل الدخول أو إنشاء حساب
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}