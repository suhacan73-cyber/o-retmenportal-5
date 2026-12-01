import { useCallback, useEffect, useState } from 'react';
import {
  Assignment,
  AttendanceSheet,
  Course,
  NoteItem,
  NotificationItem,
  PageRoute,
  PortalSettings,
  ReminderItem,
  ResourceItem,
  StudentRecord,
} from './types';
import {
  INITIAL_ASSIGNMENTS,
  INITIAL_COURSES,
  INITIAL_NOTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REMINDERS,
  INITIAL_RESOURCES,
  INITIAL_SCHEDULE_SESSIONS,
  INITIAL_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_YOKLAMA_CSV,
} from './data/initialData';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { QuickAddModal } from './components/QuickAddModal';
import { DerslerimView } from './components/DerslerimView';
import { DersKaynaklariView } from './components/DersKaynaklariView';
import { NotDefterimView } from './components/NotDefterimView';
import { OgrenciIzlemeView } from './components/OgrenciIzlemeView';
import { AyarlarView } from './components/AyarlarView';
import { YoklamaView, parseYoklamaCsv } from './components/YoklamaView';
import { AuthUser, LoginView } from './components/LoginView';

const STORAGE_KEY = 'hasibe_ogretmen_portal_v1';

interface PersistedState {
  courses: Course[];
  assignments: Assignment[];
  resources: ResourceItem[];
  reminders: ReminderItem[];
  notes: NoteItem[];
  students: StudentRecord[];
  notifications: NotificationItem[];
  settings: PortalSettings;
  attendance: AttendanceSheet;
}

