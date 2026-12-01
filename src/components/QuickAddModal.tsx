import React, { useEffect } from 'react';
import { PageRoute } from '../types';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  onSelectAction: (action: 'assignment' | 'resource' | 'note') => void;
  onNavigate?: (route: PageRoute) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  onClose,
  onSelectAction,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl p-6 shadow-xl flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">add_circle</span>
            </div>
            <div>
              <h3 className="text-[18px] font-bold text-primary">Hızlı İçerik Oluştur</h3>
              <p className="text-[13px] text-on-surface-variant">
                Eklemek istediğiniz içerik türünü seçin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={() => onSelectAction('assignment')}
            className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl bg-secondary text-on-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">assignment_add</span>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[15px] font-bold text-on-surface block group-hover:text-secondary transition-colors">
                Yeni Ders / Ödev Ata
              </span>
              <span className="text-[13px] text-on-surface-variant">
                Sınıflara YouTube video, PDF föy veya yaprak test görevi tanımlayın.
              </span>
            </div>
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              arrow_forward
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectAction('resource')}
            className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">folder_shared</span>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[15px] font-bold text-on-surface block group-hover:text-secondary transition-colors">
                Yeni Ders Kaynağı Ekle
              </span>
              <span className="text-[13px] text-on-surface-variant">
                Materyal deposuna video, döküman, GeoGebra veya özet sayfası ekleyin.
              </span>
            </div>
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              arrow_forward
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectAction('note')}
            className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors text-left cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">edit_note</span>
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[15px] font-bold text-on-surface block group-hover:text-secondary transition-colors">
                Not Defterine Yeni Not Ekle
              </span>
              <span className="text-[13px] text-on-surface-variant">
                Veli görüşmesi, acil hatırlatma veya ders planı notu kaydedin.
              </span>
            </div>
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
