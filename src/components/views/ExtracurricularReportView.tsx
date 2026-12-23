import React, { useRef, useState } from 'react';
import {
  Printer,
  BookOpen,
  List,
  FileText,
  CalendarCheck,
  Camera,
  CheckSquare,
  Plus,
  Trash2,
  Upload,
  RotateCcw,
  AlertCircle,
  Image as ImageIcon,
  ClipboardList,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { useConfirm } from '../../context/ConfirmContext';
import {
  formatNipLine,
  formatPersonName,
  formatSchoolName,
} from '../../utils/formatPersonName';
import { FormattedManualText } from '../ui/FormattedManualText';
import { formatIndoDate } from '../../utils/dateFormat';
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
import {
  EkskulProgramReport,
  ExtracurricularProgramState,
  PROGRAM_TABS,
  ProgramTab,
  createDefaultProgramState,
  loadProgramState,
  saveProgramState,
} from '../extracurricular/EkskulProgramReport';

interface EkskulMemberRow {
  id: string;
  nama: string;
  kelas: string;
  statuses: Record<string, string>;
}

interface EkskulPhotoItem {
  id: string;
  title: string;
  imageDataUrl: string;
}

interface PembinaSigner {
  name: string;
  nip: string;
  signatureUrl: string;
}

interface ExtracurricularState {
  namaEkskul: string;
  watermarkDataUrl: string | null;
  tocPages: Record<string, string>;
  materi: string;
  tujuan: string;
  target: string;
  harapan: string;
  uraian: string;
  sarpras: string;
  attendanceDates: string[];
  members: EkskulMemberRow[];
  attendanceAttachment: UploadedSheetData | null;
  photos: EkskulPhotoItem[];
  penutup: string;
  pembina: [PembinaSigner, PembinaSigner, PembinaSigner];
}

const EKSKUL_TOC = [
  { id: 'materi', label: 'A. Materi kegiatan yang disampaikan atau dilakukan', defaultPage: '1' },
  { id: 'tujuan', label: 'B. Tujuan kegiatan yang ingin dicapai', defaultPage: '1' },
  { id: 'target', label: 'C. Target peserta atau capaian kegiatan', defaultPage: '1' },
  { id: 'harapan', label: 'D. Harapan dari Pelaksanaan Kegiatan', defaultPage: '2' },
  { id: 'uraian', label: 'E. Uraian Pelaksanaan Kegiatan Berdasarkan Kondisi Nyata di Lapangan', defaultPage: '2' },
  { id: 'sarpras', label: 'F. Kondisi Sarana dan Prasarana Penunjang Ekstrakurikuler Beserta Pemanfaatannya', defaultPage: '2' },
  { id: 'absen', label: 'G. Daftar Hadir Peserta dan Pendamping', defaultPage: '3' },
  { id: 'dokumentasi', label: 'H. Dokumentasi Kegiatan', defaultPage: '4' },
  { id: 'penutup', label: 'I. Penutup', defaultPage: '8' },
];

const STATUS_CYCLE = ['H', 'I', 'S', 'A', '-'];

function createDefaultState(settings: AppSettings): ExtracurricularState {
  const tocPages: Record<string, string> = {};
  EKSKUL_TOC.forEach((t) => {
    tocPages[t.id] = t.defaultPage;
  });
  return {
    namaEkskul: 'Paskibra',
    watermarkDataUrl: null,
    tocPages,
    materi:
      'Materi kegiatan meliputi:\n1. Latihan baris-berbaris\n2. Sikap dan gerakan dasar baris-berbaris.\n3. Tata cara penghormatan.\n4. Gerakan di tempat dan gerakan berjalan.\n5. Latihan langkah tegap.\n6. Latihan kekompakan dan ketepatan gerakan.',
    tujuan:
      '1. Membentuk murid yang disiplin, tangguh, dan bertanggung jawab\n2. Melatih kekompakan dan kerja sama tim\n3. Menyiapkan petugas upacara yang kompeten\n4. Menanamkan jiwa nasionalisme dan cinta tanah air\n5. Menyiapkan Paskibraka Kabupaten Buleleng untuk mencetak generasi muda yang memiliki jiwa kepemimpinan dengan landasan ideologi Pancasila yang kuat',
    target:
      'Peserta kegiatan berjumlah ... murid dari kelas X, XI dan XII yang telah mendaftar sebagai anggota ekstrakurikuler sesuai dengan persyaratan yang ada. Capaian kegiatan antara lain:\n1. Murid mampu melaksanakan baris-berbaris secara benar\n2. Peserta mampu menguasai Peraturan Baris Berbaris (PBB) sesuai standar dengan tingkat presisi yang tinggi.\n3. Peserta memiliki kebugaran jasmani dan mentalitas yang kuat dalam menghadapi disiplin tinggi.\n4. Pemahaman mendalam peserta mengenai Pancasila, UUD 1945, dan sejarah perjuangan bangsa.\n5. Menjamin keberlangsungan ekstrakurikuler di sekolah melalui pengaderan anggota yang berkualitas.',
    harapan:
      '1. Lahir sosok pelajar yang mahir baris-berbaris, memiliki kedisiplinan tinggi, etika baik, dan mental pejuang.\n2. Membentuk keterampilan bekerja sama (teamwork) yang solid demi mencapai tujuan bersama.\n3. Meningkatkan daya tahan fisik, ketahanan mental, serta kesehatan siswa.\n4. Memberikan nilai tambah bagi portofolio/sertifikat prestasi siswa.\n5. Melahirkan generasi muda berkarakter dan nasionalis.',
    uraian:
      'Kegiatan ekstrakurikuler dilaksanakan secara rutin setiap minggu, pada hari Jumat pukul 08.30 – 09.30 WITA di Lapangan/Aula sekolah. Pada awal kegiatan, pembina melakukan pengecekan kehadiran dan kesiapan peserta, dilanjutkan pemanasan, pembentukan sikap disiplin, dan materi inti sesuai kemampuan peserta didik.',
    sarpras:
      '1. Lapangan utama: digunakan untuk latihan baris-berbaris dan latihan upacara\n2. Tiang bendera dan alat upacara: digunakan dalam latihan upacara',
    attendanceDates: ['28-Aug', '04-Sep', '18-Sep'],
    members: [
      { id: 'em-1', nama: 'Contoh Peserta 1', kelas: 'X.1', statuses: { '28-Aug': 'H', '04-Sep': 'H', '18-Sep': 'H' } },
      { id: 'em-2', nama: 'Contoh Peserta 2', kelas: 'XI.1', statuses: { '28-Aug': 'H', '04-Sep': 'H', '18-Sep': '-' } },
    ],
    attendanceAttachment: null,
    photos: [],
    penutup:
      'Demikian laporan pertanggungjawaban kegiatan ekstrakurikuler ini disusun. Kami berharap laporan ini dapat memberikan gambaran yang jelas mengenai seluruh rangkaian kegiatan yang telah terlaksana. Semoga semangat, disiplin, kepemimpinan, dan nasionalisme yang telah tertanam dapat terus membimbing para anggota, serta menjadi nilai tambah bagi perkembangan sekolah di masa mendatang.',
    pembina: [
      {
        name: 'Nyoman Ayu Aristia Dewi, S.Pd.',
        nip: '19940412 202012 2 009',
        signatureUrl: '/assets/ttd_pembina_1.png',
      },
      {
        name: 'Ni Putu Budi Utami, S.Pd.',
        nip: '20001115 202421 2 008',
        signatureUrl: '/assets/ttd_pembina_2.png',
      },
      {
        name: formatPersonName(settings.teacherName, 'I Ketut Agus Nova Anggarawan, S.Pd.'),
        nip: settings.teacherNip || '19881115 202221 1 012',
        signatureUrl: '/assets/ttd_guru.png',
      },
    ],
  };
}

function loadEkskulState(settings: AppSettings): ExtracurricularState {
  const defaults = createDefaultState(settings);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXTRACURRICULAR_REPORT);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ExtracurricularState>;
    const mergedPembina: [PembinaSigner, PembinaSigner, PembinaSigner] =
      Array.isArray(parsed.pembina) && parsed.pembina.length === 3
        ? ([
            {
              name:
                parsed.pembina[0]?.name && parsed.pembina[0].name !== 'Pembina 1'
                  ? parsed.pembina[0].name
                  : defaults.pembina[0].name,
              nip:
                parsed.pembina[0]?.name && parsed.pembina[0].name !== 'Pembina 1'
                  ? parsed.pembina[0].nip || defaults.pembina[0].nip
                  : defaults.pembina[0].nip,
              signatureUrl: parsed.pembina[0]?.signatureUrl || defaults.pembina[0].signatureUrl,
            },
            {
              name:
                parsed.pembina[1]?.name && parsed.pembina[1].name !== 'Pembina 2'
                  ? parsed.pembina[1].name
                  : defaults.pembina[1].name,
              nip:
                parsed.pembina[1]?.name && parsed.pembina[1].name !== 'Pembina 2'
                  ? parsed.pembina[1].nip || defaults.pembina[1].nip
                  : defaults.pembina[1].nip,
              signatureUrl: parsed.pembina[1]?.signatureUrl || defaults.pembina[1].signatureUrl,
            },
            {
              name: parsed.pembina[2]?.name || defaults.pembina[2].name,
              nip: parsed.pembina[2]?.nip || defaults.pembina[2].nip,
              signatureUrl: parsed.pembina[2]?.signatureUrl || defaults.pembina[2].signatureUrl,
            },
          ] as [PembinaSigner, PembinaSigner, PembinaSigner])
        : defaults.pembina;
    return {
      ...defaults,
      ...parsed,
      tocPages: { ...defaults.tocPages, ...(parsed.tocPages || {}) },
      pembina: mergedPembina,
    };
  } catch {
    return defaults;
  }
}

