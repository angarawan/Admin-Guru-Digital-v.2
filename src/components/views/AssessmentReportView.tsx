import React, { useState, useEffect, useMemo } from 'react';
import { cleanTabLabel, printWithTitle } from '../../utils/printDocument';
import {
  Award,
  Printer,
  Download,
  FileSpreadsheet,
  BarChart3,
  ClipboardList,
  FileText,
  PenLine,
  Camera,
  AlertCircle,
  BookOpen,
  List,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  Student,
  ClassItem,
  KnowledgeAssessment,
  SkillAssessment,
  AttitudeAssessment,
  AttendanceRecord,
  AppSettings,
} from '../../types';
import { normalizeClassKey } from '../../services/storage';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { SchoolKopHeader } from '../ui/SchoolKopHeader';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import {
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import {
  DaftarIsiItem,
  ReportDaftarIsiPage,
} from '../assessment-report/ReportDaftarIsiPage';
import {
  SpreadsheetUploadSection,
  SpreadsheetSectionKey,
  UploadedSheetData,
  KisiKisiMeta,
  InstrumenSoalMeta,
} from '../assessment-report/SpreadsheetUploadSection';
import { WordStyleEditor } from '../assessment-report/WordStyleEditor';
import {
  DocumentationSection,
  DocumentationPhotoItem,
} from '../assessment-report/DocumentationSection';

interface AssessmentReportViewProps {
  students: Student[];
  classes: ClassItem[];
  knowledgeAssessments: KnowledgeAssessment[];
  skillAssessments: SkillAssessment[];
  attitudeAssessments?: AttitudeAssessment[];
  attendance?: AttendanceRecord[];
  settings: AppSettings;
}

type AssessmentTab =
  | 'all'
  | 'cover'
  | 'daftar_isi'
  | 'kisi_kisi'
  | 'instrumen_soal'
  | 'analisis_kuantitatif'
  | 'daftar_nilai'
  | 'tindak_lanjut'
  | 'dokumentasi';

type AssessmentMode = 'sas' | 'sts';

const ASSESSMENT_TOC_DEFAULTS: DaftarIsiItem[] = [
  { id: 'asm-1', label: 'Kisi – kisi soal Formatif', page: '1' },
  { id: 'asm-2', label: 'Telaah Soal /Analisis Kualitatif', page: '5' },
  { id: 'asm-3', label: 'Soal Formatif', page: '6' },
  { id: 'asm-4', label: 'Analisis Kuantitatif hasil', page: '14' },
  { id: 'asm-5', label: 'Daftar Nilai', page: '21' },
  { id: 'asm-6', label: 'Rencana Tindak Lanjut', page: '24' },
  { id: 'asm-7', label: 'Dokumentasi Pelaksanaan Formatif', page: '27' },
];

const ASSESSMENT_STS_TOC_DEFAULTS: DaftarIsiItem[] = [
  { id: 'asm-1', label: 'Kisi – kisi soal Tengah Semester (STS)', page: '1' },
  { id: 'asm-2', label: 'Telaah Soal /Analisis Kualitatif STS', page: '5' },
  { id: 'asm-3', label: 'Soal Tengah Semester (STS)', page: '6' },
  { id: 'asm-4', label: 'Analisis Kuantitatif hasil STS', page: '14' },
  { id: 'asm-5', label: 'Daftar Nilai STS', page: '21' },
  { id: 'asm-6', label: 'Rencana Tindak Lanjut STS', page: '24' },
  { id: 'asm-7', label: 'Dokumentasi Pelaksanaan STS', page: '27' },
];

function getModeKeys(mode: AssessmentMode) {
  if (mode === 'sts') {
    return {
      sheets: STORAGE_KEYS.ASSESSMENT_STS_SHEETS,
      meta: STORAGE_KEYS.ASSESSMENT_STS_META,
      rtl: STORAGE_KEYS.ASSESSMENT_STS_RTL,
      docs: STORAGE_KEYS.ASSESSMENT_STS_DOCS,
      toc: STORAGE_KEYS.ASSESSMENT_STS_TOC,
      coverKey: 'penilaian_sts',
    };
  }
  return {
    sheets: STORAGE_KEYS.ASSESSMENT_REPORT_SHEETS,
    meta: STORAGE_KEYS.ASSESSMENT_REPORT_META,
    rtl: STORAGE_KEYS.ASSESSMENT_REPORT_RTL,
    docs: STORAGE_KEYS.ASSESSMENT_REPORT_DOCS,
    toc: STORAGE_KEYS.ASSESSMENT_TOC,
    coverKey: 'penilaian',
  };
}

type StoredSheetsMap = Record<
  'kisi_kisi' | 'instrumen_soal' | 'analisis_kuantitatif',
  UploadedSheetData | null
>;

interface AssessmentMetaState {
  kisiKisi: KisiKisiMeta;
  instrumen: InstrumenSoalMeta;
  rtlSubtitle: string;
  rtlYear: string;
}

interface TpColumnDef {
  tpNumber: number;
  label: string;
  praktekRecords: SkillAssessment[];
  formatifRecords: KnowledgeAssessment[];
}

interface ComputedClassGradeReport {
  classItem: ClassItem;
  tpDefs: TpColumnDef[];
  rows: {
    student: Student;
    tpScores: { praktek: number | null; formatif: number | null; tpAvg: number | null }[];
    rataTP: number | null;
    stsScore: number | null;
    sasScore: number | null;
    attendanceScore: number | null;
    hasData: boolean;
    nilaiAkhir: number;
    predicate: string;
  }[];
  classAvg: number;
  passedPercent: number;
  passedCount: number;
}

function loadStoredSheets(storageKey: string): StoredSheetsMap {
  const empty: StoredSheetsMap = {
    kisi_kisi: null,
    instrumen_soal: null,
    analisis_kuantitatif: null,
  };
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        kisi_kisi: parsed.kisi_kisi || null,
        instrumen_soal: parsed.instrumen_soal || null,
        analisis_kuantitatif: parsed.analisis_kuantitatif || null,
      };
    }
  } catch {
    // ignore parse error
  }
  return empty;
}

