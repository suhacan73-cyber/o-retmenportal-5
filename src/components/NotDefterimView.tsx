import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NoteCategory, NoteColor, NoteItem, PortalSettings } from '../types';

interface NotDefterimViewProps {
  notes: NoteItem[];
  settings: PortalSettings;
  onAddNote: (note: Omit<NoteItem, 'id'>) => void;
  onUpdateNote: (note: NoteItem) => void;
  onTogglePin: (id: string) => void;
  onDeleteNote: (id: string) => void;
  showToast: (message: string) => void;
}

const COLOR_SCHEMES: Record<
  NoteColor,
  {
    name: string;
    swatch: string;
    bg: string;
    borderTop: string;
    pillBg: string;
    textTone: string;
  }
> = {
  yellow: {
    name: 'Sarı (Amber)',
    swatch: 'bg-[#fef08a]',
    bg: 'bg-[#fef9c3]',
    borderTop: 'bg-[#eab308]',
    pillBg: 'bg-[#fef08a]',
    textTone: 'text-[#713f12]',
  },
  blue: {
    name: 'Mavi (Gökyüzü)',
    swatch: 'bg-[#bae6fd]',
    bg: 'bg-[#e0f2fe]',
    borderTop: 'bg-[#0284c7]',
    pillBg: 'bg-[#bae6fd]',
    textTone: 'text-[#075985]',
  },
  green: {
    name: 'Yeşil (Doğa)',
    swatch: 'bg-[#bbf7d0]',
    bg: 'bg-[#dcfce7]',
    borderTop: 'bg-[#16a34a]',
    pillBg: 'bg-[#bbf7d0]',
    textTone: 'text-[#14532d]',
  },
  purple: {
    name: 'Mor (Lila)',
    swatch: 'bg-[#e9d5ff]',
    bg: 'bg-[#f3e8ff]',
    borderTop: 'bg-[#9333ea]',
    pillBg: 'bg-[#e9d5ff]',
    textTone: 'text-[#581c87]',
  },
  coral: {
    name: 'Mercan (Sıcak)',
    swatch: 'bg-[#fecdd3]',
    bg: 'bg-[#ffe4e6]',
    borderTop: 'bg-[#e11d48]',
    pillBg: 'bg-[#fecdd3]',
    textTone: 'text-[#881337]',
  },
};

const CATEGORIES: { label: NoteCategory; dotClass: string }[] = [
  { label: 'Acil', dotClass: 'bg-error' },
  { label: 'Ders Notu', dotClass: 'bg-secondary' },
  { label: 'Öğrenci Takibi', dotClass: 'bg-primary-container' },
  { label: 'Sınav Hazırlığı', dotClass: 'bg-[#eab308]' },
  { label: 'Fikir', dotClass: 'bg-[#a855f7]' },
];

