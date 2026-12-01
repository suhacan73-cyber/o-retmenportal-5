import React, { useEffect, useState } from 'react';
import { PORTAL_LOGO_URL, TEACHER_AVATAR_URL } from '../data/initialData';
import { PortalImage } from './PortalImage';

export interface AuthUser {
  username: string;
  displayName: string;
  role: string;
}

interface LoginViewProps {
  needsSetup: boolean;
  configuredViaEnv: boolean;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  needsSetup,
  onAuthenticated,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setErrorMsg('Lütfen kullanıcı adı ve şifrenizi girin.');
      return;
    }

    if (needsSetup && password !== confirmPassword) {
      setErrorMsg('Girdiğiniz şifreler eşleşmiyor.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });

      const data = (await response.json()) as {
        token?: string;
        user?: AuthUser;
        error?: string;
      };

      if (!response.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.');
        return;
      }

      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMsg('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
    } finally {
      setSubmitting(false);
    }
  };

  const timeString = now.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dateString = now.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  });

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden">
      {/* Subtle Ambient Background Accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-secondary-container/30 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-[28rem] h-[28rem] rounded-full bg-primary-fixed/40 blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl bg-surface-container-lowest rounded-3xl shadow-[0_24px_60px_rgba(7,2,53,0.10)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT BRAND SHOWCASE PANEL */}
        <div className="lg:col-span-5 bg-gradient-to-br from-primary via-primary-container to-secondary text-on-primary p-8 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
          <div className="absolute -right-14 -bottom-14 w-56 h-56 rounded-full bg-secondary-fixed/15 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 p-1.5">
                <PortalImage
                  src={PORTAL_LOGO_URL}
                  alt="Hasibe Logo"
                  className="w-full h-full object-contain rounded-lg"
                  fallbackText="HÖ"
                  fallbackClassName="w-full h-full text-on-primary"
                />
              </div>
              <div>
                <span className="text-[16px] font-bold tracking-tight block leading-tight">
                  Hasibe Öğretmen Portalı
                </span>
                <span className="text-[11px] text-secondary-fixed font-semibold uppercase tracking-wider">
                  Eğitim &amp; Öğretim Sistemi
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <h1 className="text-[26px] sm:text-[30px] font-extrabold leading-tight tracking-tight text-balance">
                Dijital Öğretmen Çalışma Alanınıza Hoş Geldiniz
              </h1>
              <p className="text-[14px] text-on-primary/80 leading-relaxed">
                Ders programları, haftalık yoklama çizelgeleri, öğrenci izleme analizleri ve
                kişisel notlarınız tek bir güvenli panelde.
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-xs">
                <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                  auto_stories
                </span>
                <div className="min-w-0">
                  <span className="text-[13px] font-bold block">Dersler &amp; Ödev Takibi</span>
                  <span className="text-[11px] text-on-primary/75 block">
                    4 şube için kazanım ve materyal paylaşımı
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-xs">
                <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                  how_to_reg
                </span>
                <div className="min-w-0">
                  <span className="text-[13px] font-bold block">
                    Yoklama &amp; Yıllık Plan Arşivi
                  </span>
                  <span className="text-[11px] text-on-primary/75 block">
                    Haftalık katılım kayıtları ve Drive entegrasyonu
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 backdrop-blur-xs">
                <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                  edit_note
                </span>
                <div className="min-w-0">
                  <span className="text-[13px] font-bold block">Öğretmen Not Defteri</span>
                  <span className="text-[11px] text-on-primary/75 block">
                    Sabitlenen hatırlatıcılar ve veli görüşme notları
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between text-[12px] text-on-primary/80">
            <span className="capitalize truncate">{dateString}</span>
            <span className="font-bold text-secondary-fixed tabular-nums shrink-0">
              {timeString} TRT
            </span>
          </div>
        </div>

        {/* RIGHT AUTH FORM PANEL */}
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto flex flex-col gap-6">
            {/* Header with Teacher Avatar */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <PortalImage
                  src={TEACHER_AVATAR_URL}
                  alt="Hasibe Öğretmen"
                  className="w-14 h-14 rounded-2xl object-cover shadow-sm"
                  fallbackText="HÖ"
                  fallbackClassName="w-14 h-14 rounded-2xl bg-secondary text-on-secondary"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[14px]">lock</span>
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {needsSetup ? 'İlk Çalıştırma Kurulumu' : 'Güvenli Oturum'}
                </span>
                <h2 className="text-[24px] font-bold text-primary tracking-tight leading-tight">
                  {needsSetup ? 'Yönetici Girişi Oluştur' : 'Portal Girişi'}
                </h2>
              </div>
            </div>

            <p className="text-[14px] text-on-surface-variant leading-relaxed">
              {needsSetup
                ? 'Önizleme oturumu için kullanacağınız kullanıcı adı ve şifreyi belirleyin. Bu bilgiler sunucuda şifrelenerek doğrulanır.'
                : 'Öğretmen çalışma alanınıza erişmek için kullanıcı adınızı ve şifrenizi girin.'}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2.5"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-username"
                  className="text-[13px] font-semibold text-on-surface"
                >
                  Kullanıcı Adı
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[19px] text-outline">
                    person
                  </span>
                  <input
                    id="login-username"
                    type="password"
                    required
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-on-surface placeholder:text-outline/70 text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/40 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="text-[13px] font-semibold text-on-surface"
                >
                  Şifre
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[19px] text-outline">
                    lock
                  </span>
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="off"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-on-surface placeholder:text-outline/70 text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/40 transition-all"
                  />
                </div>
              </div>

              {needsSetup && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="login-confirm-password"
                    className="text-[13px] font-semibold text-on-surface"
                  >
                    Şifre Tekrar
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[19px] text-outline">
                      verified_user
                    </span>
                    <input
                      id="login-confirm-password"
                      type="password"
                      required
                      autoComplete="off"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-low text-on-surface placeholder:text-outline/70 text-[14px] focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-secondary/40 transition-all"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full h-12 rounded-xl bg-gradient-to-r from-primary-container to-secondary text-on-primary text-[15px] font-bold shadow-[0_6px_18px_rgba(0,106,97,0.22)] hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {submitting ? 'hourglass_top' : needsSetup ? 'how_to_reg' : 'login'}
                </span>
                <span>
                  {submitting
                    ? 'Doğrulanıyor...'
                    : needsSetup
                      ? 'Hesabı Oluştur ve Giriş Yap'
                      : 'Giriş Yap'}
                </span>
              </button>
            </form>

            <div className="pt-3 border-t border-surface-container flex items-center justify-between text-[12px] text-on-surface-variant">
              <span>Hasibe Öğretmen Portalı</span>
              <span>2024–2025 Eğitim Dönemi</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
