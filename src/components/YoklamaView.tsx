import React, { useEffect, useMemo, useState } from 'react';
import { AttendanceSheet, AttendanceStatus, AttendanceStudent } from '../types';

interface YoklamaViewProps {
  attendance: AttendanceSheet;
  onUpdateAttendance: (next: AttendanceSheet) => void;
  onResetFromSource: () => void;
  showToast: (message: string) => void;
}

const ATTACHMENT_URL = '/assets/aistudio/Yoklama_a94dfeb1';

const STATUS_CYCLE: AttendanceStatus[] = ['', 'Geldi', 'Yok', 'İzinli'];

function getStatusStyle(status: AttendanceStatus) {
  switch (status) {
    case 'Geldi':
      return {
        bg: 'bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed',
        icon: 'check_circle',
        label: 'Geldi',
      };
    case 'Yok':
      return {
        bg: 'bg-error-container text-on-error-container hover:bg-error-container/80',
        icon: 'cancel',
        label: 'Yok',
      };
    case 'İzinli':
      return {
        bg: 'bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim/60',
        icon: 'schedule',
        label: 'İzinli',
      };
    default:
      return {
        bg: 'bg-surface-container-low text-outline hover:bg-surface-container hover:text-on-surface',
        icon: 'radio_button_unchecked',
        label: 'İşaretle',
      };
  }
}

export function parseYoklamaCsv(csvText: string): AttendanceSheet {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { weeks: ['1.Hafta', '2.Hafta', '3.Hafta', '4.Hafta'], students: [] };
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const weeks = headers.slice(1).map((w) => {
    // Normalize minor casing like "3.hafta" -> "3.Hafta" while keeping structure
    return w.replace(/hafta/i, 'Hafta');
  });

  const students: AttendanceStudent[] = lines.slice(1).map((line, index) => {
    const cols = line.split(',');
    const name = (cols[0] || '').trim();
    const marks: Record<string, AttendanceStatus> = {};
    weeks.forEach((week, wIdx) => {
      const val = (cols[wIdx + 1] || '').trim();
      if (val === 'Geldi' || val === 'Yok' || val === 'İzinli') {
        marks[week] = val;
      } else {
        marks[week] = '';
      }
    });
    return {
      id: `yok_${index + 1}`,
      name,
      marks,
    };
  });

  return { weeks, students };
}