function loadDefaultMeta(
  settings: AppSettings,
  semester: string,
  mode: AssessmentMode = 'sas'
): AssessmentMetaState {
  const school = formatSchoolName(settings.schoolName) || 'SMA Negeri 1 Tejakula';
  const subjectFull =
    formatSubjectTitle(settings.subject) || 'Pendidikan Jasmani, Olahraga dan Kesehatan';
  const teacher = formatPersonName(settings.teacherName) || '-';
  const academicYear = settings.academicYear || '2026/2027';

  return {
    kisiKisi: {
      satuanPendidikan: school,
      mataPelajaran: subjectFull,
      kelasSemester: `XI/${semester}`,
      alokasiWaktu: '75 Menit',
      kurikulum: 'Merdeka',
      bentukSoal: 'Pilihan Ganda',
      jumlahSoal: mode === 'sts' ? '30' : '40',
    },
    instrumen: {
      mataPelajaran: subjectFull,
      jumlahSoal: mode === 'sts' ? '30 Soal' : '40 Soal',
      penyusunSoal: teacher,
      penelaah: '',
    },
    rtlSubtitle:
      mode === 'sts'
        ? `TENGAH SEMESTER ${semester.toUpperCase()}`
        : `AKHIR SEMESTER ${semester.toUpperCase()}`,
    rtlYear: academicYear,
  };
}

function loadStoredMeta(
  settings: AppSettings,
  semester: string,
  storageKey: string,
  mode: AssessmentMode = 'sas'
): AssessmentMetaState {
  const defaults = loadDefaultMeta(settings, semester, mode);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      kisiKisi: { ...defaults.kisiKisi, ...(parsed?.kisiKisi || {}) },
      instrumen: { ...defaults.instrumen, ...(parsed?.instrumen || {}) },
      rtlSubtitle: parsed?.rtlSubtitle || defaults.rtlSubtitle,
      rtlYear: parsed?.rtlYear || defaults.rtlYear,
    };
  } catch {
    return defaults;
  }
}

function loadStoredRtl(storageKey: string): string {
  try {
    return localStorage.getItem(storageKey) || '';
  } catch {
    return '';
  }
}

