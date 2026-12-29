import React, { useState, useMemo, useEffect } from 'react';
import { printWithTitle } from '../../utils/printDocument';
import {
  FileText,
  Printer,
  Filter,
  CheckCircle2,
  Calendar,
  Users,
  BookOpenCheck,
  MessageSquareHeart,
  School,
  Download,
  Info,
  List,
  ClipboardCheck,
  MessageSquareText,
  BookOpenText,
  Camera,
} from 'lucide-react';
import {
  TeachingJournal,
  AttendanceRecord,
  MentoringJournal,
  ReflectionCard,
  ClassItem,
  Student,
  AppSettings,
} from '../../types';
import { normalizeClassKey } from '../../services/storage';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import {
  DaftarIsiItem,
  ReportDaftarIsiPage,
} from '../assessment-report/ReportDaftarIsiPage';
import {
  formatNipLine,
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';
import { formatDateDmy, normalizeIsoDate } from '../../utils/dateFormat';
import {
  CatatanTindakLanjutSection,
  DEFAULT_IMPLEMENTATION_EXTRAS,
  DokumentasiPembelajaranSection,
  ImplementationExtrasState,
  RefleksiGuruSection,
  RefleksiMuridTableSection,
  UmpanBalikLkmSection,
} from '../implementation-report/ImplementationExtraSections';

interface LearningImplementationReportProps {
  journals: TeachingJournal[];
  attendance: AttendanceRecord[];
  mentoringJournals: MentoringJournal[];
  reflections: ReflectionCard[];
  classes: ClassItem[];
  students: Student[];
  settings: AppSettings;
}

type ReportTab =
  | 'all'
  | 'cover'
  | 'daftar_isi'
  | 'jurnal'
  | 'absensi'
  | 'tindak_lanjut'
  | 'umpan_balik'
  | 'refleksi_murid'
  | 'refleksi_guru'
  | 'dokumentasi';

const IMPLEMENTATION_TOC_DEFAULTS: DaftarIsiItem[] = [
  { id: 'impl-1', label: 'Modul Ajar', page: '1' },
  { id: 'impl-2', label: 'Lembar Kerja Murid (LKM)', page: '6' },
  { id: 'impl-3', label: 'Jurnal mengajar kegiatan harian guru selama proses pembelajaran', page: '9' },
  { id: 'impl-4', label: 'Daftar hadir murid selama kegiatan pembelajaran berlangsung', page: '12' },
  { id: 'impl-5', label: 'Catatan tindak lanjut bagi murid yang terlambat, bermasalah, atau memerlukan perhatian khusus', page: '21' },
  { id: 'impl-6', label: 'Umpan balik yang diberikan guru terhadap hasil kerja murid pada LKM', page: '23' },
  { id: 'impl-7', label: 'Refleksi dan umpan balik dari murid mengenai proses pembelajaran', page: '25' },
  { id: 'impl-8', label: 'Refleksi guru atas proses pembelajaran dan strategi yang telah diterapkan selama 1 bulan', page: '39' },
  { id: 'impl-9', label: 'Dokumentasi foto yang mencakup momen-momen penting seperti pemberian LKM, pendampingan diskusi kelompok, pemanfaatan media pembelajaran, serta memperlihatkan keterlibatan guru dan murid, dilengkapi dengan penanda Lokasi (Maps/GPS)', page: '41' },
];

export const LearningImplementationReportView: React.FC<LearningImplementationReportProps> = ({
  journals,
  attendance,
  mentoringJournals,
  reflections,
  classes,
  students,
  settings,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>(
    settings.academicYear || '2026/2027'
  );
  const [selectedSemester, setSelectedSemester] = useState<string>(settings.semester || 'Ganjil');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [extras, setExtras] = useState<ImplementationExtrasState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.IMPLEMENTATION_EXTRAS);
      if (raw) {
        return { ...DEFAULT_IMPLEMENTATION_EXTRAS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore corrupted local storage
    }
    return DEFAULT_IMPLEMENTATION_EXTRAS;
  });

  const updateExtras = (patch: Partial<ImplementationExtrasState>) => {
    setExtras((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEYS.IMPLEMENTATION_EXTRAS, JSON.stringify(next));
        setStorageWarning(null);
      } catch {
        setStorageWarning(
          'Kapasitas penyimpanan browser hampir penuh. Sebaiknya kurangi jumlah/ukuran foto atau cetak PDF sekarang.'
        );
      }
      return next;
    });
  };

  useEffect(() => {
    if (selectedClassId !== 'all' && !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId('all');
    }
  }, [classes, selectedClassId]);

  const matchClassKey = (rawClassId: string | undefined, targetClassId: string, targetClass?: ClassItem) => {
    if (!rawClassId) return false;
    if (rawClassId === targetClassId) return true;
    if (targetClass) {
      if (rawClassId.toLowerCase() === targetClass.name.toLowerCase()) return true;
      return (
        normalizeClassKey(rawClassId) === normalizeClassKey(targetClass.name) ||
        normalizeClassKey(rawClassId) === normalizeClassKey(targetClass.id)
      );
    }
    return false;
  };

  // Filter journals (100% identical to JournalRecapView)
  const filteredJournals = useMemo(() => {
    const curCls = classes.find((c) => c.id === selectedClassId);
    return journals
      .filter((j) => {
        const matchClass =
          selectedClassId === 'all' ||
          matchClassKey(j.classId, selectedClassId, curCls) ||
          matchClassKey(j.className, selectedClassId, curCls) ||
          (j.classIds && j.classIds.some((id) => matchClassKey(id, selectedClassId, curCls)));
        const matchYear =
          !selectedAcademicYear || !j.academicYear || j.academicYear === selectedAcademicYear;
        const matchSemester = !selectedSemester || !j.semester || j.semester === selectedSemester;
        let matchMonth = true;
        if (selectedMonth !== 'all') {
          const iso = normalizeIsoDate(j.date);
          const monthIdx = new Date(iso).getMonth() + 1;
          matchMonth = String(monthIdx) === selectedMonth;
        }
        return matchClass && matchYear && matchSemester && matchMonth;
      })
      .sort((a, b) => new Date(normalizeIsoDate(a.date)).getTime() - new Date(normalizeIsoDate(b.date)).getTime());
  }, [journals, selectedClassId, selectedAcademicYear, selectedSemester, selectedMonth, classes]);

  // Per-class attendance recap (each class renders its own Kop Sekolah, metadata, table, and TTD)
  const perClassAttendanceReports = useMemo(() => {
    const targetClasses =
      selectedClassId === 'all'
        ? (() => {
            const withStudents = classes.filter((cls) =>
              students.some((s) => s.isActive && matchClassKey(s.classId, cls.id, cls))
            );
            return withStudents.length > 0 ? withStudents : classes;
          })()
        : classes.filter((cls) => cls.id === selectedClassId);

    return targetClasses.map((cls) => {
      const clsStudents = students
        .filter((s) => s.isActive && matchClassKey(s.classId, cls.id, cls))
        .sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));

      const clsAttendance = attendance.filter((a) => {
        const matchCls = matchClassKey(a.classId, cls.id, cls);
        const matchYear =
          !selectedAcademicYear || !a.academicYear || a.academicYear === selectedAcademicYear;
        const matchSem = !selectedSemester || !a.semester || a.semester === selectedSemester;
        return matchCls && matchYear && matchSem;
      });

      const dateSet = new Set<string>();
      clsAttendance.forEach((r) => {
        const iso = normalizeIsoDate(r.date);
        if (iso) dateSet.add(iso);
      });
      const uniqueDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));

      const rows = clsStudents.map((st) => {
        const recs = clsAttendance.filter((a) => a.studentId === st.id);
        const byDate: Record<string, string> = {};
        uniqueDates.forEach((d) => {
          const dayRecs = recs.filter((r) => normalizeIsoDate(r.date) === d);
          if (dayRecs.length > 0) {
            byDate[d] = Array.from(new Set(dayRecs.map((r) => r.status))).join('/');
          }
        });
        const h = recs.filter((r) => r.status === 'H').length;
        const s = recs.filter((r) => r.status === 'S').length;
        const i = recs.filter((r) => r.status === 'I').length;
        const a = recs.filter((r) => r.status === 'A').length;
        const t = recs.filter((r) => r.status === 'T').length;
        const total = h + s + i + a + t;
        // Same weighted formula as AttendanceRecapView: [(H+T)*1.0 + S*0.9 + I*0.8 + A*0.0] / total * 100
        const weightedPoints = (h + t) * 1.0 + s * 0.9 + i * 0.8 + a * 0.0;
        const percentage = total > 0 ? Math.round((weightedPoints / total) * 1000) / 10 : 0;
        return { student: st, byDate, h, s, i, a, t, total, percentage };
      });

      let sumH = 0;
      let sumS = 0;
      let sumI = 0;
      let sumA = 0;
      let sumT = 0;
      let sumTotal = 0;
      rows.forEach((r) => {
        sumH += r.h;
        sumS += r.s;
        sumI += r.i;
        sumA += r.a;
        sumT += r.t;
        sumTotal += r.total;
      });

      const perDateTotals: Record<string, { present: number }> = {};
      uniqueDates.forEach((d) => {
        const dayRecs = clsAttendance.filter((r) => normalizeIsoDate(r.date) === d);
        const dH = dayRecs.filter((r) => r.status === 'H').length;
        const dT = dayRecs.filter((r) => r.status === 'T').length;
        perDateTotals[d] = {
          present: dH + dT,
        };
      });

      return {
        cls,
        uniqueDates,
        rows,
        totals: { sumH, sumS, sumI, sumA, sumT, sumTotal, perDateTotals },
      };
    });
  }, [classes, students, attendance, selectedClassId, selectedAcademicYear, selectedSemester]);

  const totalAttendanceStudents = useMemo(
    () => perClassAttendanceReports.reduce((acc, item) => acc + item.rows.length, 0),
    [perClassAttendanceReports]
  );

  // Filter mentoring
  const filteredMentoring = useMemo(() => {
    const curCls = classes.find((c) => c.id === selectedClassId);
    return mentoringJournals.filter((m) => {
      return selectedClassId === 'all' || matchClassKey(m.classId, selectedClassId, curCls);
    });
  }, [mentoringJournals, selectedClassId, classes]);

  // Filter reflections
  const filteredReflections = useMemo(() => {
    const curCls = classes.find((c) => c.id === selectedClassId);
    return reflections.filter((r) => {
      const matchClass = selectedClassId === 'all' || matchClassKey(r.classId, selectedClassId, curCls);
      const matchSemester = !r.semester || r.semester === selectedSemester;
      return matchClass && matchSemester;
    });
  }, [reflections, selectedClassId, selectedSemester, classes]);

  // Class name helper
  const getClassName = (cid?: string) => {
    if (!cid) return '-';
    if (cid.includes(',')) {
      return cid
        .split(',')
        .map((id) => classes.find((c) => c.id === id.trim())?.name || id.trim())
        .join(', ');
    }
    return classes.find((c) => c.id === cid)?.name || cid;
  };

  const selectedClassName =
    selectedClassId === 'all'
      ? 'Semua Kelas'
      : classes.find((c) => c.id === selectedClassId)?.name || 'Kelas';

  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectTitleDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );
  const subjectMetaDisplay = subjectTitleDisplay;
  const teacherDisplay = formatPersonName(
    settings.teacherName,
    'I Ketut Agus Nova Anggarawan, S.Pd.'
  );
  const teacherNipDisplay = formatNipLine(
    settings.teacherNip,
    'NIPPPK',
    '19881115 202221 1 012'
  );
  const principalDisplay = formatPersonName(settings.principalName, 'Kepala Sekolah');
  const principalNipDisplay = formatNipLine(settings.principalNip, 'NIP', '-');

  const getDateTextClass = (status: string) => {
    if (status === 'H') return 'text-emerald-700 font-normal';
    if (status === 'S') return 'text-blue-700 font-normal';
    if (status === 'I') return 'text-amber-700 font-normal';
    if (status === 'A') return 'text-rose-700 font-normal';
    if (status === 'T') return 'text-purple-700 font-normal';
    return 'text-slate-600 font-normal';
  };

  const handlePrint = () => {
    const tabLabels: Record<ReportTab, string> = {
      all: 'Dokumen Lengkap',
      cover: 'Cover',
      daftar_isi: 'Daftar Isi',
      jurnal: 'Jurnal Mengajar',
      absensi: 'Absensi Murid',
      tindak_lanjut: 'Tindak Lanjut',
      umpan_balik: 'Umpan Balik LKM',
      refleksi_murid: 'Refleksi Murid',
      refleksi_guru: 'Refleksi Guru 4F',
      dokumentasi: 'Dokumentasi',
    };
    printWithTitle(`Pelaksanaan_${tabLabels[activeTab] || 'Dokumen Lengkap'}`);
  };

  return (
    <div className="space-y-6 pb-12">
      <style>{`
        @media print {
          .report-portrait-section {
            page: portrait_page;
          }
          .landscape-section {
            page: landscape_page;
          }
          .report-first-section {
            page-break-before: auto !important;
            break-before: auto !important;
          }
        }
      `}</style>
      {/* Header View & Controls (Hidden when printing) */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs text-white mb-2">
                <FileText className="w-3.5 h-3.5" />
                Dokumen Resmi Portofolio Guru
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan Pelaksanaan Pembelajaran
              </h1>
              <p className="text-xs text-blue-100 max-w-2xl mt-1 leading-relaxed">
                Dokumen terpadu pembelajaran yang memuat Lembar Cover Resmi, Daftar Isi, Jurnal
                Mengajar, Rekapitulasi Absensi Murid, Catatan Tindak Lanjut, Umpan Balik LKM,
                Refleksi Murid, Refleksi Guru (4F), dan Dokumentasi Kegiatan.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-xs shadow-md hover:bg-blue-50 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>

        {/* Filters and Navigation Tabs */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Pilih Kelas:
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Kelas Terdaftar</option>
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
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-semibold focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Semester:
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-blue-500"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Bulan (Jurnal):
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Semua Bulan</option>
                <option value="1">Januari</option>
                <option value="2">Februari</option>
                <option value="3">Maret</option>
                <option value="4">April</option>
                <option value="5">Mei</option>
                <option value="6">Juni</option>
                <option value="7">Juli</option>
                <option value="8">Agustus</option>
                <option value="9">September</option>
                <option value="10">Oktober</option>
                <option value="11">November</option>
                <option value="12">Desember</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Pengesahan Dokumen:
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {[
              { id: 'all', label: 'Buku Laporan Terpadu (Semua Bagian)', icon: FileText },
              { id: 'cover', label: '1. Cover Laporan', icon: School },
              { id: 'daftar_isi', label: '2. Daftar Isi', icon: List },
              { id: 'jurnal', label: `3. Jurnal Mengajar (${filteredJournals.length})`, icon: BookOpenCheck },
              { id: 'absensi', label: `4. Absensi Murid (${totalAttendanceStudents})`, icon: Users },
              { id: 'tindak_lanjut', label: `5. Tindak Lanjut (${extras.tindakLanjutRows.length})`, icon: ClipboardCheck },
              { id: 'umpan_balik', label: `6. Umpan Balik LKM (${extras.umpanBalikDocs.length})`, icon: MessageSquareText },
              { id: 'refleksi_murid', label: `7. Refleksi Murid (${(extras.refleksiCustomRows?.length || extras.refleksiMuridRows.length)})`, icon: MessageSquareHeart },
              { id: 'refleksi_guru', label: '8. Refleksi Guru (4F)', icon: BookOpenText },
              { id: 'dokumentasi', label: `9. Dokumentasi (${extras.dokumentasiPembelajaran.length})`, icon: Camera },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as ReportTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
        {storageWarning && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
            <Info className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}
      </div>

      {/* Printable Report Document Container */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none">
        {/* ======================= BAGIAN 1: COVER RESMI ======================= */}
        {(activeTab === 'all' || activeTab === 'cover') && (
          <ReportCoverPage
            coverKey="pelaksanaan"
            title="LAPORAN PELAKSANAAN PEMBELAJARAN"
            subtitle={subjectTitleDisplay}
            settings={settings}
            semester={selectedSemester}
            academicYear={settings.academicYear || '2026/2027'}
            extraMeta={[{ label: 'Kelas', value: selectedClassName }]}
            className="report-first-section"
          />
        )}

        {/* ======================= BAGIAN 2: DAFTAR ISI ======================= */}
        {(activeTab === 'all' || activeTab === 'daftar_isi') && (
          <ReportDaftarIsiPage
            storageKey={STORAGE_KEYS.IMPLEMENTATION_TOC}
            defaultItems={IMPLEMENTATION_TOC_DEFAULTS}
            numbered
            autoPages={(() => {
              let cursor = 1;
              const p3 = cursor; // Jurnal mengajar (dimulai halaman 1 tepat setelah Daftar Isi)
              cursor += Math.max(1, Math.ceil(Math.max(filteredJournals.length, 1) / 14));
              const p4 = cursor; // Daftar hadir
              cursor += Math.max(1, perClassAttendanceReports.length);
              const p5 = cursor; // Catatan Tindak Lanjut + Dokumentasi Murid Bermasalah
              cursor += 1 + Math.max(1, extras.tindakLanjutDocs.length);
              const p6 = cursor; // Umpan balik LKM (2 foto berdampingan per halaman)
              cursor += Math.max(1, Math.ceil(Math.max(extras.umpanBalikDocs.length, 1) / 2));
              const p7 = cursor; // Refleksi murid (tabel dinamis)
              const refleksiCount = Math.max(
                extras.refleksiCustomRows?.length || 0,
                extras.refleksiMuridRows.length,
                1
              );
              const refleksiRowsPages = Math.max(1, Math.ceil(refleksiCount / 6));
              cursor += refleksiRowsPages;
              const p8 = cursor; // Refleksi guru 4F
              cursor += 2;
              const p9 = cursor; // Dokumentasi foto kegiatan pembelajaran
              return {
                'impl-1': '-',
                'impl-2': '-',
                'impl-3': String(p3),
                'impl-4': String(p4),
                'impl-5': String(p5),
                'impl-6': String(p6),
                'impl-7': String(p7),
                'impl-8': String(p8),
                'impl-9': String(p9),
              };
            })()}
            className={activeTab === 'daftar_isi' ? 'report-first-section' : ''}
          />
        )}

        {/* ======================= BAGIAN 3: JURNAL MENGAJAR ======================= */}
        {(activeTab === 'all' || activeTab === 'jurnal') && (
          <section className="report-sub-section landscape-section mb-12 print:mb-0">
            <div className="mb-4">
              <img
                src="/assets/kop_sekolah.png"
                alt="Kop Sekolah SMA Negeri 1 Tejakula"
                className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
              />
            </div>
            <div className="border-b-2 border-slate-900 pb-3 mb-4 space-y-2">
              <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center">
                JURNAL PELAKSANAAN MENGAJAR GURU
              </h2>
              <table className="report-identity w-full text-[11pt] print:text-[10pt] text-slate-900 font-normal">
                <tbody>
                  <tr>
                    <td className="py-0.5 pr-2 whitespace-nowrap font-normal w-[115px]">Nama Sekolah</td>
                    <td className="py-0.5 pr-1.5 font-normal w-3">:</td>
                    <td className="py-0.5 pr-6 font-normal">{schoolDisplay}</td>
                    <td className="py-0.5 pr-2 whitespace-nowrap font-normal w-[105px]">Semester</td>
                    <td className="py-0.5 pr-1.5 font-normal w-3">:</td>
                    <td className="py-0.5 font-normal">{selectedSemester}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Mata Pelajaran</td>
                    <td className="py-0.5 pr-1.5 font-normal">:</td>
                    <td className="py-0.5 pr-6 font-normal">{subjectMetaDisplay}</td>
                    <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Tahun Ajaran</td>
                    <td className="py-0.5 pr-1.5 font-normal">:</td>
                    <td className="py-0.5 font-normal">{selectedAcademicYear || settings.academicYear || '2026/2027'}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {filteredJournals.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] print:text-[8.5px] print:leading-snug border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center w-9 print:w-auto">Ke-</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 text-left w-24 print:w-auto">Hari / Tanggal</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center w-16 print:w-auto">Kelas</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center w-16 print:w-auto">Jam Ke-</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left w-44 print:w-auto">Materi Pembelajaran</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">
                        Metode &amp; Kegiatan
                      </th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 text-left w-40 print:w-auto">Hasil / Catatan Guru</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredJournals.map((j, idx) => (
                      <tr key={j.id} className="align-top hover:bg-slate-50/50">
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1">
                          <div>{j.day}</div>
                          <div className="text-[10px] print:text-[8px] text-slate-600">{formatDateDmy(j.date)}</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center">
                          {getClassName(j.className || j.classId)}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center">
                          Jam {j.periodStart}-{j.periodEnd}
                        </td>
                        <td className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 whitespace-pre-line text-slate-900">
                          {j.topic}
                        </td>
                        <td className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 whitespace-pre-line text-slate-800 leading-relaxed font-normal">
                          {j.method && <div className="mb-0.5">{j.method}</div>}
                          <div>{j.activities || '-'}</div>
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 text-slate-700 whitespace-pre-line">
                          <div>{j.results || '-'}</div>
                          {j.reflection && <div className="mt-1">Refleksi: {j.reflection}</div>}
                          {j.followUp && <div className="mt-1">TL: {j.followUp}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data jurnal mengajar pada filter kelas dan semester ini.
              </div>
            )}
            <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="mt-8" />
          </section>
        )}

        {/* ======================= BAGIAN 3: ABSENSI MURID (PER KELAS) ======================= */}
        {(activeTab === 'all' || activeTab === 'absensi') && (
          perClassAttendanceReports.length > 0 ? (
            perClassAttendanceReports.map((clsReport) => (
              <section
                key={clsReport.cls.id}
                className="report-sub-section mb-12 print:mb-0"
              >
                <div className="mb-4">
                  <img
                    src="/assets/kop_sekolah.png"
                    alt="Kop Sekolah SMA Negeri 1 Tejakula"
                    className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
                  />
                </div>
                <div className="border-b-2 border-slate-900 pb-3 mb-4 space-y-2">
                  <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center">
                    REKAPITULASI ABSENSI KEHADIRAN MURID
                  </h2>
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
                        <td className="py-0.5 pr-6 font-normal">{subjectMetaDisplay}</td>
                        <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Semester</td>
                        <td className="py-0.5 pr-1.5 font-normal">:</td>
                        <td className="py-0.5 font-normal">{selectedSemester}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Kelas</td>
                        <td className="py-0.5 pr-1.5 font-normal">:</td>
                        <td className="py-0.5 pr-6 font-normal">{clsReport.cls.name}</td>
                        <td className="py-0.5 pr-2 whitespace-nowrap font-normal">Tahun Ajaran</td>
                        <td className="py-0.5 pr-1.5 font-normal">:</td>
                        <td className="py-0.5 font-normal">{selectedAcademicYear || settings.academicYear || '2026/2027'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {clsReport.rows.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] print:text-[7.5px] print:leading-tight border-collapse border border-slate-800">
                      <thead>
                        <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
                          <th
                            rowSpan={2}
                            className="border border-slate-800 px-1.5 py-1.5 print:px-0.5 print:py-1 text-center w-8 print:w-[18px] align-middle"
                          >
                            No
                          </th>
                          <th
                            rowSpan={2}
                            className="border border-slate-800 px-1.5 py-1.5 print:px-0.5 print:py-1 text-center w-16 print:w-[34px] align-middle"
                          >
                            NIS
                          </th>
                          <th
                            rowSpan={2}
                            className="border border-slate-800 px-1.5 py-1.5 print:px-0.5 print:py-1 text-center w-22 print:w-[48px] align-middle"
                          >
                            NISN
                          </th>
                          <th
                            rowSpan={2}
                            className="border border-slate-800 px-2.5 py-1.5 print:px-1 print:py-1 text-left whitespace-nowrap align-middle"
                          >
                            Nama Murid
                          </th>
                          <th
                            rowSpan={2}
                            className="border border-slate-800 px-1.5 py-1.5 print:px-0.5 print:py-1 text-center w-9 print:w-[18px] align-middle"
                          >
                            L/P
                          </th>
                          <th
                            colSpan={Math.max(1, clsReport.uniqueDates.length)}
                            className="border border-slate-800 px-1 py-1 print:px-0.5 print:py-0.5 text-center bg-slate-50 whitespace-normal leading-tight print:text-[6px]"
                          >
                            {clsReport.uniqueDates.length <= 1
                              ? 'Tgl'
                              : clsReport.uniqueDates.length <= 4
                              ? `Pertemuan (${clsReport.uniqueDates.length})`
                              : `Kehadiran Per Tanggal (${clsReport.uniqueDates.length} Pertemuan)`}
                          </th>
                          <th
                            colSpan={7}
                            className="border border-slate-800 px-1 py-1 print:px-0.5 print:py-0.5 text-center bg-slate-100 whitespace-nowrap print:text-[6px]"
                          >
                            Jumlah Keseluruhan
                          </th>
                        </tr>
                        <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
                          {clsReport.uniqueDates.length > 0 ? (
                            clsReport.uniqueDates.map((d) => (
                              <th
                                key={d}
                                title={`Tanggal: ${formatDateDmy(d)}`}
                                className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-1 text-center w-6 print:w-[14px] align-middle"
                              >
                                <div className="inline-block [writing-mode:vertical-rl] rotate-180 whitespace-nowrap leading-none font-mono text-[8.5px] print:text-[6px] font-semibold">
                                  {formatDateDmy(d)}
                                </div>
                              </th>
                            ))
                          ) : (
                            <th className="border border-slate-800 py-1 px-1 text-center text-[10px] font-normal text-slate-400">
                              -
                            </th>
                          )}
                          <th className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-0.5 text-center w-6 print:w-[14px] bg-emerald-50 text-emerald-800">
                            H
                          </th>
                          <th className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-0.5 text-center w-6 print:w-[14px] bg-blue-50 text-blue-800">
                            S
                          </th>
                          <th className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-0.5 text-center w-6 print:w-[14px] bg-amber-50 text-amber-800">
                            I
                          </th>
                          <th className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-0.5 text-center w-6 print:w-[14px] bg-rose-50 text-rose-800">
                            A
                          </th>
                          <th className="border border-slate-800 py-1 px-0.5 print:px-[1px] print:py-0.5 text-center w-6 print:w-[14px] bg-purple-50 text-purple-800">
                            T
                          </th>
                          <th className="border border-slate-800 py-1 px-1 print:px-[1px] print:py-0.5 text-center w-9 print:w-[20px]">
                            Total
                          </th>
                          <th className="border border-slate-800 py-1 px-1 print:px-[1px] print:py-0.5 text-center w-10 print:w-[24px]">
                            %
                          </th>
                        </tr>
                      </thead>
                      <tbody className="font-normal">
                        {clsReport.rows.map((st, idx) => (
                          <tr key={st.student.id} className="hover:bg-slate-50/50">
                            <td className="border border-slate-800 px-1.5 py-1 print:px-1 print:py-0.5 text-center font-normal">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-800 px-1.5 py-1 print:px-1 print:py-0.5 text-center font-mono font-normal text-[10px] print:text-[7.5px]">
                              {st.student.nis || '-'}
                            </td>
                            <td className="border border-slate-800 px-1.5 py-1 print:px-1 print:py-0.5 text-center font-mono font-normal text-[10px] print:text-[7.5px]">
                              {st.student.nisn || '-'}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1 print:px-1.5 print:py-0.5 font-normal text-slate-900 whitespace-nowrap">
                              {st.student.name}
                            </td>
                            <td className="border border-slate-800 px-1.5 py-1 print:px-1 print:py-0.5 text-center font-normal">
                              {st.student.gender}
                            </td>
                            {clsReport.uniqueDates.length > 0 ? (
                              clsReport.uniqueDates.map((d) => {
                                const stVal = st.byDate[d];
                                return (
                                  <td
                                    key={d}
                                    className={`border border-slate-800 px-0.5 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-xs print:text-[8px] whitespace-nowrap ${
                                      stVal ? getDateTextClass(stVal) : 'text-slate-300'
                                    }`}
                                  >
                                    {stVal || '-'}
                                  </td>
                                );
                              })
                            ) : (
                              <td className="border border-slate-800 px-1 py-1 text-center font-normal text-slate-400">
                                -
                              </td>
                            )}
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-emerald-700 bg-emerald-50/30">
                              {st.h}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-blue-700 bg-blue-50/30">
                              {st.s}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-amber-700 bg-amber-50/30">
                              {st.i}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-rose-700 bg-rose-50/30">
                              {st.a}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono font-normal text-purple-700 bg-purple-50/30">
                              {st.t}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-normal">
                              {st.total}
                            </td>
                            <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-normal">
                              {st.total > 0 ? `${st.percentage}%` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-100 font-normal text-[10.5px] print:text-[7.5px]">
                        <tr>
                          <td
                            colSpan={5}
                            className="border border-slate-800 px-2 py-1.5 print:px-1.5 print:py-1 text-right uppercase tracking-wider print:tracking-normal whitespace-nowrap text-slate-800"
                          >
                            Jumlah Semua ({clsReport.rows.length} Murid)
                          </td>
                          {clsReport.uniqueDates.length > 0 ? (
                            clsReport.uniqueDates.map((d) => {
                              const info = clsReport.totals.perDateTotals[d];
                              return (
                                <td
                                  key={d}
                                  className="border border-slate-800 px-0.5 py-1 print:px-[1px] print:py-0.5 text-center font-mono text-[9px] print:text-[7px] text-slate-700 tabular-nums"
                                >
                                  {info ? info.present : '-'}
                                </td>
                              );
                            })
                          ) : (
                            <td className="border border-slate-800 px-1 py-1 text-center">-</td>
                          )}
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono text-emerald-700">
                            {clsReport.totals.sumH}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono text-blue-700">
                            {clsReport.totals.sumS}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono text-amber-700">
                            {clsReport.totals.sumI}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono text-rose-700">
                            {clsReport.totals.sumA}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center font-mono text-purple-700">
                            {clsReport.totals.sumT}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center text-slate-900">
                            {clsReport.totals.sumTotal}
                          </td>
                          <td className="border border-slate-800 px-1 py-1 print:px-[2px] print:py-0.5 text-center text-slate-900">
                            {clsReport.totals.sumTotal > 0
                              ? `${Math.round((((clsReport.totals.sumH + clsReport.totals.sumT) * 1.0 + clsReport.totals.sumS * 0.9 + clsReport.totals.sumI * 0.8) / clsReport.totals.sumTotal) * 1000) / 10}%`
                              : '-'}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                    Belum ada data murid pada kelas {clsReport.cls.name}.
                  </div>
                )}

                <div className="mt-2 text-[10.5px] print:text-[8px] text-slate-600">
                  <strong>Keterangan:</strong> H = Hadir · S = Sakit · I = Izin · A = Alpa · T = Terlambat
                </div>

                <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="mt-6" />
              </section>
            ))
          ) : (
            <section className="report-sub-section mb-12 print:mb-0">
              <div className="mb-4">
                <img
                  src="/assets/kop_sekolah.png"
                  alt="Kop Sekolah SMA Negeri 1 Tejakula"
                  className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
                />
              </div>
              <div className="border-b-2 border-slate-900 pb-3 mb-4">
                <h2 className="text-base sm:text-lg font-black uppercase text-slate-900">
                  REKAPITULASI ABSENSI KEHADIRAN MURID
                </h2>
              </div>
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data kelas terdaftar.
              </div>
              <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="mt-6" />
            </section>
          )
        )}

        {/* ======================= BAGIAN 5: CATATAN TINDAK LANJUT & DOKUMENTASI (PDF Hal. 1–2) ======================= */}
        {(activeTab === 'all' || activeTab === 'tindak_lanjut') && (
          <CatatanTindakLanjutSection
            state={extras}
            onChange={updateExtras}
            mentoringJournals={filteredMentoring}
            attendance={attendance}
            classes={classes}
            settings={settings}
            reportDate={reportDate}
          />
        )}

        {/* ======================= BAGIAN 7: UMPAN BALIK HASIL KERJA MURID (PDF Hal. 3–4) ======================= */}
        {(activeTab === 'all' || activeTab === 'umpan_balik') && (
          <UmpanBalikLkmSection state={extras} onChange={updateExtras} />
        )}

        {/* ======================= BAGIAN 8: REFLEKSI DAN UMPAN BALIK MURID (PDF Hal. 5–10) ======================= */}
        {(activeTab === 'all' || activeTab === 'refleksi_murid') && (
          <RefleksiMuridTableSection
            state={extras}
            onChange={updateExtras}
            reflections={filteredReflections}
            classes={classes}
            subjectDisplay={subjectTitleDisplay}
          />
        )}

        {(activeTab === 'all' || activeTab === 'refleksi_guru') && (
          <RefleksiGuruSection state={extras} onChange={updateExtras} />
        )}

        {(activeTab === 'all' || activeTab === 'dokumentasi') && (
          <DokumentasiPembelajaranSection
            state={extras}
            onChange={updateExtras}
            settings={settings}
            reportDate={reportDate}
          />
        )}
      </div>
    </div>
  );
};
