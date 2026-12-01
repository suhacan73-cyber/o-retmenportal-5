import React, { useState } from 'react';
import { PortalSettings } from '../types';
import { TEACHER_AVATAR_URL } from '../data/initialData';
import { PortalImage } from './PortalImage';

interface AyarlarViewProps {
  settings: PortalSettings;
  onUpdateSettings: (next: PortalSettings) => void;
  onExportData: () => void;
  onResetAllData: () => void;
  showToast: (message: string) => void;
}

export const AyarlarView: React.FC<AyarlarViewProps> = ({
  settings,
  onUpdateSettings,
  onExportData,
  onResetAllData,
  showToast,
}) => {
  const [form, setForm] = useState<PortalSettings>(settings);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    showToast('Portal ve profil ayarları kaydedildi.');
  };

  return (
    <div className="flex flex-col w-full gap-6 max-w-5xl">
      {/* Header Banner */}
      <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <PortalImage
            src={TEACHER_AVATAR_URL}
            alt={form.teacherName}
            className="w-16 h-16 rounded-full object-cover shrink-0 ring-2 ring-secondary/20"
            fallbackText="HÖ"
            fallbackClassName="w-16 h-16 rounded-full bg-secondary text-on-secondary"
          />
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
              Öğretmen Profili &amp; Sistem Tercihleri
            </span>
            <h1 className="text-[26px] sm:text-[28px] font-bold text-primary tracking-tight leading-tight">
              Portal Ayarları
            </h1>
            <p className="text-[14px] text-on-surface-variant">
              Akademik dönem bilgileri, bildirim tercihleri ve yerel yedekleme yönetimi.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile & Academic Settings Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4"
        >
          <h2 className="text-[18px] font-semibold text-primary">
            Eğitmen &amp; Dönem Bilgileri
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">Ad Soyad / Unvan</label>
              <input
                type="text"
                required
                value={form.teacherName}
                onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">Branş</label>
              <input
                type="text"
                required
                value={form.branchTitle}
                onChange={(e) => setForm({ ...form, branchTitle: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">Kurum Adı</label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">E-Posta</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">Aktif Dönem</label>
              <input
                type="text"
                value={form.activeTerm}
                onChange={(e) => setForm({ ...form, activeTerm: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-semibold text-on-surface">
                Müfredat Haftası
              </label>
              <input
                type="text"
                value={form.curriculumWeek}
                onChange={(e) => setForm({ ...form, curriculumWeek: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-surface-container flex flex-col gap-3">
            <h3 className="text-[15px] font-semibold text-primary">
              Bildirim ve Görünüm Tercihleri
            </h3>

            <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
              <div>
                <span className="text-[14px] font-semibold text-on-surface block">
                  Canlı Saatte Saniye Gösterimi
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  Üst çubuk ve ana ekrandaki saatte saniyeleri göster
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.showClockSeconds}
                onChange={(e) => setForm({ ...form, showClockSeconds: e.target.checked })}
                className="w-5 h-5 accent-secondary cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low cursor-pointer">
              <div>
                <span className="text-[14px] font-semibold text-on-surface block">
                  Ödev Teslim Bildirimleri
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  Öğrenci teslim oranı eşiği düştüğünde uyarı göster
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.notifyOnSubmission}
                onChange={(e) => setForm({ ...form, notifyOnSubmission: e.target.checked })}
                className="w-5 h-5 accent-secondary cursor-pointer"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold hover:bg-on-secondary-container transition-colors cursor-pointer"
            >
              Ayarları Kaydet
            </button>
          </div>
        </form>

        {/* Storage & Backup Column */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-primary-container text-on-primary rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-bold text-secondary-fixed">
                Bulut &amp; Yerel Depolama
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/10">
                %28 Kullanım
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-[30px] font-bold tabular-nums">14.2 GB</span>
              <span className="text-[13px] text-on-primary/70 tabular-nums">
                50 GB Kota
              </span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-2 overflow-hidden">
              <div className="bg-secondary-fixed h-2 rounded-full w-[28%]" />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 text-[12px]">
              <div className="p-2.5 rounded-xl bg-white/10">
                <span className="block text-white/70">Videolar</span>
                <span className="font-bold tabular-nums">8.4 GB</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <span className="block text-white/70">PDF Föyler</span>
                <span className="font-bold tabular-nums">4.6 GB</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <span className="block text-white/70">Notlar</span>
                <span className="font-bold tabular-nums">1.2 GB</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-3">
            <h3 className="text-[18px] font-semibold text-primary">Veri Yedekleme &amp; Sıfırlama</h3>
            <p className="text-[13px] text-on-surface-variant">
              Tüm ders kayıtlarınızı, kaynaklarınızı ve notlarınızı JSON dosyası olarak dışa
              aktarabilirsiniz.
            </p>
            <button
              type="button"
              onClick={onExportData}
              className="w-full py-2.5 px-4 rounded-xl bg-surface-container text-primary text-[14px] font-semibold hover:bg-surface-container-high transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              Portal Verilerini Dışa Aktar (JSON)
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-error-container/60 text-on-error-container text-[14px] font-semibold hover:bg-error-container transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              Varsayılan Verilere Sıfırla
            </button>
          </div>
        </div>
      </div>

      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmResetOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4">
            <h4 className="text-[18px] font-bold text-on-surface">
              Varsayılan Verilere Sıfırlansın mı?
            </h4>
            <p className="text-[14px] text-on-surface-variant">
              Eklediğiniz özel notlar, ödevler ve ders kaynakları ilk kurulum verilerine geri
              döndürülecektir.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[13px] font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmResetOpen(false);
                  showToast('Portal verileri varsayılan duruma sıfırlandı.');
                }}
                className="px-4 py-2 rounded-xl bg-error text-on-error text-[13px] font-semibold cursor-pointer"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