function loadStoredDocs(storageKey: string): DocumentationPhotoItem[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function computeClassGrades(params: {
  classItem: ClassItem;
  students: Student[];
  knowledgeAssessments: KnowledgeAssessment[];
  skillAssessments: SkillAssessment[];
  attendance: AttendanceRecord[];
  semester: string;
  academicYear: string;
  kktpScore: number;
}): ComputedClassGradeReport {
  const {
    classItem,
    students,
    knowledgeAssessments,
    skillAssessments,
    attendance,
    semester,
    academicYear,
    kktpScore,
  } = params;

  const isSameClass = (recordClassId: string) => {
    if (recordClassId === classItem.id) return true;
    if (recordClassId.toLowerCase() === classItem.name.toLowerCase()) return true;
    return (
      normalizeClassKey(recordClassId) === normalizeClassKey(classItem.name) ||
      normalizeClassKey(recordClassId) === normalizeClassKey(classItem.id)
    );
  };

  const classStudents = students
    .filter((s) => s.isActive && isSameClass(s.classId))
    .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));

  const classKnowledge = knowledgeAssessments.filter(
    (k) =>
      isSameClass(k.classId) &&
      (!academicYear || !k.academicYear || k.academicYear === academicYear) &&
      (!semester || !k.semester || k.semester === semester)
  );

  const classSkills = skillAssessments.filter(
    (s) =>
      isSameClass(s.classId) &&
      (!academicYear || !s.academicYear || s.academicYear === academicYear) &&
      (!semester || !s.semester || s.semester === semester)
  );

  const classAttendance = attendance.filter(
    (a) =>
      isSameClass(a.classId) &&
      (!academicYear || !a.academicYear || a.academicYear === academicYear) &&
      (!semester || !a.semester || a.semester === semester)
  );

  const stsRecords: KnowledgeAssessment[] = [];
  const sasRecords: KnowledgeAssessment[] = [];
  const formativeRecords: KnowledgeAssessment[] = [];

  classKnowledge.forEach((k) => {
    const tLower = (k.topic || '').toLowerCase();
    const type = k.assessmentType;
    if (type === 'STS' || type === 'PTS' || /\bsts\b|\bpts\b|tengah semester/.test(tLower)) {
      stsRecords.push(k);
    } else if (type === 'SAS' || type === 'PAS' || /\bsas\b|\bpas\b|akhir semester/.test(tLower)) {
      sasRecords.push(k);
    } else {
      formativeRecords.push(k);
    }
  });

  const extractTp = (rec: { tpNumber?: number; topic?: string }): number | null => {
    if (typeof rec.tpNumber === 'number' && rec.tpNumber >= 1 && rec.tpNumber <= 10) {
      return rec.tpNumber;
    }
    const match = (rec.topic || '').match(/\bTP\s*([1-5])\b/i);
    return match ? Number(match[1]) : null;
  };

  const tpBuckets = new Map<
    number,
    { praktek: SkillAssessment[]; formatif: KnowledgeAssessment[] }
  >();
  const ensureBucket = (tp: number) => {
    let b = tpBuckets.get(tp);
    if (!b) {
      b = { praktek: [], formatif: [] };
      tpBuckets.set(tp, b);
    }
    return b;
  };

  const untaggedSkills: SkillAssessment[] = [];
  classSkills.forEach((rec) => {
    const tp = extractTp(rec);
    if (tp !== null) ensureBucket(tp).praktek.push(rec);
    else untaggedSkills.push(rec);
  });

  const untaggedFormative: KnowledgeAssessment[] = [];
  formativeRecords.forEach((rec) => {
    const tp = extractTp(rec);
    if (tp !== null) ensureBucket(tp).formatif.push(rec);
    else untaggedFormative.push(rec);
  });

  if (untaggedSkills.length > 0 || untaggedFormative.length > 0) {
    const normTopic = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    const praktekMap = new Map<
      string,
      { topic: string; earliestDate: string; records: SkillAssessment[] }
    >();
    untaggedSkills.forEach((rec) => {
      const raw = (rec.topic || 'Praktik').trim();
      const key = normTopic(raw);
      const existing = praktekMap.get(key);
      if (existing) {
        existing.records.push(rec);
        if (rec.date && rec.date < existing.earliestDate) existing.earliestDate = rec.date;
      } else {
        praktekMap.set(key, {
          topic: raw,
          earliestDate: rec.date || '9999-99-99',
          records: [rec],
        });
      }
    });
    const praktekGroups = Array.from(praktekMap.values()).sort((a, b) =>
      a.earliestDate.localeCompare(b.earliestDate)
    );

    const formatifMap = new Map<
      string,
      { topic: string; earliestDate: string; records: KnowledgeAssessment[] }
    >();
    untaggedFormative.forEach((rec) => {
      const raw = (rec.topic || 'Formatif').trim();
      const key = normTopic(raw);
      const existing = formatifMap.get(key);
      if (existing) {
        existing.records.push(rec);
        if (rec.date && rec.date < existing.earliestDate) existing.earliestDate = rec.date;
      } else {
        formatifMap.set(key, {
          topic: raw,
          earliestDate: rec.date || '9999-99-99',
          records: [rec],
        });
      }
    });
    const formatifGroups = Array.from(formatifMap.values()).sort((a, b) =>
      a.earliestDate.localeCompare(b.earliestDate)
    );

    const usedFormatif = new Set<number>();
    const paired: Array<{
      p?: (typeof praktekGroups)[0];
      f?: (typeof formatifGroups)[0];
      sortDate: string;
    }> = [];
    const unmatchedPraktek: (typeof praktekGroups)[0][] = [];

    praktekGroups.forEach((p) => {
      const pKey = normTopic(p.topic);
      const fIdx = formatifGroups.findIndex(
        (f, idx) => !usedFormatif.has(idx) && normTopic(f.topic) === pKey
      );
      if (fIdx !== -1) {
        usedFormatif.add(fIdx);
        const f = formatifGroups[fIdx];
        paired.push({
          p,
          f,
          sortDate: p.earliestDate <= f.earliestDate ? p.earliestDate : f.earliestDate,
        });
      } else {
        unmatchedPraktek.push(p);
      }
    });

    const unmatchedFormatif = formatifGroups.filter((_, idx) => !usedFormatif.has(idx));
    const maxRem = Math.max(unmatchedPraktek.length, unmatchedFormatif.length);
    for (let i = 0; i < maxRem; i++) {
      const p = unmatchedPraktek[i];
      const f = unmatchedFormatif[i];
      const sortDate =
        p && f
          ? p.earliestDate <= f.earliestDate
            ? p.earliestDate
            : f.earliestDate
          : p?.earliestDate || f?.earliestDate || '9999-99-99';
      paired.push({ p, f, sortDate });
    }

    paired.sort((a, b) => a.sortDate.localeCompare(b.sortDate));

    let nextTp = 1;
    paired.forEach((item) => {
      while (tpBuckets.has(nextTp)) nextTp++;
      const bucket = ensureBucket(nextTp);
      if (item.p) bucket.praktek.push(...item.p.records);
      if (item.f) bucket.formatif.push(...item.f.records);
      nextTp++;
    });
  }

  const activeTpNums = Array.from(tpBuckets.keys()).sort((a, b) => a - b);
  const tpNumsToRender = activeTpNums.length > 0 ? activeTpNums : [1];
  const tpDefs: TpColumnDef[] = tpNumsToRender.map((tp) => {
    const b = tpBuckets.get(tp);
    return {
      tpNumber: tp,
      label: `TP ${tp}`,
      praktekRecords: b?.praktek || [],
      formatifRecords: b?.formatif || [],
    };
  });

  const rows = classStudents.map((st) => {
    const tpScores = tpDefs.map((tp) => {
      const pRecs = tp.praktekRecords.filter((r) => r.studentId === st.id);
      const fRecs = tp.formatifRecords.filter((r) => r.studentId === st.id);

      const praktek =
        pRecs.length > 0
          ? Math.round((pRecs.reduce((sum, r) => sum + (r.finalScore || 0), 0) / pRecs.length) * 10) / 10
          : null;
      const formatif =
        fRecs.length > 0
          ? Math.round((fRecs.reduce((sum, r) => sum + (r.score || 0), 0) / fRecs.length) * 10) / 10
          : null;

      let tpAvg: number | null = null;
      if (praktek !== null && formatif !== null) {
        tpAvg = Math.round(((praktek + formatif) / 2) * 10) / 10;
      } else if (praktek !== null) {
        tpAvg = praktek;
      } else if (formatif !== null) {
        tpAvg = formatif;
      }
      return { praktek, formatif, tpAvg };
    });

    const validTpAvgs = tpScores.map((t) => t.tpAvg).filter((v): v is number => v !== null);
    const rataTP =
      validTpAvgs.length > 0
        ? Math.round((validTpAvgs.reduce((a, b) => a + b, 0) / validTpAvgs.length) * 10) / 10
        : null;

    const stSts = stsRecords.filter((r) => r.studentId === st.id);
    const stsScore =
      stSts.length > 0
        ? Math.round((stSts.reduce((sum, r) => sum + (r.score || 0), 0) / stSts.length) * 10) / 10
        : null;

    const stSas = sasRecords.filter((r) => r.studentId === st.id);
    const sasScore =
      stSas.length > 0
        ? Math.round((stSas.reduce((sum, r) => sum + (r.score || 0), 0) / stSas.length) * 10) / 10
        : null;

    const attRecs = classAttendance.filter((a) => a.studentId === st.id);
    const h = attRecs.filter((a) => a.status === 'H').length;
    const t = attRecs.filter((a) => a.status === 'T').length;
    const s = attRecs.filter((a) => a.status === 'S').length;
    const i = attRecs.filter((a) => a.status === 'I').length;
    const a = attRecs.filter((a) => a.status === 'A').length;
    const totalAtt = h + t + s + i + a;

    const attendanceScore =
      totalAtt > 0
        ? Math.round((((h + t) * 1.0 + s * 0.9 + i * 0.8 + a * 0.0) / totalAtt) * 1000) / 10
        : null;

    const hasData = rataTP !== null || stsScore !== null || sasScore !== null || totalAtt > 0;

    const nilaiAkhir = hasData
      ? Math.round(
          ((rataTP ?? 0) * 0.6 +
            (stsScore ?? 0) * 0.1 +
            (sasScore ?? 0) * 0.2 +
            (attendanceScore ?? 0) * 0.1) *
            10
        ) / 10
      : 0;

    const predicate = !hasData
      ? '-'
      : nilaiAkhir >= 90
      ? 'A'
      : nilaiAkhir >= 80
      ? 'B'
      : nilaiAkhir >= 70
      ? 'C'
      : 'D';

    return {
      student: st,
      tpScores,
      rataTP,
      stsScore,
      sasScore,
      attendanceScore,
      hasData,
      nilaiAkhir,
      predicate,
    };
  });

  const validRows = rows.filter((r) => r.hasData);
  const classAvg =
    validRows.length > 0
      ? Math.round((validRows.reduce((sum, r) => sum + r.nilaiAkhir, 0) / validRows.length) * 10) / 10
      : 0;
  const passedCount = validRows.filter((r) => r.nilaiAkhir >= kktpScore).length;
  const passedPercent =
    validRows.length > 0 ? Math.round((passedCount / validRows.length) * 100) : 0;

  return {
    classItem,
    tpDefs,
    rows,
    classAvg,
    passedPercent,
    passedCount,
  };
}

