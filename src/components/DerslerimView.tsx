import React, { useEffect, useMemo, useState } from 'react';
import {
  Assignment,
  AssignmentType,
  Course,
  PageRoute,
  PortalSettings,
  ResourceItem,
  StudentRecord,
} from '../types';

interface DerslerimViewProps {
  courses: Course[];
  assignments: Assignment[];
  resources: ResourceItem[];
  students: StudentRecord[];
  settings: PortalSettings;
  onAddAssignment: (assignment: Omit<Assignment, 'id'>) => void;
  onUpdateAssignment: (assignment: Assignment) => void;
  onDeleteAssignment: (id: string) => void;
  onNavigate: (route: PageRoute) => void;
  showToast: (message: string) => void;
  externalAssignTrigger: number;
}

const WEEK_DAYS_SHORT = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

const DAY_SLOTS: Record<
  number,
  { time: string; course: string; room: string; hasLesson: boolean }
> = {
  0: { time: '09:00', course: '8/A Matematik (Konu Anlatımı)', room: 'Derslik 302', hasLesson: true },
  1: { time: '10:30', course: '7/B Fen Bilimleri (Lab)', room: 'Fen Lab 2', hasLesson: true },
  2: { time: '11:20', course: '8/A Matematik (Kazanım)', room: 'Derslik 302', hasLesson: true },
  3: { time: '14:15', course: '6/C Geometri Temelleri', room: 'Derslik 204', hasLesson: true },
  4: { time: '15:10', course: '8/A Matematik (LGS Çözüm)', room: 'Derslik 3', hasLesson: true },
  5: { time: '10:00', course: '8/B Hafta Sonu Etüt Kampı', room: 'Kütüphane', hasLesson: true },
  6: { time: '—', course: 'Hafta Sonu Planlı Ders Yok', room: 'Dinlenme', hasLesson: false },
};