export const YoklamaView: React.FC<YoklamaViewProps> = ({
  attendance,
  onUpdateAttendance,
  onResetFromSource,
  showToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWeek, setActiveWeek] = useState<string>(
    attendance.weeks[0] || '1.Hafta'
  );
  const [newStudentName, setNewStudentName] = useState('');
  const [showAddStudent, setShowAddStudent] = useState(false);

  useEffect(() => {
    if (attendance.weeks.length > 0 && !attendance.weeks.includes(activeWeek)) {
      setActiveWeek(attendance.weeks[0]);
    }
  }, [attendance.weeks, activeWeek]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return attendance.students;
    return attendance.students.filter((st) => st.name.toLowerCase().includes(q));
  }, [attendance.students, searchQuery]);

  const stats = useMemo(() => {
    let geldi = 0;
    let yok = 0;
    let izinli = 0;
    let empty = 0;

    attendance.students.forEach((st) => {
      const val = st.marks[activeWeek] || '';
      if (val === 'Geldi') geldi += 1;
      else if (val === 'Yok') yok += 1;
      else if (val === 'İzinli') izinli += 1;
      else empty += 1;
    });

    const marked = geldi + yok + izinli;
    const rate = marked > 0 ? Math.round((geldi / marked) * 100) : 0;

    return {
      total: attendance.students.length,
      geldi,
      yok,
      izinli,
      empty,
      rate,
    };
  }, [attendance.students, activeWeek]);

  const handleCycleCell = (studentId: string, week: string) => {
    const nextStudents = attendance.students.map((st) => {
      if (st.id !== studentId) return st;
      const current = st.marks[week] || '';
      const nextIdx = (STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length;
      return {
        ...st,
        marks: {
          ...st.marks,
          [week]: STATUS_CYCLE[nextIdx],
        },
      };
    });
    onUpdateAttendance({ ...attendance, students: nextStudents });
  };

  const handleBulkMarkWeek = (status: AttendanceStatus) => {
    const nextStudents = attendance.students.map((st) => ({
      ...st,
      marks: {
        ...st.marks,
        [activeWeek]: status,
      },
    }));
    onUpdateAttendance({ ...attendance, students: nextStudents });
    showToast(
      status
        ? `${activeWeek} için tüm öğrenciler "${status}" olarak işaretlendi.`
        : `${activeWeek} yoklama işaretleri temizlendi.`
    );
  };

  const handleAddWeek = () => {
    const nextNum = attendance.weeks.length + 1;
    const nextWeekLabel = `${nextNum}.Hafta`;
    const nextStudents = attendance.students.map((st) => ({
      ...st,
      marks: {
        ...st.marks,
        [nextWeekLabel]: '' as AttendanceStatus,
      },
    }));
    onUpdateAttendance({
      weeks: [...attendance.weeks, nextWeekLabel],
      students: nextStudents,
    });
    setActiveWeek(nextWeekLabel);
    showToast(`${nextWeekLabel} sütunu eklendi.`);
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStudentName.trim();
    if (!trimmed) return;
    const marks: Record<string, AttendanceStatus> = {};
    attendance.weeks.forEach((w) => {
      marks[w] = '';
    });
    const nextStudent: AttendanceStudent = {
      id: `yok_${Date.now()}`,
      name: trimmed,
      marks,
    };
    onUpdateAttendance({
      ...attendance,
      students: [...attendance.students, nextStudent],
    });
    setNewStudentName('');
    setShowAddStudent(false);
    showToast(`${trimmed} yoklama listesine eklendi.`);
  };

  const handleExportCsv = () => {
    const header = ['İsimler', ...attendance.weeks].join(',');
    const rows = attendance.students.map((st) =>
      [st.name, ...attendance.weeks.map((w) => st.marks[w] || '')].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Yoklama_Guncel.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Güncel yoklama çizelgesi CSV olarak indirildi.');
  };

  return (
    <div className="flex flex-col w-full gap-6">
      {/* Header Banner */}
      <div className="relative w-full overflow-hidden rounded-2xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-secondary-container/25 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex items-center gap-1.5 text-secondary">
              <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
              <span className="text-[11px] uppercase tracking-wider font-bold">
                Haftalık Öğrenci Devam Takibi
              </span>
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold text-primary tracking-tight leading-tight">
              Sınıf Yoklama Çizelgesi
            </h1>
            <p className="text-[15px] text-on-surface-variant">
              Hücrelere tıklayarak öğrencilerin haftalık durumunu{' '}
              <strong className="text-secondary">Geldi</strong>,{' '}
              <strong className="text-error">Yok</strong> veya{' '}
              <strong className="text-primary">İzinli</strong> olarak işaretleyin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={ATTACHMENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              download="Yoklama.csv"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container-low text-primary text-[13px] font-semibold hover:bg-surface-container transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">description</span>
              <span>Orijinal Dosyayı Aç</span>
            </a>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>CSV Olarak İndir</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards for Active Week */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary-container/10 text-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">groups</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Kayıtlı Öğrenci
            </span>
            <span className="text-[22px] font-bold text-primary tabular-nums">{stats.total}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-secondary-container/70 text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">check_circle</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              {activeWeek} • Geldi
            </span>
            <span className="text-[22px] font-bold text-secondary tabular-nums">
              {stats.geldi}
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-error-container/70 text-error flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">cancel</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              {activeWeek} • Yok
            </span>
            <span className="text-[22px] font-bold text-error tabular-nums">{stats.yok}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">percent</span>
          </div>
          <div>
            <span className="text-[12px] font-semibold text-on-surface-variant block">
              Katılım Oranı
            </span>
            <span className="text-[22px] font-bold text-primary tabular-nums">
              %{stats.rate}
            </span>
          </div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Week Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-bold text-on-surface-variant uppercase tracking-wider mr-1">
              Aktif Hafta:
            </span>
            {attendance.weeks.map((week) => {
              const active = week === activeWeek;
              return (
                <button
                  key={week}
                  type="button"
                  onClick={() => setActiveWeek(week)}
                  className={`px-3.5 py-1.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-primary-container text-on-primary shadow-sm'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {week}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleAddWeek}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container text-primary text-[12px] font-semibold hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Hafta Ekle</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[18px] text-outline">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Öğrenci adı ara..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-surface-container-low text-on-surface text-[13px] focus:outline-none focus:ring-2 focus:ring-secondary/30"
            />
          </div>
        </div>

        {/* Bulk Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-container">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              {activeWeek} Toplu İşlem:
            </span>
            <button
              type="button"
              onClick={() => handleBulkMarkWeek('Geldi')}
              className="px-3 py-1.5 rounded-lg bg-secondary-container/70 text-on-secondary-container text-[12px] font-bold hover:bg-secondary-container transition-colors cursor-pointer"
            >
              Tümünü Geldi İşaretle
            </button>
            <button
              type="button"
              onClick={() => handleBulkMarkWeek('')}
              className="px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              Haftayı Temizle
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddStudent((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-primary text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">person_add</span>
              <span>Öğrenci Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetFromSource();
                showToast('Yoklama listesi kaynak dosyadan yenilendi.');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface-variant text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>Listeyi Sıfırla</span>
            </button>
          </div>
        </div>

        {showAddStudent && (
          <form
            onSubmit={handleAddStudent}
            className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-surface-container-low"
          >
            <input
              type="text"
              required
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="Yeni öğrenci adı soyadı..."
              className="flex-1 min-w-[200px] px-3.5 py-2 rounded-lg bg-surface-container-lowest text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/30"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-secondary text-on-secondary text-[13px] font-semibold hover:bg-on-secondary-container cursor-pointer"
            >
              Listeye Ekle
            </button>
          </form>
        )}
      </div>

      {/* Attendance Matrix Table */}
      <section className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm">
        <div className="w-full overflow-x-auto rounded-xl">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-surface-container-low text-on-surface text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4 rounded-l-xl w-12">#</th>
                <th className="py-3 px-4">İsimler</th>
                {attendance.weeks.map((week) => (
                  <th
                    key={week}
                    className={`py-3 px-3 text-center ${
                      week === activeWeek ? 'text-secondary' : ''
                    }`}
                  >
                    {week}
                  </th>
                ))}
                <th className="py-3 px-4 text-right rounded-r-xl">Katılım</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container text-[14px]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={attendance.weeks.length + 3}
                    className="py-10 text-center text-on-surface-variant"
                  >
                    Aranan öğrenci bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => {
                  const totalMarked = attendance.weeks.filter((w) =>
                    Boolean(student.marks[w])
                  ).length;
                  const presentCount = attendance.weeks.filter(
                    (w) => student.marks[w] === 'Geldi'
                  ).length;

                  return (
                    <tr
                      key={student.id}
                      className="hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="py-3 px-4 text-[12px] font-semibold text-on-surface-variant tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-semibold text-primary whitespace-nowrap">
                        {student.name}
                      </td>
                      {attendance.weeks.map((week) => {
                        const status = student.marks[week] || '';
                        const stStyle = getStatusStyle(status);
                        return (
                          <td key={week} className="py-2.5 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleCycleCell(student.id, week)}
                              title={`${student.name} - ${week}: Durumu değiştirmek için tıklayın`}
                              className={`inline-flex items-center justify-center gap-1 min-w-[92px] px-2.5 py-1.5 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
                                stStyle.bg
                              } ${week === activeWeek ? 'ring-1 ring-primary/15' : ''}`}
                            >
                              <span className="material-symbols-outlined text-[15px]">
                                {stStyle.icon}
                              </span>
                              <span>{stStyle.label}</span>
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 px-4 text-right font-bold text-secondary tabular-nums whitespace-nowrap">
                        {presentCount} / {totalMarked || attendance.weeks.length}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