export const AssessmentReportView: React.FC<AssessmentReportViewProps> = ({
  students,
  classes,
  knowledgeAssessments,
  skillAssessments,
  attendance = [],
  settings,
}) => {
  const [assessmentMode, setAssessmentMode] = useState<AssessmentMode>('sas');
  const [activeTab, setActiveTab] = useState<AssessmentTab>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>(
    settings.academicYear || '2026/2027'
  );
  const [selectedSemester, setSelectedSemester] = useState<string>(settings.semester || 'Ganjil');
  const [kktpScore, setKktpScore] = useState<number>(75);
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const modeKeys = getModeKeys(assessmentMode);

  const [sheets, setSheets] = useState<StoredSheetsMap>(() =>
    loadStoredSheets(STORAGE_KEYS.ASSESSMENT_REPORT_SHEETS)
  );
  const [meta, setMeta] = useState<AssessmentMetaState>(() =>
    loadStoredMeta(settings, settings.semester || 'Ganjil', STORAGE_KEYS.ASSESSMENT_REPORT_META, 'sas')
  );
  const [rtlContent, setRtlContent] = useState<string>(() =>
    loadStoredRtl(STORAGE_KEYS.ASSESSMENT_REPORT_RTL)
  );
  const [docs, setDocs] = useState<DocumentationPhotoItem[]>(() =>
    loadStoredDocs(STORAGE_KEYS.ASSESSMENT_REPORT_DOCS)
  );

  const handleSwitchMode = (nextMode: AssessmentMode) => {
    if (nextMode === assessmentMode) return;
    const keys = getModeKeys(nextMode);
    setAssessmentMode(nextMode);
    setStorageWarning(null);
    setSheets(loadStoredSheets(keys.sheets));
    setMeta(loadStoredMeta(settings, selectedSemester, keys.meta, nextMode));
    setRtlContent(loadStoredRtl(keys.rtl));
    setDocs(loadStoredDocs(keys.docs));
  };

  useEffect(() => {
    if (
      selectedClassId !== 'all' &&
      classes.length > 0 &&
      !classes.some((c) => c.id === selectedClassId)
    ) {
      setSelectedClassId('all');
    }
  }, [classes, selectedClassId]);

  const updateMeta = (next: AssessmentMetaState) => {
    setMeta(next);
    try {
      localStorage.setItem(modeKeys.meta, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
  };

  const handleUpdateSheet = (key: SpreadsheetSectionKey, next: UploadedSheetData | null) => {
    if (key === 'lampiran_umum') return;
    setStorageWarning(null);
    setSheets((prev) => {
      const updated: StoredSheetsMap = { ...prev, [key]: next };
      try {
        localStorage.setItem(modeKeys.sheets, JSON.stringify(updated));
      } catch {
        setStorageWarning(
          'Ukuran file terlalu besar untuk penyimpanan lokal browser. Data tetap tampil selama halaman belum dimuat ulang.'
        );
      }
      return updated;
    });
  };

  const handleUpdateRtl = (nextHtml: string) => {
    setStorageWarning(null);
    setRtlContent(nextHtml);
    try {
      localStorage.setItem(modeKeys.rtl, nextHtml);
    } catch {
      setStorageWarning('Gagal menyimpan teks Rencana Tindak Lanjut ke penyimpanan lokal.');
    }
  };

  const handleUpdateDocs = (nextDocs: DocumentationPhotoItem[]) => {
    setStorageWarning(null);
    setDocs(nextDocs);
    try {
      localStorage.setItem(modeKeys.docs, JSON.stringify(nextDocs));
    } catch {
      setStorageWarning(
        'Ruang penyimpanan lokal browser penuh untuk menyimpan terlalu banyak foto. Hapus sebagian foto atau gunakan ukuran lebih kecil.'
      );
    }
  };

  const classesToReport = useMemo(() => {
    if (selectedClassId === 'all') return classes;
    const found = classes.find((c) => c.id === selectedClassId);
    return found ? [found] : [];
  }, [classes, selectedClassId]);

  const classGradeReports = useMemo(() => {
    return classesToReport.map((classItem) =>
      computeClassGrades({
        classItem,
        students,
        knowledgeAssessments,
        skillAssessments,
        attendance,
        semester: selectedSemester,
        academicYear: selectedAcademicYear || settings.academicYear || '',
        kktpScore,
      })
    );
  }, [
    classesToReport,
    students,
    knowledgeAssessments,
    skillAssessments,
    attendance,
    selectedSemester,
    selectedAcademicYear,
    settings.academicYear,
    kktpScore,
  ]);

  const handlePrint = () => {
    const tabLabels: Record<AssessmentTab, string> = {
      all: 'Dokumen Lengkap',
      cover: 'Cover',
      daftar_isi: 'Daftar Isi',
      kisi_kisi: 'Kisi-kisi Soal',
      instrumen_soal: 'Instrumen Soal',
      analisis_kuantitatif: 'Analisis Kualitatif Kuantitatif',
      daftar_nilai: 'Daftar Nilai',
      tindak_lanjut: 'Rencana Tindak Lanjut',
      dokumentasi: 'Dokumentasi',
    };
    const prefix = assessmentMode === 'sts' ? 'Penilaian STS' : 'Penilaian';
    printWithTitle(`${prefix}_${cleanTabLabel(tabLabels[activeTab] || 'Dokumen Lengkap')}`);
  };

  const handleExportDaftarNilaiExcel = () => {
    const wb = XLSX.utils.book_new();
    if (classGradeReports.length === 0) return;

    classGradeReports.forEach((rep) => {
      const headerTop = [
        'No',
        'Nama Murid',
        'L/P',
        ...rep.tpDefs.flatMap((tp) => [`${tp.label} (P)`, `${tp.label} (F)`]),
        'Rata-rata TP',
        'STS',
        'SAS',
        'Hadir',
        'Nilai Akhir',
        'Predikat',
      ];
      const rows: (string | number)[][] = [headerTop];

      rep.rows.forEach((r, idx) => {
        rows.push([
          idx + 1,
          r.student.name,
          r.student.gender,
          ...r.tpScores.flatMap((s) => [s.praktek ?? '-', s.formatif ?? '-']),
          r.rataTP ?? '-',
          r.stsScore ?? '-',
          r.sasScore ?? '-',
          r.attendanceScore ?? '-',
          r.hasData ? r.nilaiAkhir : '-',
          r.predicate,
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(rows);
      const sheetName = rep.classItem.name.slice(0, 30).replace(/[\\/*?:[\]]/g, '-');
      XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Kelas');
    });

    XLSX.writeFile(wb, `Daftar_Nilai_Laporan_Penilaian_Semester_${selectedSemester}.xlsx`);
  };

  const schoolDisplay = formatSchoolName(settings.schoolName, '-') || 'SMA Negeri 1 Tejakula';
  const subjectFullDisplay =
    formatSubjectTitle(settings.subject) || 'Pendidikan Jasmani, Olahraga dan Kesehatan';
  const subjectRecapDisplay = subjectFullDisplay;
  const teacherDisplay = formatPersonName(settings.teacherName, '-');

  const tabs: {
    id: AssessmentTab;
    label: string;
    orientation?: 'Lanskap' | 'Potrait';
    icon: React.ElementType;
  }[] = [
    { id: 'all', label: 'Semua Bagian', icon: FileSpreadsheet },
    { id: 'cover', label: 'Cover', orientation: 'Potrait', icon: BookOpen },
    { id: 'daftar_isi', label: 'Daftar Isi', orientation: 'Potrait', icon: List },
    { id: 'kisi_kisi', label: '1. Kisi-kisi Soal', orientation: 'Lanskap', icon: ClipboardList },
    { id: 'instrumen_soal', label: '2. Instrumen Soal', orientation: 'Lanskap', icon: FileText },
    { id: 'analisis_kuantitatif', label: '3. Analisis Kualitatif/Kuantitatif', orientation: 'Lanskap', icon: BarChart3 },
    { id: 'daftar_nilai', label: '4. Daftar Nilai', orientation: 'Lanskap', icon: Award },
    { id: 'tindak_lanjut', label: '5. Rencana Tindak Lanjut', orientation: 'Lanskap', icon: PenLine },
    { id: 'dokumentasi', label: '6. Dokumentasi', orientation: 'Lanskap', icon: Camera },
  ];

  const estimateSheetPages = (s: UploadedSheetData | null, fallback: number) =>
    s?.fileType === 'pdf' && s.pdfPages?.length
      ? s.pdfPages.length
      : s?.rows?.length
      ? Math.max(1, Math.ceil(s.rows.length / 26))
      : fallback;

  const autoTocPages = useMemo<Record<string, string>>(() => {
    let p = 1;
    const p1 = p; p += estimateSheetPages(sheets.kisi_kisi, 1);
    const p2 = p; p += estimateSheetPages(sheets.instrumen_soal, 1);
    const p3 = p;
    const p4 = p; p += estimateSheetPages(sheets.analisis_kuantitatif, 1);
    const p5 = p; p += Math.max(1, classGradeReports.length);
    const p6 = p; p += 1;
    const p7 = p;
    return {
      'asm-1': String(p1),
      'asm-2': String(p2),
      'asm-3': String(p3),
      'asm-4': String(p4),
      'asm-5': String(p5),
      'asm-6': String(p6),
      'asm-7': String(p7),
    };
  }, [sheets, classGradeReports.length]);

  const showSection = (id: Exclude<AssessmentTab, 'all'>) =>
    activeTab === 'all' || activeTab === id;

  return (
    <div className="space-y-6 pb-12">
      {/* Mixed Orientation Print Rules */}
      <style>{`
        @media print {
          .report-landscape-section {
            page: landscape_page !important;
            page-break-before: always;
            break-before: page;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
          }
          .report-portrait-section {
            page: portrait_page;
            page-break-before: always;
            break-before: page;
          }
          .report-first-section {
            page-break-before: auto !important;
            break-before: auto !important;
          }
          .report-class-page-break {
            page-break-before: always;
            break-before: page;
          }
        }
      `}</style>

      {/* Header and Controls (Hidden when printing) */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs text-white mb-2">
                <Award className="w-3.5 h-3.5" />
                Portofolio Laporan Penilaian
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                {assessmentMode === 'sts'
                  ? 'Laporan Penilaian Tengah Semester (STS)'
                  : 'Laporan Penilaian (Formatif / SAS)'}
              </h1>
              <p className="text-xs text-emerald-100 max-w-2xl mt-1 leading-relaxed">
                Dilengkapi Cover resmi, Daftar Isi otomatis, Kisi-kisi Soal, Lembar Telaah/Instrumen
                Soal, Hasil Analisis (PDF/Foto/Excel), Daftar Nilai per kelas, Rencana Tindak Lanjut,
                dan Dokumentasi. Semua halaman menggunakan ukuran A4 Lanskap (kecuali Cover &amp; Daftar Isi).
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('sas')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    assessmentMode === 'sas'
                      ? 'bg-white text-emerald-800 border-white shadow-sm'
                      : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                  }`}
                >
                  Formatif / Akhir Semester (SAS)
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('sts')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                    assessmentMode === 'sts'
                      ? 'bg-white text-emerald-800 border-white shadow-sm'
                      : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
                  }`}
                >
                  Penilaian Tengah Semester (STS)
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={classGradeReports.length === 0}
                onClick={handleExportDaftarNilaiExcel}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-xs shadow-md hover:bg-emerald-900 disabled:opacity-50 transition-all border border-emerald-500/50 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Daftar Nilai
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-800 font-bold text-xs shadow-md hover:bg-emerald-50 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>

        {/* Filter & Navigation Tabs */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Filter Kelas (Daftar Nilai):
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="all">Semua Kelas (Per Halaman PDF)</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tahun Ajaran:
              </label>
              <input
                type="text"
                value={selectedAcademicYear}
                onChange={(e) => setSelectedAcademicYear(e.target.value)}
                placeholder="2026/2027"
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Semester:
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                KKTP:
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={kktpScore}
                onChange={(e) => setKktpScore(Number(e.target.value) || 75)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Tanda Tangan:
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.orientation && (
                    <span
                      className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : tab.orientation === 'Lanskap'
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                      }`}
                    >
                      {tab.orientation}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {storageWarning && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}
      </div>

      {/* Printable Report Document (Times New Roman 12pt) */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-5 sm:p-8 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {/* ======================= COVER RESMI (POTRAIT) ======================= */}
        {showSection('cover') && (
          <ReportCoverPage
            coverKey={modeKeys.coverKey}
            title={
              assessmentMode === 'sts'
                ? 'LAPORAN PENILAIAN TENGAH SEMESTER (STS)'
                : 'LAPORAN PENILAIAN'
            }
            subtitle={subjectFullDisplay}
            settings={settings}
            semester={selectedSemester}
            academicYear={meta.rtlYear || settings.academicYear || '2026/2027'}
            className="report-first-section"
          />
        )}

        {/* ======================= DAFTAR ISI (POTRAIT) ======================= */}
        {showSection('daftar_isi') && (
          <ReportDaftarIsiPage
            key={assessmentMode}
            storageKey={modeKeys.toc}
            defaultItems={
              assessmentMode === 'sts' ? ASSESSMENT_STS_TOC_DEFAULTS : ASSESSMENT_TOC_DEFAULTS
            }
            autoPages={autoTocPages}
            className={activeTab === 'daftar_isi' ? 'report-first-section' : ''}
          />
        )}

        {/* ======================= 1. KISI-KISI SOAL (LANSKAP) ======================= */}
        {showSection('kisi_kisi') && (
          <SpreadsheetUploadSection
            sectionKey="kisi_kisi"
            title="KISI-KISI SOAL"
            description="Format Excel tanpa kolom Skor Maks dengan identitas kiri-kanan tanpa garis sesuai contoh yang diupload."
            settings={settings}
            semester={selectedSemester}
            reportDate={reportDate}
            data={sheets.kisi_kisi}
            hideOldIdentity
            kisiKisiMeta={meta.kisiKisi}
            onChange={(next) => handleUpdateSheet('kisi_kisi', next)}
            className={activeTab === 'kisi_kisi' ? 'report-first-section' : ''}
            controlsExtra={
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Satuan Pendidikan</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.satuanPendidikan}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, satuanPendidikan: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Mata Pelajaran</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.mataPelajaran}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, mataPelajaran: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Kelas/Semester</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.kelasSemester}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, kelasSemester: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Alokasi Waktu</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.alokasiWaktu}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, alokasiWaktu: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Kurikulum</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.kurikulum}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, kurikulum: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Bentuk Soal</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.bentukSoal}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, bentukSoal: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Jumlah Soal</label>
                  <input
                    type="text"
                    value={meta.kisiKisi.jumlahSoal}
                    onChange={(e) =>
                      updateMeta({ ...meta, kisiKisi: { ...meta.kisiKisi, jumlahSoal: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
              </div>
            }
          />
        )}

        {/* ======================= 2. INSTRUMEN SOAL / LEMBAR TELAAH SOAL (LANSKAP) ======================= */}
        {showSection('instrumen_soal') && (
          <SpreadsheetUploadSection
            sectionKey="instrumen_soal"
            title="LEMBAR TELAAH SOAL PILIHAN GANDA"
            subtitleLine2={schoolDisplay.toUpperCase()}
            description="Format Excel dan identitas disesuaikan dengan contoh PDF Lembar Telaah Soal Pilihan Ganda."
            settings={settings}
            semester={selectedSemester}
            reportDate={reportDate}
            data={sheets.instrumen_soal}
            hideOldIdentity
            instrumenMeta={meta.instrumen}
            onChange={(next) => handleUpdateSheet('instrumen_soal', next)}
            className={activeTab === 'instrumen_soal' ? 'report-first-section' : ''}
            footnoteLines={
              <>
                <div>*) Diisi tanda cek (√) jika sesuai dengan aspek yang ditelaah, atau tanda silang (X) jika tidak sesuai dengan aspek yang ditelaah</div>
                <div>**) Diisi 1 untuk pengetahuan (knowledge), 2 untuk pemahaman (comprehension), 3 untuk penerapan (application), 4 untuk analisis, 5 untuk sintesis, dan 6 untuk evaluasi.</div>
              </>
            }
            controlsExtra={
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Mata Pelajaran</label>
                  <input
                    type="text"
                    value={meta.instrumen.mataPelajaran}
                    onChange={(e) =>
                      updateMeta({ ...meta, instrumen: { ...meta.instrumen, mataPelajaran: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Jumlah Soal</label>
                  <input
                    type="text"
                    value={meta.instrumen.jumlahSoal}
                    onChange={(e) =>
                      updateMeta({ ...meta, instrumen: { ...meta.instrumen, jumlahSoal: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Penyusun Soal</label>
                  <input
                    type="text"
                    value={meta.instrumen.penyusunSoal}
                    onChange={(e) =>
                      updateMeta({ ...meta, instrumen: { ...meta.instrumen, penyusunSoal: e.target.value } })
                    }
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-0.5">Penelaah</label>
                  <input
                    type="text"
                    value={meta.instrumen.penelaah}
                    onChange={(e) =>
                      updateMeta({ ...meta, instrumen: { ...meta.instrumen, penelaah: e.target.value } })
                    }
                    placeholder="Nama penelaah soal"
                    className="w-full px-2 py-1 border border-slate-300 rounded bg-white text-slate-900"
                  />
                </div>
              </div>
            }
          />
        )}

        {/* ======================= 3. HASIL ANALISIS KUALITATIF / KUANTITATIF (LANSKAP, PDF/EXCEL) ======================= */}
        {showSection('analisis_kuantitatif') && (
          <SpreadsheetUploadSection
            sectionKey="analisis_kuantitatif"
            title="HASIL ANALISIS KUALITATIF / KUANTITATIF"
            description="Dapat diupload berupa file PDF maupun Excel (.xlsx/.xls/.csv); tampilan dan cetak PDF otomatis menyesuaikan file yang diupload."
            settings={settings}
            semester={selectedSemester}
            reportDate={reportDate}
            data={sheets.analisis_kuantitatif}
            allowPdf
            hideKopHeader={sheets.analisis_kuantitatif?.fileType === 'pdf'}
            onChange={(next) => handleUpdateSheet('analisis_kuantitatif', next)}
            className={activeTab === 'analisis_kuantitatif' ? 'report-first-section' : ''}
          />
        )}

        {/* ======================= 4. DAFTAR NILAI PER KELAS (LANSKAP) ======================= */}
        {showSection('daftar_nilai') && (
          <div className={activeTab === 'daftar_nilai' ? 'report-first-section' : ''}>
            {classGradeReports.length > 0 ? (
              classGradeReports.map((rep, classIdx) => {
                const isFirstBlock = activeTab === 'daftar_nilai' && classIdx === 0;
                const totalCols = 3 + rep.tpDefs.length * 2 + 6;
                return (
                  <section
                    key={rep.classItem.id}
                    className={`report-sub-section report-landscape-section ${
                      classIdx > 0
                        ? 'mt-10 pt-8 border-t border-dashed border-slate-300 print:mt-0 print:pt-0 print:border-none report-class-page-break'
                        : ''
                    } ${isFirstBlock ? 'report-first-section' : ''}`}
                  >
                    <div className="mb-3">
                      <SchoolKopHeader forceLight title="DAFTAR NILAI" />
                    </div>

                    {/* Clean 2-column non-bold Identity Block (no Guru row, full subject from Settings) */}
                    <div className="report-identity pb-2.5 mb-3">
                      <table className="report-identity w-full text-[11pt] print:text-[10pt] text-slate-900 font-normal">
                        <tbody>
                          <tr>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal w-[115px]">Nama Sekolah</td>
                            <td className="py-0.5 pr-1.5 font-normal w-3">:</td>
                            <td className="py-0.5 pr-6 font-normal">{schoolDisplay}</td>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal w-[105px]" />
                            <td className="py-0.5 pr-1.5 font-normal w-3" />
                            <td className="py-0.5 font-normal" />
                          </tr>
                          <tr>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Mata Pelajaran</td>
                            <td className="py-0.5 pr-1.5 font-normal">:</td>
                            <td className="py-0.5 pr-6 font-normal">{subjectFullDisplay}</td>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Semester</td>
                            <td className="py-0.5 pr-1.5 font-normal">:</td>
                            <td className="py-0.5 font-normal">{selectedSemester}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Kelas</td>
                            <td className="py-0.5 pr-1.5 font-normal">:</td>
                            <td className="py-0.5 pr-6 font-normal">{rep.classItem.name}</td>
                            <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Tahun Ajaran</td>
                            <td className="py-0.5 pr-1.5 font-normal">:</td>
                            <td className="py-0.5 font-normal">{selectedAcademicYear || settings.academicYear || '2026/2027'}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {rep.rows.length > 0 ? (
                      <div className="overflow-x-auto print:overflow-visible">
                        <table className="print-bordered-table w-full border-collapse border border-slate-800 text-[10.5pt] print:text-[8.8pt] print:leading-tight">
                          <thead>
                            <tr className="bg-slate-100 text-slate-900 font-bold text-center">
                              <th rowSpan={2} className="border border-slate-800 px-1.5 py-1 w-8 print:w-6 font-bold">
                                No
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-2 py-1 text-left font-bold">
                                Nama Murid
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-9 print:w-7 font-bold">
                                L/P
                              </th>
                              {rep.tpDefs.map((tp) => (
                                <th
                                  key={tp.tpNumber}
                                  colSpan={2}
                                  className="border border-slate-800 px-1 py-1 font-bold"
                                >
                                  {tp.label}
                                </th>
                              ))}
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-12 print:w-10 font-bold">
                                Rata² TP
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-11 print:w-9 font-bold">
                                STS
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-11 print:w-9 font-bold">
                                SAS
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-12 print:w-10 font-bold">
                                Hadir
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-11 print:w-9 font-bold">
                                NA
                              </th>
                              <th rowSpan={2} className="border border-slate-800 px-1 py-1 w-11 print:w-9 font-bold">
                                Pred
                              </th>
                            </tr>
                            <tr className="bg-slate-100 text-slate-900 font-bold text-center">
                              {rep.tpDefs.map((tp) => (
                                <React.Fragment key={`${tp.tpNumber}-sub`}>
                                  <th
                                    title="Keterampilan (Praktek)"
                                    className="border border-slate-800 px-1 py-0.5 w-9 print:w-8 font-bold"
                                  >
                                    P
                                  </th>
                                  <th
                                    title="Pengetahuan / Tugas / Lainnya (Formatif)"
                                    className="border border-slate-800 px-1 py-0.5 w-9 print:w-8 font-bold"
                                  >
                                    F
                                  </th>
                                </React.Fragment>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="font-normal text-slate-900">
                            {rep.rows.map((r, idx) => (
                              <tr key={r.student.id} className="hover:bg-slate-50/60 print:hover:bg-transparent">
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {idx + 1}
                                </td>
                                <td className="border border-slate-800 px-2 py-1 print:py-0.5 font-normal text-slate-900 whitespace-nowrap">
                                  {r.student.name}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.student.gender}
                                </td>
                                {r.tpScores.map((s, tpIdx) => (
                                  <React.Fragment key={tpIdx}>
                                    <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                      {s.praktek ?? '-'}
                                    </td>
                                    <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                      {s.formatif ?? '-'}
                                    </td>
                                  </React.Fragment>
                                ))}
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.rataTP ?? '-'}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.stsScore ?? '-'}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.sasScore ?? '-'}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.attendanceScore ?? '-'}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.hasData ? r.nilaiAkhir : '-'}
                                </td>
                                <td className="border border-slate-800 px-1 py-1 print:py-0.5 text-center font-normal">
                                  {r.predicate}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-100 font-normal text-[10pt] print:text-[8.5pt]">
                              <td
                                colSpan={totalCols - 2}
                                className="border border-slate-800 px-2 py-1 text-right font-normal"
                              >
                                Rata-rata Kelas ({rep.classItem.name}) · Ketuntasan KKTP ({kktpScore}):{' '}
                                {rep.passedPercent}% ({rep.passedCount}/{rep.rows.length} murid)
                              </td>
                              <td className="border border-slate-800 px-1 py-1 text-center font-normal">
                                {rep.classAvg || '-'}
                              </td>
                              <td className="border border-slate-800 px-1 py-1 text-center font-normal">-</td>
                            </tr>
                          </tfoot>
                        </table>
                        <div className="mt-1.5 text-[10pt] print:text-[8.5pt] text-slate-700 report-justify">
                          Keterangan: <strong>P</strong> = Keterampilan (Praktek), <strong>F</strong> = Pengetahuan/Tugas/Lainnya (Formatif),{' '}
                          <strong>NA</strong> = Nilai Akhir (60% Rata-rata TP + 10% STS + 20% SAS + 10% Kehadiran).
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-[12pt]">
                        Belum ada data murid aktif pada Kelas {rep.classItem.name}.
                      </div>
                    )}

                    <OfficialSignatureBlock
                      settings={settings}
                      dateStr={reportDate}
                      forceLight
                      className="pt-6 print:pt-4"
                    />
                  </section>
                );
              })
            ) : (
              <section className="report-sub-section report-landscape-section">
                <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-[12pt]">
                  Belum ada data kelas yang tersedia untuk menampilkan Daftar Nilai.
                </div>
              </section>
            )}
          </div>
        )}

        {/* ======================= 5. RENCANA TINDAK LANJUT (LANSKAP) ======================= */}
        {showSection('tindak_lanjut') && (
          <WordStyleEditor
            key={`rtl-${assessmentMode}`}
            title={
              assessmentMode === 'sts'
                ? 'Rencana Tindak Lanjut STS'
                : 'Rencana Tindak Lanjut'
            }
            orientation="landscape"
            settings={settings}
            semester={selectedSemester}
            reportDate={reportDate}
            value={rtlContent}
            onChange={handleUpdateRtl}
            customHeaderLines={[
              'RENCANA TINDAK LANJUT',
              `HASIL ANALISIS SUMATIF ${
                meta.rtlSubtitle.trim() ||
                (assessmentMode === 'sts'
                  ? `TENGAH SEMESTER ${selectedSemester.toUpperCase()}`
                  : `AKHIR SEMESTER ${selectedSemester.toUpperCase()}`)
              }`,
              `TAHUN AJARAN ${meta.rtlYear.trim() || settings.academicYear || '2026/2027'}`,
            ]}
            headerExtraControls={
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-0.5">
                    Lanjutan Judul &ldquo;HASIL ANALISIS SUMATIF ...&rdquo; (ketik manual):
                  </label>
                  <input
                    type="text"
                    value={meta.rtlSubtitle}
                    onChange={(e) => updateMeta({ ...meta, rtlSubtitle: e.target.value })}
                    placeholder={
                      assessmentMode === 'sts'
                        ? 'TENGAH SEMESTER GANJIL'
                        : 'AKHIR SEMESTER GANJIL'
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-0.5">
                    Tahun Ajaran:
                  </label>
                  <input
                    type="text"
                    value={meta.rtlYear}
                    onChange={(e) => updateMeta({ ...meta, rtlYear: e.target.value })}
                    placeholder="2026/2027"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-semibold"
                  />
                </div>
              </div>
            }
            className={activeTab === 'tindak_lanjut' ? 'report-first-section' : ''}
          />
        )}

        {/* ======================= 6. DOKUMENTASI FOTO / PDF (LANSKAP) ======================= */}
        {showSection('dokumentasi') && (
          <DocumentationSection
            title={
              assessmentMode === 'sts'
                ? 'Dokumentasi Penilaian Tengah Semester (STS)'
                : 'Dokumentasi'
            }
            orientation="landscape"
            settings={settings}
            semester={selectedSemester}
            reportDate={reportDate}
            items={docs}
            onChange={handleUpdateDocs}
            className={activeTab === 'dokumentasi' ? 'report-first-section' : ''}
          />
        )}
      </div>
    </div>
  );
};
