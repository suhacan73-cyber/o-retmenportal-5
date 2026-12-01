import React, { useMemo, useRef, useState } from 'react';
import { PageRoute, ReminderItem, ResourceItem, ResourceType, ScheduleSession } from '../types';
import { PortalImage } from './PortalImage';

interface DersKaynaklariViewProps {
  resources: ResourceItem[];
  reminders: ReminderItem[];
  scheduleSessions: ScheduleSession[];
  onAddResource: (resource: Omit<ResourceItem, 'id'>) => void;
  onUpdateResource: (resource: ResourceItem) => void;
  onDeleteResource: (id: string) => void;
  onAddReminder: (reminder: Omit<ReminderItem, 'id'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onNavigate: (route: PageRoute) => void;
  showToast: (message: string) => void;
}

const WEEK_SELECTOR = [
  { key: '20', label: 'Pzt', num: '20' },
  { key: '21', label: 'Sal', num: '21' },
  { key: '22', label: 'Çar', num: '22' },
  { key: '23', label: 'Per', num: '23' },
  { key: '24', label: 'Cum', num: '24' },
];

export const DersKaynaklariView: React.FC<DersKaynaklariViewProps> = ({
  resources,
  reminders,
  scheduleSessions,
  onAddResource,
  onUpdateResource,
  onDeleteResource,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onNavigate,
  showToast,
}) => {
  const [formCollapsed, setFormCollapsed] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<ResourceType>('video');
  const [formCourse, setFormCourse] = useState('8-A Matematik');
  const [formUrl, setFormUrl] = useState('');
  const [formPublished, setFormPublished] = useState(true);
  const [titlePlaceholder, setTitlePlaceholder] = useState(
    'Örn: 8. Sınıf Geometri Çokgenler Özeti'
  );

  const [filterType, setFilterType] = useState<'all' | ResourceType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'newest' | 'popular'>('newest');
  const [selectedDayKey, setSelectedDayKey] = useState('24');

  // Reminder Add Form Modal/Inline
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remDesc, setRemDesc] = useState('');
  const [remDue, setRemDue] = useState('Bugün 16:00');

  // Resource Preview & Delete Confirm Modal
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResourceItem | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const formSectionRef = useRef<HTMLElement>(null);

