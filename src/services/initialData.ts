import {
  AppSettings,
  ClassItem,
  PeriodTime,
  Student,
  ScheduleItem,
  AttendanceRecord,
  TeachingJournal,
  KnowledgeAssessment,
  SkillAssessment,
  AttitudeAssessment,
  MentoringJournal,
  ReflectionCard,
} from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  teacherName: '',
  teacherNip: '',
  principalName: '',
  principalNip: '',
  schoolName: '',
  subject: 'PJOK',
  academicYear: '2024/2025',
  semester: 'Ganjil',
  appsScriptUrl: '',
  spreadsheetId: '',
  driveFolderId: '',
  schoolLogo: '',
  darkMode: false,
  skillIndicators: [
    'Teknik Gerakan Awal / Sikap Tubuh',
    'Pelaksanaan Gerak / Akurasi',
    'Konsistensi & Kelancaran Gerak',
    'Sikap Akhir & Keseimbangan',
    'Sportivitas & Kerjasama',
  ],
  attitudeIndicators: [
    'Disiplin',
    'Tanggung Jawab',
    'Kerja Sama',
    'Sportivitas',
    'Percaya Diri',
  ],
};

export const DEFAULT_PERIODS: PeriodTime[] = [
  { period: 0, name: 'Jam 0 (Upacara / Apel Pagi)', startTime: '07:00', endTime: '07:30' },
  { period: 1, name: 'Jam Ke-1', startTime: '07:30', endTime: '08:15' },
  { period: 2, name: 'Jam Ke-2', startTime: '08:15', endTime: '09:00' },
  { period: 3, name: 'Jam Ke-3', startTime: '09:00', endTime: '09:45' },
  { period: 4, name: 'Jam Ke-4', startTime: '10:00', endTime: '10:45' },
  { period: 5, name: 'Jam Ke-5', startTime: '10:45', endTime: '11:30' },
  { period: 6, name: 'Jam Ke-6', startTime: '11:30', endTime: '12:15' },
  { period: 7, name: 'Jam Ke-7', startTime: '12:45', endTime: '13:30' },
  { period: 8, name: 'Jam Ke-8', startTime: '13:30', endTime: '14:15' },
  { period: 9, name: 'Jam Ke-9', startTime: '14:15', endTime: '15:00' },
  { period: 10, name: 'Jam Ke-10', startTime: '15:00', endTime: '15:45' },
];

export const DEFAULT_CLASSES: ClassItem[] = [];
export const DEFAULT_STUDENTS: Student[] = [];
export const DEFAULT_SCHEDULE: ScheduleItem[] = [];
export const DEFAULT_ATTENDANCE: AttendanceRecord[] = [];
export const DEFAULT_JOURNALS: TeachingJournal[] = [];
export const DEFAULT_KNOWLEDGE_ASSESSMENTS: KnowledgeAssessment[] = [];
export const DEFAULT_SKILL_ASSESSMENTS: SkillAssessment[] = [];
export const DEFAULT_ATTITUDE_ASSESSMENTS: AttitudeAssessment[] = [];
export const DEFAULT_MENTORING_JOURNALS: MentoringJournal[] = [];
export const DEFAULT_REFLECTIONS: ReflectionCard[] = [];

export const PJOK_STANDARD_CLASSES: ClassItem[] = [
  { id: 'cls-1', name: 'X-1', level: 'X', homeroomTeacher: '' },
  { id: 'cls-2', name: 'X-2', level: 'X', homeroomTeacher: '' },
  { id: 'cls-3', name: 'XI-1', level: 'XI', homeroomTeacher: '' },
  { id: 'cls-4', name: 'XI-2', level: 'XI', homeroomTeacher: '' },
  { id: 'cls-5', name: 'XII-1', level: 'XII', homeroomTeacher: '' },
];

export const LEGACY_DUMMY_IDS = {
  classes: ['cls-1', 'cls-2', 'cls-3', 'cls-4', 'cls-5'],
  students: [
    'std-001', 'std-002', 'std-003', 'std-004', 'std-005',
    'std-006', 'std-007', 'std-008', 'std-009', 'std-010',
    'std-011', 'std-012', 'std-013', 'std-014', 'std-015',
    'std-016', 'std-017', 'std-018', 'std-019', 'std-020',
  ],
  schedules: ['sch-1', 'sch-2', 'sch-3', 'sch-4', 'sch-5', 'sch-6'],
  attendance: [
    'att-1', 'att-2', 'att-3', 'att-4', 'att-5', 'att-6',
    'att-7', 'att-8', 'att-9', 'att-10', 'att-11', 'att-12',
  ],
  journals: ['jr-1', 'jr-2'],
  knowledge: [
    'kn-1', 'kn-2', 'kn-3', 'kn-4', 'kn-5',
    'kn-6', 'kn-7', 'kn-8', 'kn-9', 'kn-10',
  ],
  skills: ['sk-1', 'sk-2'],
  attitudes: ['at-1', 'at-2'],
  mentoring: ['mnt-1', 'mnt-2', 'mnt-3', 'mnt-4'],
  reflections: ['ref-1', 'ref-2'],
} as const;
