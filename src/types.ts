export type PageRoute =
  | 'derslerim'
  | 'ders-kaynaklari'
  | 'not-defterim'
  | 'yoklama'
  | 'ogrenci-izleme-ve-istatistik'
  | 'ayarlar';

export interface Course {
  id: string;
  classCode: string;
  badgeText: string;
  badgeStyle: 'secondary' | 'primary';
  accentBarClass: string;
  progressBarClass: string;
  studentCount: number;
  title: string;
  topics: string;
  progress: number;
  lastMaterialType: 'youtube' | 'pdf' | 'test';
  lastMaterialLabel: string;
  lastMaterialTitle: string;
  classroom: string;
  scheduleSummary: string;
}

export type AssignmentType = 'youtube' | 'pdf' | 'test';

export interface Assignment {
  id: string;
  title: string;
  subtitle: string;
  type: AssignmentType;
  targetClass: string;
  targetFilterKey: string;
  dueDate: string;
  isUrgent?: boolean;
  completedCount: number;
  totalCount: number;
  url: string;
  teacherNote?: string;
}

export type ResourceType = 'video' | 'pdf' | 'link' | 'note';

export interface ResourceItem {
  id: string;
  type: ResourceType;
  title: string;
  course: string;
  dateLabel: string;
  description: string;
  url: string;
  metricCount: number;
  metricVerb: string;
  thumbnailUrl?: string;
  thumbnailAlt?: string;
  durationOrMeta?: string;
  domainOrPages?: string;
  readProgress?: number;
  publishedToBoard?: boolean;
}

export interface ScheduleSession {
  id: string;
  dayKey: string;
  title: string;
  topic: string;
  location: string;
  time: string;
  accentColor: 'secondary' | 'primary' | 'tertiary';
}

export interface ReminderItem {
  id: string;
  title: string;
  description: string;
  dueLabel: string;
  urgency: 'error' | 'secondary' | 'primary';
  completed: boolean;
}

export type NoteCategory =
  | 'Acil'
  | 'Ders Notu'
  | 'Öğrenci Takibi'
  | 'Sınav Hazırlığı'
  | 'Fikir';

export type NoteColor = 'yellow' | 'blue' | 'green' | 'purple' | 'coral';

export interface NoteItem {
  id: string;
  title: string;
  category: NoteCategory;
  color: NoteColor;
  content: string;
  pinned: boolean;
  date: string;
  displayDate: string;
}

export interface StudentRecord {
  id: string;
  name: string;
  classCode: string;
  studentNo: string;
  attendanceRate: number;
  homeworkRate: number;
  lastExamScore: number;
  trend: 'up' | 'stable' | 'down';
  status: 'Başarılı' | 'İstikrarlı' | 'Destek Gerekli';
  lastActivity: string;
  guardianNote: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
  targetRoute: PageRoute;
}

export interface PortalSettings {
  teacherName: string;
  branchTitle: string;
  schoolName: string;
  email: string;
  activeTerm: string;
  termBadge: string;
  curriculumWeek: string;
  showClockSeconds: boolean;
  notifyOnSubmission: boolean;
  notifyParentReminders: boolean;
  defaultClassFilter: string;
  gamesAppsUrl?: string;
}

export type AttendanceStatus = '' | 'Geldi' | 'Yok' | 'İzinli';

export interface AttendanceStudent {
  id: string;
  name: string;
  marks: Record<string, AttendanceStatus>;
}

export interface AttendanceSheet {
  weeks: string[];
  students: AttendanceStudent[];
}