  const focusForm = (typeValue?: ResourceType, placeholder?: string) => {
    setFormCollapsed(false);
    setEditingResource(null);
    if (typeValue) setFormType(typeValue);
    if (placeholder) setTitlePlaceholder(placeholder);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      titleInputRef.current?.focus();
    }, 60);
  };

  const filteredResources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = resources.filter((item) => {
      const matchesType = filterType === 'all' || item.type === filterType;
      const matchesQuery =
        !q ||
        `${item.title} ${item.course} ${item.description}`.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });

    if (sortMode === 'popular') {
      return [...list].sort((a, b) => b.metricCount - a.metricCount);
    }
    return list;
  }, [resources, filterType, searchQuery, sortMode]);

  const daySessions = useMemo(
    () => scheduleSessions.filter((s) => s.dayKey === selectedDayKey),
    [scheduleSessions, selectedDayKey]
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const todayLabel = new Date().toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    if (editingResource) {
      onUpdateResource({
        ...editingResource,
        title: formTitle.trim(),
        type: formType,
        course: formCourse,
        url: formUrl.trim() || '#',
        publishedToBoard: formPublished,
      });
      setEditingResource(null);
      showToast('Ders kaynağı güncellendi.');
    } else {
      const verb =
        formType === 'video'
          ? 'izlendi'
          : formType === 'pdf'
            ? 'indirildi'
            : formType === 'link'
              ? 'tıklanma'
              : 'okundu';

      onAddResource({
        type: formType,
        title: formTitle.trim(),
        course: formCourse,
        dateLabel: todayLabel,
        description: `${formUrl.trim()} bağlantısı üzerinden öğrencilerin erişimine açılmıştır.`,
        url: formUrl.trim() || '#',
        metricCount: 0,
        metricVerb: verb,
        durationOrMeta: formType === 'pdf' ? 'PDF / 1.2 MB' : formType === 'note' ? 'Yeni Ders Özeti' : undefined,
        domainOrPages: formType === 'pdf' ? 'Yeni Kayıt' : undefined,
        readProgress: formType === 'note' ? 15 : undefined,
        publishedToBoard: formPublished,
      });
      showToast('Yeni ders kaynağı başarıyla eklendi.');
    }

    setFormTitle('');
    setFormUrl('');
  };

  const handleStartEdit = (item: ResourceItem) => {
    setFormCollapsed(false);
    setEditingResource(item);
    setFormTitle(item.title);
    setFormType(item.type);
    setFormCourse(item.course);
    setFormUrl(item.url);
    setFormPublished(item.publishedToBoard ?? true);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => titleInputRef.current?.focus(), 100);
  };

  const handleCopyLink = async (item: ResourceItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      showToast('Kaynak bağlantısı panoya kopyalandı.');
    } catch {
      showToast('Bağlantı paylaşım için hazırlandı.');
    }
  };

  const handleReminderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    onAddReminder({
      title: remTitle.trim(),
      description: remDesc.trim() || 'Öğretmen hatırlatma kaydı.',
      dueLabel: remDue.trim() || 'Bugün',
      urgency: 'secondary',
      completed: false,
    });
    setRemTitle('');
    setRemDesc('');
    setShowAddReminder(false);
    showToast('Hatırlatıcı eklendi.');
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Hero Banner */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-20 w-80 h-80 rounded-full bg-primary-fixed/30 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex items-center gap-1.5 text-secondary">
              <span className="material-symbols-outlined text-[18px]">folder_special</span>
              <span className="text-[11px] uppercase tracking-wider font-bold">
                Öğretim Materyalleri Deposu
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] leading-tight font-bold text-primary tracking-tight">
              Ders Kaynakları &amp; Bağlantı Yönetimi
            </h1>
            <p className="text-[15px] text-on-surface-variant">
              Öğrencileriniz için dökümanlar, video linkleri, web sayfaları ve interaktif
              bağlantılar oluşturun ve paylaşın.
            </p>
          </div>

          <div className="flex items-center gap-2.5 bg-surface-container-low p-2 rounded-xl shrink-0">
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-surface-container-lowest shadow-sm">
              <span className="material-symbols-outlined text-secondary text-[20px]">
                inventory_2
              </span>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-on-surface-variant leading-none">
                  Toplam Kaynak
                </span>
                <span className="text-[14px] font-bold text-on-surface leading-tight mt-1 tabular-nums">
                  {resources.length + 24} Materyal
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-surface-container-lowest shadow-sm">
              <span className="material-symbols-outlined text-on-tertiary-container text-[20px]">
                visibility
              </span>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-on-surface-variant leading-none">
                  Bu Hafta Erişim
                </span>
                <span className="text-[14px] font-bold text-on-surface leading-tight mt-1 tabular-nums">
                  1,420 Görüntüleme
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Toolbar & Filter Hub */}
      <div className="flex flex-col gap-4 bg-surface-container-lowest p-4 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => focusForm(undefined, 'Örn: 8. Sınıf Geometri Çokgenler Özeti')}
              className="flex items-center gap-1.5 py-2 px-5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold shadow-sm hover:opacity-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>+ Yeni Kaynak Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => focusForm('link', 'Örn: Khan Academy Matematik Etkileşimli Modül')}
              className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-primary-container text-on-primary text-[14px] font-semibold hover:bg-primary transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">link</span>
              <span>+ Yeni Link / Bağlantı Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => focusForm('pdf', 'Örn: LGS Fen Bilimleri Çalışma Fasikülü')}
              className="flex items-center gap-1.5 py-2 px-4 rounded-xl bg-surface-container-high text-on-surface text-[14px] font-semibold hover:bg-surface-container transition-all cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">post_add</span>
              <span>+ Yeni Döküman / Sayfa Ekle</span>
            </button>
          </div>

          <div className="relative flex-1 min-w-[240px] max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[20px] text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ders konusu, anahtar kelime veya dosya adı ara..."
              className="w-full pl-10 pr-4 py-2 bg-surface-container-low rounded-xl text-on-surface placeholder:text-outline text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 transition-colors"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { id: 'all', label: 'Tümü', icon: 'apps', iconColor: '' },
              { id: 'video', label: 'YouTube & Video', icon: 'smart_display', iconColor: 'text-error' },
              { id: 'pdf', label: 'PDF & Döküman', icon: 'picture_as_pdf', iconColor: 'text-secondary' },
              { id: 'link', label: 'Web Bağlantıları & Testler', icon: 'link', iconColor: 'text-primary' },
              { id: 'note', label: 'Ders Notları', icon: 'sticky_note_2', iconColor: 'text-on-tertiary-container' },
            ] as const
          ).map((tab) => {
            const active = filterType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[16px] ${
                    active ? 'text-on-primary' : tab.iconColor
                  }`}
                >
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
                {tab.id === 'all' && (
                  <span
                    className={`ml-1 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                      active ? 'bg-surface-container-lowest/20' : 'bg-surface-container'
                    }`}
                  >
                    {resources.length + 4}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT 8 COLS */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* Collapsible Form */}
          <section
            ref={formSectionRef}
            className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm transition-all"
          >
            <div className="flex items-center justify-between pb-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-secondary-container/50 flex items-center justify-center text-on-secondary-container">
                  <span className="material-symbols-outlined text-[20px]">
                    {editingResource ? 'edit_document' : 'add_box'}
                  </span>
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-on-surface">
                    {editingResource ? 'Kaynağı Düzenle' : 'Hızlı Yeni Kaynak Ekle'}
                  </h2>
                  <p className="text-[13px] text-on-surface-variant">
                    Saniyeler içinde yeni ders materyalini sisteme dahil edin
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFormCollapsed((c) => !c)}
                aria-label="Formu daralt veya aç"
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {formCollapsed ? 'expand_more' : 'expand_less'}
                </span>
              </button>
            </div>

            {!formCollapsed && (
              <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="resource-form-title"
                      className="text-[13px] font-semibold text-on-surface"
                    >
                      Kaynak Başlığı
                    </label>
                    <input
                      ref={titleInputRef}
                      id="resource-form-title"
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder={titlePlaceholder}
                      className="w-full px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 shadow-sm"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="resource-form-type"
                      className="text-[13px] font-semibold text-on-surface"
                    >
                      Kaynak Türü
                    </label>
                    <div className="relative">
                      <select
                        id="resource-form-type"
                        value={formType}
                        onChange={(e) => setFormType(e.target.value as ResourceType)}
                        className="w-full appearance-none px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:bg-surface-container-lowest shadow-sm pr-9 cursor-pointer"
                      >
                        <option value="video">YouTube Videosu</option>
                        <option value="pdf">PDF / Döküman</option>
                        <option value="link">Web Linki / Simülasyon</option>
                        <option value="note">Çalışma Sayfası / Özet</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 text-[18px] text-outline pointer-events-none">
                        expand_more
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="resource-form-course"
                      className="text-[13px] font-semibold text-on-surface"
                    >
                      İlgili Ders / Sınıf
                    </label>
                    <div className="relative">
                      <select
                        id="resource-form-course"
                        value={formCourse}
                        onChange={(e) => setFormCourse(e.target.value)}
                        className="w-full appearance-none px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:bg-surface-container-lowest shadow-sm pr-9 cursor-pointer"
                      >
                        <option value="8-A Matematik">8-A Matematik (LGS Hazırlık)</option>
                        <option value="8-B Matematik">8-B Matematik</option>
                        <option value="7-C Fen Bilimleri">7-C Fen Bilimleri</option>
                        <option value="Tüm 8. Sınıflar">Tüm 8. Sınıflar Ortak</option>
                        <option value="Özel Çalışma Grubu">Olimpiyat Hazırlık Grubu</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 text-[18px] text-outline pointer-events-none">
                        school
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="resource-form-url"
                      className="text-[13px] font-semibold text-on-surface"
                    >
                      URL veya Dosya Bağlantısı
                    </label>
                    <div className="relative">
                      <input
                        id="resource-form-url"
                        type="text"
                        required
                        value={formUrl}
                        onChange={(e) => setFormUrl(e.target.value)}
                        placeholder="https://youtube.com/watch?... veya dosya.pdf"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/30 shadow-sm"
                      />
                      <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
                        attachment
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formPublished}
                      onChange={(e) => setFormPublished(e.target.checked)}
                      className="w-4 h-4 rounded bg-surface-container-low text-secondary accent-secondary"
                    />
                    <span className="text-[12px] font-semibold text-on-surface-variant">
                      Öğrenci bildirim panosunda hemen yayınla
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingResource(null);
                        setFormTitle('');
                        setFormUrl('');
                      }}
                      className="px-4 py-2 rounded-xl bg-surface-container-low text-on-surface-variant text-[13px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold shadow-sm hover:bg-on-secondary-container transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">publish</span>
                      <span>{editingResource ? 'Güncelle' : 'Kaynak Ekle'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </section>

          {/* Active Resource Cards Grid */}
          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[20px] font-semibold text-on-surface">
                  Yayınlanan Ders Kaynakları
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-bold tabular-nums">
                  {filteredResources.length} Aktif Kayıt
                </span>
              </div>
              <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
                <span>Sıralama:</span>
                <button
                  type="button"
                  onClick={() =>
                    setSortMode((m) => (m === 'newest' ? 'popular' : 'newest'))
                  }
                  className="font-bold text-primary hover:underline cursor-pointer"
                >
                  {sortMode === 'newest' ? 'Son Eklenenler' : 'En Çok Görüntülenen'}
                </button>
              </div>
            </div>

            {filteredResources.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-2xl p-12 text-center shadow-sm flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-[36px] text-outline">
                  folder_off
                </span>
                <h3 className="text-[18px] font-semibold text-on-surface">
                  Eşleşen Ders Kaynağı Bulunamadı
                </h3>
                <p className="text-[13px] text-on-surface-variant">
                  Arama terimini temizleyebilir veya yeni kaynak ekleyebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterType('all');
                    setSearchQuery('');
                  }}
                  className="mt-2 px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold cursor-pointer"
                >
                  Filtreleri Sıfırla
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredResources.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col justify-between bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    <div>
                      {/* Card Visual Header */}
                      {item.type === 'video' && item.thumbnailUrl ? (
                        <div className="relative w-full h-44 bg-surface-container overflow-hidden">
                          <PortalImage
                            src={item.thumbnailUrl}
                            alt={item.thumbnailAlt || item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            fallbackIcon="smart_display"
                          />
                          <div className="absolute inset-0 bg-primary/30 flex items-center justify-center backdrop-blur-[1px]">
                            <button
                              type="button"
                              onClick={() => setPreviewResource(item)}
                              aria-label="Videoyu Önizle"
                              className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer"
                            >
                              <span
                                className="material-symbols-outlined text-[28px]"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                play_arrow
                              </span>
                            </button>
                          </div>
                          {item.durationOrMeta && (
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-primary/90 text-on-primary text-[11px] font-bold backdrop-blur-md">
                              {item.durationOrMeta}
                            </span>
                          )}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">
                              smart_display
                            </span>
                            YouTube Video
                          </span>
                        </div>
                      ) : item.type === 'link' && item.thumbnailUrl ? (
                        <div className="relative w-full h-44 bg-surface-container overflow-hidden">
                          <PortalImage
                            src={item.thumbnailUrl}
                            alt={item.thumbnailAlt || item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            fallbackIcon="language"
                          />
                          <div className="absolute inset-0 bg-primary/20 backdrop-blur-[0.5px]" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">language</span>
                            İnteraktif Web Aracı
                          </span>
                          {item.domainOrPages && (
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-surface-container-lowest/90 text-[11px] text-on-surface font-semibold backdrop-blur-sm">
                              {item.domainOrPages}
                            </span>
                          )}
                        </div>
                      ) : item.type === 'note' ? (
                        <div className="relative w-full h-44 bg-surface-container-low flex flex-col justify-center px-6 py-4">
                          <div className="flex items-center gap-1.5 mb-2 text-on-tertiary-container">
                            <span className="material-symbols-outlined text-[24px]">menu_book</span>
                            <span className="text-[11px] font-bold uppercase tracking-wider">
                              Haftalık Bülten
                            </span>
                          </div>
                          <div className="text-[14px] font-bold text-on-surface line-clamp-1">
                            {item.durationOrMeta || item.title}
                          </div>
                          <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
                            <div
                              className="bg-secondary h-1.5 rounded-full"
                              style={{ width: `${item.readProgress ?? 75}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-on-surface-variant mt-1">
                            Öğrenci okuma oranı %{item.readProgress ?? 75}
                          </span>
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-[11px] font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span>
                            Çalışma Notu
                          </span>
                        </div>
                      ) : (
                        <div className="relative w-full h-44 bg-surface-container-low flex flex-col items-center justify-center p-4">
                          <div className="w-16 h-16 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary group-hover:scale-110 transition-transform">
                            <span className="material-symbols-outlined text-[36px]">
                              {item.type === 'pdf'
                                ? 'picture_as_pdf'
                                : item.type === 'video'
                                  ? 'smart_display'
                                  : 'language'}
                            </span>
                          </div>
                          <span className="mt-2 text-[12px] font-bold text-on-surface">
                            {item.durationOrMeta || 'Ders Materyali'}
                          </span>
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                              item.type === 'video'
                                ? 'bg-error-container text-on-error-container'
                                : item.type === 'link'
                                  ? 'bg-primary-fixed text-on-primary-fixed'
                                  : 'bg-secondary-container text-on-secondary-container'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">
                              {item.type === 'video'
                                ? 'smart_display'
                                : item.type === 'link'
                                  ? 'language'
                                  : 'description'}
                            </span>
                            {item.type === 'video'
                              ? 'YouTube Video'
                              : item.type === 'link'
                                ? 'Web Bağlantısı'
                                : 'PDF Dökümanı'}
                          </span>
                          {item.domainOrPages && (
                            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-surface-container-lowest text-[11px] text-on-surface-variant shadow-sm">
                              {item.domainOrPages}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Card Body */}
                      <div className="p-4 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                          <span className="text-secondary font-bold">{item.course}</span>
                          <span>{item.dateLabel}</span>
                        </div>
                        <h3 className="text-[18px] font-semibold text-on-surface group-hover:text-secondary transition-colors line-clamp-2 leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-[13px] text-on-surface-variant line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div className="px-4 pb-4 pt-2 flex items-center justify-between bg-surface-container-lowest">
                      <div className="flex items-center gap-1.5 text-on-surface-variant text-[11px] tabular-nums">
                        <span className="material-symbols-outlined text-[18px] text-outline">
                          {item.type === 'pdf'
                            ? 'download'
                            : item.type === 'link'
                              ? 'ads_click'
                              : 'visibility'}
                        </span>
                        <span className="font-semibold text-on-surface">{item.metricCount}</span>{' '}
                        {item.metricVerb}
                      </div>

                      <div className="flex items-center gap-1">
                        {item.type === 'pdf' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewResource(item);
                              showToast(`${item.title} indiriliyor...`);
                            }}
                            title="Dosyayı İndir"
                            className="p-2 rounded-xl text-secondary hover:bg-secondary-container/40 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              file_download
                            </span>
                          </button>
                        ) : item.type === 'note' ? (
                          <button
                            type="button"
                            onClick={() => setPreviewResource(item)}
                            title="Notu Aç"
                            className="p-2 rounded-xl text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[20px]">menu_book</span>
                          </button>
                        ) : (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Bağlantıyı Aç"
                            className="p-2 rounded-xl text-on-surface-variant hover:text-secondary hover:bg-surface-container-low transition-colors"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              open_in_new
                            </span>
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            item.type === 'pdf'
                              ? setPreviewResource(item)
                              : item.type === 'note'
                                ? showToast('Yazdırma görünümü hazırlandı.')
                                : handleCopyLink(item)
                          }
                          title={
                            item.type === 'pdf'
                              ? 'Görüntüle'
                              : item.type === 'note'
                                ? 'Yazdır / İndir'
                                : 'Bağlantıyı Kopyala'
                          }
                          className="p-2 rounded-xl text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {item.type === 'pdf'
                              ? 'visibility'
                              : item.type === 'note'
                                ? 'print'
                                : item.type === 'link'
                                  ? 'content_copy'
                                  : 'share'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          title="Düzenle"
                          className="p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Sil"
                          className="p-2 rounded-xl text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT SIDEBAR (4 COLS) */}
        <aside className="xl:col-span-4 flex flex-col gap-6">
          {/* Schedule & Calendar */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">
                  calendar_today
                </span>
                <h2 className="text-[18px] font-semibold text-on-surface">
                  Ders Programı &amp; Takvim
                </h2>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-bold">
                {selectedDayKey === '24' ? 'Bugün' : `${selectedDayKey} Mayıs`}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1 text-center bg-surface-container-low p-1.5 rounded-xl">
              {WEEK_SELECTOR.map((day) => {
                const active = selectedDayKey === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setSelectedDayKey(day.key)}
                    className={`flex flex-col py-1.5 rounded-lg transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'bg-primary-container text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-container-lowest'
                    }`}
                  >
                    <span className={`text-[11px] ${active ? 'opacity-80' : ''}`}>{day.label}</span>
                    <span className="text-[14px] font-bold">{day.num}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-wider text-outline font-semibold">
                {selectedDayKey === '24' ? 'Bugünkü Oturumlar' : `${selectedDayKey} Mayıs Oturumları`}
              </div>

              {daySessions.map((sess) => (
                <div
                  key={sess.id}
                  className="p-3.5 rounded-xl bg-surface-container-low flex items-start justify-between gap-2.5 hover:bg-surface-container transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-1.5 h-10 rounded-full shrink-0 ${
                        sess.accentColor === 'secondary'
                          ? 'bg-secondary'
                          : sess.accentColor === 'primary'
                            ? 'bg-primary-container'
                            : 'bg-on-tertiary-container'
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="text-[14px] font-semibold text-on-surface block leading-tight">
                        {sess.title}
                      </span>
                      <span className="text-[13px] text-on-surface-variant block truncate">
                        {sess.topic}
                      </span>
                      <span
                        className={`text-[11px] font-semibold block mt-1 ${
                          sess.accentColor === 'secondary'
                            ? 'text-secondary'
                            : sess.accentColor === 'primary'
                              ? 'text-primary'
                              : 'text-on-tertiary-container'
                        }`}
                      >
                        {sess.location}
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-on-surface bg-surface-container-lowest px-2 py-1 rounded-lg shadow-sm tabular-nums shrink-0">
                    {sess.time}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Teacher Reminders */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error text-[22px]">
                  notification_important
                </span>
                <h2 className="text-[18px] font-semibold text-on-surface">
                  Öğretmen Hatırlatıcıları
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddReminder((s) => !s)}
                aria-label="Hatırlatıcı Ekle"
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showAddReminder ? 'close' : 'add'}
                </span>
              </button>
            </div>

            {showAddReminder && (
              <form
                onSubmit={handleReminderSubmit}
                className="p-3 rounded-xl bg-surface-container-low flex flex-col gap-2"
              >
                <input
                  type="text"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Hatırlatma başlığı..."
                  className="px-3 py-2 rounded-lg bg-surface-container-lowest text-[13px] text-on-surface focus:outline-none"
                />
                <input
                  type="text"
                  value={remDesc}
                  onChange={(e) => setRemDesc(e.target.value)}
                  placeholder="Kısa açıklama..."
                  className="px-3 py-2 rounded-lg bg-surface-container-lowest text-[13px] text-on-surface focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={remDue}
                    onChange={(e) => setRemDue(e.target.value)}
                    placeholder="Zaman"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-[12px] text-on-surface focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-[12px] font-semibold cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-2.5">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`p-4 rounded-xl flex items-start gap-2.5 transition-opacity ${
                    rem.urgency === 'error' ? 'bg-error-container/30' : 'bg-surface-container-low'
                  } ${rem.completed ? 'opacity-60' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleReminder(rem.id)}
                    title={rem.completed ? 'Tamamlanmadı İşaretle' : 'Tamamlandı İşaretle'}
                    className="mt-0.5 cursor-pointer shrink-0"
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] ${
                        rem.completed
                          ? 'text-on-tertiary-container'
                          : rem.urgency === 'error'
                            ? 'text-error'
                            : rem.urgency === 'secondary'
                              ? 'text-secondary'
                              : 'text-primary'
                      }`}
                    >
                      {rem.completed
                        ? 'task_alt'
                        : rem.urgency === 'error'
                          ? 'timer'
                          : rem.urgency === 'secondary'
                            ? 'share'
                            : 'check_circle'}
                    </span>
                  </button>

                  <div className="flex flex-col flex-1 min-w-0">
                    <span
                      className={`text-[14px] font-bold text-on-surface leading-tight ${
                        rem.completed ? 'line-through' : ''
                      }`}
                    >
                      {rem.title}
                    </span>
                    <p className="text-[13px] text-on-surface-variant mt-0.5">{rem.description}</p>
                    <span
                      className={`text-[11px] font-bold mt-1 ${
                        rem.urgency === 'error' ? 'text-error' : 'text-on-surface-variant'
                      }`}
                    >
                      {rem.dueLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteReminder(rem.id)}
                    title="Hatırlatıcıyı Kaldır"
                    className="p-1 rounded-lg text-outline hover:text-error cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Storage Card */}
          <section className="bg-primary-container text-on-primary rounded-2xl p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-secondary/20 rounded-full blur-xl pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider font-bold text-secondary-fixed">
                Bulut Depolama Alanı
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-on-primary/10">
                MEB MEBBİS Entegre
              </span>
            </div>

            <div className="relative z-10 flex flex-col gap-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[28px] font-bold tabular-nums">14.2 GB</span>
                <span className="text-[12px] text-on-primary/70 tabular-nums">
                  50 GB Kullanılabilir
                </span>
              </div>
              <div className="w-full bg-on-primary/20 rounded-full h-2 overflow-hidden mt-1">
                <div className="bg-secondary-fixed h-2 rounded-full w-[28%]" />
              </div>
            </div>

            <p className="relative z-10 text-[13px] text-on-primary/80 leading-relaxed">
              Öğrenci ödev teslimleri ve PDF sınav fasikülleri için yeterli alanınız bulunmaktadır.
            </p>

            <button
              type="button"
              onClick={() => onNavigate('ayarlar')}
              className="relative z-10 w-full py-2.5 rounded-xl bg-on-primary text-primary text-[13px] font-semibold hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              Depolama Ayarlarını Görüntüle
            </button>
          </section>
        </aside>
      </div>

      {/* RESOURCE PREVIEW MODAL */}
      {previewResource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewResource(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                  {previewResource.course} • {previewResource.dateLabel}
                </span>
                <h3 className="text-[20px] font-bold text-primary mt-1">
                  {previewResource.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewResource(null)}
                className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low text-[14px] text-on-surface leading-relaxed">
              {previewResource.description}
              {previewResource.type === 'note' && (
                <div className="mt-3 pt-3 border-t border-surface-container text-[13px] text-on-surface-variant">
                  <strong>Kazanım Özeti:</strong> Sabit makara kuvvetin yönünü değiştirir, hareketli
                  makara kuvvetten 2 kat kazanç sağlarken yoldan 2 kat kayba neden olur.
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCopyLink(previewResource)}
                className="px-4 py-2 rounded-xl bg-surface-container text-primary text-[13px] font-semibold hover:bg-surface-container-high cursor-pointer"
              >
                Bağlantıyı Kopyala
              </button>
              {previewResource.url && previewResource.url !== '#note-summary' && (
                <a
                  href={previewResource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container"
                >
                  Dış Bağlantıda Aç
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center gap-3 text-error">
              <div className="w-10 h-10 rounded-xl bg-error-container/60 flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]">delete_forever</span>
              </div>
              <div>
                <h4 className="text-[18px] font-bold text-on-surface">
                  Kaynağı Silmek Üzeresiniz
                </h4>
                <span className="text-[12px] text-on-surface-variant">
                  Bu işlem geri alınamaz
                </span>
              </div>
            </div>
            <p className="text-[14px] text-on-surface-variant bg-surface-container-low p-3 rounded-xl italic">
              &ldquo;{deleteTarget.title}&rdquo;
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[13px] font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteResource(deleteTarget.id);
                  setDeleteTarget(null);
                  showToast('Ders kaynağı silindi.');
                }}
                className="px-4 py-2 rounded-xl bg-error text-on-error text-[13px] font-semibold hover:bg-error/90 cursor-pointer"
              >
                Evet, Kaynağı Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