function loadInitialState(): PersistedState {
  const defaultAttendance = parseYoklamaCsv(INITIAL_YOKLAMA_CSV);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        courses: parsed.courses?.length ? parsed.courses : INITIAL_COURSES,
        assignments: parsed.assignments ?? INITIAL_ASSIGNMENTS,
        resources: parsed.resources ?? INITIAL_RESOURCES,
        reminders: parsed.reminders ?? INITIAL_REMINDERS,
        notes: parsed.notes ?? INITIAL_NOTES,
        students: parsed.students?.length ? parsed.students : INITIAL_STUDENTS,
        notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
        settings: parsed.settings
          ? {
              ...INITIAL_SETTINGS,
              ...parsed.settings,
              gamesAppsUrl:
                !parsed.settings.gamesAppsUrl ||
                parsed.settings.gamesAppsUrl === '/assets/aistudio/Yoklama_a94dfeb1'
                  ? INITIAL_SETTINGS.gamesAppsUrl
                  : parsed.settings.gamesAppsUrl,
            }
          : INITIAL_SETTINGS,
        attendance: parsed.attendance?.students?.length ? parsed.attendance : defaultAttendance,
      };
    }
  } catch {
    // Fall back cleanly to initial state
  }

  return {
    courses: INITIAL_COURSES,
    assignments: INITIAL_ASSIGNMENTS,
    resources: INITIAL_RESOURCES,
    reminders: INITIAL_REMINDERS,
    notes: INITIAL_NOTES,
    students: INITIAL_STUDENTS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
    attendance: defaultAttendance,
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeRoute, setActiveRoute] = useState<PageRoute>('derslerim');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [assignModalTrigger, setAssignModalTrigger] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);

  const refreshAuthStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as {
          needsSetup?: boolean;
          configuredViaEnv?: boolean;
        };
        setNeedsSetup(Boolean(data.needsSetup));
        setConfiguredViaEnv(Boolean(data.configuredViaEnv));
      }
    } catch {
      // Keep default status if server status check fails transiently
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const loadAttendanceFromAttachment = useCallback(async () => {
    try {
      const res = await fetch('/assets/aistudio/Yoklama_a94dfeb1');
      if (!res.ok) return;
      const text = await res.text();
      const parsed = parseYoklamaCsv(text);
      if (parsed.students.length > 0) {
        setState((prev) => ({ ...prev, attendance: parsed }));
      }
    } catch {
      setState((prev) => ({
        ...prev,
        attendance: parseYoklamaCsv(INITIAL_YOKLAMA_CSV),
      }));
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      void loadAttendanceFromAttachment();
    }
  }, [loadAttendanceFromAttachment]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const handleAddAssignment = (newItem: Omit<Assignment, 'id'>) => {
    const id = `a_${Date.now()}`;
    setState((prev) => {
      const updatedCourses = prev.courses.map((c) =>
        c.classCode === newItem.targetClass || newItem.targetClass === 'Tümü'
          ? {
              ...c,
              lastMaterialType: newItem.type,
              lastMaterialLabel:
                newItem.type === 'youtube'
                  ? 'YouTube'
                  : newItem.type === 'pdf'
                    ? 'PDF Not'
                    : 'Yaprak Test',
              lastMaterialTitle: newItem.title,
            }
          : c
      );
      return {
        ...prev,
        courses: updatedCourses,
        assignments: [{ ...newItem, id }, ...prev.assignments],
      };
    });
  };

  const handleUpdateAssignment = (updated: Assignment) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === updated.id ? updated : a)),
    }));
  };

  const handleDeleteAssignment = (id: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
  };

  const handleAddResource = (item: Omit<ResourceItem, 'id'>) => {
    const id = `r_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      resources: [{ ...item, id }, ...prev.resources],
    }));
  };

  const handleUpdateResource = (updated: ResourceItem) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === updated.id ? updated : r)),
    }));
  };

  const handleDeleteResource = (id: string) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
  };

  const handleAddReminder = (rem: Omit<ReminderItem, 'id'>) => {
    const id = `rem_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      reminders: [{ ...rem, id }, ...prev.reminders],
    }));
  };

  const handleToggleReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === id ? { ...r, completed: !r.completed } : r
      ),
    }));
  };

  const handleDeleteReminder = (id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  };

  const handleAddNote = (note: Omit<NoteItem, 'id'>) => {
    const id = `n${(Date.now() % 9000) + 10}`;
    setState((prev) => ({
      ...prev,
      notes: [{ ...note, id }, ...prev.notes],
    }));
  };

  const handleUpdateNote = (updated: NoteItem) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const handleToggleNotePin = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)),
    }));
  };

  const handleDeleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  const handleMarkAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notif.id ? { ...n, read: true } : n
      ),
    }));
    setActiveRoute(notif.targetRoute);
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hasibe-ogretmen-portali-yedek.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Portal verileri JSON olarak indirildi.');
  };

  const handleResetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      courses: INITIAL_COURSES,
      assignments: INITIAL_ASSIGNMENTS,
      resources: INITIAL_RESOURCES,
      reminders: INITIAL_REMINDERS,
      notes: INITIAL_NOTES,
      students: INITIAL_STUDENTS,
      notifications: INITIAL_NOTIFICATIONS,
      settings: INITIAL_SETTINGS,
      attendance: parseYoklamaCsv(INITIAL_YOKLAMA_CSV),
    });
  };

  const handleQuickAddSelect = (action: 'assignment' | 'resource' | 'note') => {
    setQuickAddOpen(false);
    if (action === 'assignment') {
      setActiveRoute('derslerim');
      setAssignModalTrigger((c) => c + 1);
    } else if (action === 'resource') {
      setActiveRoute('ders-kaynaklari');
    } else {
      setActiveRoute('not-defterim');
    }
  };

  const handleLogout = useCallback(async () => {
    const token = authToken;
    setAuthToken(null);
    setAuthUser(null);
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    void refreshAuthStatus();
  }, [authToken, refreshAuthStatus]);

  if (authStatusLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-6">
        <div className="bg-surface-container-lowest rounded-2xl px-8 py-6 shadow-sm flex items-center gap-3 text-primary">
          <span className="material-symbols-outlined text-[24px] text-secondary animate-spin">
            progress_activity
          </span>
          <span className="text-[15px] font-semibold">Portal hazırlanıyor...</span>
        </div>
      </div>
    );
  }

  if (!authToken || !authUser) {
    return (
      <LoginView
        needsSetup={needsSetup}
        configuredViaEnv={configuredViaEnv}
        onAuthenticated={(token, user) => {
          setAuthToken(token);
          setAuthUser(user);
          setNeedsSetup(false);
          showToast('Giriş başarılı. Hoş geldiniz!');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={setActiveRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        courseCount={state.courses.length}
        settings={state.settings}
        onUpdateGamesUrl={(nextUrl) => {
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, gamesAppsUrl: nextUrl },
          }));
          showToast('Oyun & Uygulamalar bağlantısı güncellendi.');
        }}
      />

      <div
        className={`transition-all duration-200 pl-0 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        <TopHeader
          sidebarCollapsed={sidebarCollapsed}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveRoute}
          settings={state.settings}
          notifications={state.notifications}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onNotificationClick={handleNotificationClick}
          courses={state.courses}
          assignments={state.assignments}
          resources={state.resources}
          notes={state.notes}
          students={state.students}
          onLogout={() => void handleLogout()}
        />

        <main className="relative pt-24 pb-10 px-4 sm:px-6 min-h-screen bg-surface">
          {activeRoute === 'derslerim' && (
            <DerslerimView
              courses={state.courses}
              assignments={state.assignments}
              resources={state.resources}
              students={state.students}
              settings={state.settings}
              onAddAssignment={handleAddAssignment}
              onUpdateAssignment={handleUpdateAssignment}
              onDeleteAssignment={handleDeleteAssignment}
              onNavigate={setActiveRoute}
              showToast={showToast}
              externalAssignTrigger={assignModalTrigger}
            />
          )}

          {activeRoute === 'ders-kaynaklari' && (
            <DersKaynaklariView
              resources={state.resources}
              reminders={state.reminders}
              scheduleSessions={INITIAL_SCHEDULE_SESSIONS}
              onAddResource={handleAddResource}
              onUpdateResource={handleUpdateResource}
              onDeleteResource={handleDeleteResource}
              onAddReminder={handleAddReminder}
              onToggleReminder={handleToggleReminder}
              onDeleteReminder={handleDeleteReminder}
              onNavigate={setActiveRoute}
              showToast={showToast}
            />
          )}

          {activeRoute === 'not-defterim' && (
            <NotDefterimView
              notes={state.notes}
              settings={state.settings}
              onAddNote={handleAddNote}
              onUpdateNote={handleUpdateNote}
              onTogglePin={handleToggleNotePin}
              onDeleteNote={handleDeleteNote}
              showToast={showToast}
            />
          )}

          {activeRoute === 'yoklama' && (
            <YoklamaView
              attendance={state.attendance}
              onUpdateAttendance={(next) =>
                setState((prev) => ({ ...prev, attendance: next }))
              }
              onResetFromSource={() => void loadAttendanceFromAttachment()}
              showToast={showToast}
            />
          )}

          {activeRoute === 'ogrenci-izleme-ve-istatistik' && (
            <OgrenciIzlemeView
              students={state.students}
              courses={state.courses}
              onAddStudentNote={handleAddNote}
              onNavigate={setActiveRoute}
              showToast={showToast}
            />
          )}

          {activeRoute === 'ayarlar' && (
            <AyarlarView
              settings={state.settings}
              onUpdateSettings={(next) =>
                setState((prev) => ({ ...prev, settings: next }))
              }
              onExportData={handleExportData}
              onResetAllData={handleResetAllData}
              showToast={showToast}
            />
          )}
        </main>
      </div>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSelectAction={handleQuickAddSelect}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-primary-container text-on-primary shadow-lg text-[13px] font-semibold"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary-fixed">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