function saveEkskulState(state: ExtracurricularState): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.EXTRACURRICULAR_REPORT, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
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
      img.onerror = () => reject(new Error('Gagal memproses gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

interface ExtracurricularReportViewProps {
  settings: AppSettings;
}

type EkskulMode = 'program' | 'pelaksanaan';
type EkskulTab = 'all' | 'cover' | 'daftar_isi' | 'isi' | 'absen' | 'dokumentasi' | 'penutup';

export const ExtracurricularReportView: React.FC<ExtracurricularReportViewProps> = ({
  settings,
}) => {
  const { confirmAction } = useConfirm();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const watermarkInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<EkskulMode>('program');
  const [activeTab, setActiveTab] = useState<EkskulTab>('all');
  const [programTab, setProgramTab] = useState<ProgramTab>('all');
  const [semester, setSemester] = useState<string>(settings.semester || 'Ganjil');
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<ExtracurricularState>(() => loadEkskulState(settings));
  const [programState, setProgramState] = useState<ExtracurricularProgramState>(() =>
    loadProgramState(settings, settings.academicYear || '2026/2027')
  );
  const [newDateLabel, setNewDateLabel] = useState('');
  const [warning, setWarning] = useState<string | null>(null);

  const updateState = (partial: Partial<ExtracurricularState>) => {
    setWarning(null);
    setState((prev) => {
      const next = { ...prev, ...partial };
      if (!saveEkskulState(next)) {
        setWarning('Penyimpanan lokal browser penuh. Kurangi ukuran/jumlah foto atau gambar.');
      }
      return next;
    });
  };

  const updateProgramState = (partial: Partial<ExtracurricularProgramState>) => {
    setWarning(null);
    setProgramState((prev) => {
      const next = { ...prev, ...partial };
      if (!saveProgramState(next)) {
        setWarning('Penyimpanan lokal browser penuh. Kurangi ukuran/jumlah gambar.');
      }
      return next;
    });
  };

  const handleReset = async () => {
    if (mode === 'program') {
      const ok = await confirmAction('Kembalikan isi Program Kegiatan Ekstrakurikuler ke contoh awal?');
      if (!ok) return;
      const next = createDefaultProgramState(settings, academicYear);
      setProgramState(next);
      saveProgramState(next);
      setWarning(null);
      return;
    }
    const ok = await confirmAction('Kembalikan isi Pelaksanaan Kegiatan Ekstrakurikuler ke contoh awal?');
    if (!ok) return;
    const next = createDefaultState(settings);
    setState(next);
    saveEkskulState(next);
    setWarning(null);
  };

  const handleAddDate = () => {
    const label = newDateLabel.trim();
    if (!label || state.attendanceDates.includes(label)) return;
    updateState({ attendanceDates: [...state.attendanceDates, label] });
    setNewDateLabel('');
  };

  const handleCycleStatus = (memberId: string, dateLabel: string) => {
    updateState({
      members: state.members.map((m) => {
        if (m.id !== memberId) return m;
        const curr = m.statuses[dateLabel] || '-';
        const nextIdx = (STATUS_CYCLE.indexOf(curr) + 1) % STATUS_CYCLE.length;
        return {
          ...m,
          statuses: { ...m.statuses, [dateLabel]: STATUS_CYCLE[nextIdx] },
        };
      }),
    });
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const additions: EkskulPhotoItem[] = [];
      for (const f of files) {
        const fallbackName = f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        if (isPdfFile(f)) {
          const { renderPdfFileToImages } = await import('../assessment-report/pdfToImages');
          const res = await renderPdfFileToImages(f, {
            maxPages: 12,
            scale: 1.35,
            quality: 0.78,
          });
          for (const pg of res.pages) {
            additions.push({
              id: `eksp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title:
                res.pages.length > 1 ? `${fallbackName} (Hal. ${pg.pageNumber})` : fallbackName,
              imageDataUrl: pg.dataUrl,
            });
          }
          continue;
        }
        if (isImageFile(f)) {
          const dataUrl = await compressImage(f);
          additions.push({
            id: `eksp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: fallbackName,
            imageDataUrl: dataUrl,
          });
        }
      }
      if (additions.length > 0) {
        updateState({ photos: [...state.photos, ...additions] });
      }
    } catch {
      setWarning('Gagal memproses file dokumentasi.');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleUploadWatermark = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const dataUrl = await compressImage(file, 700, 0.78);
      updateState({ watermarkDataUrl: dataUrl });
    } finally {
      if (watermarkInputRef.current) watermarkInputRef.current.value = '';
    }
  };

  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const principalDisplay = formatPersonName(settings.principalName, 'Nyoman Sukrada, S.Pd., M.Pd.');
  const principalNipDisplay = formatNipLine(settings.principalNip, 'NIP', '19680105 199103 1 020');
  const show = (tab: Exclude<EkskulTab, 'all'>) => activeTab === 'all' || activeTab === tab;

  const tabs: { id: EkskulTab; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'Laporan Lengkap', icon: BookOpen },
    { id: 'cover', label: 'Cover', icon: BookOpen },
    { id: 'daftar_isi', label: 'Daftar Isi', icon: List },
    { id: 'isi', label: 'Isi Laporan (A–F)', icon: FileText },
    { id: 'absen', label: 'G. Daftar Hadir', icon: CalendarCheck },
    { id: 'dokumentasi', label: 'H. Dokumentasi', icon: Camera },
    { id: 'penutup', label: 'I. Penutup & TTD', icon: CheckSquare },
  ];

  const WatermarkLayer = () =>
    state.watermarkDataUrl ? (
      <img
        src={state.watermarkDataUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 m-auto w-80 h-80 object-contain opacity-15 z-0"
      />
    ) : null;

  return (
    <div className="space-y-6 pb-12">
      <style>{`
        @media print {
          @page portrait_page {
            size: A4 portrait;
            margin: 2.5cm 2.5cm 3cm 2.5cm;
          }
          @page landscape_page {
            size: A4 landscape;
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
        <div className="bg-gradient-to-r from-rose-700 via-red-700 to-rose-800 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                Portofolio Ekstrakurikuler (A4 Potrait &amp; Lanskap)
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                {mode === 'program'
                  ? `Program Kegiatan Ekstrakurikuler ${state.namaEkskul}`
                  : `Pelaksanaan Kegiatan Ekstrakurikuler ${state.namaEkskul}`}
              </h1>
              <p className="text-xs text-rose-100 max-w-2xl mt-1 leading-relaxed">
                {mode === 'program'
                  ? 'Sesuai dokumen contoh Program Kegiatan: Cover A4 Potrait (upload gambar), Kata Pengantar, Daftar Isi, BAB I Pendahuluan, BAB II Program Kerja (Pengorganisasian, Waktu/Tempat, Materi, & Matriks Program Lanskap), serta BAB III Penutup.'
                  : 'Sesuai dokumen contoh Pelaksanaan Kegiatan: Cover A4 Potrait (upload gambar), Daftar Isi A–I, uraian kegiatan A–F, Daftar Hadir Peserta, Dokumentasi Kegiatan, serta Penutup dengan 3 tanda tangan Pembina & Kepala Sekolah.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0 self-start md:self-auto">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/25 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Contoh
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-rose-800 font-bold text-xs shadow-md hover:bg-rose-50 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>

          {/* Pilihan 2 Jenis Laporan Ekstrakurikuler */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('program')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left border transition-all cursor-pointer ${
                mode === 'program'
                  ? 'bg-white text-rose-800 border-white shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
              }`}
            >
              <ClipboardList className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-bold leading-tight">Program Kegiatan</div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    mode === 'program' ? 'text-rose-600' : 'text-rose-100'
                  }`}
                >
                  Kata Pengantar, BAB I–III, Pengurus &amp; Matriks Jadwal
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode('pelaksanaan')}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left border transition-all cursor-pointer ${
                mode === 'pelaksanaan'
                  ? 'bg-white text-rose-800 border-white shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
              }`}
            >
              <FileText className="w-5 h-5 shrink-0" />
              <div>
                <div className="text-sm font-bold leading-tight">Pelaksanaan Kegiatan</div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    mode === 'pelaksanaan' ? 'text-rose-600' : 'text-rose-100'
                  }`}
                >
                  Laporan A–F, Daftar Hadir, Dokumentasi &amp; Penutup
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Nama Ekstrakurikuler:
              </label>
              <input
                type="text"
                value={state.namaEkskul}
                onChange={(e) => updateState({ namaEkskul: e.target.value })}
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
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Logo Watermark (Opsional):
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  ref={watermarkInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadWatermark}
                />
                <button
                  type="button"
                  onClick={() => watermarkInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {state.watermarkDataUrl ? 'Ganti Logo' : 'Upload Logo'}
                </button>
                {state.watermarkDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateState({ watermarkDataUrl: null })}
                    className="p-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 cursor-pointer"
                    title="Hapus watermark"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {mode === 'program'
              ? PROGRAM_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = programTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProgramTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-rose-700 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })
              : tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-rose-700 text-white shadow-xs'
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

        {warning && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{warning}</span>
          </div>
        )}
      </div>

      {/* Printable Document (Times New Roman 12pt) */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {mode === 'program' ? (
          <EkskulProgramReport
            settings={settings}
            namaEkskul={state.namaEkskul}
            watermarkDataUrl={state.watermarkDataUrl}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            pembina={state.pembina}
            onPembinaChange={(next) => updateState({ pembina: next })}
            state={programState}
            onUpdateState={updateProgramState}
            activeTab={programTab}
          />
        ) : (
          <>
        {show('cover') && (
          <ReportCoverPage
            coverKey="ekstrakurikuler"
            title={`LAPORAN KEGIATAN EKSTRAKURIKULER ${state.namaEkskul.toUpperCase()}`}
            subtitle="PEMBINA EKSTRAKURIKULER"
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            extraMeta={[{ label: 'Ekstrakurikuler', value: state.namaEkskul }]}
            className="report-first-section"
          />
        )}

        {show('daftar_isi') && (
          <section
            className={`report-sub-section report-portrait-section report-toc-section relative py-8 px-6 sm:px-10 ${
              activeTab === 'daftar_isi' ? 'report-first-section' : ''
            }`}
          >
            <WatermarkLayer />
            <div className="relative z-10">
              <div className="print:hidden mb-4 flex justify-end font-sans">
                <button
                  type="button"
                  onClick={() => {
                    const absenPages =
                      state.attendanceAttachment?.fileType === 'pdf' &&
                      state.attendanceAttachment.pdfPages?.length
                        ? state.attendanceAttachment.pdfPages.length
                        : 1;
                    const docPages = Math.max(1, Math.ceil(state.photos.length / 2));
                    updateState({
                      tocPages: {
                        materi: '1',
                        tujuan: '1',
                        target: '1',
                        harapan: '2',
                        uraian: '2',
                        sarpras: '2',
                        absen: '3',
                        dokumentasi: String(3 + absenPages),
                        penutup: String(3 + absenPages + docPages),
                      },
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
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
                  {EKSKUL_TOC.map((sec) => (
                    <div key={sec.id} className="flex items-baseline gap-2">
                      <span className="shrink-0 max-w-[82%]">{sec.label}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 translate-y-[-3px]" />
                      <span className="shrink-0 w-8 text-right hidden print:inline">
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
                        className="print:hidden w-12 text-right px-1.5 py-0.5 border border-slate-300 rounded text-[11pt] bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {show('isi') && (
          <section
            className={`report-sub-section report-portrait-section relative ${
              activeTab === 'isi' ? 'report-first-section' : ''
            }`}
          >
            <WatermarkLayer />
            <div className="relative z-10 space-y-4 text-[12pt] text-slate-900 leading-relaxed">
              <div className="text-center font-bold uppercase mb-5 space-y-0.5">
                <div>LAPORAN PELAKSANAAN KEGIATAN</div>
                <div>
                  EKSTRAKURIKULER {state.namaEkskul.toUpperCase()} {schoolDisplay.toUpperCase()}
                </div>
                <div>
                  SEMESTER {semester.toUpperCase()} TAHUN AJARAN {academicYear}
                </div>
              </div>

              {(
                [
                  { key: 'materi', title: 'A. Materi kegiatan yang disampaikan atau dilakukan', rows: 6 },
                  { key: 'tujuan', title: 'B. Tujuan kegiatan yang ingin dicapai', rows: 5 },
                  { key: 'target', title: 'C. Target peserta atau capaian kegiatan', rows: 6 },
                  { key: 'harapan', title: 'D. Harapan dari Pelaksanaan Kegiatan', rows: 5 },
                  { key: 'uraian', title: 'E. Uraian Pelaksanaan Kegiatan Berdasarkan Kondisi Nyata di Lapangan', rows: 5 },
                  { key: 'sarpras', title: 'F. Kondisi Sarana dan Prasarana Penunjang Ekstrakurikuler Beserta Pemanfaatannya', rows: 3 },
                ] as { key: 'materi' | 'tujuan' | 'target' | 'harapan' | 'uraian' | 'sarpras'; title: string; rows: number }[]
              ).map((sec) => (
                <div key={sec.key} className="report-sub-block break-inside-avoid">
                  <h3 className="font-bold">{sec.title}</h3>
                  <FormattedManualText text={state[sec.key]} className="hidden print:block pl-5 mt-1 leading-relaxed" />
                  <textarea
                    rows={sec.rows}
                    value={state[sec.key]}
                    onChange={(e) => updateState({ [sec.key]: e.target.value })}
                    className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt] bg-white/95"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {show('absen') &&
          (state.attendanceAttachment ? (
            <SpreadsheetUploadSection
              sectionKey="lampiran_umum"
              title={`G. Daftar Hadir Peserta Ekstrakurikuler ${state.namaEkskul}`}
              description="File upload aktif untuk menggantikan daftar hadir."
              settings={{ ...settings, academicYear }}
              semester={semester}
              reportDate={reportDate}
              data={state.attendanceAttachment}
              allowPdf
              hideTemplateDownload
              onChange={(next) => updateState({ attendanceAttachment: next })}
              className={activeTab === 'absen' ? 'report-first-section' : ''}
            />
          ) : (
            <section
              className={`report-sub-section report-portrait-section relative ${
                activeTab === 'absen' ? 'report-first-section' : ''
              }`}
            >
              <WatermarkLayer />
              <div className="relative z-10">
                <div className="print:hidden mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={newDateLabel}
                      onChange={(e) => setNewDateLabel(e.target.value)}
                      placeholder="Tanggal (mis. 25-Sep)"
                      className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white w-36"
                    />
                    <button
                      type="button"
                      onClick={handleAddDate}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tanggal
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateState({
                          members: [
                            ...state.members,
                            {
                              id: `em-${Date.now()}`,
                              nama: '',
                              kelas: '',
                              statuses: {},
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Peserta
                    </button>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload PDF / Foto / Excel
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
                            maxPagesPerPdf: 10,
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

                <h3 className="text-[12pt] font-bold mb-1">
                  G. Daftar Hadir Peserta dan Pendamping
                </h3>
                <p className="text-[12pt] mb-2">
                  Jumlah Peserta Ekstrakurikuler {state.namaEkskul} ({state.members.length} orang)
                </p>

                <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full border-collapse border border-slate-900 text-[10.5pt] print:text-[9.5pt] text-slate-900 bg-white/80">
                  <thead>
                    <tr className="bg-sky-200/80">
                      <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center w-9">
                        NO
                      </th>
                      <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center">
                        NAMA
                      </th>
                      <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center w-20">
                        KELAS
                      </th>
                      <th
                        colSpan={Math.max(1, state.attendanceDates.length)}
                        className="border border-slate-900 px-2 py-1 text-center"
                      >
                        Tanggal
                      </th>
                    </tr>
                    <tr className="bg-sky-100/80">
                      {state.attendanceDates.map((d) => (
                        <th
                          key={d}
                          className="border border-slate-900 px-1 py-1 text-center whitespace-nowrap"
                        >
                          {d}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {state.members.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="border border-slate-900 px-1.5 py-1 text-center">
                          {idx + 1}
                          <button
                            type="button"
                            onClick={() =>
                              updateState({
                                members: state.members.filter((x) => x.id !== m.id),
                              })
                            }
                            className="print:hidden ml-1 text-rose-600 cursor-pointer"
                            title="Hapus"
                          >
                            ×
                          </button>
                        </td>
                        <td className="border border-slate-900 px-2 py-1">
                          <span className="hidden print:inline">{m.nama}</span>
                          <input
                            type="text"
                            value={m.nama}
                            onChange={(e) =>
                              updateState({
                                members: state.members.map((x) =>
                                  x.id === m.id ? { ...x, nama: e.target.value } : x
                                ),
                              })
                            }
                            className="print:hidden w-full border border-slate-200 rounded px-1 py-0.5 text-[10.5pt]"
                          />
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-center">
                          <span className="hidden print:inline">{m.kelas}</span>
                          <input
                            type="text"
                            value={m.kelas}
                            onChange={(e) =>
                              updateState({
                                members: state.members.map((x) =>
                                  x.id === m.id ? { ...x, kelas: e.target.value } : x
                                ),
                              })
                            }
                            className="print:hidden w-16 text-center border border-slate-200 rounded px-1 py-0.5 text-[10.5pt]"
                          />
                        </td>
                        {state.attendanceDates.map((d) => (
                          <td
                            key={d}
                            onClick={() => handleCycleStatus(m.id, d)}
                            title="Klik untuk ubah (H / I / S / A / -)"
                            className="border border-slate-900 px-1 py-1 text-center font-semibold cursor-pointer print:cursor-default hover:bg-sky-50"
                          >
                            {m.statuses[d] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </section>
          ))}

        {show('dokumentasi') && (
          <section
            className={`report-sub-section report-portrait-section relative ${
              activeTab === 'dokumentasi' ? 'report-first-section' : ''
            }`}
          >
            <WatermarkLayer />
            <div className="relative z-10">
              <div className="print:hidden mb-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
                <div>
                  <p className="text-xs font-bold text-slate-900">H. Dokumentasi Kegiatan</p>
                  <p className="text-[11px] text-slate-600">
                    Unggah foto kegiatan ekstrakurikuler (tampil penuh per halaman A4 Potrait).
                  </p>
                </div>
                <div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    multiple
                    className="hidden"
                    onChange={handleUploadPhotos}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload Foto / PDF Kegiatan
                  </button>
                </div>
              </div>

              <h3 className="text-[12pt] font-bold mb-3">H. Dokumentasi Kegiatan</h3>

              {state.photos.length > 0 ? (
                <div className="space-y-4">
                  {state.photos.map((photo) => (
                    <div key={photo.id} className="break-inside-avoid border border-slate-300 print:border-none p-1 bg-white">
                      <img
                        src={photo.imageDataUrl}
                        alt={photo.title}
                        className="w-full max-h-[11.5cm] object-contain mx-auto block"
                      />
                      <div className="print:hidden mt-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={photo.title}
                          onChange={(e) =>
                            updateState({
                              photos: state.photos.map((p) =>
                                p.id === photo.id ? { ...p, title: e.target.value } : p
                              ),
                            })
                          }
                          className="flex-1 text-xs px-2 py-1 border border-slate-200 rounded"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateState({ photos: state.photos.filter((p) => p.id !== photo.id) })
                          }
                          className="p-1 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-500 text-[12pt]">
                  Belum ada foto dokumentasi kegiatan yang diunggah.
                </div>
              )}
            </div>
          </section>
        )}

        {show('penutup') && (
          <section
            className={`report-sub-section report-portrait-section relative ${
              activeTab === 'penutup' ? 'report-first-section' : ''
            }`}
          >
            <WatermarkLayer />
            <div className="relative z-10 space-y-6 text-[12pt] text-slate-900">
              <div>
                <h3 className="font-bold mb-1">I. Penutup</h3>
                <FormattedManualText text={state.penutup} className="hidden print:block pl-5 leading-relaxed" />
                <textarea
                  rows={4}
                  value={state.penutup}
                  onChange={(e) => updateState({ penutup: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt] bg-white/95"
                />
              </div>

              {/* 3-Column Pembina Ekstrakurikuler Signatures above Centered Kepala Sekolah */}
              <div className="official-signature-block pt-6 break-inside-avoid break-before-avoid print:break-before-avoid">
                <div className="text-right mb-3 pr-1 text-[10.5pt] print:text-[10pt]">
                  Tejakula, {formatIndoDate(reportDate)}
                </div>
                <div className="flex flex-col sm:flex-row print:flex-row sm:justify-between print:justify-between items-stretch sm:items-start print:items-start gap-x-2 print:gap-x-2 gap-y-4 text-left text-[9.5pt] print:text-[9.2pt] leading-[1.35]">
                  {state.pembina.map((p, idx) => (
                    <div key={idx} className="shrink-0 space-y-0.5">
                      <div className="whitespace-nowrap">Pembina Ekstrakurikuler</div>
                      <div className="relative h-10 print:h-9">
                        {p.signatureUrl && (
                          <img
                            src={p.signatureUrl}
                            alt={`TTD ${p.name}`}
                            className="pointer-events-none select-none absolute left-2 print:left-1 -top-1 print:-top-0.5 h-16 print:h-[58px] w-auto object-contain z-10"
                          />
                        )}
                      </div>
                      <div className="relative z-10">
                        <span className="hidden print:inline font-bold whitespace-nowrap">
                          {p.name}
                        </span>
                        <input
                          type="text"
                          value={p.name}
                          onChange={(e) => {
                            const next = [...state.pembina] as [
                              PembinaSigner,
                              PembinaSigner,
                              PembinaSigner,
                            ];
                            next[idx] = { ...next[idx], name: e.target.value };
                            updateState({ pembina: next });
                          }}
                          placeholder={`Nama Pembina ${idx + 1}`}
                          className="print:hidden w-full font-bold border border-slate-200 rounded px-1.5 py-0.5 text-[10pt]"
                        />
                        <div className="mt-0.5">
                          <span className="hidden print:inline whitespace-nowrap">
                            {formatNipLine(p.nip, idx === 2 ? 'NIPPPK' : 'NIP', '-')}
                          </span>
                          <input
                            type="text"
                            value={p.nip}
                            onChange={(e) => {
                              const next = [...state.pembina] as [
                                PembinaSigner,
                                PembinaSigner,
                                PembinaSigner,
                              ];
                              next[idx] = { ...next[idx], nip: e.target.value };
                              updateState({ pembina: next });
                            }}
                            placeholder="NIP / NIPPPK"
                            className="print:hidden w-full border border-slate-200 rounded px-1.5 py-0.5 text-[9.5pt] mt-0.5"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Centered Mengetahui Kepala Sekolah */}
                <div className="official-signature-block mt-8 flex justify-center text-[10.5pt] print:text-[10.5pt] break-inside-avoid break-before-avoid">
                  <div className="relative pl-14 print:pl-[52px] leading-[1.35] text-center">
                    <div className="text-center">Mengetahui</div>
                    <div className="underline underline-offset-2 whitespace-nowrap text-center">
                      Ditandatangani secara elektronik oleh:
                    </div>
                    <div className="relative text-center">
                      <img
                        src="/assets/logo_provinsi.png"
                        alt="Logo Provinsi Bali"
                        className="pointer-events-none select-none absolute -left-14 print:-left-[52px] -top-1 w-[62px] h-[62px] print:w-[58px] print:h-[58px] object-contain z-0"
                      />
                      <span className="relative z-10">Kepala Sekolah</span>
                    </div>
                    <div className="h-9 print:h-8" />
                    <div className="relative z-10 font-bold underline underline-offset-2 text-center whitespace-nowrap">
                      {principalDisplay}
                    </div>
                    <div className="relative z-10 text-center whitespace-nowrap">{principalNipDisplay}</div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
          </>
        )}
      </div>
    </div>
  );
};
