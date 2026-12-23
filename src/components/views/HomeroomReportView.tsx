import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  BookOpen,
  List,
  CalendarCheck,
  Users,
  Camera,
  LayoutGrid,
  Sparkles,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
  Download,
  RotateCcw,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceRecord,
  ClassItem,
  MentoringJournal,
  Student,
} from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { useConfirm } from '../../context/ConfirmContext';
import { formatSchoolName } from '../../utils/formatPersonName';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import {
  SpreadsheetUploadSection,
  UploadedSheetData,
} from '../assessment-report/SpreadsheetUploadSection';
import {
  filesToVisualPages,
  isImageFile,
  isPdfFile,
  isSpreadsheetFile,
} from '../../utils/evidenceAttachments';

interface DevelopmentRow {
  id: string;
  nama: string;
  hariTanggal: string;
  masalahAkademis: string;
  masalahNonAkademis: string;
  sumberData: string;
  catatanWali: string;
  ket: string;
  tindakLanjut: string;
}

interface HomeroomPhotoItem {
  id: string;
  title: string;
  imageDataUrl: string;
}

interface HomeroomReportState {
  selectedClassId: string;
  selectedMonth: string; // YYYY-MM
  tocPages: Record<string, string>;
  attendanceAttachment: UploadedSheetData | null;
  developmentRows: DevelopmentRow[];
  inventarisPhotos: HomeroomPhotoItem[];
  strukturPhotos: HomeroomPhotoItem[];
  jumatSehatPhotos: HomeroomPhotoItem[];
}

const HOMEROOM_TOC = [
  { id: 'absen', label: 'Rekap Daftar Hadir Selama Pembelajaran', defaultPage: '1' },
  { id: 'perkembangan', label: 'Laporan Perkembangan Akademis dan Non Akademis Murid', defaultPage: '3' },
  { id: 'inventaris', label: 'Dokumentasi Kondisi Kelas Mencakup Inventaris yang Telah Didata', defaultPage: '4' },
  { id: 'struktur', label: 'Struktur Organisasi Kelas dan Pelaksanaan Program 7K', defaultPage: '11' },
  { id: 'jumat_sehat', label: 'Dokumentasi Kegiatan Jumat Sehat dan Kebersihan Kelas', defaultPage: '15' },
];

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!Number.isNaN(idx) && idx >= 0 && idx < 12) {
    return `${BULAN_INDO[idx]} ${y}`;
  }
  return ym;
}

function formatMonthOnly(ym: string): string {
  const [, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!Number.isNaN(idx) && idx >= 0 && idx < 12) return BULAN_INDO[idx];
  return ym;
}

function formatShortMeetingDate(iso: string): string {
  const clean = iso.split('T')[0];
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  const yy = parts[0].slice(-2);
  const mm = Number(parts[1]);
  const dd = Number(parts[2]);
  return `${dd}/${mm}/${yy}`;
}

function compressImage(file: File, maxWidth = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal memuat file'));
    reader.readAsDataURL(file);
  });
}

function createDefaultState(classes: ClassItem[]): HomeroomReportState {
  const tocPages: Record<string, string> = {};
  HOMEROOM_TOC.forEach((t) => {
    tocPages[t.id] = t.defaultPage;
  });
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    selectedClassId: classes[0]?.id || '',
    selectedMonth: ym,
    tocPages,
    attendanceAttachment: null,
    developmentRows: [
      {
        id: 'dev-1',
        nama: '',
        hariTanggal: '',
        masalahAkademis: '',
        masalahNonAkademis: '',
        sumberData: 'Rekap Daftar Hadir',
        catatanWali: '',
        ket: 'Masih dalam pengawasan',
        tindakLanjut: 'Mengkomunikasikan dengan wali kelas / orang tua',
      },
    ],
    inventarisPhotos: [],
    strukturPhotos: [],
    jumatSehatPhotos: [],
  };
}