export const DerslerimView: React.FC<DerslerimViewProps> = ({
  courses,
  assignments,
  resources,
  students,
  settings,
  onAddAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onNavigate,
  showToast,
  externalAssignTrigger,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayIdx, setSelectedDayIdx] = useState(4); // Default Friday/24
  const [classFilter, setClassFilter] = useState('Tüm Sınıflar');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Assign / Edit Modal State
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [formType, setFormType] = useState<AssignmentType>('youtube');
  const [formTitle, setFormTitle] = useState('');
  const [formClass, setFormClass] = useState('8/A - LGS Matematik');
  const [formDueDate, setFormDueDate] = useState('2025-05-28');
  const [formUrl, setFormUrl] = useState('');
  const [formNote, setFormNote] = useState('');

  // Inspect Detail Modal & Course Detail Modal
  const [inspectAssignment, setInspectAssignment] = useState<Assignment | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (externalAssignTrigger > 0) {
      openCreateModal();
    }
  }, [externalAssignTrigger]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAssignModalOpen(false);
        setInspectAssignment(null);
        setSelectedCourse(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const liveClockStr = useMemo(() => {
    return now.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: settings.showClockSeconds ? '2-digit' : undefined,
      hour12: false,
    });
  }, [now, settings.showClockSeconds]);

  const liveDateStr = useMemo(() => {
    return now.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    });
  }, [now]);

  // Base week around 20-26 + weekOffset * 7
  const calendarDays = useMemo(() => {
    const baseStart = new Date(2025, 4, 19 + weekOffset * 7); // May 19, 2025 (Monday)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(baseStart);
      d.setDate(baseStart.getDate() + i);
      return {
        idx: i,
        dayNum: d.getDate(),
        monthYear: d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
        isPast: weekOffset === 0 && i < 3,
        isToday: weekOffset === 0 && i === 4,
        hasLesson: i === 4 || i === 5 || i === 0 || i === 2,
      };
    });
  }, [weekOffset]);

  const activeSlot = DAY_SLOTS[selectedDayIdx] || DAY_SLOTS[4];

  const filteredAssignments = useMemo(() => {
    if (classFilter === 'Tüm Sınıflar') return assignments;
    return assignments.filter((a) => a.targetFilterKey === classFilter);
  }, [assignments, classFilter]);

  const totalStudentsCount = useMemo(() => {
    // 142 matches hero summary across all 6 classes
    const courseSum = courses.reduce((acc, c) => acc + c.studentCount, 0);
    return courseSum + 34;
  }, [courses]);

  const openCreateModal = (preselectedClass?: string) => {
    setEditingAssignment(null);
    setFormType('youtube');
    setFormTitle('');
    setFormClass(preselectedClass || '8/A - LGS Matematik');
    setFormDueDate('2025-05-28');
    setFormUrl('');
    setFormNote('');
    setAssignModalOpen(true);
  };

  const openEditModal = (item: Assignment) => {
    setEditingAssignment(item);
    setFormType(item.type);
    setFormTitle(item.title);
    setFormClass(item.targetFilterKey);
    setFormDueDate('2025-05-28');
    setFormUrl(item.url);
    setFormNote(item.teacherNote || '');
    setAssignModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const classCode =
      formClass === 'Tüm Sınıflar (Toplu Atama)'
        ? 'Tümü'
        : formClass.split(' - ')[0].trim();

    const matchedCourse = courses.find((c) => c.classCode === classCode);
    const totalCount = matchedCourse ? matchedCourse.studentCount : 28;

    const parsedDate = formDueDate
      ? new Date(formDueDate).toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }) + ', 23:59'
      : '28 Mayıs 2025, 23:59';

    const subtitleByType =
      formType === 'youtube'
        ? 'Video Ders • Yeni Atama'
        : formType === 'pdf'
          ? 'PDF Döküman • Yeni Atama'
          : 'Çalışma Yaprağı • Yeni Atama';

    if (editingAssignment) {
      onUpdateAssignment({
        ...editingAssignment,
        title: formTitle.trim(),
        type: formType,
        targetClass: classCode,
        targetFilterKey: formClass,
        url: formUrl.trim() || 'https://www.youtube.com',
        teacherNote: formNote.trim(),
      });
      showToast('Görev bilgileri güncellendi.');
    } else {
      onAddAssignment({
        title: formTitle.trim(),
        subtitle: subtitleByType,
        type: formType,
        targetClass: classCode,
        targetFilterKey: formClass,
        dueDate: parsedDate,
        isUrgent: false,
        completedCount: 0,
        totalCount,
        url: formUrl.trim() || 'https://www.youtube.com',
        teacherNote: formNote.trim(),
      });
      showToast('Ödev başarıyla ilgili sınıflara tanımlandı!');
    }

    setAssignModalOpen(false);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('İzleme ve teslim istatistikleri güncellendi.');
    }, 350);
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* TOP HERO / WELCOME BANNER & LIVE CALENDAR CLOCK */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Welcome Card */}
        <div className="xl:col-span-8 bg-surface-container-lowest rounded-2xl p-6 lg:p-8 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-secondary-fixed/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-48 h-48 rounded-full bg-primary-container/5 blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low text-secondary">
                <span className="material-symbols-outlined text-[16px]">school</span>
                <span className="text-[11px] uppercase tracking-wider font-bold">
                  2024-2025 Eğitim &amp; Öğretim Dönemi
                </span>
              </div>
              <span className="text-[12px] font-semibold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  verified_user
                </span>
                Akademik Danışmanlık Aktif
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="text-[28px] sm:text-[32px] leading-[1.2] font-bold text-primary tracking-tight">
                Hoş Geldiniz, {settings.teacherName}
              </h1>
              <p className="text-[15px] sm:text-[16px] leading-relaxed text-on-surface-variant max-w-2xl">
                Öğrencilerinizin haftalık ilerleme oranları %14 artış gösterdi. Bugün 2 sınıfta LGS
                kazanım pekiştirme seansınız ve incelenmeyi bekleyen ödev kayıtları bulunmaktadır.
              </p>
            </div>

            {/* Pedagogical Motivation Quote */}
            <div className="bg-surface-container-low/70 rounded-xl p-4 flex items-start gap-2.5">
              <span className="material-symbols-outlined text-secondary text-[24px] mt-0.5 shrink-0">
                format_quote
              </span>
              <div className="flex flex-col">
                <span className="text-[14px] italic text-on-surface font-medium leading-relaxed">
                  &ldquo;Bir öğrencinin zihnini aydınlatmak, geleceğin haritasına yeni bir yön
                  vermektir. Sabırla ekilen her bilgi, yarının en büyük başarısıdır.&rdquo;
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant mt-1">
                  Günün Pedagojik Notu — Dr. Hasibe
                </span>
              </div>
            </div>
          </div>

          {/* Quick Summary Stat Grid */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 mt-4">
            <button
              type="button"
              onClick={() => setClassFilter('Tüm Sınıflar')}
              className="bg-surface-container-low rounded-xl p-3 flex items-center gap-2.5 hover:bg-surface-container transition-colors text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary shrink-0">
                <span className="material-symbols-outlined text-[22px]">class</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[20px] text-primary leading-tight font-bold tabular-nums">
                  {courses.length + 2}
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                  Aktif Ders
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ogrenci-izleme-ve-istatistik')}
              className="bg-surface-container-low rounded-xl p-3 flex items-center gap-2.5 hover:bg-surface-container transition-colors text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-container/10 flex items-center justify-center text-primary-container shrink-0">
                <span className="material-symbols-outlined text-[22px]">group</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[20px] text-primary leading-tight font-bold tabular-nums">
                  {totalStudentsCount}
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                  Toplam Öğrenci
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                const tableEl = document.getElementById('assignments-table-section');
                tableEl?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-surface-container-low rounded-xl p-3 flex items-center gap-2.5 hover:bg-surface-container transition-colors text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-error-container/40 flex items-center justify-center text-error shrink-0">
                <span className="material-symbols-outlined text-[22px]">pending_actions</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[20px] text-primary leading-tight font-bold tabular-nums">
                  {assignments.length + 14}
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                  Bekleyen İzleme
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ders-kaynaklari')}
              className="bg-surface-container-low rounded-xl p-3 flex items-center gap-2.5 hover:bg-surface-container transition-colors text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-secondary-fixed/50 flex items-center justify-center text-on-secondary-container shrink-0">
                <span className="material-symbols-outlined text-[22px]">auto_stories</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[20px] text-primary leading-tight font-bold tabular-nums">
                  {resources.length + 41}
                </span>
                <span className="text-[11px] font-semibold text-on-surface-variant truncate">
                  Ders Kaynağı
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Interactive Live Clock & Schedule Calendar Widget */}
        <div className="xl:col-span-4 bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            {/* Live Digital Clock Display */}
            <div className="bg-primary-container text-on-primary rounded-xl p-4 flex flex-col justify-between shadow-inner relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-28 h-28 bg-on-primary-container/20 rounded-full blur-xl pointer-events-none" />
              <div className="flex items-center justify-between z-10 mb-1">
                <span className="text-[11px] uppercase tracking-wider text-on-primary-container font-semibold">
                  Sistem Canlı Saati
                </span>
                <span className="material-symbols-outlined text-[18px] text-on-primary-container">
                  nest_clock_farsight_analog
                </span>
              </div>
              <div className="z-10 flex items-baseline gap-2">
                <span className="text-[32px] leading-tight font-extrabold tracking-tight text-on-primary tabular-nums">
                  {liveClockStr}
                </span>
                <span className="text-[12px] text-secondary-fixed font-bold">TRT</span>
              </div>
              <div className="z-10 text-[13px] text-on-primary/80 mt-1 flex items-center justify-between gap-2">
                <span className="capitalize truncate">{liveDateStr}</span>
                <span className="text-[11px] bg-white/10 px-2 py-0.5 rounded-full text-white shrink-0">
                  4. Ders Arası
                </span>
              </div>
            </div>

            {/* Mini Calendar Grid */}
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-[14px] font-bold text-on-surface capitalize">
                  {calendarDays[0]?.monthYear || 'Mayıs 2025'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w - 1)}
                    aria-label="Önceki Hafta"
                    className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeekOffset((w) => w + 1)}
                    aria-label="Sonraki Hafta"
                    className="p-1 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-on-surface-variant">
                {WEEK_DAYS_SHORT.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[12px]">
                {calendarDays.map((day) => {
                  const isSelected = selectedDayIdx === day.idx;
                  return (
                    <button
                      key={day.idx}
                      type="button"
                      onClick={() => setSelectedDayIdx(day.idx)}
                      className={`py-1.5 rounded-lg flex flex-col items-center justify-center transition-colors cursor-pointer tabular-nums ${
                        isSelected
                          ? 'bg-secondary text-on-secondary font-bold shadow-sm'
                          : day.hasLesson
                            ? 'bg-surface-container text-primary font-bold hover:bg-surface-container-high'
                            : day.isPast
                              ? 'text-outline/60 hover:bg-surface-container-low'
                              : 'text-on-surface-variant hover:bg-surface-container-low'
                      }`}
                    >
                      <span>{day.dayNum}</span>
                      {day.hasLesson && (
                        <span
                          className={`w-1 h-1 rounded-full mt-0.5 ${
                            isSelected ? 'bg-secondary-container' : 'bg-secondary'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Upcoming Class Notification */}
          <div className="pt-1">
            <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">timer</span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] text-secondary font-bold truncate">
                    Sonraki Ders: {activeSlot.time}
                  </span>
                  <span className="text-[12px] text-on-surface font-semibold truncate">
                    {activeSlot.course}
                  </span>
                </div>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-container-lowest text-on-surface-variant font-medium shrink-0">
                {activeSlot.room}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN SECTION: DERSLERİM & ÖĞRENCİ TAKİBİ */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-sm shrink-0">
              <span className="material-symbols-outlined text-[22px]">view_cozy</span>
            </div>
            <div>
              <h2 className="text-[22px] sm:text-[24px] font-semibold text-primary tracking-tight">
                Derslerim &amp; Öğrenci Takibi
              </h2>
              <p className="text-[14px] text-on-surface-variant">
                Sorumlu olduğunuz şubeler, ilerleme durumları ve son atanan materyaller.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold shadow-sm hover:bg-on-secondary-container transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">assignment_add</span>
            <span>Yeni Ders / Ödev Ata</span>
          </button>
        </div>

        {/* Course Cards Bento Grid (4 Cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {courses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourse(course)}
              className="group text-left bg-surface-container-lowest rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden cursor-pointer"
            >
              <div className={`h-1.5 w-full ${course.accentBarClass} absolute top-0 left-0`} />

              <div className="flex flex-col gap-2.5 w-full">
                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${
                      course.badgeStyle === 'secondary'
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-surface-container-high text-primary'
                    }`}
                  >
                    {course.badgeText}
                  </span>
                  <span className="text-[11px] font-semibold text-on-surface-variant flex items-center gap-1 tabular-nums">
                    <span className="material-symbols-outlined text-[16px]">groups</span>
                    {course.studentCount} Öğrenci
                  </span>
                </div>

                <div>
                  <h3 className="text-[20px] font-semibold text-primary group-hover:text-secondary transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">{course.topics}</p>
                </div>

                <div className="flex flex-col gap-1.5 pt-2">
                  <div className="flex items-center justify-between text-on-surface text-[11px]">
                    <span className="text-on-surface-variant font-medium">
                      Müfredat İzleme Oranı
                    </span>
                    <span className="font-bold text-secondary tabular-nums">
                      {course.progress}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className={`h-full rounded-full ${course.progressBarClass} transition-all`}
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 bg-surface-container-low/60 -mx-6 -mb-6 p-4 flex flex-col gap-2 w-[calc(100%+3rem)]">
                <span className="text-[11px] uppercase text-outline font-semibold tracking-wider">
                  Son Atanan İçerik
                </span>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1 shrink-0 ${
                        course.lastMaterialType === 'youtube'
                          ? 'bg-error text-on-error'
                          : course.lastMaterialType === 'pdf'
                            ? 'bg-primary-container text-on-primary'
                            : 'bg-secondary text-on-secondary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {course.lastMaterialType === 'youtube'
                          ? 'smart_display'
                          : course.lastMaterialType === 'pdf'
                            ? 'picture_as_pdf'
                            : 'assignment'}
                      </span>
                      {course.lastMaterialLabel}
                    </span>
                    <span className="text-[13px] text-on-surface font-medium truncate">
                      {course.lastMaterialTitle}
                    </span>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant group-hover:translate-x-0.5 transition-transform shrink-0">
                    arrow_forward
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ASSIGNED HOMEWORK & TASK MONITORING TABLE */}
      <section
        id="assignments-table-section"
        className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[20px] font-semibold text-primary tracking-tight">
              Atanmış Ödevler ve İçerik İzleme Listesi
            </h3>
            <p className="text-[14px] text-on-surface-variant">
              Öğrencilere tanımlanan video derslerin, çalışma dökümanlarının ve sınavların anlık
              teslim istatistikleri.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-surface-container-low px-3 py-1.5 rounded-xl">
              <span className="material-symbols-outlined text-[18px] text-outline">
                filter_list
              </span>
              <select
                aria-label="Sınıf Filtresi"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="bg-transparent text-on-surface text-[13px] font-semibold focus:outline-none cursor-pointer"
              >
                <option value="Tüm Sınıflar">Tüm Sınıflar</option>
                <option value="8/A - LGS Matematik">8/A - LGS Matematik</option>
                <option value="7/B - Fen Bilimleri">7/B - Fen Bilimleri</option>
                <option value="6/C - Geometri">6/C - Geometri</option>
                <option value="8/B - Kamp">8/B - Kamp</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              title="Tabloyu Yenile"
              className="p-2 rounded-xl bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span
                className={`material-symbols-outlined text-[20px] transition-transform duration-300 ${
                  isRefreshing ? 'rotate-180' : ''
                }`}
              >
                refresh
              </span>
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-xl">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-low text-on-surface text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4 rounded-l-xl">Görev Başlığı</th>
                <th className="py-3 px-4">İçerik Türü</th>
                <th className="py-3 px-4">Hedef Sınıf</th>
                <th className="py-3 px-4">Son Teslim / Bitiş</th>
                <th className="py-3 px-4">İzleyen / Teslim Oranı</th>
                <th className="py-3 px-4 text-right rounded-r-xl">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container text-[14px] text-on-surface">
              {filteredAssignments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-on-surface-variant">
                    Seçili sınıf için kayıtlı görev bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredAssignments.map((item) => {
                  const percent =
                    item.totalCount > 0
                      ? Math.round((item.completedCount / item.totalCount) * 100)
                      : 0;
                  const isLowRate = percent < 50;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              item.type === 'youtube'
                                ? 'bg-error-container text-error'
                                : item.type === 'pdf'
                                  ? 'bg-surface-container text-primary-container'
                                  : 'bg-secondary-container text-on-secondary-container'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {item.type === 'youtube'
                                ? 'play_circle'
                                : item.type === 'pdf'
                                  ? 'menu_book'
                                  : 'quiz'}
                            </span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[14px] text-primary font-bold truncate max-w-xs">
                              {item.title}
                            </span>
                            <span className="text-[11px] font-semibold text-on-surface-variant">
                              {item.subtitle}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                            item.type === 'youtube'
                              ? 'bg-error-container text-on-error-container'
                              : item.type === 'pdf'
                                ? 'bg-surface-container-high text-primary'
                                : 'bg-secondary-container text-on-secondary-container'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            {item.type === 'youtube'
                              ? 'smart_display'
                              : item.type === 'pdf'
                                ? 'picture_as_pdf'
                                : 'fact_check'}
                          </span>
                          {item.type === 'youtube'
                            ? 'YouTube Video'
                            : item.type === 'pdf'
                              ? 'Döküman Okuma'
                              : 'Kazanım Testi'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-[12px] font-semibold px-2 py-0.5 rounded-md bg-surface-container text-primary whitespace-nowrap">
                          {item.targetClass}
                        </span>
                      </td>

                      <td
                        className={`py-3.5 px-4 font-medium whitespace-nowrap ${
                          item.isUrgent ? 'text-error' : 'text-on-surface-variant'
                        }`}
                      >
                        {item.dueDate}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 w-36">
                          <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                            <span
                              className={`font-bold ${isLowRate ? 'text-error' : 'text-secondary'}`}
                            >
                              {item.completedCount} / {item.totalCount}
                            </span>
                            <span className="text-on-surface-variant">%{percent}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isLowRate ? 'bg-error' : 'bg-secondary'
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectAssignment(item)}
                            title="Detayları İncele"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-secondary hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              visibility
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Görevi Düzenle"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ASSIGN / EDIT MODAL */}
      {assignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAssignModalOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl p-6 lg:p-8 shadow-xl flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">assignment_add</span>
                </div>
                <div>
                  <h3 className="text-[20px] font-semibold text-primary">
                    {editingAssignment ? 'Görevi Düzenle' : 'Yeni Görev veya Ödev Tanımla'}
                  </h3>
                  <p className="text-[13px] text-on-surface-variant">
                    Öğrencilerinize YouTube video izleme bağlantısı veya PDF kaynak atayın.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                aria-label="Pencereyi Kapat"
                className="p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>

            {/* Type Selector */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'youtube', label: 'YouTube Videosu', icon: 'smart_display', color: 'text-error' },
                  { id: 'pdf', label: 'PDF / Döküman', icon: 'picture_as_pdf', color: 'text-primary-container' },
                  { id: 'test', label: 'Çalışma Yaprağı', icon: 'fact_check', color: 'text-secondary' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormType(opt.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl text-[12px] font-semibold transition-all cursor-pointer ${
                    formType === opt.id
                      ? 'bg-secondary/15 text-secondary ring-2 ring-secondary/40'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[24px] ${opt.color}`}>
                    {opt.icon}
                  </span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] text-on-surface font-semibold">
                  Görev / Ders Başlığı
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Örn: 8. Sınıf Üslü Sayılar LGS Yeni Nesil Çözüm Rehberi"
                  className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] text-on-surface font-semibold">
                    Hedef Sınıf / Şube
                  </label>
                  <select
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary"
                  >
                    <option value="8/A - LGS Matematik">8/A - LGS Matematik</option>
                    <option value="7/B - Fen Bilimleri">7/B - Fen Bilimleri</option>
                    <option value="6/C - Geometri">6/C - Geometri Temelleri</option>
                    <option value="8/B - Kamp">8/B - Soru Çözüm Kampı</option>
                    <option value="Tüm Sınıflar (Toplu Atama)">
                      Tüm Sınıflar (Toplu Atama)
                    </option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[12px] text-on-surface font-semibold">
                    Son Teslim / Tamamlanma Tarihi
                  </label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] text-on-surface font-semibold">
                  YouTube Video URL veya Döküman Bağlantısı
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-3 text-[18px] text-outline">
                    link
                  </span>
                  <input
                    type="url"
                    required
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full h-11 pl-9 pr-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] text-on-surface font-semibold">
                  Öğretmen Açıklaması &amp; Notu (İsteğe Bağlı)
                </label>
                <textarea
                  rows={3}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Öğrencilerin video içindeki 14. dakikadaki örnek soruya dikkat etmelerini öneririm..."
                  className="w-full p-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {editingAssignment ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAssignment(editingAssignment.id);
                      setAssignModalOpen(false);
                      showToast('Görev listeden kaldırıldı.');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Görevi Sil
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAssignModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-secondary text-on-secondary text-[14px] font-semibold hover:bg-on-secondary-container shadow-sm transition-all cursor-pointer"
                  >
                    {editingAssignment ? 'Değişiklikleri Kaydet' : 'Ödevi Yayınla & Bildir'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INSPECT ASSIGNMENT DETAIL MODAL */}
      {inspectAssignment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectAssignment(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {inspectAssignment.targetClass} • Görev Detayı
                </span>
                <h3 className="text-[20px] font-bold text-primary mt-0.5">
                  {inspectAssignment.title}
                </h3>
                <p className="text-[13px] text-on-surface-variant">{inspectAssignment.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectAssignment(null)}
                className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-low flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-on-surface-variant">Son Teslim:</span>
                <span className="font-semibold text-on-surface">{inspectAssignment.dueDate}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-on-surface-variant">Tamamlayan Öğrenci:</span>
                <span className="font-bold text-secondary tabular-nums">
                  {inspectAssignment.completedCount} / {inspectAssignment.totalCount}
                </span>
              </div>
              {inspectAssignment.teacherNote && (
                <div className="pt-2 border-t border-surface-container text-[13px] text-on-surface">
                  <span className="font-semibold block text-primary mb-0.5">Öğretmen Notu:</span>
                  {inspectAssignment.teacherNote}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <a
                href={inspectAssignment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container text-primary text-[13px] font-semibold hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                Bağlantıyı Aç
              </a>
              <button
                type="button"
                onClick={() => {
                  const nextCount = Math.min(
                    inspectAssignment.totalCount,
                    inspectAssignment.completedCount + 1
                  );
                  const updated = { ...inspectAssignment, completedCount: nextCount };
                  onUpdateAssignment(updated);
                  setInspectAssignment(updated);
                  showToast('Teslim sayısı güncellendi.');
                }}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container transition-colors cursor-pointer"
              >
                +1 Teslim Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COURSE DETAIL MODAL */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCourse(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-xl rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container">
                  {selectedCourse.badgeText}
                </span>
                <h3 className="text-[22px] font-bold text-primary mt-2">{selectedCourse.title}</h3>
                <p className="text-[13px] text-on-surface-variant">{selectedCourse.topics}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-on-surface-variant block text-[11px] font-semibold uppercase">
                  Derslik &amp; Program
                </span>
                <span className="font-bold text-on-surface block mt-0.5">
                  {selectedCourse.classroom}
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  {selectedCourse.scheduleSummary}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <span className="text-on-surface-variant block text-[11px] font-semibold uppercase">
                  Müfredat İlerlemesi
                </span>
                <span className="font-bold text-secondary text-[18px] block mt-0.5 tabular-nums">
                  %{selectedCourse.progress}
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  {selectedCourse.studentCount} Kayıtlı Öğrenci
                </span>
              </div>
            </div>

            <div>
              <span className="text-[12px] font-bold text-on-surface uppercase tracking-wider block mb-2">
                Sınıftaki Öne Çıkan Öğrenciler
              </span>
              <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
                {students
                  .filter((st) => st.classCode === selectedCourse.classCode)
                  .map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low text-[13px]"
                    >
                      <div>
                        <span className="font-semibold text-on-surface">{st.name}</span>
                        <span className="text-[11px] text-on-surface-variant block">
                          {st.lastActivity}
                        </span>
                      </div>
                      <span className="font-bold text-secondary tabular-nums">
                        Ort: {st.lastExamScore}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const classKey =
                    selectedCourse.classCode === '8/A'
                      ? '8/A - LGS Matematik'
                      : selectedCourse.classCode === '7/B'
                        ? '7/B - Fen Bilimleri'
                        : selectedCourse.classCode === '6/C'
                          ? '6/C - Geometri'
                          : '8/B - Kamp';
                  setClassFilter(classKey);
                  setSelectedCourse(null);
                  const tableEl = document.getElementById('assignments-table-section');
                  tableEl?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-xl bg-surface-container text-primary text-[13px] font-semibold hover:bg-surface-container-high cursor-pointer"
              >
                Ödevleri Filtrele
              </button>
              <button
                type="button"
                onClick={() => {
                  const classKey =
                    selectedCourse.classCode === '8/A'
                      ? '8/A - LGS Matematik'
                      : selectedCourse.classCode === '7/B'
                        ? '7/B - Fen Bilimleri'
                        : selectedCourse.classCode === '6/C'
                          ? '6/C - Geometri'
                          : '8/B - Kamp';
                  setSelectedCourse(null);
                  openCreateModal(classKey);
                }}
                className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container cursor-pointer"
              >
                Bu Sınıfa Ödev Ata
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
