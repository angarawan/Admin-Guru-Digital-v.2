import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Upload,
  Download,
  Trash2,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { SchoolKopHeader } from '../ui/SchoolKopHeader';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import {
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';
import { useConfirm } from '../../context/ConfirmContext';
import { renderPdfFileToImages, RenderedPdfPage } from './pdfToImages';
import {
  filesToVisualPages,
  isImageFile,
  isPdfFile,
  isSpreadsheetFile,
} from '../../utils/evidenceAttachments';

export type SpreadsheetSectionKey =
  | 'kisi_kisi'
  | 'instrumen_soal'
  | 'analisis_kuantitatif'
  | 'lampiran_umum';

export interface SheetMergeRange {
  s: { r: number; c: number };
  e: { r: number; c: number };
}

export interface UploadedSheetData {
  fileType?: 'excel' | 'pdf';
  fileName: string;
  sheetName: string;
  allSheetNames?: string[];
  uploadedAt: string;
  rows: string[][];
  merges: SheetMergeRange[];
  colCount: number;
  pdfPages?: RenderedPdfPage[];
  totalPdfPages?: number;
}

export interface KisiKisiMeta {
  satuanPendidikan: string;
  mataPelajaran: string;
  kelasSemester: string;
  alokasiWaktu: string;
  kurikulum: string;
  bentukSoal: string;
  jumlahSoal: string;
}

export interface InstrumenSoalMeta {
  mataPelajaran: string;
  jumlahSoal: string;
  penyusunSoal: string;
  penelaah: string;
}

interface SpreadsheetUploadSectionProps {
  sectionKey: SpreadsheetSectionKey;
  title: string;
  subtitleLine2?: string;
  description: string;
  settings: AppSettings;
  semester: string;
  reportDate: string;
  data: UploadedSheetData | null;
  onChange: (next: UploadedSheetData | null) => void;
  allowPdf?: boolean;
  hideTemplateDownload?: boolean;
  hideKopHeader?: boolean;
  hideOldIdentity?: boolean;
  kisiKisiMeta?: KisiKisiMeta;
  instrumenMeta?: InstrumenSoalMeta;
  footnoteLines?: React.ReactNode;
  className?: string;
  controlsExtra?: React.ReactNode;
  orientation?: 'landscape' | 'portrait';
}

function buildTemplateWorkbook(
  sectionKey: SpreadsheetSectionKey,
  settings: AppSettings,
  semester: string,
  kisiKisiMeta?: KisiKisiMeta,
  instrumenMeta?: InstrumenSoalMeta
) {
  const wb = XLSX.utils.book_new();
  const school = formatSchoolName(settings.schoolName) || 'SMA Negeri 1 Tejakula';
  const subject = formatSubjectTitle(settings.subject) || 'Pendidikan Jasmani, Olahraga dan Kesehatan';
  const year = settings.academicYear || '2026/2027';

  if (sectionKey === 'kisi_kisi') {
    const m = kisiKisiMeta || {
      satuanPendidikan: school,
      mataPelajaran: subject,
      kelasSemester: `XI/${semester}`,
      alokasiWaktu: '75 Menit',
      kurikulum: 'Merdeka',
      bentukSoal: 'Pilihan Ganda',
      jumlahSoal: '40',
    };
    // Exact 7 columns (Skor Maks removed as requested)
    const aoa: (string | number)[][] = [
      ['KISI-KISI SOAL PENILAIAN'],
      [],
      ['Satuan Pendidikan', `: ${m.satuanPendidikan}`, '', '', 'Kurikulum', `: ${m.kurikulum}`, ''],
      ['Mata Pelajaran', `: ${m.mataPelajaran}`, '', '', 'Bentuk Soal', `: ${m.bentukSoal}`, ''],
      ['Kelas/Semester', `: ${m.kelasSemester}`, '', '', 'Jumlah Soal', `: ${m.jumlahSoal}`, ''],
      ['Alokasi Waktu', `: ${m.alokasiWaktu}`, '', '', '', '', ''],
      [],
      [
        'No',
        'Tujuan Pembelajaran (TP)',
        'Materi Pokok',
        'Indikator Soal',
        'Level Kognitif',
        'Bentuk Soal',
        'No. Soal',
      ],
      [1, 'TP 1', '', '', 'C2 (Memahami)', 'Pilihan Ganda', '1'],
      [2, 'TP 1', '', '', 'C3 (Menerapkan)', 'Pilihan Ganda', '2'],
      [3, 'TP 2', '', '', 'C4 (Menganalisis)', 'Pilihan Ganda', '3'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 2, c: 1 }, e: { r: 2, c: 3 } },
      { s: { r: 3, c: 1 }, e: { r: 3, c: 3 } },
      { s: { r: 4, c: 1 }, e: { r: 4, c: 3 } },
      { s: { r: 5, c: 1 }, e: { r: 5, c: 3 } },
    ];
    ws['!cols'] = [
      { wch: 6 },
      { wch: 24 },
      { wch: 24 },
      { wch: 40 },
      { wch: 18 },
      { wch: 16 },
      { wch: 10 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Kisi-kisi Soal');
    return { wb, fileName: `Format_Kisi_Kisi_Soal_${semester}.xlsx` };
  }

  if (sectionKey === 'instrumen_soal') {
    const im = instrumenMeta || {
      mataPelajaran: settings.subject || 'PJOK',
      jumlahSoal: '40 Soal',
      penyusunSoal: formatPersonName(settings.teacherName) || '-',
      penelaah: '',
    };
    const qCount = 40;
    const totalCols = 1 + qCount;
    const emptyTail = Array.from({ length: qCount }, () => '');
    const questionNums = Array.from({ length: qCount }, (_, i) => i + 1);
    const checkRow = Array.from({ length: qCount }, () => '√');
    const cRow = Array.from({ length: qCount }, () => 'C2');

    const titleRow = ['LEMBAR TELAAH SOAL PILIHAN GANDA', ...Array(totalCols - 1).fill('')];
    const schoolRow = [school.toUpperCase(), ...Array(totalCols - 1).fill('')];
    const metaRow1 = ['Mata Pelajaran : ' + im.mataPelajaran, ...Array(29).fill(''), 'Penyusun Soal : ' + im.penyusunSoal, ...Array(totalCols - 31).fill('')];
    const metaRow2 = ['Jumlah Soal : ' + im.jumlahSoal, ...Array(29).fill(''), 'Penelaah : ' + im.penelaah, ...Array(totalCols - 31).fill('')];

    const headerRow1 = ['Aspek yang ditelaah', 'Nomor Soal *)', ...Array(qCount - 1).fill('')];
    const headerRow2 = ['', ...questionNums];

    const aspekMateri = [
      '1. Soal sesuai dengan indikator (menuntut tes bentuk PG)',
      '2. Materi yang diukur sesuai dengan kompetensi (UKRK)',
      '3. Pilihan jawaban homogen dan logis',
      '4. Hanya ada satu kunci jawaban yang tepat',
      '5. Klasifikasi soal **)',
    ];
    const aspekKonstruksi = [
      '1. Pokok soal dirumuskan dengan menggunakan stimulus yang menarik (baru, mendorong peserta didik untuk membaca).',
      '2. Rumusan pokok soal dan pilihan jawaban merupakan pernyataan yang diperlukan saja',
      '3. Rumusan pokok soal menggunakan stimulus yang kontekstual (gambar/grafik, teks, visualisasi, dll, sesuai dengan dunia nyata)',
      '4. Pokok soal tidak memberi petunjuk kunci jawaban',
      '5. Pokok soal tidak menggunakan pernyataan negatif ganda',
      '6. Gambar/grafik/tabel/diagram dsb. jelas dan berfungsi',
      '7. Panjang rumusan soal relatif sama',
      '8. Pilihan jawaban tidak menggunakan pernyataan "semua jawaban benar" atau "semua jawaban salah"',
      '9. Pilihan jawaban yang berbentuk angka atau waktu disusun berdasarkan besar kecilnya angka atau kronologis kejadian',
      '10. Butir soal tidak bergantung pada jawaban soal sebelumnya',
    ];
    const aspekBahasa = [
      '1. Menggunakan bahasa yang sesuai dng kaidah Bhs.Indonesia',
      '2. Menggunakan bahasa yang komunikatif',
      '3. Pilihan jawaban tidak mengulang kata/kelompok kata yang sama, kecuali merupakan satu kesatuan pengertian.',
      '4. Tidak menggunakan bahasa yang berlaku setempat/tabu',
    ];

    const aoa: (string | number)[][] = [
      titleRow,
      schoolRow,
      [],
      metaRow1,
      metaRow2,
      [],
      headerRow1,
      headerRow2,
      ['A. MATERI', ...emptyTail],
      ...aspekMateri.map((label, idx) => [label, ...(idx === 4 ? cRow : checkRow)]),
      ['B. KONSTRUKSI', ...emptyTail],
      ...aspekKonstruksi.map((label) => [label, ...checkRow]),
      ['C. BAHASA', ...emptyTail],
      ...aspekBahasa.map((label) => [label, ...checkRow]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: 20 } },
      { s: { r: 3, c: 30 }, e: { r: 3, c: totalCols - 1 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: 20 } },
      { s: { r: 4, c: 30 }, e: { r: 4, c: totalCols - 1 } },
      { s: { r: 6, c: 0 }, e: { r: 7, c: 0 } },
      { s: { r: 6, c: 1 }, e: { r: 6, c: totalCols - 1 } },
    ];
    ws['!cols'] = [{ wch: 52 }, ...Array.from({ length: qCount }, () => ({ wch: 4 }))];
    XLSX.utils.book_append_sheet(wb, ws, 'Telaah Soal PG');
    return { wb, fileName: `Format_Lembar_Telaah_Soal_PG_${semester}.xlsx` };
  }

  // analisis_kuantitatif
  const aoa: (string | number)[][] = [
    ['HASIL ANALISIS KUANTITATIF BUTIR SOAL'],
    [`Satuan Pendidikan : ${school}`],
    [`Mata Pelajaran    : ${subject}`],
    [`Semester / TA     : ${semester} / ${year}`],
    [],
    [
      'No',
      'Nama Murid',
      'Kelas',
      'Skor Per Butir Soal',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'Total Skor',
      'Nilai',
      'KKTP',
      'Status Tuntas',
      'Tindak Lanjut',
    ],
    [
      '',
      '',
      '',
      'S1',
      'S2',
      'S3',
      'S4',
      'S5',
      'S6',
      'S7',
      'S8',
      'S9',
      'S10',
      '',
      '',
      '',
      '',
      '',
    ],
    [1, '', '', '', '', '', '', '', '', '', '', '', '', '', '', 75, '', ''],
    [2, '', '', '', '', '', '', '', '', '', '', '', '', '', '', 75, '', ''],
    [3, '', '', '', '', '', '', '', '', '', '', '', '', '', '', 75, '', ''],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 17 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 17 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 17 } },
    { s: { r: 5, c: 0 }, e: { r: 6, c: 0 } },
    { s: { r: 5, c: 1 }, e: { r: 6, c: 1 } },
    { s: { r: 5, c: 2 }, e: { r: 6, c: 2 } },
    { s: { r: 5, c: 3 }, e: { r: 5, c: 12 } },
    { s: { r: 5, c: 13 }, e: { r: 6, c: 13 } },
    { s: { r: 5, c: 14 }, e: { r: 6, c: 14 } },
    { s: { r: 5, c: 15 }, e: { r: 6, c: 15 } },
    { s: { r: 5, c: 16 }, e: { r: 6, c: 16 } },
    { s: { r: 5, c: 17 }, e: { r: 6, c: 17 } },
  ];
  ws['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 10 },
    ...Array.from({ length: 10 }, () => ({ wch: 6 })),
    { wch: 10 },
    { wch: 8 },
    { wch: 8 },
    { wch: 14 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Analisis Kuantitatif');
  return { wb, fileName: `Format_Analisis_Kuantitatif_${semester}.xlsx` };
}

function parseWorksheetToData(
  ws: XLSX.WorkSheet,
  fileName: string,
  sheetName: string,
  allSheetNames: string[]
): UploadedSheetData {
  const rawRows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, {
    header: 1,
    defval: '',
    raw: false,
  });

  const merges: SheetMergeRange[] = Array.isArray(ws['!merges'])
    ? ws['!merges'].map((m) => ({
        s: { r: m.s.r, c: m.s.c },
        e: { r: m.e.r, c: m.e.c },
      }))
    : [];

  let maxRow = -1;
  let maxCol = -1;

  rawRows.forEach((row, rIdx) => {
    if (!Array.isArray(row)) return;
    row.forEach((cell, cIdx) => {
      const str = String(cell ?? '').trim();
      if (str !== '') {
        if (rIdx > maxRow) maxRow = rIdx;
        if (cIdx > maxCol) maxCol = cIdx;
      }
    });
  });

  merges.forEach((m) => {
    const startVal = String(rawRows[m.s.r]?.[m.s.c] ?? '').trim();
    if (startVal !== '') {
      if (m.e.r > maxRow) maxRow = m.e.r;
      if (m.e.c > maxCol) maxCol = m.e.c;
    }
  });

  if (maxRow < 0 || maxCol < 0) {
    return {
      fileType: 'excel',
      fileName,
      sheetName,
      allSheetNames,
      uploadedAt: new Date().toISOString(),
      rows: [],
      merges: [],
      colCount: 0,
    };
  }

  const boundedRows = Math.min(maxRow + 1, 250);
  const boundedCols = Math.min(maxCol + 1, 60);

  const normalizedRows: string[][] = [];
  for (let r = 0; r < boundedRows; r++) {
    const sourceRow = rawRows[r] || [];
    const outRow: string[] = [];
    for (let c = 0; c < boundedCols; c++) {
      outRow.push(String(sourceRow[c] ?? ''));
    }
    normalizedRows.push(outRow);
  }

  const validMerges = merges
    .filter((m) => m.s.r < boundedRows && m.s.c < boundedCols)
    .map((m) => ({
      s: m.s,
      e: {
        r: Math.min(m.e.r, boundedRows - 1),
        c: Math.min(m.e.c, boundedCols - 1),
      },
    }));

  return {
    fileType: 'excel',
    fileName,
    sheetName,
    allSheetNames,
    uploadedAt: new Date().toISOString(),
    rows: normalizedRows,
    merges: validMerges,
    colCount: boundedCols,
  };
}

