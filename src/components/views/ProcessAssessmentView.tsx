import React, { useState, useEffect, useMemo } from 'react';
import {
  ListChecks,
  Save,
  CheckCircle2,
  Search,
  Trash2,
  Download,
  AlertCircle,
  X,
  Check,
  Plus,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  Student,
  ClassItem,
  AttitudeAssessment,
  AppSettings,
} from '../../types';
import { normalizeClassKey } from '../../services/storage';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { getMaterialsForSemester, TP_OPTIONS } from '../../constants/materials';
import { useConfirm } from '../../context/ConfirmContext';

export interface ProcessChecklistCriterion {
  key: string;
  label: string;
  shortLabel: string;
  description: string;
  isDefault?: boolean;
}

const CRITERIA_STORAGE_VERSION = 2;
const MAX_CRITERIA_COUNT = 19; // 6 metadata keys + 19 criteria keys = 25 max Firestore map keys

const DEFAULT_PROCESS_CRITERIA: ProcessChecklistCriterion[] = [
  {
    key: 'proc_keaktifan',
    label: 'Keaktifan',
    shortLabel: 'Keaktifan',
    description: 'Berpartisipasi aktif dan antusias dalam seluruh rangkaian kegiatan pembelajaran',
    isDefault: true,
  },
  {
    key: 'proc_respons',
    label: 'Respons',
    shortLabel: 'Respons',
    description: 'Merespons instruksi, aba-aba, dan umpan balik dengan cepat serta tepat',
    isDefault: true,
  },
  {
    key: 'proc_kualitas_gerak',
    label: 'Kualitas Gerak',
    shortLabel: 'Kualitas Gerak',
    description: 'Melakukan teknik atau rangkaian gerak dengan bentuk dan kontrol yang baik',
    isDefault: true,
  },
  {
    key: 'proc_koordinasi',
    label: 'Koordinasi',
    shortLabel: 'Koordinasi',
    description: 'Menunjukkan koordinasi tubuh, ritme, dan gerak yang selaras',
    isDefault: true,
  },
  {
    key: 'proc_konsistensi_kerjasama',
    label: 'Konsistensi Kerjasama',
    shortLabel: 'Konsistensi Kerjasama',
    description: 'Konsisten bekerja sama, mendukung rekan tim, dan menjaga sportivitas',
    isDefault: true,
  },
];

function persistCriteriaToStorage(items: ProcessChecklistCriterion[]) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.PROCESS_CRITERIA,
      JSON.stringify({ version: CRITERIA_STORAGE_VERSION, items })
    );
  } catch {
    // ignore storage errors
  }
}

function loadSavedCriteria(): ProcessChecklistCriterion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROCESS_CRITERIA);
    if (!raw) return DEFAULT_PROCESS_CRITERIA;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      parsed.version === CRITERIA_STORAGE_VERSION &&
      Array.isArray(parsed.items) &&
      parsed.items.length > 0
    ) {
      return parsed.items;
    }
    // Upgrade legacy saved criteria format (v1 Rajin/Pintar) to the new 5 indicators
    persistCriteriaToStorage(DEFAULT_PROCESS_CRITERIA);
  } catch {
    // ignore storage parse error
  }
  return DEFAULT_PROCESS_CRITERIA;
}

interface ProcessAssessmentViewProps {
  students: Student[];
  classes: ClassItem[];
  settings: AppSettings;
  existingAssessments: AttitudeAssessment[];
  onSaveAssessmentBatch: (records: AttitudeAssessment[]) => Promise<void>;
  onDeleteAssessment: (id: string) => Promise<void>;
  onBatchDeleteAssessments?: (ids: string[]) => Promise<void>;
  onNavigateToDashboard?: () => void;
}

interface StudentChecklistDraft {
  checks: Record<string, boolean>;
  notes: string;
}

type CategoryFilter = 'all' | 'sangat_baik' | 'baik' | 'cukup' | 'bimbingan' | 'unmarked';
type BadgeType = 'sangat_baik' | 'baik' | 'cukup' | 'bimbingan' | 'none';

