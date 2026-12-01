import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Assignment,
  Course,
  NoteItem,
  NotificationItem,
  PageRoute,
  PortalSettings,
  ResourceItem,
  StudentRecord,
} from '../types';
import { PORTAL_LOGO_URL } from '../data/initialData';
import { PortalImage } from './PortalImage';

interface TopHeaderProps {
  sidebarCollapsed: boolean;
  onOpenMobileMenu: () => void;
  onNavigate: (route: PageRoute) => void;
  settings: PortalSettings;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  courses: Course[];
  assignments: Assignment[];
  resources: ResourceItem[];
  notes: NoteItem[];
  students: StudentRecord[];
  onLogout: () => void;
}

interface SearchResult {
  id: string;
  label: string;
  sublabel: string;
  icon: string;
  route: PageRoute;
  typeLabel: string;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  sidebarCollapsed,
  onOpenMobileMenu,
  onNavigate,
  settings,
  notifications,
  onMarkAllNotificationsRead,
  onNotificationClick,
  courses,
  assignments,
  resources,
  notes,
  students,
  onLogout,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const formattedTime = useMemo(() => {
    return now.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: settings.showClockSeconds ? '2-digit' : undefined,
      hour12: false,
    });
  }, [now, settings.showClockSeconds]);

  const formattedShortDate = useMemo(() => {
    return now.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      weekday: 'long',
    });
  }, [now]);

  const searchResults = useMemo<SearchResult[]>(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return [];
    const results: SearchResult[] = [];

    courses.forEach((c) => {
      if (`${c.classCode} ${c.title} ${c.topics}`.toLowerCase().includes(q)) {
        results.push({
          id: `course-${c.id}`,
          label: `${c.classCode} ${c.title}`,
          sublabel: c.topics,
          icon: 'auto_stories',
          route: 'derslerim',
          typeLabel: 'Ders',
        });
      }
    });

    assignments.forEach((a) => {
      if (`${a.title} ${a.targetClass} ${a.subtitle}`.toLowerCase().includes(q)) {
        results.push({
          id: `assign-${a.id}`,
          label: a.title,
          sublabel: `${a.targetClass} • ${a.dueDate}`,
          icon: 'assignment',
          route: 'derslerim',
          typeLabel: 'Ödev',
        });
      }
    });

    resources.forEach((r) => {
      if (`${r.title} ${r.course} ${r.description}`.toLowerCase().includes(q)) {
        results.push({
          id: `res-${r.id}`,
          label: r.title,
          sublabel: r.course,
          icon: 'folder_shared',
          route: 'ders-kaynaklari',
          typeLabel: 'Kaynak',
        });
      }
    });

    notes.forEach((n) => {
      if (`${n.title} ${n.content} ${n.category}`.toLowerCase().includes(q)) {
        results.push({
          id: `note-${n.id}`,
          label: n.title,
          sublabel: `${n.category} • ${n.displayDate}`,
          icon: 'edit_note',
          route: 'not-defterim',
          typeLabel: 'Not',
        });
      }
    });

    students.forEach((s) => {
      if (`${s.name} ${s.classCode} ${s.studentNo}`.toLowerCase().includes(q)) {
        results.push({
          id: `student-${s.id}`,
          label: s.name,
          sublabel: `${s.classCode} • No: ${s.studentNo} • Son Sınav: ${s.lastExamScore}`,
          icon: 'person',
          route: 'ogrenci-izleme-ve-istatistik',
          typeLabel: 'Öğrenci',
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, courses, assignments, resources, notes, students]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header
      className={`fixed top-0 right-0 h-20 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-40 flex items-center justify-between px-4 sm:px-6 transition-all duration-200 left-0 ${
        sidebarCollapsed ? 'lg:left-20' : 'lg:left-72'
      }`}
    >
      <div className="flex items-center gap-4 lg:gap-6 min-w-0">
        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Menüyü aç"
          className="lg:hidden p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">menu</span>
        </button>

        {/* Brand Lockup */}
        <button
          type="button"
          onClick={() => onNavigate('derslerim')}
          className="flex items-center gap-3 text-left cursor-pointer shrink-0"
        >
          <PortalImage
            src={PORTAL_LOGO_URL}
            alt="Hasibe Logo"
            className="h-8 w-8 rounded-lg object-contain"
            fallbackText="HÖ"
            fallbackClassName="h-8 w-8 rounded-lg bg-primary-container text-on-primary"
          />
          <div className="flex flex-col">
            <span className="text-[18px] sm:text-[20px] font-semibold text-on-surface leading-tight tracking-tight whitespace-nowrap">
              Hasibe Öğretmen Portalı
            </span>
            <span className="text-[11px] font-bold tracking-[0.04em] text-on-surface-variant leading-none hidden sm:block">
              Eğitim &amp; Öğretim Yönetim Sistemi
            </span>
          </div>
        </button>

        {/* Global Search */}
        <div ref={searchRef} className="hidden xl:flex items-center relative w-72">
          <span className="material-symbols-outlined absolute left-3 text-[18px] text-outline pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchFocused(true);
            }}
            onFocus={() => setSearchFocused(true)}
            placeholder="Ders, öğrenci veya not ara..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30 shadow-[0_1px_4px_rgba(30,27,75,0.03)]"
          />

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute top-12 left-0 w-96 bg-surface-container-lowest rounded-2xl shadow-[0_12px_32px_rgba(7,2,53,0.12)] border border-surface-container p-2 z-50">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-[13px] text-on-surface-variant">
                  &ldquo;{searchQuery}&rdquo; için sonuç bulunamadı.
                </div>
              ) : (
                <div className="flex flex-col gap-1 max-h-80 overflow-y-auto">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.route);
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-container-low text-left transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-secondary shrink-0">
                        <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[13px] font-semibold text-on-surface truncate">
                          {item.label}
                        </span>
                        <span className="text-[11px] text-on-surface-variant truncate">
                          {item.sublabel}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-surface-container text-primary shrink-0">
                        {item.typeLabel}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Utilities */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <div className="hidden lg:flex items-center gap-2.5 px-4 py-1.5 rounded-xl bg-surface-container-lowest shadow-[0_1px_4px_rgba(30,27,75,0.03)]">
          <span className="material-symbols-outlined text-[18px] text-secondary">schedule</span>
          <div className="flex flex-col">
            <span className="text-[14px] font-bold text-on-surface leading-none tabular-nums">
              {formattedTime}
            </span>
            <span className="text-[11px] font-semibold text-on-surface-variant leading-none mt-1 capitalize">
              {formattedShortDate}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ayarlar')}
          className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
            calendar_month
          </span>
          <span className="text-[12px] font-semibold whitespace-nowrap">{settings.termBadge}</span>
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Bildirimler"
            className="relative p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 bg-surface-container-lowest rounded-2xl shadow-[0_12px_32px_rgba(7,2,53,0.14)] border border-surface-container p-4 z-50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[14px] font-bold text-on-surface">
                  Bildirimler ({unreadCount} Okunmamış)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[12px] font-semibold text-secondary hover:underline cursor-pointer"
                  >
                    Tümünü Okundu İşaretle
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      onNotificationClick(n);
                      setNotifOpen(false);
                    }}
                    className={`p-3 rounded-xl text-left transition-colors cursor-pointer ${
                      n.read
                        ? 'bg-surface-container-low/50 hover:bg-surface-container-low'
                        : 'bg-surface-container hover:bg-surface-container-high'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-bold text-on-surface leading-snug">
                        {n.title}
                      </span>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-secondary shrink-0 mt-1.5" />
                      )}
                    </div>
                    <p className="text-[12px] text-on-surface-variant mt-1">{n.detail}</p>
                    <span className="text-[11px] text-outline mt-1 block">{n.timeAgo}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <button
          type="button"
          onClick={() => onNavigate('ayarlar')}
          className="flex items-center gap-2.5 pl-1 cursor-pointer text-left rounded-xl hover:bg-surface-container-low px-2 py-1 transition-colors"
        >
          <div className="text-right hidden sm:flex flex-col">
            <span className="text-[14px] font-semibold text-on-surface leading-tight whitespace-nowrap">
              {settings.teacherName}
            </span>
            <span className="text-[11px] font-medium text-secondary leading-none mt-1 whitespace-nowrap">
              {settings.branchTitle}
            </span>
          </div>
          <PortalImage
            src="/src/assets/images/female_teacher_avatar_1795977914893.jpg"
            alt={settings.teacherName}
            className="w-8 h-8 rounded-full object-cover shrink-0"
            fallbackText="HÖ"
            fallbackClassName="w-8 h-8 rounded-full bg-secondary text-on-secondary"
          />
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Oturumu Kapat"
          aria-label="Çıkış Yap"
          className="p-2 rounded-xl text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">logout</span>
        </button>
      </div>
    </header>
  );
};