function loadHomeroomState(classes: ClassItem[]): HomeroomReportState {
  const defaults = createDefaultState(classes);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOMEROOM_REPORT);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<HomeroomReportState>;
    return {
      ...defaults,
      ...parsed,
      tocPages: { ...defaults.tocPages, ...(parsed.tocPages || {}) },
    };
  } catch {
    return defaults;
  }
}

function saveHomeroomState(state: HomeroomReportState): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.HOMEROOM_REPORT, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

interface PhotoGridSectionProps {
  title: string;
  description: string;
  photos: HomeroomPhotoItem[];
  onChange: (next: HomeroomPhotoItem[]) => void;
  showSignature?: boolean;
  settings: AppSettings;
  reportDate: string;
  className?: string;
}

const HomeroomPhotoSection: React.FC<PhotoGridSectionProps> = ({
  title,
  description,
  photos,
  onChange,
  showSignature = false,
  settings,
  reportDate,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const { confirmAction } = useConfirm();
  const [busy, setBusy] = useState(false);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setBusy(true);
    try {
      const additions: HomeroomPhotoItem[] = [];
      for (const file of files) {
        const fallbackName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        if (isPdfFile(file)) {
          const { renderPdfFileToImages } = await import('../assessment-report/pdfToImages');
          const res = await renderPdfFileToImages(file, {
            maxPages: 12,
            scale: 1.35,
            quality: 0.78,
          });
          for (const pg of res.pages) {
            additions.push({
              id: `hrp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title:
                res.pages.length > 1 ? `${fallbackName} (Hal. ${pg.pageNumber})` : fallbackName,
              imageDataUrl: pg.dataUrl,
            });
          }
          continue;
        }
        if (isImageFile(file)) {
          const dataUrl = await compressImage(file);
          additions.push({
            id: `hrp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: fallbackName,
            imageDataUrl: dataUrl,
          });
        }
      }
      if (additions.length > 0) {
        onChange([...photos, ...additions]);
      }
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async (item: HomeroomPhotoItem) => {
    const ok = await confirmAction(`Hapus foto "${item.title}"?`);
    if (!ok) return;
    onChange(photos.filter((p) => p.id !== item.id));
  };

  return (
    <section className={`report-sub-section report-landscape-section ${className}`}>
      <div className="print:hidden mb-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 font-sans">
        <div>
          <p className="text-xs font-bold text-slate-900">{title}</p>
          <p className="text-[11px] text-slate-600">{description}</p>
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.pdf"
            multiple
            className="hidden"
            onChange={handleFiles}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5" />
            {busy ? 'Memproses...' : 'Upload Foto / PDF / Poster'}
          </button>
        </div>
      </div>

      <h2 className="text-[12pt] font-bold uppercase text-center text-slate-900 mb-4 leading-snug">
        {title}
      </h2>

      {photos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 print:gap-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="border-2 border-slate-900 p-1 bg-white break-inside-avoid flex flex-col"
            >
              <img
                src={photo.imageDataUrl}
                alt={photo.title}
                className="w-full h-auto max-h-[420px] print:max-h-[12.5cm] object-contain mx-auto bg-slate-50"
              />
              <div className="print:hidden mt-1.5 flex items-center gap-2 px-1">
                <input
                  type="text"
                  value={photo.title}
                  onChange={(e) =>
                    onChange(
                      photos.map((p) =>
                        p.id === photo.id ? { ...p, title: e.target.value } : p
                      )
                    )
                  }
                  placeholder="Keterangan foto"
                  className="flex-1 text-xs px-2 py-1 border border-slate-200 rounded"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(photo)}
                  className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                  title="Hapus foto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-500 text-[12pt]">
          Belum ada foto yang diunggah untuk bagian ini.
        </div>
      )}

      {showSignature && (
        <OfficialSignatureBlock
          settings={settings}
          dateStr={reportDate}
          forceLight
          rightRoleLabel="Wali Kelas,"
          showSubjectLine={false}
          className="pt-6"
        />
      )}
    </section>
  );
};

interface HomeroomReportViewProps {
  settings: AppSettings;
  classes: ClassItem[];
  students: Student[];
  attendance: AttendanceRecord[];
  mentoringJournals: MentoringJournal[];
}

type HomeroomTab =
  | 'all'
  | 'cover'
  | 'daftar_isi'
  | 'absen'
  | 'perkembangan'
  | 'inventaris'
  | 'struktur'
  | 'jumat_sehat';

export const HomeroomReportView: React.FC<HomeroomReportViewProps> = ({
  settings,
  classes,
  students,
  attendance,
  mentoringJournals,
}) => {
  const [activeTab, setActiveTab] = useState<HomeroomTab>('all');
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  const [semester, setSemester] = useState<string>(settings.semester || 'Ganjil');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<HomeroomReportState>(() => loadHomeroomState(classes));
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!state.selectedClassId && classes.length > 0) {
      setState((prev) => ({ ...prev, selectedClassId: classes[0].id }));
    }
  }, [classes, state.selectedClassId]);

  const updateState = (partial: Partial<HomeroomReportState>) => {
    setStorageWarning(null);
    setState((prev) => {
      const next = { ...prev, ...partial };
      if (!saveHomeroomState(next)) {
        setStorageWarning(
          'Penyimpanan lokal browser penuh. Kurangi ukuran/jumlah foto atau PDF yang diunggah.'
        );
      }
      return next;
    });
  };

  const selectedClass = classes.find((c) => c.id === state.selectedClassId);
  const classNameDisplay = selectedClass?.name || 'XI 7';
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');

  const classStudents = useMemo(
    () =>
      students
        .filter((s) => s.classId === state.selectedClassId)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [students, state.selectedClassId]
  );

  const monthAttendance = useMemo(
    () =>
      attendance.filter((a) => {
        const isoDate = (a.date || '').split('T')[0];
        return a.classId === state.selectedClassId && isoDate.startsWith(state.selectedMonth);
      }),
    [attendance, state.selectedClassId, state.selectedMonth]
  );

  const meetingDates = useMemo(() => {
    const uniq = new Set<string>();
    monthAttendance.forEach((a) => uniq.add((a.date || '').split('T')[0]));
    return Array.from(uniq).sort();
  }, [monthAttendance]);

  const attendanceMatrix = useMemo(() => {
    const map = new Map<string, string>();
    monthAttendance.forEach((r) => {
      map.set(`${r.studentId}|${(r.date || '').split('T')[0]}`, r.status);
    });
    return map;
  }, [monthAttendance]);

  const totals = useMemo(() => {
    let H = 0,
      S = 0,
      I = 0,
      D = 0,
      A = 0,
      B = 0;
    classStudents.forEach((st) => {
      meetingDates.forEach((d) => {
        const status = attendanceMatrix.get(`${st.id}|${d}`);
        if (status === 'H') H++;
        else if (status === 'S') S++;
        else if (status === 'I') I++;
        else if (status === 'A') A++;
        else if (status === 'T') D++;
      });
    });
    return { H, S, I, D, A, B };
  }, [classStudents, meetingDates, attendanceMatrix]);

  const handleImportFromAttendance = () => {
    const additions: DevelopmentRow[] = [];
    classStudents.forEach((st) => {
      const aCount = meetingDates.filter(
        (d) => attendanceMatrix.get(`${st.id}|${d}`) === 'A'
      ).length;
      if (aCount > 0) {
        const mentor = mentoringJournals.find(
          (m) => m.studentId === st.id && m.classId === state.selectedClassId
        );
        additions.push({
          id: `dev-imp-${st.id}-${Date.now()}`,
          nama: st.name,
          hariTanggal: mentor?.date || reportDate,
          masalahAkademis: `Tanpa Keterangan ${aCount} kali`,
          masalahNonAkademis: '',
          sumberData: 'Rekap Daftar Hadir',
          catatanWali: mentor?.mentoringSteps || mentor?.problemDescription || '',
          ket: mentor?.status || 'Masih dalam pengawasan',
          tindakLanjut: mentor?.followUp || 'Mengkomunikasikan dengan wali kelas / orang tua',
        });
      }
    });
    if (additions.length === 0) return;
    updateState({ developmentRows: additions });
  };

  const show = (tab: Exclude<HomeroomTab, 'all'>) => activeTab === 'all' || activeTab === tab;

  const tabs: { id: HomeroomTab; label: string; icon: React.ElementType; orient?: string }[] = [
    { id: 'all', label: 'Laporan Lengkap', icon: BookOpen },
    { id: 'cover', label: 'Cover', icon: BookOpen },
    { id: 'daftar_isi', label: 'Daftar Isi', icon: List, orient: 'Potrait' },
    { id: 'absen', label: 'Rekap Absen', icon: CalendarCheck, orient: 'Potrait' },
    { id: 'perkembangan', label: 'Perkembangan Murid', icon: Users, orient: 'Lanskap' },
    { id: 'inventaris', label: 'Kondisi & Inventaris', icon: Camera, orient: 'Lanskap' },
    { id: 'struktur', label: 'Struktur & 7K', icon: LayoutGrid, orient: 'Lanskap' },
    { id: 'jumat_sehat', label: 'Jumat Sehat', icon: Sparkles, orient: 'Lanskap' },
  ];

  const handleAutoFillToc = () => {
    const absenPages = state.attendanceAttachment
      ? Math.max(
          1,
          state.attendanceAttachment.fileType === 'pdf'
            ? state.attendanceAttachment.pdfPages?.length || 1
            : Math.ceil((state.attendanceAttachment.rows?.length || 1) / 36)
        )
      : Math.max(1, Math.ceil(Math.max(classStudents.length, 1) / 36));
    const perkembanganPages = Math.max(1, Math.ceil(Math.max(state.developmentRows.length, 1) / 10));
    const inventarisPages = Math.max(1, Math.ceil(Math.max(state.inventarisPhotos.length, 1) / 2));
    const strukturPages = Math.max(1, Math.ceil(Math.max(state.strukturPhotos.length, 1) / 2));
    let cursor = 1;
    const next: Record<string, string> = {};
    next.absen = String(cursor);
    cursor += absenPages;
    next.perkembangan = String(cursor);
    cursor += perkembanganPages;
    next.inventaris = String(cursor);
    cursor += inventarisPages;
    next.struktur = String(cursor);
    cursor += strukturPages;
    next.jumat_sehat = String(cursor);
    updateState({ tocPages: next });
  };

  return (
    <div className="space-y-6 pb-12">
      <style>{`
        @media print {
          @page landscape_page {
            size: A4 landscape;
            margin: 2.5cm 2.5cm 3cm 2.5cm;
          }
          @page portrait_page {
            size: A4 portrait;
            margin: 2.5cm 2.5cm 3cm 2.5cm;
          }
          .report-portrait-section {
            page: portrait_page;
            page-break-before: always;
            break-before: page;
          }
          .report-landscape-section {
            page: landscape_page;
            page-break-before: always;
            break-before: page;
          }
          .report-first-section {
            page-break-before: auto !important;
            break-before: auto !important;
          }
        }
      `}</style>

      {/* Controls */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <Users className="w-3.5 h-3.5" />
                Portofolio Wali Kelas (Lanskap)
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan Wali Kelas {classNameDisplay}
              </h1>
              <p className="text-xs text-amber-100 max-w-2xl mt-1 leading-relaxed">
                Sesuai dokumen contoh: Cover, Daftar Isi, Rekap Daftar Hadir Pembelajaran, Perkembangan Akademis &amp; Non Akademis, Dokumentasi Inventaris, Struktur Organisasi &amp; 7K, serta Jumat Sehat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-orange-800 font-bold text-xs shadow-md hover:bg-orange-50 transition-all cursor-pointer shrink-0 self-start md:self-auto"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Kelas Wali:
              </label>
              <select
                value={state.selectedClassId}
                onChange={(e) => updateState({ selectedClassId: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                {classes.length === 0 && <option value="">Belum ada kelas</option>}
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Bulan Laporan:
              </label>
              <input
                type="month"
                value={state.selectedMonth}
                onChange={(e) => updateState({ selectedMonth: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Semester:
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tahun Ajaran:
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal TTD:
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
                      ? 'bg-orange-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                  {tab.orient && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wide ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tab.orient}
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

      {/* Printable Document (Times New Roman 12pt; Portrait untuk Daftar Isi & Rekap Absen, Lanskap untuk lainnya) */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {show('cover') && (
          <ReportCoverPage
            coverKey="wali_kelas"
            title={`LAPORAN WALI KELAS ${classNameDisplay}`}
            subtitle={`Bulan ${formatMonthLabel(state.selectedMonth)}`}
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            extraMeta={[{ label: 'Kelas', value: classNameDisplay }]}
            className="report-first-section"
          />
        )}

        {show('daftar_isi') && (
          <section
            className={`report-sub-section report-portrait-section report-toc-section py-8 px-6 sm:px-10 ${
              activeTab === 'daftar_isi' ? 'report-first-section' : ''
            }`}
          >
            <div className="print:hidden flex justify-end max-w-2xl mx-auto mb-4 font-sans">
              <button
                type="button"
                onClick={handleAutoFillToc}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Urutkan Otomatis
              </button>
            </div>
            <h2 className="text-[12pt] font-bold uppercase text-center text-slate-900 mb-8 tracking-wide">
              DAFTAR ISI
            </h2>
            <div className="max-w-2xl mx-auto text-[12pt] text-slate-900">
              <div className="text-right font-semibold mb-3">Halaman</div>
              <div className="space-y-3">
                {HOMEROOM_TOC.map((sec) => {
                  const displayLabel =
                    sec.id === 'inventaris'
                      ? `Dokumentasi Kondisi Kelas ${classNameDisplay} Mencakup Inventaris yang Telah Didata`
                      : sec.label;
                  return (
                    <div key={sec.id} className="flex items-baseline gap-2">
                      <span className="shrink-0">{displayLabel}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 translate-y-[-3px]" />
                      <span className="shrink-0 w-10 text-right hidden print:inline">
                        {state.tocPages[sec.id] || sec.defaultPage}
                      </span>
                      <input
                        type="text"
                        value={state.tocPages[sec.id] ?? sec.defaultPage}
                        onChange={(e) =>
                          updateState({
                            tocPages: { ...state.tocPages, [sec.id]: e.target.value },
                          })
                        }
                        className="print:hidden w-12 text-right px-1.5 py-0.5 border border-slate-300 rounded text-[11pt]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {show('absen') &&
          (state.attendanceAttachment ? (
            <SpreadsheetUploadSection
              sectionKey="lampiran_umum"
              title={`REKAP DAFTAR HADIR PEMBELAJARAN (${classNameDisplay})`}
              description="File upload aktif untuk menggantikan rekap otomatis."
              settings={{ ...settings, academicYear }}
              semester={semester}
              reportDate={reportDate}
              data={state.attendanceAttachment}
              allowPdf
              hideTemplateDownload
              orientation="portrait"
              onChange={(next) => updateState({ attendanceAttachment: next })}
              className={activeTab === 'absen' ? 'report-first-section' : ''}
            />
          ) : (
            <section
              className={`report-sub-section report-portrait-section ${
                activeTab === 'absen' ? 'report-first-section' : ''
              }`}
            >
              <div className="print:hidden mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
                <span className="text-xs text-slate-700">
                  Otomatis diambil dari menu <strong>Absensi</strong> kelas{' '}
                  <strong>{classNameDisplay}</strong> bulan{' '}
                  <strong>{formatMonthLabel(state.selectedMonth)}</strong> ({meetingDates.length}{' '}
                  pertemuan).
                </span>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload PDF / Foto / Excel
                  <input
                    type="file"
                    accept=".pdf,image/*,.xlsx,.xls,.csv"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length === 0) return;
                      const visualFiles = files.filter((f) => isPdfFile(f) || isImageFile(f));
                      if (visualFiles.length > 0) {
                        const res = await filesToVisualPages(visualFiles, {
                          maxPagesPerPdf: 12,
                          scale: 1.35,
                          quality: 0.78,
                        });
                        if (res.pages.length > 0) {
                          updateState({
                            attendanceAttachment: {
                              fileType: 'pdf',
                              fileName: res.fileNames.join(', '),
                              sheetName: 'PDF/Foto',
                              uploadedAt: new Date().toISOString(),
                              rows: [],
                              merges: [],
                              colCount: 0,
                              pdfPages: res.pages,
                              totalPdfPages: res.totalPages,
                            },
                          });
                        }
                      } else {
                        const sheetFile = files.find((f) => isSpreadsheetFile(f));
                        if (sheetFile) {
                          const XLSX = await import('xlsx');
                          const buf = await sheetFile.arrayBuffer();
                          const wb = XLSX.read(buf, { type: 'array' });
                          const sheetName = wb.SheetNames[0];
                          if (sheetName) {
                            const ws = wb.Sheets[sheetName];
                            const rawRows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, {
                              header: 1,
                              defval: '',
                              raw: false,
                            });
                            const rows = rawRows.slice(0, 200).map((r) =>
                              Array.from({ length: Math.min(r.length, 50) }, (_, ci) => String(r[ci] ?? ''))
                            );
                            const colCount = rows.reduce((mx, r) => Math.max(mx, r.length), 0);
                            updateState({
                              attendanceAttachment: {
                                fileType: 'excel',
                                fileName: sheetFile.name,
                                sheetName,
                                allSheetNames: wb.SheetNames,
                                uploadedAt: new Date().toISOString(),
                                rows,
                                merges: [],
                                colCount,
                              },
                            });
                          }
                        }
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="mb-3 space-y-2">
                <img
                  src="/assets/kop_sekolah.png"
                  alt={`Kop Sekolah ${schoolDisplay}`}
                  className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
                />
                <h2 className="text-[12pt] font-bold uppercase underline underline-offset-4 text-center text-slate-900">
                  REKAP DAFTAR HADIR PEMBELAJARAN
                </h2>
              </div>

              <table className="report-identity mb-2 text-[12pt] font-normal text-slate-900 border-none">
                <tbody>
                  <tr>
                    <td className="pr-4 border-none">Kelas</td>
                    <td className="pr-2 border-none">:</td>
                    <td className="border-none">{classNameDisplay}</td>
                  </tr>
                  <tr>
                    <td className="pr-4 border-none">Bulan</td>
                    <td className="pr-2 border-none">:</td>
                    <td className="border-none">{formatMonthOnly(state.selectedMonth)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse border border-slate-900 text-[10pt] print:text-[8.5pt] text-slate-900">
                  <thead>
                    <tr className="bg-slate-100">
                      <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center w-8">
                        No
                      </th>
                      <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center w-16">
                        NIS
                      </th>
                      <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center">
                        NAMA
                      </th>
                      <th
                        colSpan={Math.max(1, meetingDates.length)}
                        className="border border-slate-900 px-1 py-1 text-center"
                      >
                        TANGGAL PERTEMUAN
                      </th>
                      <th colSpan={6} className="border border-slate-900 px-1 py-1 text-center">
                        KETERANGAN
                      </th>
                    </tr>
                    <tr className="bg-slate-50">
                      {meetingDates.length > 0 ? (
                        meetingDates.map((d) => (
                          <th
                            key={d}
                            className="border border-slate-900 px-0.5 py-1 text-center w-6 align-bottom"
                          >
                            <div
                              className="mx-auto text-[7.5pt] leading-none whitespace-nowrap"
                              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                            >
                              {formatShortMeetingDate(d)}
                            </div>
                          </th>
                        ))
                      ) : (
                        <th className="border border-slate-900 px-1 py-1 text-center w-8">-</th>
                      )}
                      {['H', 'S', 'I', 'D', 'A', 'B'].map((lbl) => (
                        <th
                          key={lbl}
                          className="border border-slate-900 px-1 py-1 text-center w-7"
                        >
                          {lbl}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.length > 0 ? (
                      classStudents.map((st, idx) => {
                        let sH = 0,
                          sS = 0,
                          sI = 0,
                          sD = 0,
                          sA = 0,
                          sB = 0;
                        meetingDates.forEach((d) => {
                          const status = attendanceMatrix.get(`${st.id}|${d}`);
                          if (status === 'H') sH++;
                          else if (status === 'S') sS++;
                          else if (status === 'I') sI++;
                          else if (status === 'A') sA++;
                          else if (status === 'T') sD++;
                        });
                        return (
                          <tr key={st.id}>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">
                              {st.nis || '-'}
                            </td>
                            <td className="border border-slate-900 px-2 py-0.5 whitespace-nowrap">
                              {st.name}
                            </td>
                            {meetingDates.length > 0 ? (
                              meetingDates.map((d) => (
                                <td
                                  key={d}
                                  className="border border-slate-900 px-0.5 py-0.5 text-center"
                                >
                                  {attendanceMatrix.get(`${st.id}|${d}`) || ''}
                                </td>
                              ))
                            ) : (
                              <td className="border border-slate-900 px-1 py-0.5 text-center" />
                            )}
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sH}</td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sS}</td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sI}</td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sD}</td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sA}</td>
                            <td className="border border-slate-900 px-1 py-0.5 text-center">{sB}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={10 + Math.max(0, meetingDates.length - 1)}
                          className="border border-slate-900 px-3 py-6 text-center text-slate-500"
                        >
                          Belum ada data murid pada kelas {classNameDisplay}.
                        </td>
                      </tr>
                    )}
                    <tr className="font-bold bg-slate-100">
                      <td
                        colSpan={4 + Math.max(0, meetingDates.length - 1)}
                        className="border border-slate-900 px-2 py-1 text-center"
                      >
                        JUMLAH
                      </td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.H}</td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.S}</td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.I}</td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.D}</td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.A}</td>
                      <td className="border border-slate-900 px-1 py-1 text-center">{totals.B}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <OfficialSignatureBlock
                settings={{ ...settings, academicYear }}
                dateStr={reportDate}
                forceLight
                rightRoleLabel="Wali Kelas,"
                showSubjectLine={false}
                className="pt-6"
              />
            </section>
          ))}

        {show('perkembangan') && (
          <section
            className={`report-sub-section report-landscape-section ${
              activeTab === 'perkembangan' ? 'report-first-section' : ''
            }`}
          >
            <div className="print:hidden mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
              <span className="text-xs font-bold text-slate-800">
                Perkembangan Akademis &amp; Non Akademis Peserta Didik
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleImportFromAttendance}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tarik Murid Alpha (A)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState({
                      developmentRows: [
                        ...state.developmentRows,
                        {
                          id: `dev-${Date.now()}`,
                          nama: '',
                          hariTanggal: reportDate,
                          masalahAkademis: '',
                          masalahNonAkademis: '',
                          sumberData: 'Rekap Daftar Hadir',
                          catatanWali: '',
                          ket: 'Masih dalam pengawasan',
                          tindakLanjut: '',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Baris
                </button>
              </div>
            </div>

            <div className="mb-3 space-y-2">
              <img
                src="/assets/kop_sekolah.png"
                alt={`Kop Sekolah ${schoolDisplay}`}
                className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
              />
              <div className="report-stacked-heading text-center space-y-0.5 text-[12pt] text-slate-900">
                <h2 className="font-bold uppercase">LAPORAN WALI KELAS</h2>
                <h3 className="font-bold uppercase">{classNameDisplay}</h3>
                <h3 className="font-bold uppercase">
                  PERKEMBANGAN AKADEMIS DAN NON AKADEMIS PESERTA DIDIK
                </h3>
                <p className="font-semibold">
                  Peserta didik yang perlu mendapat Bimbingan/Pendampingan secara khusus :
                </p>
              </div>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full border-collapse border border-slate-900 text-[10pt] print:text-[9pt] text-slate-900">
                <thead>
                  <tr className="bg-slate-100">
                    <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center w-8">
                      NO
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-36">
                      NAMA
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-28">
                      HARI / TANGGAL
                    </th>
                    <th colSpan={2} className="border border-slate-900 px-2 py-1 text-center">
                      MASALAH
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-24">
                      SUMBER DATA
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center">
                      CATATAN PENDAMPINGAN WALI
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-28">
                      KET.
                    </th>
                    <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-32">
                      TINDAK LANJUT
                    </th>
                  </tr>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-900 px-2 py-1 text-center w-28">AKADEMIS</th>
                    <th className="border border-slate-900 px-2 py-1 text-center w-28">
                      NON AKADEMIS
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {state.developmentRows.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="border border-slate-900 px-1.5 py-1.5 text-center align-top">
                        {idx + 1}
                        <button
                          type="button"
                          onClick={() =>
                            updateState({
                              developmentRows: state.developmentRows.filter(
                                (r) => r.id !== row.id
                              ),
                            })
                          }
                          className="print:hidden block mx-auto mt-1 text-rose-600 hover:bg-rose-50 rounded p-0.5 cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </td>
                      {(
                        [
                          'nama',
                          'hariTanggal',
                          'masalahAkademis',
                          'masalahNonAkademis',
                          'sumberData',
                          'catatanWali',
                          'ket',
                          'tindakLanjut',
                        ] as (keyof DevelopmentRow)[]
                      ).map((field) => (
                        <td
                          key={field}
                          className="border border-slate-900 px-1.5 py-1 align-top whitespace-pre-line"
                        >
                          <span className="hidden print:inline">{row[field]}</span>
                          <textarea
                            rows={2}
                            value={row[field]}
                            onChange={(e) =>
                              updateState({
                                developmentRows: state.developmentRows.map((r) =>
                                  r.id === row.id ? { ...r, [field]: e.target.value } : r
                                ),
                              })
                            }
                            className="print:hidden w-full border border-slate-200 rounded px-1 py-0.5 text-[10pt]"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <OfficialSignatureBlock
              settings={{ ...settings, academicYear }}
              dateStr={reportDate}
              forceLight
              rightRoleLabel="Wali Kelas,"
              showSubjectLine={false}
              className="pt-6"
            />
          </section>
        )}

        {show('inventaris') && (
          <HomeroomPhotoSection
            title={`DOKUMENTASI KONDISI KELAS ${classNameDisplay} MENCAKUP INVENTARIS YANG TELAH DIDATA`}
            description="Unggah foto Kartu Inventaris Ruang (KIR) serta dokumentasi sarana/kondisi kelas."
            photos={state.inventarisPhotos}
            onChange={(next) => updateState({ inventarisPhotos: next })}
            settings={{ ...settings, academicYear }}
            reportDate={reportDate}
            className={activeTab === 'inventaris' ? 'report-first-section' : ''}
          />
        )}

        {show('struktur') && (
          <HomeroomPhotoSection
            title="STRUKTUR ORGANISASI KELAS DAN PELAKSANAAN PROGRAM 7K"
            description="Unggah poster Struktur Organisasi, Kesepakatan Kelas, Denah Tempat Duduk, Jadwal Piket, Anggota 7K, dan Jadwal Pelajaran."
            photos={state.strukturPhotos}
            onChange={(next) => updateState({ strukturPhotos: next })}
            settings={{ ...settings, academicYear }}
            reportDate={reportDate}
            className={activeTab === 'struktur' ? 'report-first-section' : ''}
          />
        )}

        {show('jumat_sehat') && (
          <HomeroomPhotoSection
            title="DOKUMENTASI KEGIATAN PENDAMPINGAN JUMAT SEHAT"
            description="Unggah foto kegiatan Jumat Sehat dan kebersihan kelas (2 foto per baris)."
            photos={state.jumatSehatPhotos}
            onChange={(next) => updateState({ jumatSehatPhotos: next })}
            showSignature
            settings={{ ...settings, academicYear }}
            reportDate={reportDate}
            className={activeTab === 'jumat_sehat' ? 'report-first-section' : ''}
          />
        )}
      </div>
    </div>
  );
};
