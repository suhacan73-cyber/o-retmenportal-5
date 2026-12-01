import React, { useMemo, useState } from 'react';
import { Course, NoteItem, PageRoute, StudentRecord } from '../types';

interface OgrenciIzlemeViewProps {
  students: StudentRecord[];
  courses: Course[];
  onAddStudentNote: (note: Omit<NoteItem, 'id'>) => void;
  onNavigate: (route: PageRoute) => void;
  showToast: (message: string) => void;
}

const WEEKLY_SERIES = [
  { label: 'Hafta 9', math: 74, science: 70 },
  { label: 'Hafta 10', math: 79, science: 75 },
  { label: 'Hafta 11', math: 82, science: 80 },
  { label: 'Hafta 12', math: 87, science: 84 },
];

export const OgrenciIzlemeView: React.FC<OgrenciIzlemeViewProps> = ({
  students,
  courses,
  onAddStudentNote,
  onNavigate,
  showToast,
}) => {
  const [selectedClass, setSelectedClass] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [observationText, setObservationText] = useState('');

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return students.filter((st) => {
      const matchesClass = selectedClass === 'Tümü' || st.classCode === selectedClass;
      const matchesSearch =
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.studentNo.includes(q) ||
        st.classCode.toLowerCase().includes(q);
      return matchesClass && matchesSearch;
    });
  }, [students, selectedClass, searchQuery]);

  const metrics = useMemo(() => {
    const base = filteredStudents.length ? filteredStudents : students;
    const avgScore = Math.round(
      base.reduce((sum, s) => sum + s.lastExamScore, 0) / base.length
    );
    const avgAttendance = Math.round(
      base.reduce((sum, s) => sum + s.attendanceRate, 0) / base.length
    );
    const avgHomework = Math.round(
      base.reduce((sum, s) => sum + s.homeworkRate, 0) / base.length
    );
    const supportNeeded = base.filter((s) => s.status === 'Destek Gerekli').length;
    return { avgScore, avgAttendance, avgHomework, supportNeeded };
  }, [filteredStudents, students]);

  const handleSaveObservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !observationText.trim()) return;

    const now = new Date();
    const displayDate =
      now.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }) +
      ', ' +
      now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

    onAddStudentNote({
      title: `${selectedStudent.name} (${selectedStudent.classCode}) - Öğrenci Gözlem Notu`,
      category: 'Öğrenci Takibi',
      color: 'purple',
      content: observationText.trim(),
      pinned: false,
      date: now.toISOString(),
      displayDate,
    });

    setObservationText('');
    setSelectedStudent(null);
    showToast('Öğrenci gözlemi Not Defterim panosuna eklendi.');
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Header Banner */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-secondary-container/25 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex items-center gap-1.5 text-secondary">
              <span className="material-symbols-outlined text-[18px]">insights</span>
              <span className="text-[11px] uppercase tracking-wider font-bold">
                Akademik Analitik &amp; Gelişim Takibi
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold text-primary tracking-tight leading-tight">
              Öğrenci İzleme &amp; İstatistik Paneli
            </h1>
            <p className="text-[15px] text-on-surface-variant">
              Şube bazlı kazanım oranlarını, devam durumlarını ve bireysel deneme gelişimlerini
              tek ekranda izleyin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['Tümü', '8/A', '8/B', '7/B', '6/C'] as const).map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedClass(cls)}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                  selectedClass === cls
                    ? 'bg-primary-container text-on-primary shadow-sm'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {cls === 'Tümü' ? 'Tüm Sınıflar' : `${cls} Şubesi`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">analytics</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Ortalama Deneme Puanı
            </span>
            <span className="text-[26px] font-bold text-primary tabular-nums">
              {metrics.avgScore} / 100
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-container/10 text-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">event_available</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Ders Katılım Oranı
            </span>
            <span className="text-[26px] font-bold text-primary tabular-nums">
              %{metrics.avgAttendance}
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary-fixed/50 text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">task_alt</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Ödev Tamamlama
            </span>
            <span className="text-[26px] font-bold text-primary tabular-nums">
              %{metrics.avgHomework}
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-error-container/50 text-error flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">priority_high</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Etüt / Destek Gereken
            </span>
            <span className="text-[26px] font-bold text-primary tabular-nums">
              {metrics.supportNeeded} Öğrenci
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Weekly Trend Chart */}
        <section className="xl:col-span-7 bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[18px] font-semibold text-primary">
                Haftalık Kazanım &amp; Başarı İlerlemesi
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                Matematik ve Fen Bilimleri son 4 haftalık ortalama kazanım puanları
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12px] font-semibold">
              <span className="flex items-center gap-1.5 text-secondary">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                Matematik
              </span>
              <span className="flex items-center gap-1.5 text-primary-container">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                Fen Bilimleri
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 items-end h-52 pt-6 px-2 bg-surface-container-low/60 rounded-xl p-4">
            {WEEKLY_SERIES.map((w) => (
              <div key={w.label} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="flex items-end gap-2 h-36 w-full justify-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-secondary tabular-nums">
                      %{w.math}
                    </span>
                    <div
                      className="w-6 sm:w-8 rounded-t-lg bg-secondary transition-all"
                      style={{ height: `${Math.round(w.math * 1.25)}px` }}
                    />
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[11px] font-bold text-primary-container tabular-nums">
                      %{w.science}
                    </span>
                    <div
                      className="w-6 sm:w-8 rounded-t-lg bg-primary-container transition-all"
                      style={{ height: `${Math.round(w.science * 1.25)}px` }}
                    />
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-on-surface-variant">
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Class Progress Breakdown */}
        <section className="xl:col-span-5 bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-primary">
              Şube Bazlı Müfredat Tamamlama
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Sorumlu olunan 4 şubenin güncel ünite ilerleme durumu
            </p>
          </div>

          <div className="flex flex-col gap-4 pt-1">
            {courses.map((c) => (
              <div key={c.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-on-surface">
                    {c.classCode} — {c.title}
                  </span>
                  <span className="font-bold text-secondary tabular-nums">%{c.progress}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden">
                  <div
                    className={`h-full rounded-full ${c.progressBarClass}`}
                    style={{ width: `${c.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('not-defterim')}
            className="mt-auto w-full py-2.5 rounded-xl bg-surface-container-low text-primary text-[13px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
          >
            Veli Görüşmesi Notlarına Git
          </button>
        </section>
      </div>

      {/* Student Roster Table */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold text-primary">
              Öğrenci Bireysel İzleme Listesi
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Öğrencilerin ödev teslimleri, deneme puanları ve öğretmen gözlemleri
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Öğrenci adı veya numara ara..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-surface-container-low text-on-surface text-[13px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-xl">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-surface-container-low text-on-surface text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4 rounded-l-xl">Öğrenci</th>
                <th className="py-3 px-4">Şube</th>
                <th className="py-3 px-4">Katılım</th>
                <th className="py-3 px-4">Ödev Oranı</th>
                <th className="py-3 px-4">Son Deneme</th>
                <th className="py-3 px-4">Durum</th>
                <th className="py-3 px-4 text-right rounded-r-xl">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container text-[14px]">
              {filteredStudents.map((st) => (
                <tr
                  key={st.id}
                  className="hover:bg-surface-container-low/50 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-primary">{st.name}</span>
                      <span className="text-[12px] text-on-surface-variant">
                        No: {st.studentNo} • {st.lastActivity}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-[12px] font-semibold px-2 py-0.5 rounded-md bg-surface-container text-primary">
                      {st.classCode}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums">%{st.attendanceRate}</td>
                  <td className="py-3.5 px-4 font-semibold tabular-nums">%{st.homeworkRate}</td>
                  <td className="py-3.5 px-4 font-bold text-primary tabular-nums">
                    {st.lastExamScore} Puan
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        st.status === 'Başarılı'
                          ? 'bg-secondary-container text-on-secondary-container'
                          : st.status === 'İstikrarlı'
                            ? 'bg-surface-container-high text-primary'
                            : 'bg-error-container text-on-error-container'
                      }`}
                    >
                      {st.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudent(st);
                        setObservationText(st.guardianNote);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-primary text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit_note</span>
                      Gözlem Ekle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Student Detail & Observation Note Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedStudent(null);
          }}
        >
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold text-secondary uppercase tracking-wider">
                  {selectedStudent.classCode} Şubesi • No: {selectedStudent.studentNo}
                </span>
                <h3 className="text-[20px] font-bold text-primary mt-0.5">
                  {selectedStudent.name}
                </h3>
                <p className="text-[13px] text-on-surface-variant">
                  {selectedStudent.lastActivity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveObservation} className="flex flex-col gap-3">
              <label className="text-[12px] font-semibold text-on-surface">
                Not Defterine Kaydedilecek Gözlem / Veli Notu
              </label>
              <textarea
                rows={4}
                required
                value={observationText}
                onChange={(e) => setObservationText(e.target.value)}
                className="w-full p-3 rounded-xl bg-surface-container-low text-on-surface text-[14px] focus:outline-none focus:ring-2 focus:ring-secondary resize-none"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 rounded-xl text-on-surface-variant hover:bg-surface-container text-[13px] font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container cursor-pointer"
                >
                  Not Defterine Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