export const NotDefterimView: React.FC<NotDefterimViewProps> = ({
  notes,
  settings,
  onAddNote,
  onUpdateNote,
  onTogglePin,
  onDeleteNote,
  showToast,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  const [titleInput, setTitleInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<NoteCategory>('Acil');
  const [selectedColor, setSelectedColor] = useState<NoteColor>('yellow');
  const [contentInput, setContentInput] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [filterCategory, setFilterCategory] = useState<'all' | NoteCategory>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'alphabetical'>('newest');
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);

  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeleteTarget(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  const liveDateStr = useMemo(
    () =>
      now.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        weekday: 'long',
      }),
    [now]
  );

  const liveTimeStr = useMemo(
    () =>
      now.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: settings.showClockSeconds ? '2-digit' : undefined,
        hour12: false,
      }),
    [now, settings.showClockSeconds]
  );

  const pinnedCount = useMemo(() => notes.filter((n) => n.pinned).length, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = notes.filter((n) => {
      const matchesCat = filterCategory === 'all' || n.category === filterCategory;
      const matchesPin = !pinnedOnly || n.pinned;
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q);
      return matchesCat && matchesPin && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'newest') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      return a.title.localeCompare(b.title, 'tr');
    });
  }, [notes, filterCategory, pinnedOnly, searchQuery, sortBy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim() || !contentInput.trim()) return;

    const current = new Date();
    const displayDate =
      current.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }) +
      ', ' +
      current.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

    if (editingNote) {
      onUpdateNote({
        ...editingNote,
        title: titleInput.trim(),
        category: selectedCategory,
        color: selectedColor,
        content: contentInput.trim(),
      });
      setEditingNote(null);
      showToast('Not güncellendi.');
    } else {
      onAddNote({
        title: titleInput.trim(),
        category: selectedCategory,
        color: selectedColor,
        content: contentInput.trim(),
        pinned: false,
        date: current.toISOString(),
        displayDate,
      });
      showToast('Yeni not kaydedildi.');
    }

    setTitleInput('');
    setContentInput('');
    titleRef.current?.focus();
  };

  const handleEditStart = (note: NoteItem) => {
    setEditingNote(note);
    setTitleInput(note.title);
    setSelectedCategory(note.category);
    setSelectedColor(note.color);
    setContentInput(note.content);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => titleRef.current?.focus(), 120);
  };

  const handleResetFilters = () => {
    setFilterCategory('all');
    setPinnedOnly(false);
    setSearchQuery('');
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Context & Statistics Hub */}
      <div className="w-full flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-1.5 text-secondary text-[12px] font-semibold uppercase tracking-wider mb-1">
            <span
              className="material-symbols-outlined text-[16px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              sticky_note_2
            </span>
            <span>Eğitmen Çalışma Masası</span>
            <span className="text-outline">/</span>
            <span className="text-on-surface-variant">Kişisel Arşiv</span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-on-surface tracking-tight leading-tight">
            Öğretmen Not Defterim
          </h1>
          <p className="text-[15px] text-on-surface-variant mt-0.5">
            Ders hatırlatmaları, öğrenci gözlemleri ve kişisel notlarınızı yönetin.
          </p>
        </div>

        {/* Live Widget & Stat Cluster */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl bg-surface-container-lowest shadow-[0_1px_4px_rgba(30,27,75,0.03)]">
            <div className="w-10 h-10 rounded-xl bg-secondary-container/40 flex items-center justify-center text-secondary shrink-0">
              <span className="material-symbols-outlined text-[22px]">calendar_today</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[12px] text-on-surface-variant font-medium capitalize">
                {liveDateStr}
              </span>
              <span className="text-[20px] text-on-surface font-bold tracking-tight tabular-nums leading-tight">
                {liveTimeStr}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface-container-lowest shadow-[0_1px_4px_rgba(30,27,75,0.03)]">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">
                Toplam
              </span>
              <span className="text-[14px] font-bold text-on-surface tabular-nums">
                {notes.length} Not
              </span>
            </div>
            <div className="w-px h-5 bg-surface-container-high" />
            <div className="flex items-center gap-1.5">
              <span
                className="material-symbols-outlined text-[16px] text-error"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                push_pin
              </span>
              <span className="text-[11px] font-bold text-on-surface-variant uppercase">
                Sabit
              </span>
              <span className="text-[14px] font-bold text-on-surface tabular-nums">
                {pinnedCount} Sabit
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Sticky Form Left (4 Cols) + Notes Board Right (8 Cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT 4 COLS */}
        <div className="xl:col-span-4 flex flex-col gap-4 xl:sticky xl:top-24">
          <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-[0_1px_8px_rgba(30,27,75,0.04)] relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-secondary to-primary-container" />

            <div className="flex items-center justify-between mb-4 pt-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-secondary">
                  edit_square
                </span>
                <h2 className="text-[20px] font-semibold text-on-surface">
                  {editingNote ? 'Notu Düzenle' : 'Yeni Not Ekle'}
                </h2>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
                {editingNote ? 'Düzenleme Modu' : 'Hızlı Kayıt'}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Note Title */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="note-title-input"
                  className="text-[12px] text-on-surface font-semibold flex items-center justify-between"
                >
                  <span>Not Başlığı</span>
                  <span className="text-[11px] text-outline font-normal">Zorunlu</span>
                </label>
                <input
                  ref={titleRef}
                  id="note-title-input"
                  type="text"
                  required
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Örn: 8/A Sınıfı Proje Ödevi Değerlendirmesi"
                  className="w-full px-4 py-2.5 rounded-xl bg-surface text-on-surface placeholder:text-outline/70 text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 shadow-[0_1px_3px_rgba(30,27,75,0.03)] transition-all"
                />
              </div>

              {/* Category Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] text-on-surface font-semibold">
                  Kategori / Etiket
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.label;
                    return (
                      <button
                        key={cat.label}
                        type="button"
                        onClick={() => setSelectedCategory(cat.label)}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-surface-container text-on-surface ring-1 ring-primary/20'
                            : 'bg-surface text-on-surface-variant hover:bg-surface-container'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotClass}`} />
                        <span className="truncate">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Picker */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] text-on-surface font-semibold flex items-center justify-between">
                  <span>Renk Etiketi</span>
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    {COLOR_SCHEMES[selectedColor].name}
                  </span>
                </label>
                <div className="flex items-center gap-3 py-1">
                  {(Object.keys(COLOR_SCHEMES) as NoteColor[]).map((colorKey) => {
                    const isSelected = selectedColor === colorKey;
                    const info = COLOR_SCHEMES[colorKey];
                    return (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => setSelectedColor(colorKey)}
                        aria-label={info.name}
                        className={`relative w-7 h-7 rounded-full ${info.swatch} transition-transform shadow-sm flex items-center justify-center cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-offset-2 ring-primary scale-110'
                            : 'hover:scale-105'
                        }`}
                      >
                        {isSelected && (
                          <span className="material-symbols-outlined text-[14px] text-on-surface">
                            check
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Note Content */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="note-content-input"
                  className="text-[12px] text-on-surface font-semibold"
                >
                  Not İçeriği
                </label>
                <textarea
                  id="note-content-input"
                  rows={4}
                  required
                  value={contentInput}
                  onChange={(e) => setContentInput(e.target.value)}
                  placeholder="Ders kazanımı, öğrenci gelişim ayrıntıları veya yapılacaklar listesi..."
                  className="w-full px-4 py-2.5 rounded-xl bg-surface text-on-surface placeholder:text-outline/70 text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 shadow-[0_1px_3px_rgba(30,27,75,0.03)] resize-none transition-all"
                />
              </div>

              {/* Submit */}
              <div className="pt-1 flex items-center gap-2">
                {editingNote && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNote(null);
                      setTitleInput('');
                      setContentInput('');
                    }}
                    className="py-3 px-4 rounded-xl bg-surface-container text-on-surface-variant text-[14px] font-semibold hover:bg-surface-container-high transition-colors cursor-pointer"
                  >
                    İptal
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-3 px-5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold flex items-center justify-center gap-1.5 hover:bg-on-secondary-container transition-all shadow-[0_4px_12px_rgba(0,106,97,0.25)] active:scale-[0.99] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">save</span>
                  <span>{editingNote ? 'Değişiklikleri Kaydet' : 'Notu Kaydet'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Pedagogical Tip */}
          <div className="p-4 rounded-2xl bg-surface-container-low flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[20px] text-secondary mt-0.5 shrink-0">
              lightbulb
            </span>
            <div className="flex flex-col">
              <span className="text-[12px] font-bold text-on-surface">Öğretmen İpucu</span>
              <span className="text-[13px] text-on-surface-variant mt-0.5 leading-relaxed">
                Önemli veli görüşmelerini ve MEB ortak sınav tarihlerini sabitleyerek panonuzun en
                üstünde tutabilirsiniz.
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT 8 COLS */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          {/* Search & Filter Toolbar */}
          <div className="p-4 rounded-2xl bg-surface-container-lowest shadow-[0_1px_6px_rgba(30,27,75,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Not başlığı veya metin içinde ara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface text-on-surface placeholder:text-outline text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 shadow-[0_1px_3px_rgba(30,27,75,0.03)] transition-all"
              />
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              <div className="flex items-center bg-surface p-1 rounded-xl shadow-inner">
                <button
                  type="button"
                  onClick={() => setPinnedOnly(false)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    !pinnedOnly
                      ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Tüm Notlar
                </button>
                <button
                  type="button"
                  onClick={() => setPinnedOnly(true)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    pinnedOnly
                      ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[14px] text-error"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    push_pin
                  </span>
                  <span>Sabitlenenler</span>
                </button>
              </div>

              <div className="relative min-w-[165px]">
                <select
                  aria-label="Sıralama"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'newest' | 'oldest' | 'alphabetical')
                  }
                  className="w-full appearance-none pl-3 pr-8 py-2 rounded-xl bg-surface text-on-surface text-[12px] font-semibold focus:outline-none cursor-pointer shadow-[0_1px_3px_rgba(30,27,75,0.03)]"
                >
                  <option value="newest">En Yeni Tarihe Göre</option>
                  <option value="oldest">En Eski Tarihe Göre</option>
                  <option value="alphabetical">Alfabetik (A-Z)</option>
                </select>
                <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant pointer-events-none">
                  expand_more
                </span>
              </div>
            </div>
          </div>

          {/* Live Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setFilterCategory('all')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 transition-colors cursor-pointer ${
                filterCategory === 'all'
                  ? 'bg-primary-container text-on-primary shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Tümü ({notes.length})
            </button>
            {CATEGORIES.map((cat) => {
              const active = filterCategory === cat.label;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => setFilterCategory(cat.label)}
                  className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Notes Grid or Empty State */}
          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 bg-surface-container-lowest rounded-2xl shadow-[0_1px_6px_rgba(30,27,75,0.03)] text-center py-16">
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-outline mb-4">
                <span className="material-symbols-outlined text-[32px]">folder_off</span>
              </div>
              <h3 className="text-[20px] font-semibold text-on-surface mb-1">
                Aramanızla Eşleşen Not Bulunamadı
              </h3>
              <p className="text-[14px] text-on-surface-variant max-w-sm mb-4">
                Farklı anahtar kelimeler deneyebilir veya filtreleme kriterlerini temizleyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold cursor-pointer"
              >
                Filtreleri Temizle
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredNotes.map((note) => {
                const theme = COLOR_SCHEMES[note.color] || COLOR_SCHEMES.yellow;
                return (
                  <article
                    key={note.id}
                    className={`relative flex flex-col justify-between p-4 rounded-2xl ${theme.bg} shadow-[0_2px_8px_rgba(30,27,75,0.05)] hover:shadow-[0_10px_20px_-3px_rgba(30,27,75,0.08)] transition-all duration-200 group`}
                  >
                    {/* Top accent bar */}
                    <div
                      className={`absolute top-0 left-6 right-6 h-1 rounded-b-md ${theme.borderTop} opacity-75`}
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${theme.pillBg} ${theme.textTone}`}
                          >
                            {note.category}
                          </span>
                          {note.pinned && (
                            <span
                              className="flex items-center gap-0.5 text-[11px] font-bold text-error bg-surface-container-lowest/80 px-1.5 py-0.5 rounded shadow-xs"
                              title="Sabitlenmiş Not"
                            >
                              <span
                                className="material-symbols-outlined text-[14px]"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                push_pin
                              </span>
                              <span className="hidden sm:inline">Sabit</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onTogglePin(note.id);
                              showToast(
                                note.pinned ? 'Not sabitlemesi kaldırıldı.' : 'Not başa sabitlendi.'
                              );
                            }}
                            title={note.pinned ? 'Sabitlemeyi Kaldır' : 'Başa Sabitle'}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/70 transition-colors cursor-pointer"
                          >
                            <span
                              className={`material-symbols-outlined text-[18px] ${
                                note.pinned ? 'text-error' : ''
                              }`}
                              style={
                                note.pinned ? { fontVariationSettings: "'FILL' 1" } : undefined
                              }
                            >
                              push_pin
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEditStart(note)}
                            title="Notu Düzenle"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/70 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(note)}
                            title="Notu Sil"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </div>

                      <h3 className="text-[19px] text-on-surface font-bold tracking-tight mb-2 leading-snug">
                        {note.title}
                      </h3>

                      <p className="text-[14px] text-on-surface/90 leading-relaxed whitespace-pre-line mb-4">
                        {note.content}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-black/5 text-on-surface-variant">
                      <div className="flex items-center gap-1 text-[11px] font-semibold">
                        <span className="material-symbols-outlined text-[14px]">schedule</span>
                        <span>{note.displayDate}</span>
                      </div>
                      <span className="text-[11px] font-bold opacity-60">
                        #{note.id.toUpperCase()}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-[0_20px_25px_-5px_rgba(30,27,75,0.12)] flex flex-col gap-4">
            <div className="flex items-center gap-3 text-error">
              <div className="w-10 h-10 rounded-xl bg-error-container/60 flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">delete_forever</span>
              </div>
              <div>
                <h4 className="text-[18px] font-bold text-on-surface">
                  Notu Silmek Üzeresiniz
                </h4>
                <span className="text-[12px] text-on-surface-variant">
                  Bu işlem geri alınamaz
                </span>
              </div>
            </div>
            <p className="text-[14px] text-on-surface-variant bg-surface-container-low p-3 rounded-xl italic">
              &ldquo;{deleteTarget.title}&rdquo;
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(deleteTarget.id);
                  setDeleteTarget(null);
                  showToast('Not defterinden silindi.');
                }}
                className="px-4 py-2 rounded-xl bg-error text-on-error text-[13px] font-semibold hover:bg-error/90 transition-colors shadow-sm cursor-pointer"
              >
                Evet, Notu Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
