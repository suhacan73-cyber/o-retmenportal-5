import React, { useState } from 'react';
import { PageRoute, PortalSettings } from '../types';

interface SidebarProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenQuickAdd: () => void;
  courseCount: number;
  settings: PortalSettings;
  onUpdateGamesUrl: (url: string) => void;
}

const ANNUAL_PLANS_DRIVE_URL =
  'https://drive.google.com/drive/folders/14_5R5zWH00SK-ZSv2NjTMFH6blo4cEHu?usp=sharing';

const DEFAULT_GAMES_URL =
  'https://drive.google.com/drive/folders/1h_XKDC9yOe_QvnFuoZuzXAzTlG5pAvvD?usp=sharing';

const NAV_ITEMS: {
  id: PageRoute;
  label: string;
  icon: string;
  showBadge?: boolean;
}[] = [
  { id: 'derslerim', label: 'Derslerim', icon: 'auto_stories', showBadge: true },
  { id: 'ders-kaynaklari', label: 'Ders Kaynakları', icon: 'folder_shared' },
  { id: 'not-defterim', label: 'Not Defterim', icon: 'edit_note' },
  { id: 'yoklama', label: 'Yoklama', icon: 'how_to_reg' },
  {
    id: 'ogrenci-izleme-ve-istatistik',
    label: 'Öğrenci İzleme & İstatistik',
    icon: 'insights',
  },
  { id: 'ayarlar', label: 'Ayarlar', icon: 'tune' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenQuickAdd,
  courseCount,
  settings,
  onUpdateGamesUrl,
}) => {
  const [editingGamesLink, setEditingGamesLink] = useState(false);
  const [gamesUrlDraft, setGamesUrlDraft] = useState(
    settings.gamesAppsUrl || DEFAULT_GAMES_URL
  );

  const gamesUrl = settings.gamesAppsUrl || DEFAULT_GAMES_URL;

  const handleNavClick = (route: PageRoute) => {
    onNavigate(route);
    onCloseMobile();
  };

  const handleSaveGamesUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = gamesUrlDraft.trim() || DEFAULT_GAMES_URL;
    onUpdateGamesUrl(cleaned);
    setEditingGamesLink(false);
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-on-surface/30 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between py-4 overflow-y-auto scrollbar-none transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-72'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col">
          {/* Brand Row */}
          <div
            className={`pt-1 pb-4 flex items-center ${
              collapsed ? 'justify-center px-3' : 'justify-between px-6'
            }`}
          >
            {!collapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-primary-container flex items-center justify-center text-on-primary shrink-0">
                  <span className="material-symbols-outlined text-[20px]">school</span>
                </div>
                <div className="min-w-0">
                  <span className="text-[14px] font-semibold text-on-surface block tracking-tight leading-none truncate">
                    Öğretmen Çalışma Alanı
                  </span>
                  <span className="text-[11px] font-bold tracking-[0.04em] text-on-surface-variant block mt-1 truncate">
                    Lisanslı Eğitim Paneli
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Kenar çubuğunu genişlet' : 'Kenar çubuğunu daralt'}
              title={collapsed ? 'Kenar çubuğunu genişlet' : 'Kenar çubuğunu daralt'}
              className="hidden lg:flex p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">
                {collapsed ? 'menu' : 'menu_open'}
              </span>
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Menüyü kapat"
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Primary CTA */}
          <div className={collapsed ? 'px-3 mb-4' : 'px-4 mb-4'}>
            <button
              type="button"
              onClick={() => {
                onOpenQuickAdd();
                onCloseMobile();
              }}
              title="Yeni İçerik Ekle"
              className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold hover:bg-on-secondary-container transition-all shadow-[0_4px_12px_rgba(0,106,97,0.20)] cursor-pointer whitespace-nowrap ${
                collapsed ? 'px-0' : 'px-4'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              {!collapsed && <span>Yeni İçerik Ekle</span>}
            </button>
          </div>

          {/* Section Title */}
          {!collapsed && (
            <div className="px-6 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                Temel İşlemler
              </span>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 px-2" aria-label="Ana menü">
            {NAV_ITEMS.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 py-2.5 rounded-xl transition-all text-left cursor-pointer ${
                    collapsed ? 'justify-center px-2' : 'px-4'
                  } ${
                    isActive
                      ? 'bg-primary-container text-on-primary font-bold shadow-[0_2px_8px_rgba(30,27,75,0.12)]'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0">
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <>
                      <span className="text-[14px] font-semibold flex-1 truncate">
                        {item.label}
                      </span>
                      {item.showBadge && (
                        <span
                          className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                            isActive
                              ? 'bg-secondary-container text-on-secondary-container'
                              : 'bg-secondary-container/80 text-on-secondary-container'
                          }`}
                        >
                          {courseCount} Sınıf
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Distinct Featured Drive Archive Section */}
          <div className={collapsed ? 'px-3 mt-4' : 'px-4 mt-4'}>
            {!collapsed && (
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Önemli Arşiv
                </span>
                <span className="text-[10px] font-bold text-primary">Drive</span>
              </div>
            )}

            <a
              href={ANNUAL_PLANS_DRIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Yıllık Planlarım ve Ders Kaynaklarım (Google Drive)"
              className={`group relative overflow-hidden flex items-center gap-3 rounded-xl bg-gradient-to-br from-primary-container to-secondary text-on-primary shadow-[0_6px_16px_rgba(30,27,75,0.18)] hover:shadow-[0_8px_20px_rgba(0,106,97,0.28)] transition-all ${
                collapsed ? 'justify-center p-2.5' : 'p-3.5'
              }`}
            >
              <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-secondary-fixed/15 blur-lg pointer-events-none" />
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center text-secondary-fixed shrink-0">
                <span className="material-symbols-outlined text-[20px]">folder_special</span>
              </div>

              {!collapsed && (
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[13px] font-bold leading-snug text-on-primary">
                    Yıllık Planlarım ve Ders Kaynaklarım
                  </span>
                  <span className="text-[11px] text-secondary-fixed/90 font-medium mt-0.5 flex items-center gap-1">
                    <span>Google Drive Klasörünü Aç</span>
                    <span className="material-symbols-outlined text-[13px] group-hover:translate-x-0.5 transition-transform">
                      open_in_new
                    </span>
                  </span>
                </div>
              )}
            </a>
          </div>

          {/* Colorful Menu: Oyun & Uygulamalar */}
          <div className={collapsed ? 'px-3 mt-3' : 'px-4 mt-3.5'}>
            {!collapsed && (
              <div className="px-2 mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#b45309]">
                  Eğitsel Etkinlik
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGamesUrlDraft(gamesUrl);
                    setEditingGamesLink((v) => !v);
                  }}
                  title="Bağlantıyı Düzenle"
                  className="text-[11px] font-semibold text-on-surface-variant hover:text-primary flex items-center gap-0.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {editingGamesLink ? 'close' : 'edit'}
                  </span>
                </button>
              </div>
            )}

            <div className="rounded-xl p-1 bg-gradient-to-r from-[#f59e0b]/20 via-[#ec4899]/15 to-[#6366f1]/20 border border-[#f59e0b]/35">
              <a
                href={gamesUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Oyun & Uygulamalar"
                className={`group flex items-center gap-3 rounded-lg bg-white/85 hover:bg-white transition-all ${
                  collapsed ? 'justify-center p-2' : 'px-3 py-2.5'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#f59e0b] via-[#ec4899] to-[#6366f1] flex items-center justify-center text-white shadow-sm shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    sports_esports
                  </span>
                </div>

                {!collapsed && (
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[13px] font-bold text-primary leading-tight">
                      Oyun &amp; Uygulamalar
                    </span>
                    <span className="text-[11px] font-medium text-[#be185d] flex items-center gap-1 mt-0.5">
                      <span className="truncate">Bağlantıyı Aç</span>
                      <span className="material-symbols-outlined text-[13px] group-hover:translate-x-0.5 transition-transform shrink-0">
                        open_in_new
                      </span>
                    </span>
                  </div>
                )}
              </a>

              {!collapsed && editingGamesLink && (
                <form
                  onSubmit={handleSaveGamesUrl}
                  className="mt-1.5 p-2 rounded-lg bg-white flex flex-col gap-1.5"
                >
                  <input
                    type="text"
                    value={gamesUrlDraft}
                    onChange={(e) => setGamesUrlDraft(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 rounded-md bg-surface-container-low text-[12px] text-on-surface focus:outline-none focus:ring-1 focus:ring-secondary"
                  />
                  <button
                    type="submit"
                    className="w-full py-1 rounded-md bg-primary-container text-on-primary text-[11px] font-bold cursor-pointer"
                  >
                    Bağlantıyı Kaydet
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Active Term Card */}
        {!collapsed ? (
          <div className="px-4 mt-4">
            <button
              type="button"
              onClick={() => handleNavClick('ayarlar')}
              className="w-full text-left p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-1 cursor-pointer"
            >
              <div className="flex items-center justify-between text-on-surface">
                <span className="text-[11px] uppercase font-bold tracking-[0.04em] text-secondary">
                  Aktif Dönem
                </span>
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  event_available
                </span>
              </div>
              <span className="text-[14px] font-semibold text-on-surface">
                {settings.activeTerm}
              </span>
              <span className="text-[13px] text-on-surface-variant">
                {settings.curriculumWeek}
              </span>
            </button>
          </div>
        ) : (
          <div className="px-3 mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => handleNavClick('ayarlar')}
              title={`${settings.activeTerm} • ${settings.curriculumWeek}`}
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-secondary hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">event_available</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
};
