import React, { useState } from 'react';
import { Plus, Trash2, Upload, RotateCcw } from 'lucide-react';
import {
  AppSettings,
  ClassItem,
  DayOfWeek,
  PeriodTime,
  ScheduleItem,
} from '../../types';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { FormattedManualText } from '../ui/FormattedManualText';
import {
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';
import {
  SpreadsheetUploadSection,
  UploadedSheetData,
} from '../assessment-report/SpreadsheetUploadSection';
import {
  AtpRow,
  CpElementSummary,
  JadwalManualRow,
  KktpItem,
  LkmPeerRow,
  MingguEfektifRow,
  ModulAjarSection,
  MONTHS_GANJIL,
  MONTHS_GENAP,
  PlanningReportState,
  PromesItem,
  PromesTextDir,
  PromesWeekTone,
  ProtaItem,
  TOC_SECTIONS,
} from './planningDefaults';

const DAYS_LIST: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

const TONE_BG: Record<PromesWeekTone, string> = {
  '': 'bg-white',
  efektif: 'bg-lime-200',
  kegiatan: 'bg-yellow-200',
  libur: 'bg-sky-200',
  sumatif: 'bg-red-500 text-white font-bold',
  sts: 'bg-purple-200',
  ujian: 'bg-orange-200',
  cadangan: 'bg-teal-200',
  rapat: 'bg-slate-200',
  proyek: 'bg-pink-200',
};

const TONE_OPTIONS: { tone: PromesWeekTone; label: string; swatch: string; defaultVal: string }[] = [
  { tone: '', label: 'Kosong', swatch: 'bg-white border-slate-300', defaultVal: '' },
  { tone: 'efektif', label: 'Hijau (Efektif)', swatch: 'bg-lime-200 border-lime-500', defaultVal: '3' },
  { tone: 'kegiatan', label: 'Kuning (Kegiatan)', swatch: 'bg-yellow-200 border-yellow-500', defaultVal: 'Keg' },
  { tone: 'libur', label: 'Biru (Libur)', swatch: 'bg-sky-200 border-sky-500', defaultVal: 'Lib' },
  { tone: 'sumatif', label: 'Merah (Sumatif/SAS)', swatch: 'bg-red-500 border-red-700', defaultVal: 'SAS' },
  { tone: 'sts', label: 'Ungu (STS)', swatch: 'bg-purple-200 border-purple-500', defaultVal: 'STS' },
  { tone: 'ujian', label: 'Oranye (Ujian)', swatch: 'bg-orange-200 border-orange-500', defaultVal: 'Ujian' },
  { tone: 'cadangan', label: 'Toska (Cadangan)', swatch: 'bg-teal-200 border-teal-500', defaultVal: 'Cad' },
  { tone: 'rapat', label: 'Abu (Rapat/Nilai)', swatch: 'bg-slate-200 border-slate-500', defaultVal: 'Rapat' },
  { tone: 'proyek', label: 'Pink (Proyek/P5)', swatch: 'bg-pink-200 border-pink-500', defaultVal: 'P5' },
];

const NEXT_TONE: Record<PromesWeekTone, PromesWeekTone> = {
  '': 'efektif',
  efektif: 'kegiatan',
  kegiatan: 'libur',
  libur: 'sts',
  sts: 'sumatif',
  sumatif: 'ujian',
  ujian: 'cadangan',
  cadangan: 'rapat',
  rapat: 'proyek',
  proyek: '',
};

interface CommonPrintHeaderProps {
  settings: AppSettings;
  titleLines: string[];
  showKop?: boolean;
  compact?: boolean;
}

const PlanningPrintHeader: React.FC<CommonPrintHeaderProps> = ({
  settings,
  titleLines,
  showKop = true,
  compact = false,
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  return (
    <div className={compact ? 'mb-4 space-y-3' : 'mb-5 space-y-3.5'}>
      {showKop && (
        <img
          src="/assets/kop_sekolah.png"
          alt={`Kop Sekolah ${schoolDisplay}`}
          className="w-full max-w-full print:max-w-full print:w-full mx-auto h-auto object-contain block"
        />
      )}
      <div className="report-title-block text-center space-y-0.5">
        {titleLines.map((line, idx) => (
          <h2
            key={idx}
            className={`${
              compact ? 'text-[11pt] print:text-[10.5pt]' : 'text-[11.5pt] print:text-[11pt]'
            } font-bold uppercase text-slate-900 leading-snug text-center`}
          >
            {line}
          </h2>
        ))}
      </div>
    </div>
  );
};

interface IdentityRow {
  label: string;
  value: string;
}

const PlanningIdentityTable: React.FC<{ rows: IdentityRow[]; compact?: boolean }> = ({
  rows,
  compact = false,
}) => (
  <table
    className={`report-identity ${
      compact ? 'mb-1.5 text-[10pt] print:text-[9.5pt]' : 'mb-2 text-[10.5pt] print:text-[10pt]'
    } text-slate-900 border-none leading-snug`}
  >
    <tbody>
      {rows.map((r) => (
        <tr key={r.label}>
          <td className="pr-3 py-0.5 whitespace-nowrap border-none align-top w-40">
            {r.label}
          </td>
          <td className="pr-2 py-0.5 border-none align-top w-3">:</td>
          <td className="py-0.5 border-none align-top">{r.value}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const CpSummaryBlock: React.FC<{ items: CpElementSummary[]; compact?: boolean }> = ({
  items,
  compact = false,
}) => (
  <div
    className={`${
      compact
        ? 'mb-2 text-[9.5pt] print:text-[9pt] leading-snug'
        : 'mb-2.5 text-[10pt] print:text-[9.5pt] leading-snug'
    } text-slate-900`}
  >
    <p className="font-bold mb-0.5">Capaian Pembelajaran (CP)</p>
    <p className="mb-0.5 text-justify">Pada akhir Fase F, murid memiliki kemampuan sebagai berikut.</p>
    <ul className={`list-disc list-outside pl-5 ${compact ? 'space-y-0.5' : 'space-y-1'}`}>
      {items.map((item, idx) => (
        <li key={idx} className="text-justify">
          <span className="font-bold">{item.element}: </span>
          <span>{item.description}</span>
        </li>
      ))}
    </ul>
  </div>
);

function SectionToolbarToggle({
  label,
  hasAttachment,
  onClearAttachment,
  extra,
}: {
  label: string;
  hasAttachment: boolean;
  onClearAttachment?: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="print:hidden mb-3 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-sans">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-800">{label}</span>
        {hasAttachment && onClearAttachment && (
          <button
            type="button"
            onClick={onClearAttachment}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
          >
            Kembali ke Format Aplikasi
          </button>
        )}
      </div>
      {extra && <div className="flex flex-wrap items-center gap-1.5">{extra}</div>}
    </div>
  );
}

async function parseQuickFilesToAttachment(
  files: File[]
): Promise<UploadedSheetData | null> {
  if (files.length === 0) return null;
  const { filesToVisualPages, isImageFile, isPdfFile, isSpreadsheetFile } = await import(
    '../../utils/evidenceAttachments'
  );
  const visualFiles = files.filter((f) => isPdfFile(f) || isImageFile(f));
  if (visualFiles.length > 0) {
    const res = await filesToVisualPages(visualFiles, {
      maxPagesPerPdf: 12,
      scale: 1.35,
      quality: 0.78,
    });
    if (res.pages.length === 0) return null;
    return {
      fileType: 'pdf',
      fileName: res.fileNames.join(', '),
      sheetName: 'PDF/Foto',
      uploadedAt: new Date().toISOString(),
      rows: [],
      merges: [],
      colCount: 0,
      pdfPages: res.pages,
      totalPdfPages: res.totalPages,
    };
  }
  const file = files.find((f) => isSpreadsheetFile(f)) || files[0];
  if (!isSpreadsheetFile(file)) return null;
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return null;
  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, {
    header: 1,
    defval: '',
    raw: false,
  });
  let maxRow = -1;
  let maxCol = -1;
  rawRows.forEach((r, ri) => {
    if (!Array.isArray(r)) return;
    r.forEach((c, ci) => {
      if (String(c ?? '').trim() !== '') {
        maxRow = Math.max(maxRow, ri);
        maxCol = Math.max(maxCol, ci);
      }
    });
  });
  if (maxRow < 0 || maxCol < 0) return null;
  const bRows = Math.min(maxRow + 1, 200);
  const bCols = Math.min(maxCol + 1, 50);
  const rows = Array.from({ length: bRows }, (_, ri) =>
    Array.from({ length: bCols }, (_, ci) => String(rawRows[ri]?.[ci] ?? ''))
  );
  const merges = Array.isArray(ws['!merges'])
    ? ws['!merges']
        .filter((m) => m.s.r < bRows && m.s.c < bCols)
        .map((m) => ({
          s: { r: m.s.r, c: m.s.c },
          e: { r: Math.min(m.e.r, bRows - 1), c: Math.min(m.e.c, bCols - 1) },
        }))
    : [];
  return {
    fileType: 'excel',
    fileName: file.name,
    sheetName,
    allSheetNames: wb.SheetNames,
    uploadedAt: new Date().toISOString(),
    rows,
    merges,
    colCount: bCols,
  };
}

const UploadMiniButton: React.FC<{
  label?: string;
  onUploaded: (data: UploadedSheetData) => void;
}> = ({ label = 'Upload PDF / Foto / Excel', onUploaded }) => (
  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer">
    <Upload className="w-3.5 h-3.5" />
    {label}
    <input
      type="file"
      accept=".pdf,image/*,.xlsx,.xls,.csv"
      multiple
      className="hidden"
      onChange={async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        try {
          const parsed = await parseQuickFilesToAttachment(files);
          if (parsed) onUploaded(parsed);
        } catch {
          // ignore unreadable file silently
        }
        e.target.value = '';
      }}
    />
  </label>
);

/* ==================== 1. DAFTAR ISI ==================== */
export const DaftarIsiSection: React.FC<{
  tocPages: Record<string, string>;
  onUpdatePage: (id: string, value: string) => void;
  onAutoFill?: () => void;
  className?: string;
}> = ({ tocPages, onUpdatePage, onAutoFill, className = '' }) => (
  <section
    className={`report-sub-section report-portrait-section report-toc-section py-8 px-6 sm:px-10 ${className}`}
  >
    {onAutoFill && (
      <div className="print:hidden flex justify-end max-w-2xl mx-auto mb-4 font-sans">
        <button
          type="button"
          onClick={onAutoFill}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Urutkan Otomatis
        </button>
      </div>
    )}
    <h2 className="text-[12pt] font-bold uppercase text-center text-slate-900 mb-8 tracking-wide">
      DAFTAR ISI
    </h2>
    <div className="max-w-2xl mx-auto text-[12pt] text-slate-900">
      <div className="text-right font-semibold mb-3">Halaman</div>
      <div className="space-y-3">
        {TOC_SECTIONS.map((sec) => (
          <div key={sec.id} className="flex items-baseline gap-2">
            <span className="shrink-0">{sec.label}</span>
            <span className="flex-1 border-b border-dotted border-slate-700 translate-y-[-3px]" />
            <span className="shrink-0 w-10 text-right print:inline hidden">
              {tocPages[sec.id] || sec.defaultPage}
            </span>
            <input
              type="text"
              value={tocPages[sec.id] ?? sec.defaultPage}
              onChange={(e) => onUpdatePage(sec.id, e.target.value)}
              aria-label={`Halaman ${sec.label}`}
              className="print:hidden w-12 text-right px-1.5 py-0.5 border border-slate-300 rounded text-[11pt] bg-white"
            />
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ==================== 2. KALENDER PENDIDIKAN ==================== */
export const KalenderPendidikanSection: React.FC<{
  settings: AppSettings;
  semester: string;
  academicYear: string;
  reportDate: string;
  skNomor: string;
  skTanggal: string;
  attachment: UploadedSheetData | null;
  onChangeMeta: (field: 'kalenderSkNomor' | 'kalenderSkTanggal', value: string) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  semester,
  academicYear,
  reportDate,
  skNomor,
  skTanggal,
  attachment,
  onChangeMeta,
  onChangeAttachment,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  return (
    <div className={className}>
      {attachment ? (
        <SpreadsheetUploadSection
          sectionKey="lampiran_umum"
          title="Kalender Pendidikan"
          description="Upload file PDF SK Kalender Pendidikan atau Excel/CSV. Isi file langsung tampil dan tercetak."
          settings={{ ...settings, academicYear }}
          semester={semester}
          reportDate={reportDate}
          data={attachment}
          allowPdf
          hideTemplateDownload
          hideKopHeader
          onChange={onChangeAttachment}
          className={className}
        />
      ) : (
        <section className="report-sub-section report-portrait-section">
          <div className="print:hidden mb-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 font-sans">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-900">Kalender Pendidikan</p>
                <p className="text-[11px] text-slate-600">
                  Isi nomor/tanggal SK di bawah, atau upload PDF/Excel Kalender Pendidikan resmi sekolah.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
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
                    try {
                      const parsed = await parseQuickFilesToAttachment(files);
                      if (parsed) onChangeAttachment(parsed);
                    } catch {
                      // ignore unreadable file silently
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nomor Keputusan Kepala Sekolah
                </label>
                <input
                  type="text"
                  value={skNomor}
                  onChange={(e) => onChangeMeta('kalenderSkNomor', e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tanggal Ditetapkan
                </label>
                <input
                  type="text"
                  value={skTanggal}
                  onChange={(e) => onChangeMeta('kalenderSkTanggal', e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Official inner cover matching page 3 of PDF */}
          <div className="border-4 border-double border-slate-900 p-8 sm:p-12 min-h-[700px] flex flex-col justify-between items-center text-center">
            <img
              src="/assets/logo_provinsi.png"
              alt="Logo Provinsi Bali"
              className="w-24 h-24 object-contain"
            />
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold uppercase text-slate-900">
                KALENDER PENDIDIKAN
              </h2>
              <h3 className="text-lg sm:text-xl font-bold uppercase text-slate-900">
                {schoolDisplay.toUpperCase()}
              </h3>
              <p className="text-lg font-bold text-slate-900">
                TAHUN AJARAN {academicYear}
              </p>
              <p className="text-[12pt] text-slate-700 pt-3">
                Keputusan Kepala Sekolah Nomor: {skNomor}
                <br />
                Tanggal: {skTanggal}
              </p>
            </div>
            <div className="font-bold uppercase text-[12pt] text-slate-900 space-y-0.5">
              <div>PEMERINTAH PROVINSI BALI</div>
              <div>DINAS PENDIDIKAN, KEPEMUDAAN DAN OLAHRAGA</div>
            </div>
          </div>

          <OfficialSignatureBlock
            settings={{ ...settings, academicYear }}
            dateStr={reportDate}
            forceLight
            className="pt-6"
          />
        </section>
      )}
    </div>
  );
};

/* ==================== 3. JADWAL MENGAJAR (MANUAL) ==================== */
export const JadwalMengajarSection: React.FC<{
  settings: AppSettings;
  classes?: ClassItem[];
  periods?: PeriodTime[];
  schedules?: ScheduleItem[];
  rows: JadwalManualRow[];
  onChangeRows: (next: JadwalManualRow[]) => void;
  semester: string;
  academicYear: string;
  reportDate: string;
  attachment: UploadedSheetData | null;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  rows,
  onChangeRows,
  semester,
  academicYear,
  reportDate,
  attachment,
  onChangeAttachment,
  className = '',
}) => {
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  const handleUpdateCell = (
    id: string,
    field: keyof Omit<JadwalManualRow, 'id'>,
    value: string
  ) => {
    onChangeRows(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleAddRow = () => {
    onChangeRows([
      ...rows,
      {
        id: `jdw-${Date.now()}`,
        jam: String(rows.length),
        waktu: '',
        senin: '',
        selasa: '',
        rabu: '',
        kamis: '',
        jumat: '',
      },
    ]);
  };

  const handleDeleteRow = (id: string) => {
    if (rows.length <= 1) return;
    onChangeRows(rows.filter((r) => r.id !== id));
  };

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title="Jadwal Mengajar"
        description="Upload PDF/Excel jadwal mengajar jika ingin mengganti tabel manual."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label="Jadwal Mengajar (isi manual: waktu, hari, dan kelas)"
        hasAttachment={false}
        extra={
          <>
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Baris
            </button>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer">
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
                  try {
                    const parsed = await parseQuickFilesToAttachment(files);
                    if (parsed) onChangeAttachment(parsed);
                  } catch {
                    // ignore unreadable file silently
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        titleLines={['JADWAL MENGAJAR']}
      />
      <p className="text-[10pt] print:text-[9.5pt] mb-2 text-slate-900 print-keep-with-next">
        Mata Pelajaran: {subjectDisplay}
      </p>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[10pt] print:text-[9.5pt] text-slate-900">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1.5 text-center w-16 print:w-14">
                Jam
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-center w-28 print:w-24">
                Waktu
              </th>
              {DAYS_LIST.map((d) => (
                <th key={d} className="border border-slate-900 px-2 py-1.5 text-center">
                  {d}
                </th>
              ))}
              <th className="print:hidden border border-slate-900 px-1.5 py-1.5 text-center w-10">
                Hps
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="break-inside-avoid">
                <td className="border border-slate-900 px-1 py-1 text-center align-middle h-8">
                  <span className="hidden print:inline">{row.jam}</span>
                  <input
                    type="text"
                    value={row.jam}
                    onChange={(e) => handleUpdateCell(row.id, 'jam', e.target.value)}
                    className="print:hidden w-full text-center text-[11pt] px-1 py-0.5 border border-transparent hover:border-slate-300 focus:border-teal-500 rounded bg-transparent focus:outline-none"
                    placeholder="Jam"
                  />
                </td>
                <td className="border border-slate-900 px-1 py-1 text-center align-middle h-8">
                  <span className="hidden print:inline whitespace-nowrap">{row.waktu}</span>
                  <input
                    type="text"
                    value={row.waktu}
                    onChange={(e) => handleUpdateCell(row.id, 'waktu', e.target.value)}
                    className="print:hidden w-full text-center text-[11pt] px-1 py-0.5 border border-transparent hover:border-slate-300 focus:border-teal-500 rounded bg-transparent focus:outline-none"
                    placeholder="07.30 - 08.15"
                  />
                </td>
                {(['senin', 'selasa', 'rabu', 'kamis', 'jumat'] as const).map((dayKey) => (
                  <td
                    key={dayKey}
                    className="border border-slate-900 px-1 py-1 text-center align-middle h-8"
                  >
                    <span className="hidden print:inline whitespace-pre-line">
                      {row[dayKey]}
                    </span>
                    <input
                      type="text"
                      value={row[dayKey]}
                      onChange={(e) => handleUpdateCell(row.id, dayKey, e.target.value)}
                      className="print:hidden w-full text-center text-[11pt] px-1 py-0.5 border border-transparent hover:border-slate-300 focus:border-teal-500 rounded bg-transparent focus:outline-none"
                      placeholder="Kelas..."
                    />
                  </td>
                ))}
                <td className="print:hidden border border-slate-900 px-1 py-1 text-center align-middle">
                  <button
                    type="button"
                    onClick={() => handleDeleteRow(row.id)}
                    disabled={rows.length <= 1}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded disabled:opacity-30 cursor-pointer"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-5 print:pt-4"
      />
    </section>
  );
};

/* ==================== 4. RINCIAN MINGGU EFEKTIF ==================== */
export const MingguEfektifSection: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  reportDate: string;
  jpPerMinggu: number;
  cadanganMinggu: number;
  rows: MingguEfektifRow[];
  onChangeRows: (next: MingguEfektifRow[]) => void;
  onChangeConfig: (field: 'jpPerMinggu' | 'cadanganMinggu', val: number) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  jpPerMinggu,
  cadanganMinggu,
  rows,
  onChangeRows,
  onChangeConfig,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  const totalMinggu = rows.reduce((s, r) => s + (Number(r.jmlMinggu) || 0), 0);
  const totalTidakEfektif = rows.reduce((s, r) => s + (Number(r.tidakEfektif) || 0), 0);
  const totalEfektif = rows.reduce(
    (s, r) => s + Math.max(0, (Number(r.jmlMinggu) || 0) - (Number(r.tidakEfektif) || 0)),
    0
  );
  const jamEfektifKotor = totalEfektif * jpPerMinggu;
  const jamCadangan = cadanganMinggu * jpPerMinggu;
  const mingguEfektifBersih = Math.max(0, totalEfektif - cadanganMinggu);
  const jamEfektifBersih = mingguEfektifBersih * jpPerMinggu;

  const updateRow = (id: string, field: keyof MingguEfektifRow, value: string | number) => {
    onChangeRows(rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label={`Rincian Minggu Efektif (${semester})`}
        hasAttachment={false}
        extra={
          <div className="flex items-center gap-2 text-[11px]">
            <label className="flex items-center gap-1">
              <span>JP/Minggu:</span>
              <input
                type="number"
                min={1}
                max={12}
                value={jpPerMinggu}
                onChange={(e) => onChangeConfig('jpPerMinggu', Math.max(1, Number(e.target.value) || 1))}
                className="w-12 px-1.5 py-0.5 border border-slate-300 rounded bg-white text-center"
              />
            </label>
            <label className="flex items-center gap-1">
              <span>Cadangan (Minggu):</span>
              <input
                type="number"
                min={0}
                max={10}
                value={cadanganMinggu}
                onChange={(e) => onChangeConfig('cadanganMinggu', Math.max(0, Number(e.target.value) || 0))}
                className="w-12 px-1.5 py-0.5 border border-slate-300 rounded bg-white text-center"
              />
            </label>
          </div>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={['RINCIAN MINGGU EFEKTIF', `TAHUN AJARAN ${academicYear}`]}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase/Kelas', value: faseKelas },
          { label: 'Semester', value: semester },
        ]}
      />

      <div className="overflow-x-auto print:overflow-visible mb-3">
      <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[9pt] print:leading-tight text-slate-900">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-1.5 py-1 text-center w-9">No</th>
            <th className="border border-slate-900 px-2 py-1 text-center w-32">Nama Bulan</th>
            <th className="border border-slate-900 px-1.5 py-1 text-center w-20">Jml Minggu</th>
            <th className="border border-slate-900 px-1.5 py-1 text-center w-24">
              Minggu Tidak Efektif
            </th>
            <th className="border border-slate-900 px-1.5 py-1 text-center w-20">
              Minggu Efektif
            </th>
            <th className="border border-slate-900 px-2 py-1 text-center">Ket</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, idx) => {
            const efektif = Math.max(0, (Number(r.jmlMinggu) || 0) - (Number(r.tidakEfektif) || 0));
            return (
              <tr key={r.id}>
                <td className="border border-slate-900 px-1.5 py-1 text-center">{idx + 1}</td>
                <td className="border border-slate-900 px-2 py-1">
                  <span className="hidden print:inline">{r.bulan}</span>
                  <input
                    type="text"
                    value={r.bulan}
                    onChange={(e) => updateRow(r.id, 'bulan', e.target.value)}
                    className="print:hidden w-full border border-slate-200 rounded px-1 py-0.5"
                  />
                </td>
                <td className="border border-slate-900 px-1.5 py-1 text-center">
                  <span className="hidden print:inline">{r.jmlMinggu}</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={r.jmlMinggu}
                    onChange={(e) => updateRow(r.id, 'jmlMinggu', Number(e.target.value) || 0)}
                    className="print:hidden w-12 text-center border border-slate-200 rounded px-1 py-0.5"
                  />
                </td>
                <td className="border border-slate-900 px-1.5 py-1 text-center">
                  <span className="hidden print:inline">{r.tidakEfektif}</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={r.tidakEfektif}
                    onChange={(e) => updateRow(r.id, 'tidakEfektif', Number(e.target.value) || 0)}
                    className="print:hidden w-12 text-center border border-slate-200 rounded px-1 py-0.5"
                  />
                </td>
                <td className="border border-slate-900 px-1.5 py-1 text-center font-bold">
                  {efektif}
                </td>
                <td className="border border-slate-900 px-2 py-1 whitespace-pre-line text-left">
                  <span className="hidden print:inline">{r.keterangan}</span>
                  <textarea
                    rows={2}
                    value={r.keterangan}
                    onChange={(e) => updateRow(r.id, 'keterangan', e.target.value)}
                    className="print:hidden w-full border border-slate-200 rounded px-1 py-0.5 text-[10pt]"
                  />
                </td>
              </tr>
            );
          })}
          <tr className="font-bold bg-slate-100">
            <td colSpan={2} className="border border-slate-900 px-2 py-1 text-center">
              JUMLAH
            </td>
            <td className="border border-slate-900 px-1.5 py-1 text-center">{totalMinggu}</td>
            <td className="border border-slate-900 px-1.5 py-1 text-center">
              {totalTidakEfektif}
            </td>
            <td className="border border-slate-900 px-1.5 py-1 text-center">{totalEfektif}</td>
            <td className="border border-slate-900 px-2 py-1" />
          </tr>
        </tbody>
      </table>
      </div>

      <div className="text-[10pt] print:text-[9.5pt] text-slate-900 leading-snug break-inside-avoid">
        <p className="font-bold mb-1">Jumlah Minggu Yang Efektif</p>
        <table className="border-none w-auto">
          <tbody>
            <tr>
              <td className="pr-2 py-0.5 border-none">1)</td>
              <td className="pr-4 py-0.5 border-none">Jumlah minggu yang efektif</td>
              <td className="pr-2 py-0.5 border-none">:</td>
              <td className="pr-4 py-0.5 border-none">{totalEfektif} Minggu</td>
              <td className="py-0.5 border-none" />
            </tr>
            <tr>
              <td className="pr-2 py-0.5 border-none">2)</td>
              <td className="pr-4 py-0.5 border-none">Jumlah jam pelajaran yang efektif</td>
              <td className="pr-2 py-0.5 border-none">:</td>
              <td className="pr-4 py-0.5 border-none">
                {totalEfektif} Minggu × {jpPerMinggu} Jam Pel.
              </td>
              <td className="py-0.5 border-none">= {jamEfektifKotor} Jam Pelajaran</td>
            </tr>
            <tr>
              <td className="pr-2 py-0.5 border-none">3)</td>
              <td className="pr-4 py-0.5 border-none">Cadangan</td>
              <td className="pr-2 py-0.5 border-none">:</td>
              <td className="pr-4 py-0.5 border-none">{cadanganMinggu} Minggu</td>
              <td className="py-0.5 border-none">= {jamCadangan} Jam Pelajaran</td>
            </tr>
            <tr className="font-bold">
              <td className="pr-2 py-0.5 border-none">4)</td>
              <td className="pr-4 py-0.5 border-none">Jumlah Jam Efektif</td>
              <td className="pr-2 py-0.5 border-none">:</td>
              <td className="pr-4 py-0.5 border-none">
                {mingguEfektifBersih} Minggu × {jpPerMinggu} Jam Pel.
              </td>
              <td className="py-0.5 border-none">= {jamEfektifBersih} Jam Pelajaran</td>
            </tr>
          </tbody>
        </table>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-4 print:pt-3 mt-2"
      />
    </section>
  );
};

/* ==================== 5. PROGRAM TAHUNAN (PROTA) ==================== */
export const ProtaSection: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: string;
  academicYear: string;
  reportDate: string;
  cpSummaries: CpElementSummary[];
  items: ProtaItem[];
  attachment: UploadedSheetData | null;
  onChangeItems: (next: ProtaItem[]) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  cpSummaries,
  items,
  attachment,
  onChangeItems,
  onChangeAttachment,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title="Program Tahunan (Prota)"
        description="Upload PDF/Excel Prota jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  const ganjil = items.filter((i) => i.semester === 'Ganjil');
  const genap = items.filter((i) => i.semester === 'Genap');

  const addItem = (sem: 'Ganjil' | 'Genap') => {
    onChangeItems([
      ...items,
      {
        id: `prota-${Date.now()}`,
        semester: sem,
        materi: 'Materi Baru',
        alokasiWaktu: '6 JP',
        tujuanPembelajaran: ['Tuliskan tujuan pembelajaran di sini...'],
      },
    ]);
  };

  const renderGroup = (label: string, group: ProtaItem[]) => (
    <>
      <tbody className="keep-together">
        <tr className="bg-slate-200/90 font-bold">
          <td colSpan={3} className="border border-slate-900 px-2 py-1 uppercase print-keep-with-next">
            {label}
          </td>
        </tr>
      </tbody>
      {group.map((item) => (
        <tbody key={item.id} className="keep-together break-inside-avoid">
          {item.tujuanPembelajaran.map((tp, tIdx) => (
            <tr key={`${item.id}-${tIdx}`}>
              <td className="border border-slate-900 px-2 py-1 align-top leading-snug text-left">
                <span className="hidden print:inline">{tp}</span>
                <textarea
                  rows={2}
                  value={tp}
                  onChange={(e) => {
                    const nextTps = [...item.tujuanPembelajaran];
                    nextTps[tIdx] = e.target.value;
                    onChangeItems(
                      items.map((x) =>
                        x.id === item.id ? { ...x, tujuanPembelajaran: nextTps } : x
                      )
                    );
                  }}
                  className="print:hidden w-full border border-slate-200 rounded px-1.5 py-1 text-[10pt]"
                />
              </td>
              {tIdx === 0 && (
                <>
                  <td
                    rowSpan={item.tujuanPembelajaran.length}
                    className="border border-slate-900 px-2 py-1 align-top text-center font-semibold"
                  >
                    <span className="hidden print:inline">{item.materi}</span>
                    <input
                      type="text"
                      value={item.materi}
                      onChange={(e) =>
                        onChangeItems(
                          items.map((x) =>
                            x.id === item.id ? { ...x, materi: e.target.value } : x
                          )
                        )
                      }
                      className="print:hidden w-full text-center border border-slate-200 rounded px-1 py-0.5 text-[10pt]"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeItems(items.filter((x) => x.id !== item.id))}
                      className="print:hidden mt-2 inline-flex items-center gap-1 text-[10px] text-rose-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus Materi
                    </button>
                  </td>
                  <td
                    rowSpan={item.tujuanPembelajaran.length}
                    className="border border-slate-900 px-1.5 py-1 align-top text-center font-bold"
                  >
                    <span className="hidden print:inline">{item.alokasiWaktu}</span>
                    <input
                      type="text"
                      value={item.alokasiWaktu}
                      onChange={(e) =>
                        onChangeItems(
                          items.map((x) =>
                            x.id === item.id ? { ...x, alokasiWaktu: e.target.value } : x
                          )
                        )
                      }
                      className="print:hidden w-14 text-center border border-slate-200 rounded px-1 py-0.5 text-[10pt]"
                    />
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      ))}
    </>
  );

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label="Program Tahunan (Prota)"
        hasAttachment={false}
        extra={
          <>
            <button
              type="button"
              onClick={() => addItem('Ganjil')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Materi Ganjil
            </button>
            <button
              type="button"
              onClick={() => addItem('Genap')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Materi Genap
            </button>
            <UploadMiniButton onUploaded={onChangeAttachment} />
          </>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={['PROGRAM TAHUNAN', `TAHUN AJARAN ${academicYear}`]}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase/Kelas', value: faseKelas },
        ]}
      />

      <CpSummaryBlock items={cpSummaries} compact />

      <div className="overflow-x-auto print:overflow-visible">
      <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[8.8pt] print:leading-tight text-slate-900 table-fixed">
        <colgroup>
          <col style={{ width: '68%' }} />
          <col style={{ width: '20%' }} />
          <col style={{ width: '12%' }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-2 py-1 text-center">
              Tujuan Pembelajaran
            </th>
            <th className="border border-slate-900 px-2 py-1 text-center">
              Materi
            </th>
            <th className="border border-slate-900 px-1.5 py-1 text-center">
              Alokasi Waktu
            </th>
          </tr>
        </thead>
        {renderGroup('SEMESTER GANJIL', ganjil)}
        {renderGroup('SEMESTER GENAP', genap)}
      </table>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-5 print:pt-4"
      />
    </section>
  );
};

/* ==================== 6. PROGRAM SEMESTER (PROMES) — LANDSCAPE ==================== */
export const PromesSection: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  reportDate: string;
  cpSummaries: CpElementSummary[];
  items: PromesItem[];
  cadanganWeeks: string[];
  textDir: PromesTextDir;
  catatan: string;
  cadanganJp: number;
  attachment: UploadedSheetData | null;
  onChangeItems: (next: PromesItem[]) => void;
  onChangeCadanganWeeks: (next: string[]) => void;
  onChangeTextDir: (dir: PromesTextDir) => void;
  onChangeCatatan: (val: string) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  cpSummaries,
  items,
  cadanganWeeks,
  textDir,
  catatan,
  cadanganJp,
  attachment,
  onChangeItems,
  onChangeCadanganWeeks,
  onChangeTextDir,
  onChangeCatatan,
  onChangeAttachment,
  className = '',
}) => {
  const [brushMode, setBrushMode] = useState<'cycle' | PromesWeekTone>('cycle');

  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );
  const months = semester === 'Ganjil' ? MONTHS_GANJIL : MONTHS_GENAP;

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title={`Program Semester (Promes) - ${semester}`}
        description="Upload PDF/Excel Promes jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  const normCadangan = Array.from({ length: 30 }, (_, idx) => cadanganWeeks[idx] || '');

  const colTotals = Array.from({ length: 30 }, (_, colIdx) =>
    items.reduce((sum, row) => {
      const cell = row.weeks[colIdx];
      const n = Number(cell?.value);
      return sum + (cell?.tone === 'efektif' && !Number.isNaN(n) ? n : 0);
    }, 0)
  );
  const totalEfektifJp = colTotals.reduce((a, b) => a + b, 0);

  const cadanganColNums = normCadangan.map((v) => {
    const n = Number(String(v).trim());
    return String(v).trim() !== '' && !Number.isNaN(n) && n > 0 ? n : 0;
  });
  const hasAnyCadanganInput = normCadangan.some((v) => String(v).trim() !== '');
  const sumCadanganCols = cadanganColNums.reduce((a, b) => a + b, 0);
  const effectiveCadanganJp = hasAnyCadanganInput ? sumCadanganCols : cadanganJp;

  // Determine which month/week columns have content so empty weeks are omitted in PDF
  const rawMonthGroups = months
    .map((month, mIdx) => {
      const weeks = [1, 2, 3, 4, 5]
        .map((wNum, wOffset) => ({
          wNum,
          colIdx: mIdx * 5 + wOffset,
        }))
        .filter(({ colIdx }) => {
          const anyRowFilled = items.some((row) => {
            const c = row.weeks[colIdx];
            return (c?.value || '').trim() !== '' || (c?.tone || '') !== '';
          });
          const anyCadanganFilled = (normCadangan[colIdx] || '').trim() !== '';
          return anyRowFilled || anyCadanganFilled;
        });
      return { month, weeks };
    })
    .filter((g) => g.weeks.length > 0);

  const printMonthGroups =
    rawMonthGroups.length > 0
      ? rawMonthGroups
      : months.map((month, mIdx) => ({
          month,
          weeks: [1, 2, 3, 4, 5].map((wNum, wOffset) => ({
            wNum,
            colIdx: mIdx * 5 + wOffset,
          })),
        }));

  const printCols = printMonthGroups.flatMap((g) => g.weeks.map((w) => w.colIdx));
  const printWeekCount = Math.max(printCols.length, 1);
  // Keep week columns compact (2.1%–3.0% width) when empty weeks are hidden so ATP gets extra room
  const printWeekWidthNum = Math.min(3.0, Math.max(2.1, 63 / printWeekCount));
  const printAwWidthNum = 5.5;
  const printAtpWidthNum = Math.max(30, 100 - printAwWidthNum - printWeekWidthNum * printWeekCount);
  const printWeekWidthPct = printWeekWidthNum.toFixed(3);
  const printAwWidthPct = printAwWidthNum.toFixed(3);
  const printAtpWidthPct = printAtpWidthNum.toFixed(3);

  const getCellTextClass = (val: string) => {
    const trimmed = (val || '').trim();
    if (!trimmed) return '';
    if (textDir === 'vertical-bt') return 'promes-vertical-bt';
    if (textDir === 'vertical-tb') return 'promes-vertical-tb';
    if (textDir === 'horizontal') return 'block break-words leading-tight';
    // auto: keep short values (like 3, 6, STS, SAS) horizontal; rotate longer activity names vertically
    return trimmed.length > 3 ? 'promes-vertical-bt' : 'block leading-tight';
  };

  const cycleCell = (itemId: string, wIdx: number) => {
    onChangeItems(
      items.map((item) => {
        if (item.id !== itemId) return item;
        const weeks = [...item.weeks];
        const curr = weeks[wIdx] || { value: '', tone: '' as PromesWeekTone };
        const nextTone: PromesWeekTone =
          brushMode === 'cycle'
            ? NEXT_TONE[curr.tone] || ''
            : curr.tone === brushMode
            ? ''
            : brushMode;
        const presetDefault =
          TONE_OPTIONS.find((o) => o.tone === nextTone)?.defaultVal || '';
        const nextVal =
          nextTone === ''
            ? ''
            : curr.value.trim() !== ''
            ? curr.value
            : presetDefault;
        weeks[wIdx] = { tone: nextTone, value: nextVal };
        return { ...item, weeks };
      })
    );
  };

  const addPromesItem = () => {
    onChangeItems([
      ...items,
      {
        id: `promes-${Date.now()}`,
        semester,
        judulMateri: 'Materi Baru',
        tujuanPembelajaran: ['Tuliskan tujuan pembelajaran di sini...'],
        alokasiWaktu: '6 JP',
        weeks: Array.from({ length: 30 }, () => ({ value: '', tone: '' as const })),
      },
    ]);
  };

  const updateCellValue = (itemId: string, wIdx: number, value: string) => {
    onChangeItems(
      items.map((item) => {
        if (item.id !== itemId) return item;
        const weeks = [...item.weeks];
        const curr = weeks[wIdx] || { value: '', tone: '' as const };
        weeks[wIdx] = { ...curr, value };
        return { ...item, weeks };
      })
    );
  };

  const updateCadanganCell = (colIdx: number, value: string) => {
    const next = [...normCadangan];
    next[colIdx] = value;
    onChangeCadanganWeeks(next);
  };

  return (
    <section className={`report-sub-section report-landscape-section ${className}`}>
      <SectionToolbarToggle
        label={`Program Semester (Promes) - ${semester} (Lanskap)`}
        hasAttachment={false}
        extra={
          <>
            <button
              type="button"
              onClick={addPromesItem}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Materi
            </button>
            <UploadMiniButton onUploaded={onChangeAttachment} />
          </>
        }
      />

      {/* Brush Palette & Print Orientation Controls */}
      <div className="print:hidden mb-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 font-sans text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-700 mr-1">Pilih Warna Kuas:</span>
          <button
            type="button"
            onClick={() => setBrushMode('cycle')}
            className={`px-2 py-1 rounded-md border font-semibold cursor-pointer ${
              brushMode === 'cycle'
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            Putar Otomatis
          </button>
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.tone || 'empty'}
              type="button"
              onClick={() => setBrushMode(opt.tone)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border cursor-pointer ${
                brushMode === opt.tone
                  ? 'ring-2 ring-blue-600 border-blue-600 bg-white font-bold text-slate-900'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className={`w-3 h-3 rounded-xs border inline-block ${opt.swatch}`} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-semibold text-slate-700">Arah Teks Kolom Minggu (PDF):</label>
            <select
              value={textDir}
              onChange={(e) => onChangeTextDir(e.target.value as PromesTextDir)}
              className="px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-900 font-medium"
            >
              <option value="auto">Otomatis (Vertikal jika teks panjang)</option>
              <option value="vertical-bt">Vertikal (Bawah → Atas)</option>
              <option value="vertical-tb">Vertikal (Atas → Bawah)</option>
              <option value="horizontal">Horizontal biasa</option>
            </select>
          </div>
          <span className="text-slate-500">
            Minggu yang kosong di semua baris otomatis <strong>disembunyikan</strong> saat simpan PDF.
          </span>
        </div>
      </div>

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={['PROGRAM SEMESTER', `TAHUN AJARAN ${academicYear}`]}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase/Kelas', value: faseKelas },
          { label: 'Semester', value: semester },
        ]}
      />

      <CpSummaryBlock items={cpSummaries} compact />

      {/* Screen Editable Table (shows all 30 weeks so any week can be filled) */}
      <div className="print:hidden overflow-x-auto">
        <table className="w-full min-w-[1200px] border-collapse border border-slate-900 text-[8.5pt] text-slate-900 table-fixed">
          <colgroup>
            <col style={{ width: '24%' }} />
            <col style={{ width: '4.5%' }} />
            {Array.from({ length: 30 }).map((_, idx) => (
              <col key={idx} style={{ width: '2.383%' }} />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-sky-100">
              <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center">
                Alur Tujuan Pembelajaran (ATP) / Materi Pembelajaran
              </th>
              <th rowSpan={2} className="border border-slate-900 px-0.5 py-1 text-center">
                AW (JP)
              </th>
              {months.map((m) => (
                <th
                  key={m}
                  colSpan={5}
                  className="border border-slate-900 px-0.5 py-0.5 text-center"
                >
                  {m}
                </th>
              ))}
            </tr>
            <tr className="bg-sky-50">
              {months.map((m) =>
                [1, 2, 3, 4, 5].map((w) => (
                  <th key={`${m}-${w}`} className="border border-slate-900 px-0 py-0.5 text-center">
                    {w}
                  </th>
                ))
              )}
            </tr>
          </thead>
          {items.map((item) => (
            <tbody key={item.id}>
              <tr className="bg-slate-100 font-bold">
                <td colSpan={32} className="border border-slate-900 px-2 py-0.5 text-blue-950">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={item.judulMateri}
                      onChange={(e) =>
                        onChangeItems(
                          items.map((x) =>
                            x.id === item.id ? { ...x, judulMateri: e.target.value } : x
                          )
                        )
                      }
                      className="flex-1 min-w-0 font-bold text-[9pt] text-blue-950 bg-white border border-slate-300 rounded px-2 py-0.5"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeItems(items.filter((x) => x.id !== item.id))}
                      className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus Materi
                    </button>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-1.5 py-1 align-top leading-snug break-words text-left">
                  <div className="space-y-1">
                    {item.tujuanPembelajaran.map((tp, idx) => (
                      <div key={idx} className="flex items-start gap-1">
                        <span className="text-[8.5pt] text-slate-500 pt-1 shrink-0">
                          {idx + 1}.
                        </span>
                        <textarea
                          rows={2}
                          value={tp}
                          onChange={(e) => {
                            const nextTps = [...item.tujuanPembelajaran];
                            nextTps[idx] = e.target.value;
                            onChangeItems(
                              items.map((x) =>
                                x.id === item.id ? { ...x, tujuanPembelajaran: nextTps } : x
                              )
                            );
                          }}
                          className="flex-1 min-w-0 border border-slate-200 rounded px-1.5 py-0.5 text-[8.5pt] leading-snug bg-white"
                        />
                        {item.tujuanPembelajaran.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextTps = item.tujuanPembelajaran.filter((_, i) => i !== idx);
                              onChangeItems(
                                items.map((x) =>
                                  x.id === item.id ? { ...x, tujuanPembelajaran: nextTps } : x
                                )
                              );
                            }}
                            title="Hapus baris TP"
                            className="p-0.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer shrink-0 mt-0.5"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onChangeItems(
                          items.map((x) =>
                            x.id === item.id
                              ? {
                                  ...x,
                                  tujuanPembelajaran: [...x.tujuanPembelajaran, ''],
                                }
                              : x
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Tambah TP
                    </button>
                  </div>
                </td>
                <td className="border border-slate-900 px-1 py-1.5 align-top text-center font-bold">
                  <input
                    type="text"
                    value={item.alokasiWaktu}
                    onChange={(e) =>
                      onChangeItems(
                        items.map((x) =>
                          x.id === item.id ? { ...x, alokasiWaktu: e.target.value } : x
                        )
                      )
                    }
                    className="w-full text-center border border-slate-200 rounded px-0.5 py-0.5 text-[8.5pt] bg-white"
                  />
                </td>
                {item.weeks.map((cell, wIdx) => (
                  <td
                    key={wIdx}
                    onClick={() => cycleCell(item.id, wIdx)}
                    title="Klik area sel untuk ganti warna; klik teks untuk ubah isian"
                    className={`border border-slate-900 px-0.5 py-1 text-center align-middle cursor-pointer ${TONE_BG[cell.tone] || 'bg-white'}`}
                  >
                    <input
                      type="text"
                      value={cell.value}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => updateCellValue(item.id, wIdx, e.target.value)}
                      title="Ketik angka JP atau nama kegiatan (pada PDF teks panjang otomatis vertikal)"
                      className="w-full text-center bg-transparent focus:bg-white/90 focus:text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-0 py-0.5 text-[7.5pt] leading-tight"
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          ))}
          <tbody>
            <tr className="font-bold bg-slate-200">
              <td className="border border-slate-900 px-2 py-1">Jumlah Jam Efektif</td>
              <td className="border border-slate-900 px-1 py-1 text-center">
                {totalEfektifJp} JP
              </td>
              {colTotals.map((t, i) => (
                <td key={i} className="border border-slate-900 px-0.5 py-1 text-center">
                  {t > 0 ? t : ''}
                </td>
              ))}
            </tr>
            <tr className="font-bold bg-slate-100">
              <td className="border border-slate-900 px-2 py-1">
                <div>Jumlah Jam Cadangan</div>
                <div className="text-[7pt] font-normal text-slate-500">
                  Isi angka JP di minggu/bulan cadangan →
                </div>
              </td>
              <td className="border border-slate-900 px-1 py-1 text-center">
                {effectiveCadanganJp} JP
              </td>
              {normCadangan.map((val, colIdx) => {
                const filled = val.trim() !== '';
                return (
                  <td
                    key={colIdx}
                    className={`border border-slate-900 px-0 py-0.5 text-center ${
                      filled ? 'bg-teal-200' : 'bg-white'
                    }`}
                  >
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => updateCadanganCell(colIdx, e.target.value)}
                      title="Isi jam cadangan pada minggu ini (mis. 3)"
                      className="w-full text-center bg-transparent focus:bg-white focus:outline-none focus:ring-1 focus:ring-teal-600 rounded px-0 py-0.5 text-[7.5pt]"
                    />
                  </td>
                );
              })}
            </tr>
            <tr className="font-bold bg-slate-200">
              <td className="border border-slate-900 px-2 py-1">
                Jumlah Jam Total Semester {semester}
              </td>
              <td className="border border-slate-900 px-1 py-1 text-center">
                {totalEfektifJp + effectiveCadanganJp} JP
              </td>
              {Array.from({ length: 30 }).map((_, colIdx) => {
                const colSum = colTotals[colIdx] + cadanganColNums[colIdx];
                return (
                  <td key={colIdx} className="border border-slate-900 px-0.5 py-1 text-center">
                    {colSum > 0 ? colSum : ''}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Print / PDF Table (auto-hides completely empty weeks & aligns reserve hours cleanly) */}
      <table className="hidden print:table print-bordered-table w-full border-collapse border border-slate-900 text-[8.5pt] leading-tight text-slate-900 table-fixed">
        <colgroup>
          <col style={{ width: `${printAtpWidthPct}%` }} />
          <col style={{ width: `${printAwWidthPct}%` }} />
          {printCols.map((colIdx) => (
            <col key={colIdx} style={{ width: `${printWeekWidthPct}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr className="bg-sky-100 text-[8pt]">
            <th rowSpan={2} className="border border-slate-900 px-1.5 py-1 text-center">
              Alur Tujuan Pembelajaran (ATP) / Materi Pembelajaran
            </th>
            <th rowSpan={2} className="border border-slate-900 px-0.5 py-1 text-center">
              AW (JP)
            </th>
            {printMonthGroups.map((g) => (
              <th
                key={g.month}
                colSpan={g.weeks.length}
                className="border border-slate-900 px-0.5 py-0.5 text-center leading-tight"
              >
                {g.month}
              </th>
            ))}
          </tr>
          <tr className="bg-sky-50 text-[7.5pt]">
            {printMonthGroups.flatMap((g) =>
              g.weeks.map(({ wNum, colIdx }) => (
                <th key={colIdx} className="border border-slate-900 px-0 py-0.5 text-center">
                  {wNum}
                </th>
              ))
            )}
          </tr>
        </thead>
        {items.map((item) => (
          <tbody key={item.id} className="keep-together break-inside-avoid">
            <tr className="bg-slate-100 font-bold text-[9pt]">
              <td
                colSpan={2 + printCols.length}
                className="border border-slate-900 px-2 py-0.5 text-blue-950"
              >
                {item.judulMateri}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-1.5 py-1 align-top text-[8.5pt] leading-snug break-words text-left">
                <ol className="list-decimal list-outside pl-4 space-y-0.5">
                  {item.tujuanPembelajaran.map((tp, idx) => (
                    <li key={idx} className="text-left">
                      {tp}
                    </li>
                  ))}
                </ol>
              </td>
              <td className="border border-slate-900 px-1 py-1.5 align-top text-center text-[8pt]">
                {item.alokasiWaktu}
              </td>
              {printCols.map((colIdx) => {
                const cell = item.weeks[colIdx] || { value: '', tone: '' as PromesWeekTone };
                return (
                  <td
                    key={colIdx}
                    className={`border border-slate-900 px-0.5 py-1 text-center align-middle ${TONE_BG[cell.tone] || 'bg-white'}`}
                  >
                    <span className={`text-[7.8pt] ${getCellTextClass(cell.value)}`}>
                      {cell.value}
                    </span>
                  </td>
                );
              })}
            </tr>
          </tbody>
        ))}
        <tbody className="keep-together break-inside-avoid text-[8pt]">
          <tr className="bg-slate-200">
            <td className="border border-slate-900 px-2 py-1">Jumlah Jam Efektif</td>
            <td className="border border-slate-900 px-1 py-1 text-center">
              {totalEfektifJp} JP
            </td>
            {printCols.map((colIdx) => (
              <td key={colIdx} className="border border-slate-900 px-0.5 py-1 text-center text-[7.8pt]">
                {colTotals[colIdx] > 0 ? colTotals[colIdx] : ''}
              </td>
            ))}
          </tr>
          <tr className="bg-slate-100">
            <td className="border border-slate-900 px-2 py-1">Jumlah Jam Cadangan</td>
            <td className="border border-slate-900 px-1 py-1 text-center">
              {effectiveCadanganJp} JP
            </td>
            {printCols.map((colIdx) => {
              const v = (normCadangan[colIdx] || '').trim();
              return (
                <td
                  key={colIdx}
                  className={`border border-slate-900 px-0.5 py-1 text-center ${
                    v ? 'bg-teal-200' : ''
                  }`}
                >
                  <span className={`text-[7.8pt] ${getCellTextClass(v)}`}>{v}</span>
                </td>
              );
            })}
          </tr>
          <tr className="bg-slate-200">
            <td className="border border-slate-900 px-2 py-1">
              Jumlah Jam Total Semester {semester}
            </td>
            <td className="border border-slate-900 px-1 py-1 text-center">
              {totalEfektifJp + effectiveCadanganJp} JP
            </td>
            {printCols.map((colIdx) => {
              const colSum = colTotals[colIdx] + cadanganColNums[colIdx];
              return (
                <td key={colIdx} className="border border-slate-900 px-0.5 py-1 text-center text-[7.8pt]">
                  {colSum > 0 ? colSum : ''}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>

      <div className="print-keep-with-next break-before-avoid mt-2 italic text-[9pt] print:text-[8.5pt] text-slate-800">
        <span className="hidden print:inline">{catatan}</span>
        <input
          type="text"
          value={catatan}
          onChange={(e) => onChangeCatatan(e.target.value)}
          className="print:hidden w-full max-w-md border border-slate-200 rounded px-2 py-1 text-[9pt] not-italic"
        />
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-4 print:pt-3"
      />
    </section>
  );
};

/* ==================== 7. CP & ATP (LANDSCAPE) ==================== */
export const CpAtpSection: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: string;
  academicYear: string;
  reportDate: string;
  cpSummaries: CpElementSummary[];
  rows: AtpRow[];
  attachment: UploadedSheetData | null;
  onChangeRows: (next: AtpRow[]) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  cpSummaries,
  rows,
  attachment,
  onChangeRows,
  onChangeAttachment,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title="Capaian Pembelajaran dan ATP (CP-ATP)"
        description="Upload PDF/Excel CP-ATP jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  const updateRow = (id: string, field: keyof AtpRow, val: string) => {
    onChangeRows(rows.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  return (
    <section className={`report-sub-section report-landscape-section ${className}`}>
      <SectionToolbarToggle
        label="Capaian Pembelajaran & Alur Tujuan Pembelajaran (CP-ATP) (Lanskap)"
        hasAttachment={false}
        extra={
          <>
          <button
            type="button"
            onClick={() =>
              onChangeRows([
                ...rows,
                {
                  id: `atp-${Date.now()}`,
                  elemen: 'Terampil Bergerak',
                  tujuanPembelajaran: '',
                  kktp: '',
                  materi: '',
                  asesmen: '',
                  kegiatanPembelajaran: '',
                  dimensiProfil: '',
                  kerangkaPembelajaran: '',
                  alokasiWaktu: '',
                },
              ])
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Baris ATP
          </button>
          <UploadMiniButton onUploaded={onChangeAttachment} />
          </>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={['ALUR TUJUAN PEMBELAJARAN (ATP)', 'MATA PELAJARAN: PJOK (BSKAP NOMOR 046/H/KR/2025)']}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase/Kelas', value: faseKelas },
          { label: 'Tahun Ajaran', value: academicYear },
        ]}
      />

      <CpSummaryBlock items={cpSummaries} compact />

      <div className="overflow-x-auto print:overflow-visible">
        <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[8.5pt] print:text-[7.2pt] print:leading-tight text-slate-900 table-fixed print:table-fixed break-words">
          <colgroup>
            <col style={{ width: '9%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '6%' }} />
          </colgroup>
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-1 py-1 text-center">
                Capaian Pembelajaran (Elemen)
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                Tujuan Pembelajaran
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">Materi/Topik</th>
              <th className="border border-slate-900 px-1 py-1 text-center">Asesmen</th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                Kegiatan Pembelajaran
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                8 Dimensi Profil Lulusan
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                Kerangka Pembelajaran
              </th>
              <th className="border border-slate-900 px-1 py-1 text-center">
                Alokasi Waktu
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="break-inside-avoid">
                {(
                  [
                    'elemen',
                    'tujuanPembelajaran',
                    'kktp',
                    'materi',
                    'asesmen',
                    'kegiatanPembelajaran',
                    'dimensiProfil',
                    'kerangkaPembelajaran',
                    'alokasiWaktu',
                  ] as (keyof AtpRow)[]
                ).map((field) => (
                  <td
                    key={field}
                    className={`border border-slate-900 px-1 py-1 align-top break-words ${
                      field === 'alokasiWaktu' ? 'text-center font-bold' : 'text-left'
                    } ${field === 'elemen' ? 'font-bold' : ''}`}
                  >
                    {field === 'alokasiWaktu' || field === 'elemen' ? (
                      <span className="hidden print:inline">{r[field]}</span>
                    ) : (
                      <FormattedManualText text={r[field]} align="left" className="hidden print:block" />
                    )}
                    <textarea
                      rows={3}
                      value={r[field]}
                      onChange={(e) => updateRow(r.id, field, e.target.value)}
                      className="print:hidden w-full border border-slate-200 rounded px-1 py-0.5 text-[9.5pt]"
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
        className="pt-6"
      />
    </section>
  );
};

/* ==================== 8. MODUL AJAR ==================== */
export const ModulAjarSectionView: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: string;
  academicYear: string;
  reportDate: string;
  modulTitle: string;
  modulAlokasiWaktu: string;
  rows: ModulAjarSection[];
  attachment: UploadedSheetData | null;
  onChangeField: (field: 'modulTitle' | 'modulAlokasiWaktu', val: string) => void;
  onChangeRows: (next: ModulAjarSection[]) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  modulTitle,
  modulAlokasiWaktu,
  rows,
  attachment,
  onChangeField,
  onChangeRows,
  onChangeAttachment,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );
  const teacherDisplay = formatPersonName(settings.teacherName, '-');

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title="Modul Ajar"
        description="Upload PDF/Excel Modul Ajar jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label="Modul Ajar"
        hasAttachment={false}
        extra={
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <input
              type="text"
              value={modulTitle}
              onChange={(e) => onChangeField('modulTitle', e.target.value)}
              placeholder="Judul Modul"
              className="px-2 py-1 border border-slate-300 rounded bg-white"
            />
            <input
              type="text"
              value={modulAlokasiWaktu}
              onChange={(e) => onChangeField('modulAlokasiWaktu', e.target.value)}
              placeholder="Alokasi Waktu"
              className="px-2 py-1 border border-slate-300 rounded bg-white w-36"
            />
            <UploadMiniButton onUploaded={onChangeAttachment} />
          </div>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={['MODUL AJAR', modulTitle]}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase / Kelas', value: faseKelas },
          { label: 'Semester', value: semester },
          { label: 'Alokasi Waktu', value: modulAlokasiWaktu },
          { label: 'Nama Penyusun', value: teacherDisplay },
        ]}
      />

      <div className="overflow-x-auto print:overflow-visible">
      <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[8.8pt] print:leading-snug text-slate-900 table-fixed">
        <colgroup>
          <col style={{ width: '24%' }} />
          <col style={{ width: '76%' }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-2 py-1 text-center">
              Komponen
            </th>
            <th className="border border-slate-900 px-2 py-1 text-center">Uraian</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="break-inside-avoid">
              <td className="border border-slate-900 px-2 py-1.5 font-bold align-top text-left">
                {r.komponen}
              </td>
              <td className="border border-slate-900 px-2 py-1.5 align-top leading-snug text-left">
                <FormattedManualText text={r.uraian} align="left" className="hidden print:block" />
                <textarea
                  rows={5}
                  value={r.uraian}
                  onChange={(e) =>
                    onChangeRows(
                      rows.map((x) => (x.id === r.id ? { ...x, uraian: e.target.value } : x))
                    )
                  }
                  className="print:hidden w-full border border-slate-200 rounded px-2 py-1 text-[11pt]"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-6"
      />
    </section>
  );
};

/* ==================== 9. LEMBAR KERJA MURID (LKM) ==================== */
export const LkmSectionView: React.FC<{
  settings: AppSettings;
  state: PlanningReportState;
  semester: string;
  academicYear: string;
  reportDate: string;
  onChange: (partial: Partial<PlanningReportState>) => void;
  className?: string;
}> = ({ settings, state, semester, academicYear, reportDate, onChange, className = '' }) => {
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  if (state.lkmAttachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title="Lembar Kerja Murid (LKM)"
        description="Upload PDF/Excel LKM jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={state.lkmAttachment}
        allowPdf
        hideTemplateDownload
        onChange={(next) => onChange({ lkmAttachment: next })}
        className={className}
      />
    );
  }

  const updatePeerRow = (id: string, val: string) => {
    onChange({
      lkmPeerRows: state.lkmPeerRows.map((r) => (r.id === id ? { ...r, indikator: val } : r)),
    });
  };

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label="Lembar Kerja Murid (LKM)"
        hasAttachment={false}
        extra={
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <input
              type="text"
              value={state.lkmMateri}
              onChange={(e) => onChange({ lkmMateri: e.target.value })}
              placeholder="Materi"
              className="px-2 py-1 border border-slate-300 rounded bg-white"
            />
            <input
              type="text"
              value={state.lkmAlokasiWaktu}
              onChange={(e) => onChange({ lkmAlokasiWaktu: e.target.value })}
              placeholder="Alokasi Waktu"
              className="px-2 py-1 border border-slate-300 rounded bg-white w-32"
            />
            <UploadMiniButton onUploaded={(next) => onChange({ lkmAttachment: next })} />
          </div>
        }
      />

      <PlanningPrintHeader
        settings={settings}
        titleLines={['LEMBAR KERJA MURID (LKM)']}
        showKop={false}
      />

      <PlanningIdentityTable
        rows={[
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Materi', value: state.lkmMateri },
          { label: 'Fase/Kelas', value: state.faseKelas },
          { label: 'Alokasi Waktu', value: state.lkmAlokasiWaktu },
        ]}
      />

      <div className="space-y-3 text-[10.5pt] print:text-[9.8pt] text-slate-900 leading-snug">
        <div>
          <h3 className="font-bold uppercase mb-1">A. IDENTITAS MURID</h3>
          <table className="report-identity border-none text-[10.5pt] print:text-[9.8pt]">
            <tbody>
              {['Nama', 'Kelas', 'No Absen', 'Kelompok', 'Hari/Tanggal'].map((lbl) => (
                <tr key={lbl}>
                  <td className="pr-4 py-0.5 border-none w-36">{lbl}</td>
                  <td className="pr-2 py-0.5 border-none w-3">:</td>
                  <td className="py-0.5 border-none">................................................</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h3 className="font-bold uppercase mb-1">B. RINGKASAN MATERI</h3>
          <FormattedManualText text={state.lkmRingkasan} className="hidden print:block" />
          <textarea
            rows={5}
            value={state.lkmRingkasan}
            onChange={(e) => onChange({ lkmRingkasan: e.target.value })}
            className="print:hidden w-full border border-slate-300 rounded p-2 text-[11pt]"
          />
        </div>

        <div>
          <h3 className="font-bold uppercase mb-1">
            C. AKTIVITAS PRAKTIK (PENYELIDIKAN MANDIRI &amp; KELOMPOK)
          </h3>
          <FormattedManualText text={state.lkmAktivitas} className="hidden print:block" />
          <textarea
            rows={4}
            value={state.lkmAktivitas}
            onChange={(e) => onChange({ lkmAktivitas: e.target.value })}
            className="print:hidden w-full border border-slate-300 rounded p-2 text-[11pt]"
          />
        </div>

        <div>
          <h3 className="font-bold uppercase mb-1">
            D. LEMBAR ANALISIS &amp; DISKUSI KELOMPOK
          </h3>
          <FormattedManualText text={state.lkmAnalisis} className="hidden print:block" />
          <textarea
            rows={4}
            value={state.lkmAnalisis}
            onChange={(e) => onChange({ lkmAnalisis: e.target.value })}
            className="print:hidden w-full border border-slate-300 rounded p-2 text-[11pt]"
          />
        </div>

        <div>
          <h3 className="font-bold uppercase mb-1">
            E. REFLEKSI DIRI &amp; PENILAIAN SEJAWAT
          </h3>
          <p className="mb-1">
            Isilah tabel di bawah ini secara jujur dengan memberikan tanda centang (√) pada kolom Skor yang sesuai.
            <br />
            <span className="italic">
              Keterangan Skor: 3 = Baik/Sesuai, 2 = Cukup/Kurang Konsisten, 1 = Perlu Perbaikan
            </span>
          </p>
          <div className="overflow-x-auto print:overflow-visible">
          <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[9pt] print:leading-tight">
            <thead>
              <tr className="bg-slate-800 text-white print:bg-slate-200 print:text-slate-900">
                <th className="border border-slate-900 px-1.5 py-1 text-center w-9">No</th>
                <th className="border border-slate-900 px-2 py-1 text-left">
                  Indikator Gerakan yang Diamati
                </th>
                <th className="border border-slate-900 px-1.5 py-1 text-center w-12">Skor 3</th>
                <th className="border border-slate-900 px-1.5 py-1 text-center w-12">Skor 2</th>
                <th className="border border-slate-900 px-1.5 py-1 text-center w-12">Skor 1</th>
                <th className="border border-slate-900 px-2 py-1 text-center w-32">
                  Catatan Koreksi
                </th>
              </tr>
            </thead>
            <tbody>
              {state.lkmPeerRows.map((row: LkmPeerRow, idx: number) => (
                <tr key={row.id}>
                  <td className="border border-slate-900 px-2 py-1.5 text-center">{idx + 1}</td>
                  <td className="border border-slate-900 px-2 py-1.5">
                    <span className="hidden print:inline">{row.indikator}</span>
                    <input
                      type="text"
                      value={row.indikator}
                      onChange={(e) => updatePeerRow(row.id, e.target.value)}
                      className="print:hidden w-full border border-slate-200 rounded px-1.5 py-0.5 text-[11pt]"
                    />
                  </td>
                  <td className="border border-slate-900 px-2 py-1.5" />
                  <td className="border border-slate-900 px-2 py-1.5" />
                  <td className="border border-slate-900 px-2 py-1.5" />
                  <td className="border border-slate-900 px-2 py-1.5" />
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-6"
      />
    </section>
  );
};

/* ==================== 10. KKTP ==================== */
export const KktpSectionView: React.FC<{
  settings: AppSettings;
  faseKelas: string;
  semester: 'Ganjil' | 'Genap';
  academicYear: string;
  reportDate: string;
  cpSummaries: CpElementSummary[];
  items: KktpItem[];
  attachment: UploadedSheetData | null;
  onChangeItems: (next: KktpItem[]) => void;
  onChangeAttachment: (next: UploadedSheetData | null) => void;
  className?: string;
}> = ({
  settings,
  faseKelas,
  semester,
  academicYear,
  reportDate,
  cpSummaries,
  items,
  attachment,
  onChangeItems,
  onChangeAttachment,
  className = '',
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  if (attachment) {
    return (
      <SpreadsheetUploadSection
        sectionKey="lampiran_umum"
        title={`KKTP (${semester})`}
        description="Upload PDF/Excel KKTP jika ingin menggunakan file sendiri."
        settings={{ ...settings, academicYear }}
        semester={semester}
        reportDate={reportDate}
        data={attachment}
        allowPdf
        hideTemplateDownload
        onChange={onChangeAttachment}
        className={className}
      />
    );
  }

  const filtered = items.filter((i) => i.semester === semester);

  return (
    <section className={`report-sub-section report-portrait-section ${className}`}>
      <SectionToolbarToggle
        label={`Kriteria Ketercapaian Tujuan Pembelajaran (KKTP) - ${semester}`}
        hasAttachment={false}
        extra={<UploadMiniButton onUploaded={onChangeAttachment} />}
      />

      <PlanningPrintHeader
        settings={settings}
        compact
        titleLines={[
          'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)',
          `MATA PELAJARAN ${subjectDisplay.toUpperCase()}`,
        ]}
      />

      <PlanningIdentityTable
        compact
        rows={[
          { label: 'Satuan Pendidikan', value: schoolDisplay },
          { label: 'Mata Pelajaran', value: subjectDisplay },
          { label: 'Fase/Kelas', value: faseKelas },
          { label: 'Semester', value: semester },
          { label: 'Tahun Penyusunan', value: academicYear },
        ]}
      />

      <CpSummaryBlock items={cpSummaries} compact />

      <div className="overflow-x-auto print:overflow-visible">
      <table className="print-bordered-table w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[8.8pt] print:leading-tight text-slate-900 table-fixed">
        <colgroup>
          <col style={{ width: '54%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '11%' }} />
          <col style={{ width: '11%' }} />
          <col style={{ width: '11%' }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-100">
            <th rowSpan={2} className="border border-slate-900 px-2 py-1 text-center">
              Tujuan Pembelajaran
            </th>
            <th colSpan={4} className="border border-slate-900 px-2 py-1 text-center">
              Kriteria Ketercapaian Tujuan Pembelajaran
            </th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-1 py-1 text-center">
              Baru Berkembang
            </th>
            <th className="border border-slate-900 px-1 py-1 text-center">Layak</th>
            <th className="border border-slate-900 px-1 py-1 text-center">Cakap</th>
            <th className="border border-slate-900 px-1 py-1 text-center">Mahir</th>
          </tr>
        </thead>
        {filtered.map((item) => (
          <tbody key={item.id} className="keep-together break-inside-avoid">
            {item.tujuanPembelajaran.map((tp, tIdx) => (
              <tr key={`${item.id}-${tIdx}`}>
                <td className="border border-slate-900 px-2 py-1 align-top leading-snug text-left">
                  {tp}
                </td>
                {tIdx === 0 && (
                  <>
                    <td
                      rowSpan={item.tujuanPembelajaran.length}
                      className="border border-slate-900 px-1 py-1 text-center align-middle"
                    >
                      <span className="hidden print:inline">{item.baruBerkembang}</span>
                      <input
                        type="text"
                        value={item.baruBerkembang}
                        onChange={(e) =>
                          onChangeItems(
                            items.map((x) =>
                              x.id === item.id ? { ...x, baruBerkembang: e.target.value } : x
                            )
                          )
                        }
                        className="print:hidden w-full text-center border border-slate-200 rounded px-0.5 py-0.5 text-[9.5pt]"
                      />
                    </td>
                    <td
                      rowSpan={item.tujuanPembelajaran.length}
                      className="border border-slate-900 px-1 py-1 text-center align-middle"
                    >
                      {item.layak}
                    </td>
                    <td
                      rowSpan={item.tujuanPembelajaran.length}
                      className="border border-slate-900 px-1 py-1 text-center align-middle"
                    >
                      {item.cakap}
                    </td>
                    <td
                      rowSpan={item.tujuanPembelajaran.length}
                      className="border border-slate-900 px-1 py-1 text-center align-middle"
                    >
                      {item.mahir}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      </div>

      {/* Clean Keterangan box below table so borders never break across pages and text never stretches */}
      <div className="mt-3 p-2.5 border border-slate-900 rounded-sm bg-slate-50/70 text-[9.2pt] print:text-[8.8pt] leading-snug text-slate-900 break-inside-avoid">
        <p className="font-bold mb-1">Keterangan Kriteria Ketercapaian:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0.5">
          <div>
            <strong>Baru Berkembang:</strong> Belum Mencapai Ketuntasan, Remedial di Seluruh Bagian
          </div>
          <div>
            <strong>Layak:</strong> Belum Mencapai Ketuntasan, Remedial di Bagian yang Diperlukan
          </div>
          <div>
            <strong>Cakap:</strong> Sudah Mencapai Ketuntasan, Tidak Perlu Remedial
          </div>
          <div>
            <strong>Mahir:</strong> Sudah Mencapai Ketuntasan, Perlu Pengayaan atau Tantangan Lebih
          </div>
        </div>
      </div>

      <OfficialSignatureBlock
        settings={{ ...settings, academicYear }}
        dateStr={reportDate}
        forceLight
        className="pt-5 print:pt-4"
      />
    </section>
  );
};