export const SpreadsheetUploadSection: React.FC<SpreadsheetUploadSectionProps> = ({
  sectionKey,
  title,
  subtitleLine2,
  description,
  settings,
  semester,
  reportDate,
  data,
  onChange,
  allowPdf = false,
  hideTemplateDownload = false,
  hideKopHeader = false,
  hideOldIdentity = false,
  kisiKisiMeta,
  instrumenMeta,
  footnoteLines,
  className = '',
  controlsExtra,
  orientation = 'landscape',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { confirmAction } = useConfirm();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cachedWorkbook, setCachedWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [cachedFileName, setCachedFileName] = useState<string>('');

  const handleDownloadTemplate = () => {
    const { wb, fileName } = buildTemplateWorkbook(
      sectionKey,
      settings,
      semester,
      kisiKisiMeta,
      instrumenMeta
    );
    XLSX.writeFile(wb, fileName);
  };

  const appendModeRef = useRef(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const isAppend = appendModeRef.current;
    appendModeRef.current = false;

    setUploadError(null);
    setUploadNotice(null);
    setIsProcessing(true);

    try {
      const visualFiles = files.filter((f) => isPdfFile(f) || isImageFile(f));
      const sheetFiles = files.filter((f) => isSpreadsheetFile(f));

      if (visualFiles.length > 0) {
        if (!allowPdf) {
          setUploadError('Bagian ini menerima file Excel (.xlsx, .xls) atau CSV.');
          return;
        }
        const existingPages =
          isAppend && data?.fileType === 'pdf' && Array.isArray(data.pdfPages)
            ? data.pdfPages
            : [];
        const res = await filesToVisualPages(visualFiles, {
          maxPagesPerPdf: 16,
          scale: 1.4,
          quality: 0.8,
          startPageNumber: existingPages.length + 1,
        });
        if (res.pages.length === 0) {
          setUploadError('File PDF atau foto tidak memiliki halaman yang dapat dibaca.');
          return;
        }
        const combinedPages = [...existingPages, ...res.pages];
        const existingTotal =
          isAppend && data?.fileType === 'pdf' ? data.totalPdfPages || existingPages.length : 0;
        const combinedName =
          isAppend && data?.fileType === 'pdf'
            ? `${data.fileName}, ${res.fileNames.join(', ')}`
            : res.fileNames.join(', ');

        setCachedWorkbook(null);
        setCachedFileName('');
        onChange({
          fileType: 'pdf',
          fileName: combinedName,
          sheetName: 'PDF/Foto',
          uploadedAt: new Date().toISOString(),
          rows: [],
          merges: [],
          colCount: 0,
          pdfPages: combinedPages,
          totalPdfPages: existingTotal + res.totalPages,
        });
        setUploadNotice(
          res.truncated
            ? `Berhasil memuat ${res.fileNames.length} file (sebagian halaman PDF dipotong, total tampil ${combinedPages.length} halaman).`
            : `Berhasil memuat ${res.fileNames.length} file (${combinedPages.length} halaman/foto total).`
        );
        return;
      }

      const file = sheetFiles[0] || files[0];
      if (!isSpreadsheetFile(file)) {
        setUploadError(
          allowPdf
            ? 'Pilih file berformat PDF, gambar (JPG/PNG/WebP), Excel (.xlsx/.xls), atau CSV.'
            : 'Bagian ini menerima file Excel (.xlsx, .xls) atau CSV.'
        );
        return;
      }

      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      if (!wb.SheetNames || wb.SheetNames.length === 0) {
        setUploadError('File spreadsheet tidak memiliki lembar kerja (sheet) yang dapat dibaca.');
        return;
      }
      const firstSheetName = wb.SheetNames[0];
      const ws = wb.Sheets[firstSheetName];
      const parsed = parseWorksheetToData(ws, file.name, firstSheetName, wb.SheetNames);

      if (parsed.rows.length === 0) {
        setUploadError('Lembar spreadsheet kosong. Silakan isi data terlebih dahulu lalu upload ulang.');
        return;
      }

      setCachedWorkbook(wb);
      setCachedFileName(file.name);
      onChange(parsed);
      setUploadNotice(
        `Berhasil memuat "${file.name}" (sheet: ${firstSheetName}, ${parsed.rows.length} baris × ${parsed.colCount} kolom).`
      );
    } catch {
      setUploadError(
        allowPdf
          ? 'Gagal membaca file. Pastikan file berformat PDF, gambar, .xlsx, .xls, atau .csv yang valid.'
          : 'Gagal membaca file. Pastikan file berformat .xlsx, .xls, atau .csv yang valid.'
      );
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveVisualPage = (pageIndex: number) => {
    if (!data || !data.pdfPages) return;
    const nextPages = data.pdfPages
      .filter((_, idx) => idx !== pageIndex)
      .map((pg, idx) => ({ ...pg, pageNumber: idx + 1 }));
    if (nextPages.length === 0) {
      onChange(null);
      return;
    }
    onChange({
      ...data,
      pdfPages: nextPages,
      totalPdfPages: nextPages.length,
    });
  };

  const handleSwitchSheet = (sheetName: string) => {
    if (!cachedWorkbook) return;
    const ws = cachedWorkbook.Sheets[sheetName];
    if (!ws) return;
    const parsed = parseWorksheetToData(
      ws,
      cachedFileName || data?.fileName || 'spreadsheet.xlsx',
      sheetName,
      cachedWorkbook.SheetNames
    );
    onChange(parsed);
    setUploadNotice(
      `Menampilkan sheet "${sheetName}" (${parsed.rows.length} baris × ${parsed.colCount} kolom).`
    );
  };

  const handleClear = async () => {
    if (!data) return;
    const ok = await confirmAction(`Hapus file yang sudah diupload untuk "${title}"?`);
    if (!ok) return;
    onChange(null);
    setCachedWorkbook(null);
    setCachedFileName('');
    setUploadNotice(null);
    setUploadError(null);
  };

  const mergeMaps = React.useMemo(() => {
    const startMap = new Map<string, { rowSpan: number; colSpan: number }>();
    const skipSet = new Set<string>();

    (data?.merges || []).forEach((m) => {
      const rowSpan = m.e.r - m.s.r + 1;
      const colSpan = m.e.c - m.s.c + 1;
      if (rowSpan <= 1 && colSpan <= 1) return;
      startMap.set(`${m.s.r}:${m.s.c}`, { rowSpan, colSpan });
      for (let r = m.s.r; r <= m.e.r; r++) {
        for (let c = m.s.c; c <= m.e.c; c++) {
          if (r === m.s.r && c === m.s.c) continue;
          skipSet.add(`${r}:${c}`);
        }
      }
    });

    return { startMap, skipSet };
  }, [data?.merges]);

  const colCount = data?.colCount || 0;
  const printTableFontClass =
    colCount >= 30
      ? 'print:text-[5px] print:leading-none'
      : colCount >= 22
      ? 'print:text-[6px] print:leading-tight'
      : colCount >= 16
      ? 'print:text-[7px] print:leading-tight'
      : colCount >= 11
      ? 'print:text-[8.5px] print:leading-snug'
      : 'print:text-[10pt] print:leading-snug';

  const firstDataTableRowIdx = React.useMemo(() => {
    if (!data?.rows) return -1;
    for (let r = 0; r < Math.min(data.rows.length, 10); r++) {
      const nonEmpty = data.rows[r].filter((v) => v.trim() !== '').length;
      if (nonEmpty >= 3) return r;
    }
    return 0;
  }, [data?.rows]);

  const schoolDisplay = formatSchoolName(settings.schoolName) || '-';
  const subjectDisplay = formatSubjectTitle(settings.subject) || '-';
  const teacherDisplay = formatPersonName(settings.teacherName) || '-';
  const isPdfData = data?.fileType === 'pdf' && Array.isArray(data.pdfPages) && data.pdfPages.length > 0;

  return (
    <section
      className={`report-sub-section ${
        orientation === 'portrait' ? 'report-portrait-section' : 'report-landscape-section'
      } ${className}`}
    >
      {/* Upload & Template Controls (hidden when printing) */}
      <div className="print:hidden mb-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3 font-sans">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              {isPdfData ? (
                <FileText className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                  orientation === 'portrait'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                }`}
              >
                {orientation === 'portrait' ? 'Potrait' : 'Lanskap'}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!hideTemplateDownload && (
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Format
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept={allowPdf ? '.pdf,image/*,.xlsx,.xls,.csv' : '.xlsx,.xls,.csv'}
              multiple={Boolean(allowPdf)}
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                appendModeRef.current = false;
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {isProcessing
                ? 'Memproses File...'
                : data
                ? allowPdf
                  ? 'Ganti File'
                  : 'Ganti File Excel'
                : allowPdf
                ? 'Upload PDF / Foto / Excel'
                : 'Upload Spreadsheet'}
            </button>

            {allowPdf && isPdfData && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  appendModeRef.current = true;
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Tambah PDF / Foto
              </button>
            )}

            {data && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                title="Hapus file yang diupload"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>

        {controlsExtra}

        {data && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/80 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                File aktif: {data.fileName}
              </span>
              <span className="text-slate-400">•</span>
              {isPdfData ? (
                <span>PDF ({data.pdfPages?.length} halaman)</span>
              ) : (
                <>
                  <span>Sheet: <strong>{data.sheetName}</strong></span>
                  <span className="text-slate-400">•</span>
                  <span>{data.rows.length} baris × {data.colCount} kolom</span>
                </>
              )}
            </div>

            {!isPdfData && cachedWorkbook && cachedWorkbook.SheetNames.length > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold">Pilih Sheet:</span>
                <select
                  value={data.sheetName}
                  onChange={(e) => handleSwitchSheet(e.target.value)}
                  className="text-[11px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                >
                  {cachedWorkbook.SheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {uploadError && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadNotice && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
        )}
      </div>

      {/* Printable Header (Centered, Times New Roman 12pt) */}
      {!hideKopHeader && (
        <div className="mb-3">
          {hideOldIdentity ? (
            <div className="text-center space-y-0.5 mb-3">
              <div className="mb-2">
                <img
                  src="/assets/kop_sekolah.png"
                  alt={`Kop Sekolah ${schoolDisplay}`}
                  className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
                />
              </div>
              <h2 className="text-[12pt] font-bold uppercase text-slate-900 text-center leading-snug">
                {title.toUpperCase()}
              </h2>
              {subtitleLine2 && (
                <p className="text-[12pt] font-bold uppercase text-slate-900 text-center leading-snug">
                  {subtitleLine2}
                </p>
              )}
            </div>
          ) : (
            <SchoolKopHeader
              forceLight
              title={title.toUpperCase()}
              subtitle={
                <table className="report-identity text-[12pt] text-slate-900 font-normal mx-auto mt-1 text-left">
                  <tbody>
                    <tr>
                      <td className="pr-2 whitespace-nowrap font-normal">Nama Sekolah</td>
                      <td className="pr-2 font-normal">:</td>
                      <td className="font-normal">{schoolDisplay}</td>
                    </tr>
                    <tr>
                      <td className="pr-2 whitespace-nowrap font-normal">Mata Pelajaran</td>
                      <td className="pr-2 font-normal">:</td>
                      <td className="font-normal">{subjectDisplay}</td>
                    </tr>
                    <tr>
                      <td className="pr-2 whitespace-nowrap font-normal">Semester</td>
                      <td className="pr-2 font-normal">:</td>
                      <td className="font-normal">{semester}</td>
                    </tr>
                    <tr>
                      <td className="pr-2 whitespace-nowrap font-normal">Tahun Ajaran</td>
                      <td className="pr-2 font-normal">:</td>
                      <td className="font-normal">{settings.academicYear || '-'}</td>
                    </tr>
                    <tr>
                      <td className="pr-2 whitespace-nowrap font-normal">Guru</td>
                      <td className="pr-2 font-normal">:</td>
                      <td className="font-normal">{teacherDisplay}</td>
                    </tr>
                  </tbody>
                </table>
              }
            />
          )}
        </div>
      )}

      {/* Custom Borderless Kisi-kisi Identity Block (matching uploaded screenshot exactly) */}
      {kisiKisiMeta && (
        <div className="report-identity mb-3 flex justify-between items-start gap-6 text-[12pt] font-normal text-slate-900 leading-snug">
          <table className="border-none text-left">
            <tbody>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Satuan Pendidikan</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.satuanPendidikan}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Mata Pelajaran</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.mataPelajaran}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Kelas/Semester</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.kelasSemester}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Alokasi Waktu</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.alokasiWaktu}</td>
              </tr>
            </tbody>
          </table>

          <table className="border-none text-left">
            <tbody>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Kurikulum</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.kurikulum}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Bentuk Soal</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.bentukSoal}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Jumlah Soal</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{kisiKisiMeta.jumlahSoal}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Custom Borderless Instrumen / Telaah Soal Identity Block (matching TELAAH_SOAL PDF) */}
      {instrumenMeta && (
        <div className="report-identity mb-3 flex justify-between items-start gap-6 text-[12pt] text-slate-900 leading-snug">
          <table className="border-none text-left">
            <tbody>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Mata Pelajaran</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{instrumenMeta.mataPelajaran}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Jumlah Soal</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{instrumenMeta.jumlahSoal}</td>
              </tr>
            </tbody>
          </table>

          <table className="border-none text-left">
            <tbody>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Penyusun Soal</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{instrumenMeta.penyusunSoal}</td>
              </tr>
              <tr>
                <td className="pr-3 py-0.5 whitespace-nowrap border-none">Penelaah</td>
                <td className="pr-2 py-0.5 border-none">:</td>
                <td className="py-0.5 border-none">{instrumenMeta.penelaah || '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Render Uploaded PDF Pages OR Spreadsheet Table */}
      {isPdfData && data?.pdfPages ? (
        <div className="space-y-4 print:space-y-0">
          {data.pdfPages.map((pg, idx) => (
            <div
              key={`${pg.pageNumber}-${idx}`}
              className={`border border-slate-300 print:border-none rounded-lg overflow-hidden bg-white ${
                idx > 0 ? 'print:break-before-page' : ''
              }`}
            >
              <div className="print:hidden px-3 py-1 bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-600 flex items-center justify-between gap-2">
                <span>
                  Halaman {pg.pageNumber} dari {data.totalPdfPages || data.pdfPages?.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveVisualPage(idx)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Hapus halaman ini"
                >
                  <Trash2 className="w-3 h-3" />
                  Hapus
                </button>
              </div>
              <img
                src={pg.dataUrl}
                alt={`Halaman ${pg.pageNumber} - ${data.fileName}`}
                className="w-full max-w-full h-auto print:max-h-[145mm] object-contain block mx-auto"
              />
            </div>
          ))}
        </div>
      ) : data && data.rows.length > 0 ? (
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`print-bordered-table w-full print:max-w-full border-collapse border border-slate-800 text-[12pt] break-words ${printTableFontClass}`}>
            <tbody>
              {data.rows.map((row, rIdx) => {
                const isHeaderLike = rIdx === firstDataTableRowIdx;
                return (
                  <tr
                    key={rIdx}
                    className={
                      isHeaderLike
                        ? 'bg-slate-100 font-bold text-slate-900'
                        : 'hover:bg-slate-50/60 print:hover:bg-transparent'
                    }
                  >
                    {row.map((cellVal, cIdx) => {
                      const key = `${rIdx}:${cIdx}`;
                      if (mergeMaps.skipSet.has(key)) return null;
                      const span = mergeMaps.startMap.get(key);
                      const isMergedTitle = Boolean(
                        span && span.colSpan >= Math.max(3, Math.floor(data.colCount * 0.6))
                      );
                      const trimmed = cellVal.trim();
                      const isShortCentered =
                        trimmed !== '' &&
                        trimmed.length <= 5 &&
                        (/^\d+([.,]\d+)?%?$/.test(trimmed) || /^[A-E✓√✗X-]$/.test(trimmed));

                      return (
                        <td
                          key={cIdx}
                          rowSpan={span?.rowSpan}
                          colSpan={span?.colSpan}
                          className={`border border-slate-800 px-1.5 py-1 print:px-1 print:py-0.5 align-middle whitespace-pre-wrap break-words ${
                            isMergedTitle
                              ? 'text-center font-bold bg-slate-100/80'
                              : isHeaderLike || (span && span.colSpan > 1)
                              ? 'text-center font-bold bg-slate-100'
                              : isShortCentered
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          {cellVal === '' ? '\u00A0' : cellVal}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-500 text-[12pt] space-y-2">
          <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-700">
            Belum ada file yang diupload untuk {title}.
          </p>
          <p className="text-[11px] print:hidden font-sans">
            {hideTemplateDownload
              ? 'Klik tombol Upload untuk memilih file PDF, Excel (.xlsx/.xls), atau CSV.'
              : 'Klik Download Format untuk mengunduh template Excel, isi sesuai kebutuhan, lalu klik Upload.'}
          </p>
        </div>
      )}

      {footnoteLines && (
        <div className="mt-2 text-[10pt] print:text-[8.5pt] text-slate-900 leading-snug space-y-0.5">
          {footnoteLines}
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
};