export const ProcessAssessmentView: React.FC<ProcessAssessmentViewProps> = ({
  students,
  classes,
  settings,
  existingAssessments,
  onSaveAssessmentBatch,
  onDeleteAssessment,
  onBatchDeleteAssessments,
  onNavigateToDashboard,
}) => {
  const { confirmAction } = useConfirm();
  const todayStr = new Date().toISOString().split('T')[0];

  const semesterMaterials = useMemo(
    () => getMaterialsForSemester(settings.semester),
    [settings.semester]
  );

  // Criteria list (5 default indicators; supports adding custom indicators up to 19)
  const [criteria, setCriteria] = useState<ProcessChecklistCriterion[]>(loadSavedCriteria);
  const [isManageCriteriaOpen, setIsManageCriteriaOpen] = useState(false);
  const [newCritLabel, setNewCritLabel] = useState('');

  // Parameters (matching KnowledgeAssessmentView)
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [subject, setSubject] = useState<string>(settings.subject || 'PJOK');
  const [selectedTp, setSelectedTp] = useState<number>(1);
  const [topic, setTopic] = useState<string>(semesterMaterials[0] || 'Permainan Sepak Bola');
  const [assessmentDate, setAssessmentDate] = useState<string>(todayStr);

  // Table states
  const [draftMap, setDraftMap] = useState<Record<string, StudentChecklistDraft>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (classes.length > 0 && (!selectedClassId || !classes.some((c) => c.id === selectedClassId))) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  useEffect(() => {
    if (settings.subject) {
      setSubject(settings.subject);
    }
  }, [settings.subject]);

  useEffect(() => {
    if (semesterMaterials.length > 0 && !semesterMaterials.includes(topic)) {
      setTopic(semesterMaterials[0]);
    }
  }, [settings.semester, semesterMaterials]);

  const currentClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId),
    [classes, selectedClassId]
  );

  const isSameClass = (recordClassId: string) => {
    if (recordClassId === selectedClassId) return true;
    if (!currentClass) return false;
    if (recordClassId.toLowerCase() === currentClass.name.toLowerCase()) return true;
    return (
      normalizeClassKey(recordClassId) === normalizeClassKey(currentClass.name) ||
      normalizeClassKey(recordClassId) === normalizeClassKey(currentClass.id)
    );
  };

  const classStudents = useMemo(() => {
    return students
      .filter((s) => s.isActive && isSameClass(s.classId))
      .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
  }, [students, selectedClassId, currentClass]);

  const extractTpFromRecord = (a: AttitudeAssessment): number | undefined => {
    if (typeof a.scores?.tpNumber === 'number' && a.scores.tpNumber >= 1 && a.scores.tpNumber <= 10) {
      return a.scores.tpNumber;
    }
    const match = (a.resultSummary || '').match(/^TP\s*(\d+)/i);
    return match ? Number(match[1]) : undefined;
  };

  const extractTopicFromRecord = (a: AttitudeAssessment): string | undefined => {
    const parts = (a.resultSummary || '').split('|');
    if (parts.length >= 3 && parts[2].trim()) {
      return parts.slice(2).join('|').trim();
    }
    return undefined;
  };

  const matchesCurrentRecord = (a: AttitudeAssessment, studentId: string) => {
    if (!a.id.startsWith('proc-')) return false;
    if (!isSameClass(a.classId)) return false;
    if (a.academicYear && settings.academicYear && a.academicYear !== settings.academicYear) return false;
    if (a.semester && settings.semester && a.semester !== settings.semester) return false;
    if (a.studentId !== studentId) return false;
    const recTp = extractTpFromRecord(a);
    if (typeof recTp === 'number') {
      return recTp === selectedTp;
    }
    return true;
  };

  // Track which TP (1..5) already have saved process checklists
  const tpSavedCounts = useMemo(() => {
    const counts: Record<number, { count: number; topic?: string }> = {
      1: { count: 0 },
      2: { count: 0 },
      3: { count: 0 },
      4: { count: 0 },
      5: { count: 0 },
    };
    existingAssessments.forEach((a) => {
      if (!a.id.startsWith('proc-')) return;
      if (!isSameClass(a.classId)) return;
      if (a.academicYear && settings.academicYear && a.academicYear !== settings.academicYear) return;
      if (a.semester && settings.semester && a.semester !== settings.semester) return;
      const tp = extractTpFromRecord(a);
      if (typeof tp === 'number' && tp >= 1 && tp <= 5) {
        counts[tp].count += 1;
        if (!counts[tp].topic) {
          counts[tp].topic = extractTopicFromRecord(a);
        }
      }
    });
    return counts;
  }, [existingAssessments, selectedClassId, currentClass, settings.academicYear, settings.semester]);

  const handleSelectTp = (tp: number) => {
    setSelectedTp(tp);
    const savedTopic = tpSavedCounts[tp]?.topic;
    if (savedTopic) {
      setTopic(savedTopic);
    } else if (semesterMaterials.length > 0) {
      setTopic(semesterMaterials[(tp - 1) % semesterMaterials.length]);
    }
  };

  // Hydrate checklist draft map when class, TP, or existing records change
  useEffect(() => {
    const map: Record<string, StudentChecklistDraft> = {};
    classStudents.forEach((st) => {
      const found = existingAssessments.find((a) => matchesCurrentRecord(a, st.id));
      const checks: Record<string, boolean> = {};
      criteria.forEach((c) => {
        checks[c.key] = Boolean(found?.scores && found.scores[c.key] >= 1);
      });
      map[st.id] = {
        checks,
        notes: found?.behaviorNotes || '',
      };
    });
    setDraftMap(map);
    setSelectedStudentIds([]);
    setSaveSuccessMsg(null);
    setErrorMsg(null);
  }, [selectedClassId, selectedTp, classStudents, existingAssessments, settings.academicYear, settings.semester, criteria]);

  // Compute process achievement status for one student
  const evaluateStudent = (checks: Record<string, boolean> | undefined) => {
    const safeChecks = checks || {};
    const checkedCount = criteria.filter((c) => safeChecks[c.key]).length;
    const totalCount = criteria.length;
    const ratio = totalCount > 0 ? checkedCount / totalCount : 0;

    let label = '-';
    let badgeType: BadgeType = 'none';

    if (checkedCount === 0) {
      label = '-';
      badgeType = 'none';
    } else if (ratio >= 0.85) {
      label = 'Sangat Baik';
      badgeType = 'sangat_baik';
    } else if (ratio >= 0.65) {
      label = 'Baik';
      badgeType = 'baik';
    } else if (ratio >= 0.45) {
      label = 'Cukup';
      badgeType = 'cukup';
    } else {
      label = 'Perlu Bimbingan';
      badgeType = 'bimbingan';
    }

    return {
      checkedCount,
      totalCount,
      ratio,
      label,
      badgeType,
    };
  };

  // Class summary counts
  const summaryStats = useMemo(() => {
    let sangatBaik = 0;
    let baik = 0;
    let cukupBimbingan = 0;
    let belumDicek = 0;

    classStudents.forEach((st) => {
      const ev = evaluateStudent(draftMap[st.id]?.checks);
      if (ev.badgeType === 'sangat_baik') sangatBaik += 1;
      else if (ev.badgeType === 'baik') baik += 1;
      else if (ev.badgeType === 'cukup' || ev.badgeType === 'bimbingan') cukupBimbingan += 1;
      else belumDicek += 1;
    });

    return {
      total: classStudents.length,
      sangatBaik,
      baik,
      cukupBimbingan,
      belumDicek,
    };
  }, [classStudents, draftMap, criteria]);

  // Filtered students for search + category filter
  const displayedStudents = useMemo(() => {
    return classStudents.filter((s) => {
      const matchSearch =
        !searchTerm.trim() ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.nis.includes(searchTerm);
      if (!matchSearch) return false;

      if (categoryFilter === 'all') return true;
      const ev = evaluateStudent(draftMap[s.id]?.checks);
      if (categoryFilter === 'sangat_baik') return ev.badgeType === 'sangat_baik';
      if (categoryFilter === 'baik') return ev.badgeType === 'baik';
      if (categoryFilter === 'cukup') return ev.badgeType === 'cukup';
      if (categoryFilter === 'bimbingan') return ev.badgeType === 'bimbingan';
      if (categoryFilter === 'unmarked') return ev.checkedCount === 0;
      return true;
    });
  }, [classStudents, searchTerm, categoryFilter, draftMap, criteria]);

  const handleToggleCriterion = (studentId: string, key: string) => {
    setDraftMap((prev) => {
      const cur = prev[studentId] || { checks: {}, notes: '' };
      return {
        ...prev,
        [studentId]: {
          ...cur,
          checks: {
            ...cur.checks,
            [key]: !cur.checks[key],
          },
        },
      };
    });
  };

  const handleToggleColumnForDisplayed = (key: string) => {
    if (displayedStudents.length === 0) return;
    const allChecked = displayedStudents.every((s) => Boolean(draftMap[s.id]?.checks?.[key]));
    const nextVal = !allChecked;

    setDraftMap((prev) => {
      const next = { ...prev };
      displayedStudents.forEach((s) => {
        const cur = next[s.id] || { checks: {}, notes: '' };
        next[s.id] = {
          ...cur,
          checks: {
            ...cur.checks,
            [key]: nextVal,
          },
        };
      });
      return next;
    });
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setDraftMap((prev) => {
      const cur = prev[studentId] || { checks: {}, notes: '' };
      return {
        ...prev,
        [studentId]: {
          ...cur,
          notes,
        },
      };
    });
  };

  // Criteria management handlers
  const updateCriteria = (next: ProcessChecklistCriterion[]) => {
    setCriteria(next);
    persistCriteriaToStorage(next);
  };

  const handleAddCustomCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCritLabel.trim();
    if (!label) return;
    if (criteria.length >= MAX_CRITERIA_COUNT) {
      setErrorMsg(`Maksimal ${MAX_CRITERIA_COUNT} indikator agar sinkronisasi Cloud tetap optimal.`);
      return;
    }
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 24);
    const key = `proc_${slug || 'item'}_${Date.now().toString(36).slice(-4)}`;
    const nextCrit: ProcessChecklistCriterion = {
      key,
      label,
      shortLabel: label,
      description: label,
      isDefault: false,
    };
    updateCriteria([...criteria, nextCrit]);
    setNewCritLabel('');
    setErrorMsg(null);
  };

  const handleRemoveCriterion = (key: string) => {
    if (criteria.length <= 1) {
      setErrorMsg('Minimal harus ada 1 indikator penilaian proses.');
      return;
    }
    const next = criteria.filter((c) => c.key !== key);
    updateCriteria(next);
  };

  const handleResetDefaultCriteria = () => {
    updateCriteria(DEFAULT_PROCESS_CRITERIA);
    setErrorMsg(null);
  };

  // Bulk select & delete
  const isAllSelected =
    displayedStudents.length > 0 &&
    displayedStudents.every((s) => selectedStudentIds.includes(s.id));
  const isSomeSelected = selectedStudentIds.length > 0 && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(displayedStudents.map((s) => s.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = async () => {
    if (selectedStudentIds.length === 0) return;
    const count = selectedStudentIds.length;
    if (
      await confirmAction(
        `Apakah Anda yakin ingin menghapus/mengosongkan checklist penilaian proses untuk ${count} murid yang dicentang?`
      )
    ) {
      const idsToDelete: string[] = [];
      selectedStudentIds.forEach((studentId) => {
        const found = existingAssessments.find((a) => matchesCurrentRecord(a, studentId));
        if (found) idsToDelete.push(found.id);
      });

      if (idsToDelete.length > 0) {
        if (onBatchDeleteAssessments) {
          await onBatchDeleteAssessments(idsToDelete);
        } else {
          for (const id of idsToDelete) {
            await onDeleteAssessment(id);
          }
        }
      }

      setDraftMap((prev) => {
        const next = { ...prev };
        selectedStudentIds.forEach((sid) => {
          next[sid] = { checks: {}, notes: '' };
        });
        return next;
      });
      setSelectedStudentIds([]);
      setSaveSuccessMsg(`${count} checklist murid berhasil dikosongkan.`);
    }
  };

  // Save handler
  const handleSave = async () => {
    if (classStudents.length === 0) {
      setErrorMsg('Tidak ada murid pada kelas ini.');
      return;
    }
    if (!topic.trim()) {
      setErrorMsg('Mohon pilih materi terlebih dahulu.');
      return;
    }

    setIsSaving(true);
    setSaveSuccessMsg(null);
    setErrorMsg(null);

    try {
      const recordsToSave: AttitudeAssessment[] = [];
      const idsToDelete: string[] = [];

      classStudents.forEach((student) => {
        const draft = draftMap[student.id] || { checks: {}, notes: '' };
        const ev = evaluateStudent(draft.checks);
        const existing = existingAssessments.find((a) => matchesCurrentRecord(a, student.id));
        const hasAnyCheck = ev.checkedCount > 0 || Boolean(draft.notes.trim());

        if (!hasAnyCheck) {
          if (existing) {
            idsToDelete.push(existing.id);
          }
          return;
        }

        const scoresPayload: AttitudeAssessment['scores'] = {
          discipline: ev.checkedCount,
          responsibility: ev.totalCount,
          cooperation: Math.round(ev.ratio * 100),
          sportsmanship: 0,
          confidence: ev.checkedCount,
          tpNumber: selectedTp,
        };

        criteria.forEach((c) => {
          scoresPayload[c.key] = draft.checks[c.key] ? 1 : 0;
        });

        const safeClass = selectedClassId.replace(/[^a-zA-Z0-9_-]/g, '-');
        const safeStudent = student.id.replace(/[^a-zA-Z0-9_-]/g, '-');
        const generatedId = `proc-${safeClass}-tp${selectedTp}-${safeStudent}`.slice(0, 128);

        recordsToSave.push({
          id: existing ? existing.id : generatedId,
          date: assessmentDate,
          classId: selectedClassId,
          subject,
          studentId: student.id,
          studentName: student.name,
          scores: scoresPayload,
          behaviorNotes: draft.notes.trim(),
          observationDate: assessmentDate,
          resultSummary: `TP ${selectedTp}|${ev.label}|${topic}`.slice(0, 200),
          academicYear: settings.academicYear,
          semester: settings.semester,
        });
      });

      if (recordsToSave.length === 0 && idsToDelete.length === 0) {
        setErrorMsg('Silakan centang minimal satu indikator murid terlebih dahulu.');
        setIsSaving(false);
        return;
      }

      if (idsToDelete.length > 0) {
        if (onBatchDeleteAssessments) {
          await onBatchDeleteAssessments(idsToDelete);
        } else {
          for (const id of idsToDelete) {
            await onDeleteAssessment(id);
          }
        }
      }

      if (recordsToSave.length > 0) {
        await onSaveAssessmentBatch(recordsToSave);
      }

      setSaveSuccessMsg(
        `Penilaian Proses TP ${selectedTp} (${topic}) untuk ${recordsToSave.length} murid berhasil disimpan! Mengalihkan ke menu dashboard...`
      );
      if (onNavigateToDashboard) {
        setTimeout(() => {
          onNavigateToDashboard();
        }, 1200);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Terjadi kesalahan';
      setErrorMsg('Gagal menyimpan penilaian proses: ' + msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Export checklist to Excel
  const handleExportExcel = () => {
    const className = currentClass?.name || 'Kelas';
    const headers = [
      'No',
      'NIS',
      'Nama Murid',
      ...criteria.map((c) => c.label),
      'Tercapai',
      'Kategori',
      'Catatan',
    ];
    const rows: (string | number)[][] = [headers];

    classStudents.forEach((st, idx) => {
      const draft = draftMap[st.id] || { checks: {}, notes: '' };
      const ev = evaluateStudent(draft.checks);
      rows.push([
        idx + 1,
        st.nis || '-',
        st.name,
        ...criteria.map((c) => (draft.checks[c.key] ? '✓' : '-')),
        `${ev.checkedCount}/${ev.totalCount}`,
        ev.label,
        draft.notes || '',
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 14 },
      { wch: 28 },
      ...criteria.map((c) => ({ wch: Math.max(14, c.label.length + 4) })),
      { wch: 11 },
      { wch: 16 },
      { wch: 26 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Penilaian Proses');
    const cleanTopic = (topic || 'Proses').replace(/[/\\?%*:|"<>]/g, '_');
    XLSX.writeFile(wb, `Penilaian_Proses_${className}_TP${selectedTp}_${cleanTopic}.xlsx`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Penilaian Proses
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pantau ketercapaian proses belajar murid dengan checklist indikator: Keaktifan, Respons, Kualitas Gerak, Koordinasi, dan Konsistensi Kerjasama.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsManageCriteriaOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold shadow-2xs transition-colors cursor-pointer ${
              isManageCriteriaOpen
                ? 'bg-indigo-600 text-white border-indigo-700'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Indikator ({criteria.length})</span>
          </button>

          <button
            type="button"
            disabled={classStudents.length === 0}
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold shadow-2xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            disabled={isSaving || classStudents.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Menyimpan...' : 'Simpan Checklist'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center justify-between p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-800 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-rose-600 hover:text-rose-800 dark:text-rose-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {saveSuccessMsg && (
        <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Optional Manage Checklist Criteria Panel */}
      {isManageCriteriaOpen && (
        <div className="bg-indigo-50/70 dark:bg-indigo-950/25 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-200/70 dark:border-indigo-800/60 pb-2.5">
            <div>
              <h3 className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                Kelola Indikator Penilaian Proses ({criteria.length}/{MAX_CRITERIA_COUNT})
              </h3>
              <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300/80">
                Secara default menggunakan 5 indikator: Keaktifan, Respons, Kualitas Gerak, Koordinasi, dan Konsistensi Kerjasama. Anda juga dapat menambahkan indikator tambahan sesuai kebutuhan.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetDefaultCriteria}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset 5 Indikator Default
              </button>
              <button
                type="button"
                onClick={() => setIsManageCriteriaOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {criteria.map((c, idx) => (
              <div
                key={c.key}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 truncate" title={c.description}>
                    {idx + 1}. {c.label}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCriterion(c.key)}
                  className="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer shrink-0"
                  title="Hapus indikator ini"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCustomCriterion} className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-1">
            <input
              type="text"
              value={newCritLabel}
              onChange={(e) => setNewCritLabel(e.target.value)}
              placeholder="Tambah indikator baru (opsional)..."
              className="flex-1 min-w-[200px] text-xs px-3 py-2 border border-indigo-300 dark:border-indigo-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Indikator
            </button>
          </form>
        </div>
      )}

      {/* Parameter Box (matching Penilaian Pengetahuan) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Parameter Penilaian Proses
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            Semester {settings.semester} (Pengaturan)
          </span>
        </div>

        {/* TP 1 - TP 5 Quick Selector */}
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Pilih Tujuan Pembelajaran (TP):
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {TP_OPTIONS.map((tp) => {
              const isActive = selectedTp === tp;
              const savedInfo = tpSavedCounts[tp];
              const hasSaved = savedInfo && savedInfo.count > 0;
              return (
                <button
                  key={tp}
                  type="button"
                  onClick={() => handleSelectTp(tp)}
                  title={
                    hasSaved
                      ? `TP ${tp} sudah tersimpan (${savedInfo.topic || 'Materi tersimpan'})`
                      : `Pilih TP ${tp}`
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-700 shadow-xs ring-2 ring-blue-400/40'
                      : hasSaved
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>TP {tp}</span>
                  {hasSaved && (
                    <Check
                      className={`w-3.5 h-3.5 ${
                        isActive ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Kelas
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Mata Pelajaran
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Materi (Semester {settings.semester})
            </label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 font-medium"
            >
              {!semesterMaterials.includes(topic) && topic && (
                <option value={topic}>{topic}</option>
              )}
              {semesterMaterials.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tanggal Penilaian
            </label>
            <input
              type="date"
              value={assessmentDate}
              onChange={(e) => setAssessmentDate(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Live Class Process Summary Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wider">
              Ringkasan Proses Kelas {currentClass?.name || '-'}
            </h4>
            <p className="text-xs text-blue-700 dark:text-blue-300">
              TP {selectedTp} · Materi: <span className="font-semibold">{topic}</span> · {classStudents.length} murid
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
            <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase">
              Sangat Baik
            </div>
            <div className="text-base font-bold font-mono text-emerald-900 dark:text-white tabular-nums">
              {summaryStats.sangatBaik}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-blue-100/80 dark:bg-blue-900/50 border border-blue-200 dark:border-blue-800">
            <div className="text-[10px] font-bold text-blue-800 dark:text-blue-300 uppercase">
              Baik
            </div>
            <div className="text-base font-bold font-mono text-blue-950 dark:text-white tabular-nums">
              {summaryStats.baik}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
            <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase">
              Cukup / Bimbingan
            </div>
            <div className="text-base font-bold font-mono text-amber-950 dark:text-white tabular-nums">
              {summaryStats.cukupBimbingan}
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            <div className="text-[10px] font-bold text-slate-600 dark:text-slate-400 uppercase">
              Belum Dicek
            </div>
            <div className="text-base font-bold font-mono text-slate-800 dark:text-white tabular-nums">
              {summaryStats.belumDicek}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Delete Bar */}
      {selectedStudentIds.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              {selectedStudentIds.length} murid dicentang
            </span>
            <span className="text-slate-400">·</span>
            <button
              type="button"
              onClick={() => setSelectedStudentIds([])}
              className="text-slate-600 dark:text-slate-400 hover:text-slate-900 underline font-medium cursor-pointer"
            >
              Batal Pilihan
            </button>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200 text-xs cursor-pointer"
            >
              {isAllSelected ? 'Hapus Centang Semua' : `Centang Semua (${displayedStudents.length})`}
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs text-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kosongkan Checklist ({selectedStudentIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Checklist-Only Student Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-800 dark:text-white">
              Daftar Checklist Indikator Proses
            </span>
            <span className="text-[11px] text-slate-500">
              ({displayedStudents.length} dari {classStudents.length} murid)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter Tabs */}
            <div className="inline-flex flex-wrap items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'sangat_baik', label: 'Sangat Baik' },
                  { id: 'baik', label: 'Baik' },
                  { id: 'cukup', label: 'Cukup' },
                  { id: 'bimbingan', label: 'Perlu Bimbingan' },
                  { id: 'unmarked', label: 'Belum Dicek' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-2 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    categoryFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-52">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                placeholder="Cari murid..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200 border-collapse">
            <thead>
              {/* Group Header Row */}
              <tr className="bg-slate-100/80 dark:bg-slate-800/90 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                <th
                  rowSpan={2}
                  className="py-2 px-2.5 w-9 text-center border-r border-slate-200 dark:border-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isSomeSelected;
                    }}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-600 cursor-pointer accent-blue-600"
                    title="Pilih semua baris untuk hapus/kosongkan"
                  />
                </th>
                <th
                  rowSpan={2}
                  className="py-2 px-2 w-9 text-center border-r border-slate-200 dark:border-slate-700"
                >
                  No
                </th>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 bg-slate-100 dark:bg-slate-800 py-2 px-3 min-w-[170px] sm:min-w-[210px] border-r border-slate-200 dark:border-slate-700 shadow-[3px_0_8px_-2px_rgba(0,0,0,0.08)]"
                >
                  Nama Murid
                </th>

                <th
                  colSpan={criteria.length}
                  className="py-1.5 px-2 text-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-r border-slate-200 dark:border-slate-700"
                >
                  Indikator Penilaian Proses (Checklist)
                </th>

                <th
                  rowSpan={2}
                  className="py-2 px-3 text-center min-w-[125px] border-r border-slate-200 dark:border-slate-700"
                >
                  Hasil Proses
                </th>
                <th rowSpan={2} className="py-2 px-3 min-w-[170px]">
                  Catatan
                </th>
              </tr>

              {/* Individual Checklist Columns Row */}
              <tr className="bg-slate-50 dark:bg-slate-800/60 text-[10px] font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                {criteria.map((c) => {
                  const allColChecked =
                    displayedStudents.length > 0 &&
                    displayedStudents.every((s) => Boolean(draftMap[s.id]?.checks?.[c.key]));
                  return (
                    <th
                      key={c.key}
                      title={`${c.description} (Klik 'Semua' untuk centang massal kolom ini)`}
                      className="py-2 px-2 text-center min-w-[104px] border-r border-slate-200/80 dark:border-slate-700/80 align-bottom"
                    >
                      <div className="leading-snug font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        {c.shortLabel}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleColumnForDisplayed(c.key)}
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold border transition-colors cursor-pointer ${
                          allColChecked
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-600 hover:bg-slate-100'
                        }`}
                        title={`Centang / batalkan semua murid untuk ${c.label}`}
                      >
                        <Check className="w-2.5 h-2.5" />
                        <span>Semua</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedStudents.length > 0 ? (
                displayedStudents.map((student, idx) => {
                  const draft = draftMap[student.id] || { checks: {}, notes: '' };
                  const ev = evaluateStudent(draft.checks);
                  const isSelected = selectedStudentIds.includes(student.id);

                  return (
                    <tr
                      key={student.id}
                      className={`group transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2 px-2.5 text-center border-r border-slate-100 dark:border-slate-800">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(student.id)}
                          className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-600 cursor-pointer accent-blue-600"
                        />
                      </td>
                      <td className="py-2 px-2 text-center font-mono text-slate-400 dark:text-slate-500 tabular-nums border-r border-slate-100 dark:border-slate-800">
                        {idx + 1}
                      </td>
                      <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800/95 py-2 px-3 border-r border-slate-200 dark:border-slate-700 shadow-[3px_0_8px_-2px_rgba(0,0,0,0.06)]">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[160px] sm:max-w-[200px]">
                          {student.name}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Tercapai: {ev.checkedCount}/{ev.totalCount}
                        </div>
                      </td>

                      {criteria.map((c) => {
                        const checked = Boolean(draft.checks[c.key]);
                        return (
                          <td
                            key={c.key}
                            className="py-2 px-2 text-center border-r border-slate-100 dark:border-slate-800"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleCriterion(student.id, c.key)}
                              aria-label={`${student.name} - ${c.label}`}
                              aria-pressed={checked}
                              title={`${student.name}: ${c.label}`}
                              className={`w-7 h-7 mx-auto rounded-lg border flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                                checked
                                  ? 'bg-emerald-600 border-emerald-700 text-white shadow-2xs'
                                  : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-transparent hover:border-slate-400 dark:hover:border-slate-500'
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[2.75]" />
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-2 px-2.5 text-center border-r border-slate-100 dark:border-slate-800">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                            ev.badgeType === 'sangat_baik'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : ev.badgeType === 'baik'
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : ev.badgeType === 'cukup'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : ev.badgeType === 'bimbingan'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : 'text-slate-400 border-transparent'
                          }`}
                        >
                          {ev.label}
                        </span>
                      </td>

                      <td className="py-2 px-2.5">
                        <input
                          type="text"
                          value={draft.notes}
                          onChange={(e) => handleNotesChange(student.id, e.target.value)}
                          placeholder="Catatan singkat..."
                          className="w-full text-xs px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-1 focus:ring-blue-500"
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={criteria.length + 5} className="py-10 text-center text-slate-400">
                    {classStudents.length === 0
                      ? 'Belum ada data murid aktif untuk kelas ini.'
                      : 'Tidak ada murid yang cocok dengan filter atau pencarian.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Save Footer */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Centang kotak checklist pada indikator <strong>Keaktifan</strong>, <strong>Respons</strong>, <strong>Kualitas Gerak</strong>, <strong>Koordinasi</strong>, dan <strong>Konsistensi Kerjasama</strong> lalu simpan.
          </div>
          <button
            type="button"
            disabled={isSaving || classStudents.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Menyimpan...' : 'Simpan Checklist Proses'}
          </button>
        </div>
      </div>
    </div>
  );
};
