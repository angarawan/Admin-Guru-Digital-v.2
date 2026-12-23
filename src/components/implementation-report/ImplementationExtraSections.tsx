import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Upload,
  RefreshCw,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Link2,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  loadExternalGoogleSheet,
  getSavedExternalSheetUrl,
} from '../../services/googleSheetClient';
import {
  AppSettings,
  AttendanceRecord,
  ClassItem,
  MentoringJournal,
  ReflectionCard,
} from '../../types';
import { filesToVisualPages, isPdfFile, isImageFile } from '../../utils/evidenceAttachments';
import { formatIndoDate } from '../../utils/dateFormat';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';

export interface TindakLanjutRow {
  id: string;
  namaMurid: string;
  kelas: string;
  tanggalPenanganan: string;
  jumlahAlpa: string;
  hasilPendampingan: string;
  rencanaTindakLanjut: string;
  keterangan: string;
}

export interface StudentReflectionRow {
  id: string;
  kelas: string;
  nama: string;
  perasaan: string;
  pemahamanMateri: string;
  ketertarikanMetode: string;
  bagianDisukai: string;
  saran: string;
  harapan: string;
}

export interface VisualAttachmentItem {
  id: string;
  dataUrl: string;
  name: string;
}

export interface ImplementationExtrasState {
  tindakLanjutRows: TindakLanjutRow[];
  tindakLanjutDocs: VisualAttachmentItem[];
  umpanBalikDocs: VisualAttachmentItem[];
  refleksiMateri: string;
  refleksiMuridRows: StudentReflectionRow[];
  refleksiSheetUrl?: string;
  refleksiSheetName?: string;
  refleksiCustomHeaders?: string[];
  refleksiCustomRows?: string[][];
  refleksiGuruMateri: string;
  refleksiGuruModel: string;
  refleksiGuruFacts: string;
  refleksiGuruFeelings: string;
  refleksiGuruFindings: string;
  refleksiGuruFuture: string;
  refleksiGuruKesimpulan: string;
  dokumentasiPembelajaran: VisualAttachmentItem[];
}

export const DEFAULT_IMPLEMENTATION_EXTRAS: ImplementationExtrasState = {
  tindakLanjutRows: [],
  tindakLanjutDocs: [],
  umpanBalikDocs: [],
  refleksiMateri: '',
  refleksiMuridRows: [],
  refleksiSheetUrl: '',
  refleksiSheetName: '',
  refleksiCustomHeaders: [],
  refleksiCustomRows: [],
  refleksiGuruMateri: '',
  refleksiGuruModel: '4F (Facts, Feelings, Findings, Future)',
  refleksiGuruFacts: '',
  refleksiGuruFeelings: '',
  refleksiGuruFindings: '',
  refleksiGuruFuture: '',
  refleksiGuruKesimpulan: '',
  dokumentasiPembelajaran: [],
};

const makeId = () => `imp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

interface MultiVisualUploaderProps {
  label: string;
  hint: string;
  items: VisualAttachmentItem[];
  onAddItems: (newItems: VisualAttachmentItem[]) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  maxWidth?: number;
  quality?: number;
}

const MultiVisualUploader: React.FC<MultiVisualUploaderProps> = ({
  label,
  hint,
  items,
  onAddItems,
  onRemoveItem,
  onClearAll,
  maxWidth = 1000,
  quality = 0.72,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const valid = fileList.filter((f) => isImageFile(f) || isPdfFile(f));
    if (valid.length === 0) {
      setErrorMsg('Pilih file gambar (JPG/PNG/WebP) atau dokumen PDF.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await filesToVisualPages(valid, {
        maxPagesPerPdf: 10,
        maxImageWidth: maxWidth,
        scale: 1.25,
        quality,
      });
      if (res.pages.length > 0) {
        onAddItems(
          res.pages.map((pg, idx) => ({
            id: makeId(),
            dataUrl: pg.dataUrl,
            name: res.fileNames[idx] || `Lampiran ${items.length + idx + 1}`,
          }))
        );
      }
      if (res.truncated) {
        setErrorMsg('Sebagian halaman PDF dibatasi agar penyimpanan tetap ringan.');
      }
    } catch {
      setErrorMsg('Gagal memproses file. Pastikan format gambar/PDF valid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="print:hidden bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-800">{label}</p>
          <p className="text-[11px] text-slate-500">{hint}</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*,.pdf,application/pdf"
            className="hidden"
            onChange={handleFiles}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Upload Foto / PDF (Banyak File)
          </button>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Semua ({items.length})
            </button>
          )}
        </div>
      </div>
      {errorMsg && (
        <div className="flex items-center gap-1.5 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};

/* =====================================================================
 * 1. CATATAN TINDAK LANJUT & DOKUMENTASI MURID BERMASALAH (PDF Hal. 1–2)
 * ===================================================================== */
interface TindakLanjutProps {
  state: ImplementationExtrasState;
  onChange: (patch: Partial<ImplementationExtrasState>) => void;
  mentoringJournals: MentoringJournal[];
  attendance: AttendanceRecord[];
  classes: ClassItem[];
  settings: AppSettings;
  reportDate: string;
}

export const CatatanTindakLanjutSection: React.FC<TindakLanjutProps> = ({
  state,
  onChange,
  mentoringJournals,
  attendance,
  classes,
  settings,
  reportDate,
}) => {
  const getClassName = (cid?: string) => classes.find((c) => c.id === cid)?.name || cid || '-';

  const handleSyncFromMentoring = () => {
    const synced: TindakLanjutRow[] = mentoringJournals.map((m) => {
      const alpaCount = attendance.filter(
        (a) => a.studentId === m.studentId && a.status === 'A'
      ).length;
      return {
        id: makeId(),
        namaMurid: m.studentName,
        kelas: getClassName(m.classId),
        tanggalPenanganan: m.date ? formatIndoDate(m.date) : '-',
        jumlahAlpa: alpaCount > 0 ? String(alpaCount) : '-',
        hasilPendampingan: [m.problemDescription, m.identificationResult].filter(Boolean).join('\n'),
        rencanaTindakLanjut: m.mentoringSteps || m.followUp || '',
        keterangan: m.mutualAgreement || m.status || 'Dalam pantauan',
      };
    });
    onChange({ tindakLanjutRows: synced });
  };

  const handleAddRow = () => {
    onChange({
      tindakLanjutRows: [
        ...state.tindakLanjutRows,
        {
          id: makeId(),
          namaMurid: '',
          kelas: '',
          tanggalPenanganan: '',
          jumlahAlpa: '',
          hasilPendampingan: '',
          rencanaTindakLanjut: '',
          keterangan: '',
        },
      ],
    });
  };

  const handleUpdateRow = (id: string, patch: Partial<TindakLanjutRow>) => {
    onChange({
      tindakLanjutRows: state.tindakLanjutRows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const handleDeleteRow = (id: string) => {
    onChange({ tindakLanjutRows: state.tindakLanjutRows.filter((r) => r.id !== id) });
  };

  return (
    <>
      <section className="report-sub-section landscape-section mb-12 print:mb-0">
        <div className="mb-3">
          <img
            src="/assets/kop_sekolah.png"
            alt="Kop Sekolah SMA Negeri 1 Tejakula"
            className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
          />
        </div>

        <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
          CATATAN TINDAK LANJUT BAGI SISWA YANG BERMASALAH DENGAN KEHADIRAN,
          <br />
          ATAU MEMERLUKAN PERHATIAN KHUSUS
        </h2>

        {/* Print-hidden toolbar */}
        <div className="print:hidden flex flex-wrap items-center gap-2 mb-3 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Baris
          </button>
          <button
            type="button"
            onClick={handleSyncFromMentoring}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sinkronkan dari Jurnal Pendampingan ({mentoringJournals.length})
          </button>
          {state.tindakLanjutRows.length > 0 && (
            <button
              type="button"
              onClick={() => onChange({ tindakLanjutRows: [] })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold cursor-pointer ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kosongkan Tabel
            </button>
          )}
        </div>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="print-bordered-table w-full text-[10.5pt] print:text-[8.5pt] print:leading-snug border-collapse border border-slate-900">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-bold text-center">
                <th className="border border-slate-900 px-1.5 py-2 w-8 print:w-6">No</th>
                <th className="border border-slate-900 px-2 py-2 w-32 print:w-28">Nama Murid</th>
                <th className="border border-slate-900 px-1.5 py-2 w-14 print:w-12">Kelas</th>
                <th className="border border-slate-900 px-2 py-2 w-24 print:w-20">
                  Hari/Tanggal Penanganan
                </th>
                <th className="border border-slate-900 px-1.5 py-2 w-20 print:w-16">
                  Jumlah Tanpa Keterangan
                </th>
                <th className="border border-slate-900 px-2.5 py-2">Hasil Pendampingan</th>
                <th className="border border-slate-900 px-2.5 py-2 w-44 print:w-40">
                  Rencana Tindak Lanjut oleh Guru
                </th>
                <th className="border border-slate-900 px-2 py-2 w-36 print:w-32">Keterangan</th>
                <th className="border border-slate-900 px-1 py-2 w-9 print:hidden">Aksi</th>
              </tr>
            </thead>
            <tbody className="font-normal">
              {state.tindakLanjutRows.length > 0 ? (
                state.tindakLanjutRows.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="border border-slate-900 px-1.5 py-1.5 text-center font-normal">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1.5 font-normal">
                      <span className="hidden print:inline whitespace-pre-line">{row.namaMurid || '-'}</span>
                      <textarea
                        rows={2}
                        value={row.namaMurid}
                        onChange={(e) => handleUpdateRow(row.id, { namaMurid: e.target.value })}
                        placeholder="Nama murid..."
                        className="print:hidden w-full border border-slate-200 rounded px-1.5 py-1 text-xs"
                      />
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1.5 text-center font-normal">
                      <span className="hidden print:inline">{row.kelas || '-'}</span>
                      <input
                        type="text"
                        value={row.kelas}
                        onChange={(e) => handleUpdateRow(row.id, { kelas: e.target.value })}
                        placeholder="XI 1"
                        className="print:hidden w-full border border-slate-200 rounded px-1 py-1 text-xs text-center"
                      />
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1.5 font-normal">
                      <span className="hidden print:inline whitespace-pre-line">
                        {row.tanggalPenanganan || '-'}
                      </span>
                      <textarea
                        rows={2}
                        value={row.tanggalPenanganan}
                        onChange={(e) =>
                          handleUpdateRow(row.id, { tanggalPenanganan: e.target.value })
                        }
                        placeholder="Senin, 14 Sept..."
                        className="print:hidden w-full border border-slate-200 rounded px-1 py-1 text-xs"
                      />
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1.5 text-center font-normal">
                      <span className="hidden print:inline">{row.jumlahAlpa || '-'}</span>
                      <input
                        type="text"
                        value={row.jumlahAlpa}
                        onChange={(e) => handleUpdateRow(row.id, { jumlahAlpa: e.target.value })}
                        placeholder="0"
                        className="print:hidden w-full border border-slate-200 rounded px-1 py-1 text-xs text-center"
                      />
                    </td>
                    <td className="border border-slate-900 px-2 py-1.5 font-normal">
                      <span className="hidden print:inline whitespace-pre-line">
                        {row.hasilPendampingan || '-'}
                      </span>
                      <textarea
                        rows={4}
                        value={row.hasilPendampingan}
                        onChange={(e) =>
                          handleUpdateRow(row.id, { hasilPendampingan: e.target.value })
                        }
                        placeholder="Uraian hasil pendampingan..."
                        className="print:hidden w-full border border-slate-200 rounded px-1.5 py-1 text-xs"
                      />
                    </td>
                    <td className="border border-slate-900 px-2 py-1.5 font-normal">
                      <span className="hidden print:inline whitespace-pre-line">
                        {row.rencanaTindakLanjut || '-'}
                      </span>
                      <textarea
                        rows={4}
                        value={row.rencanaTindakLanjut}
                        onChange={(e) =>
                          handleUpdateRow(row.id, { rencanaTindakLanjut: e.target.value })
                        }
                        placeholder="Rencana tindak lanjut..."
                        className="print:hidden w-full border border-slate-200 rounded px-1.5 py-1 text-xs"
                      />
                    </td>
                    <td className="border border-slate-900 px-2 py-1.5 font-normal">
                      <span className="hidden print:inline whitespace-pre-line">
                        {row.keterangan || '-'}
                      </span>
                      <textarea
                        rows={3}
                        value={row.keterangan}
                        onChange={(e) => handleUpdateRow(row.id, { keterangan: e.target.value })}
                        placeholder="Masih dalam pantauan..."
                        className="print:hidden w-full border border-slate-200 rounded px-1.5 py-1 text-xs"
                      />
                    </td>
                    <td className="border border-slate-900 px-1 py-1.5 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        title="Hapus baris"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={9}
                    className="border border-slate-900 px-4 py-6 text-center text-slate-500 font-normal"
                  >
                    Belum ada catatan tindak lanjut. Klik &ldquo;Tambah Baris&rdquo; atau &ldquo;Sinkronkan dari Jurnal Pendampingan&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="mt-8" />
      </section>

      {/* PDF Page 2: Dokumentasi Murid yang Bermasalah / Perhatian Khusus */}
      <section className="report-sub-section landscape-section mb-12 print:mb-0">
        <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
          DOKUMENTASI MURID YANG BERMASALAH, ATAU
          <br />
          MEMERLUKAN PERHATIAN KHUSUS
        </h2>

        <MultiVisualUploader
          label="Dokumentasi Pendampingan Murid Bermasalah"
          hint="Upload satu atau lebih foto pendampingan atau dokumen PDF (ditampilkan besar per halaman lanskap)."
          items={state.tindakLanjutDocs}
          onAddItems={(newItems) =>
            onChange({ tindakLanjutDocs: [...state.tindakLanjutDocs, ...newItems] })
          }
          onRemoveItem={(id) =>
            onChange({ tindakLanjutDocs: state.tindakLanjutDocs.filter((x) => x.id !== id) })
          }
          onClearAll={() => onChange({ tindakLanjutDocs: [] })}
        />

        {state.tindakLanjutDocs.length > 0 ? (
          <div className="space-y-6 print:space-y-0">
            {state.tindakLanjutDocs.map((item, idx) => (
              <div
                key={item.id}
                className={`relative break-inside-avoid ${
                  idx > 0 ? 'print:break-before-page' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      tindakLanjutDocs: state.tindakLanjutDocs.filter((x) => x.id !== item.id),
                    })
                  }
                  className="print:hidden absolute top-2 right-2 p-1.5 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 cursor-pointer"
                  title="Hapus foto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <img
                  src={item.dataUrl}
                  alt={item.name}
                  className="w-full max-h-[155mm] object-contain mx-auto block border border-slate-200 print:border-none"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="print:hidden p-10 text-center border border-dashed border-slate-300 rounded-xl text-slate-400 text-xs flex flex-col items-center gap-2">
            <ImageIcon className="w-8 h-8 text-slate-300" />
            <span>Belum ada foto dokumentasi murid bermasalah.</span>
          </div>
        )}
      </section>
    </>
  );
};

/* =====================================================================
 * 2. UMPAN BALIK GURU TERHADAP HASIL KERJA MURID (PDF Hal. 3–4)
 * ===================================================================== */
interface UmpanBalikProps {
  state: ImplementationExtrasState;
  onChange: (patch: Partial<ImplementationExtrasState>) => void;
}

export const UmpanBalikLkmSection: React.FC<UmpanBalikProps> = ({ state, onChange }) => {
  const pages = chunkArray(state.umpanBalikDocs, 2);

  return (
    <section className="report-sub-section landscape-section mb-12 print:mb-0">
      <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
        UMPAN BALIK YANG DIBERIKAN GURU TERHADAP HASIL KERJA MURID
      </h2>

      <MultiVisualUploader
        label="Foto / Scan Hasil Kerja Murid (LKM) & Umpan Balik Guru"
        hint="Upload banyak foto atau PDF sekaligus. Saat dicetak, tampil 2 halaman berdampingan per lembar A4 lanskap."
        items={state.umpanBalikDocs}
        onAddItems={(newItems) =>
          onChange({ umpanBalikDocs: [...state.umpanBalikDocs, ...newItems] })
        }
        onRemoveItem={(id) =>
          onChange({ umpanBalikDocs: state.umpanBalikDocs.filter((x) => x.id !== id) })
        }
        onClearAll={() => onChange({ umpanBalikDocs: [] })}
        maxWidth={950}
        quality={0.72}
      />

      {pages.length > 0 ? (
        <div className="space-y-6 print:space-y-0">
          {pages.map((pair, pageIdx) => (
            <div
              key={pageIdx}
              className={`grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3 break-inside-avoid ${
                pageIdx > 0 ? 'print:break-before-page' : ''
              }`}
            >
              {pair.map((item) => (
                <div
                  key={item.id}
                  className="relative border border-slate-300 print:border-slate-500 rounded print:rounded-none overflow-hidden bg-white"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        umpanBalikDocs: state.umpanBalikDocs.filter((x) => x.id !== item.id),
                      })
                    }
                    className="print:hidden absolute top-2 right-2 p-1.5 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 cursor-pointer"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <img
                    src={item.dataUrl}
                    alt={item.name}
                    className="w-full max-h-[155mm] object-contain mx-auto block"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="print:hidden p-10 text-center border border-dashed border-slate-300 rounded-xl text-slate-400 text-xs flex flex-col items-center gap-2">
          <ImageIcon className="w-8 h-8 text-slate-300" />
          <span>Belum ada foto/scan umpan balik hasil kerja murid.</span>
        </div>
      )}
    </section>
  );
};

/* =====================================================================
 * 3. REFLEKSI DAN UMPAN BALIK DARI MURID (PDF Hal. 5–10)
 * ===================================================================== */
interface RefleksiMuridProps {
  state: ImplementationExtrasState;
  onChange: (patch: Partial<ImplementationExtrasState>) => void;
  reflections: ReflectionCard[];
  classes: ClassItem[];
  subjectDisplay: string;
}

function parseWorksheetMatrix(matrix: any[][]): { headers: string[]; rows: string[][] } {
  const cleanMatrix = (matrix || []).map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
  );

  // Skip leading completely blank rows
  const firstNonEmptyIdx = cleanMatrix.findIndex((row) => row.some((c) => c.length > 0));
  if (firstNonEmptyIdx === -1) return { headers: [], rows: [] };

  const rawHeaderRow = cleanMatrix[firstNonEmptyIdx];
  const rawDataRows = cleanMatrix
    .slice(firstNonEmptyIdx + 1)
    .filter((row) => row.some((c) => c.length > 0));

  // Find the rightmost non-empty column across headers and data rows
  let maxCol = rawHeaderRow.length;
  for (const r of rawDataRows) {
    if (r.length > maxCol) maxCol = r.length;
  }
  while (maxCol > 0) {
    const colIdx = maxCol - 1;
    const hasHeader = Boolean(rawHeaderRow[colIdx]);
    const hasData = rawDataRows.some((r) => Boolean(r[colIdx]));
    if (hasHeader || hasData) break;
    maxCol--;
  }

  if (maxCol === 0) return { headers: [], rows: [] };

  const headers = Array.from({ length: maxCol }, (_, i) => rawHeaderRow[i] || `Kolom ${i + 1}`);
  const rows = rawDataRows.map((r) => Array.from({ length: maxCol }, (_, i) => r[i] || ''));

  return { headers, rows };
}

export const RefleksiMuridTableSection: React.FC<RefleksiMuridProps> = ({
  state,
  onChange,
  reflections,
  classes,
  subjectDisplay,
}) => {
  const importRef = useRef<HTMLInputElement>(null);
  const workbookRef = useRef<XLSX.WorkBook | null>(null);
  const [sheetUrlInput, setSheetUrlInput] = useState<string>(
    () => state.refleksiSheetUrl || getSavedExternalSheetUrl() || ''
  );
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>(state.refleksiSheetName || '');
  const [isLoadingSheet, setIsLoadingSheet] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const materiLabel = (state.refleksiMateri || '').trim();
  const materiHeading = materiLabel ? ` DENGAN MATERI ${materiLabel.toUpperCase()}` : '';
  const materiQuestion = materiLabel ? ` ${materiLabel}` : '';
  const shortSubject =
    subjectDisplay.toLowerCase().includes('jasmani') ? 'PJOK' : subjectDisplay;

  const defaultHeaders = [
    'KELAS',
    'NAMA',
    'Bagaimana perasaanmu setelah mengikuti pembelajaran hari ini, jelaskan mengapa?',
    `Apakah materi pembelajaran${materiQuestion} yang disampaikan guru mudah dipahami? Jelaskan pendapatmu!`,
    'Apakah metode dan kegiatan praktik yang diberikan guru membuatmu lebih tertarik dan bersemangat mengikuti pembelajaran?',
    `Bagian pembelajaran${materiQuestion} apa yang paling kamu sukai? Mengapa?`,
    `Apa saran atau masukanmu agar pembelajaran ${shortSubject} berikutnya menjadi lebih menarik, menyenangkan, dan mudah dipahami?`,
    `Apa harapanmu terhadap guru dalam memberikan pembelajaran ${shortSubject} selanjutnya?`,
  ];

  const hasCustomTable = Boolean(
    state.refleksiCustomHeaders && state.refleksiCustomHeaders.length > 0
  );
  const activeHeaders: string[] = hasCustomTable ? state.refleksiCustomHeaders! : defaultHeaders;
  const activeRows: string[][] = hasCustomTable
    ? state.refleksiCustomRows || []
    : state.refleksiMuridRows.map((r) => [
        r.kelas,
        r.nama,
        r.perasaan,
        r.pemahamanMateri,
        r.ketertarikanMetode,
        r.bagianDisukai,
        r.saran,
        r.harapan,
      ]);

  const getClassName = (cid?: string) => classes.find((c) => c.id === cid)?.name || cid || '-';

  const applyWorkbookSheet = (wb: XLSX.WorkBook, sheetName: string, sourceUrl?: string) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const matrix: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
    const { headers, rows } = parseWorksheetMatrix(matrix);
    if (headers.length === 0) {
      setImportError(`Sheet "${sheetName}" tidak memiliki data.`);
      return;
    }
    setSelectedSheet(sheetName);
    setImportError(null);
    setStatusMsg(`Berhasil memuat ${rows.length} baris & ${headers.length} kolom dari sheet "${sheetName}".`);
    onChange({
      refleksiCustomHeaders: headers,
      refleksiCustomRows: rows,
      refleksiSheetName: sheetName,
      ...(sourceUrl !== undefined ? { refleksiSheetUrl: sourceUrl } : {}),
    });
  };

  const handleFetchGoogleSheet = async () => {
    const url = sheetUrlInput.trim();
    if (!url) {
      setImportError('Tempel link atau ID Google Spreadsheet terlebih dahulu.');
      return;
    }
    setIsLoadingSheet(true);
    setImportError(null);
    setStatusMsg(null);
    try {
      const result = await loadExternalGoogleSheet(
        url,
        'Refleksi',
        (h) => {
          const lower = h.toLowerCase();
          if (lower.includes('refleksi') || lower.includes('umpan balik') || lower.includes('perasaan')) return 10;
          if (lower.includes('nama') || lower.includes('kelas')) return 4;
          return 0;
        }
      );

      if (result.workbook) {
        workbookRef.current = result.workbook;
        setSheetNames(result.sheetNames);
        applyWorkbookSheet(result.workbook, result.selectedSheet, url);
      } else {
        workbookRef.current = null;
        setSheetNames(result.sheetNames);
        setSelectedSheet(result.selectedSheet);
        const { headers, rows } = parseWorksheetMatrix(result.rows);
        if (headers.length === 0) {
          setImportError('Spreadsheet kosong atau tidak terbaca.');
          return;
        }
        setStatusMsg(`Berhasil menarik ${rows.length} baris & ${headers.length} kolom dari Google Spreadsheet.`);
        onChange({
          refleksiSheetUrl: url,
          refleksiSheetName: result.selectedSheet,
          refleksiCustomHeaders: headers,
          refleksiCustomRows: rows,
        });
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg === 'INVALID_URL') {
        setImportError('Format link/ID Google Spreadsheet tidak valid.');
      } else if (msg === 'PRIVATE_SHEET') {
        setImportError(
          'Spreadsheet masih bersifat privat. Ubah akses ke "Siapa saja yang memiliki link dapat melihat" (Viewer) atau upload file Excel/CSV-nya.'
        );
      } else {
        setImportError(
          'Gagal menarik Google Spreadsheet. Pastikan link benar dan akses sudah dibuka untuk umum, atau upload file Excel/CSV.'
        );
      }
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    setStatusMsg(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      if (!wb.SheetNames || wb.SheetNames.length === 0) {
        setImportError('File Excel/CSV tidak memiliki sheet.');
        return;
      }
      workbookRef.current = wb;
      setSheetNames(wb.SheetNames);
      const preferred =
        wb.SheetNames.find((n) => /refleksi|umpan|respon|form/i.test(n)) || wb.SheetNames[0];
      applyWorkbookSheet(wb, preferred);
    } catch {
      setImportError('Gagal membaca file Excel/CSV.');
    }
  };

  const handlePullFromReflectionCards = () => {
    const rows = reflections.map((r) => [
      getClassName(r.classId),
      r.studentName,
      r.emotion || '',
      r.understood || '',
      r.interestingParts || '',
      r.interestingParts || r.understood || '',
      r.difficulties || '',
      r.improvements || r.teacherNotes || '',
    ]);
    setStatusMsg(`Berhasil mengambil ${rows.length} baris dari Kartu Refleksi.`);
    setImportError(null);
    onChange({
      refleksiCustomHeaders: defaultHeaders,
      refleksiCustomRows: rows,
      refleksiMateri: state.refleksiMateri || reflections[0]?.topic || '',
    });
  };

  const commitTable = (nextHeaders: string[], nextRows: string[][]) => {
    onChange({
      refleksiCustomHeaders: nextHeaders,
      refleksiCustomRows: nextRows,
    });
  };

  const handleUpdateHeader = (colIdx: number, val: string) => {
    const nextHeaders = activeHeaders.map((h, i) => (i === colIdx ? val : h));
    commitTable(nextHeaders, activeRows);
  };

  const handleRemoveColumn = (colIdx: number) => {
    if (activeHeaders.length <= 1) return;
    const nextHeaders = activeHeaders.filter((_, i) => i !== colIdx);
    const nextRows = activeRows.map((row) => row.filter((_, i) => i !== colIdx));
    commitTable(nextHeaders, nextRows);
  };

  const handleAddColumn = () => {
    const nextHeaders = [...activeHeaders, `Kolom ${activeHeaders.length + 1}`];
    const nextRows = activeRows.map((row) => [...row, '']);
    commitTable(nextHeaders, nextRows);
  };

  const handleAddRow = () => {
    const emptyRow = activeHeaders.map(() => '');
    commitTable(activeHeaders, [...activeRows, emptyRow]);
  };

  const handleUpdateCell = (rowIdx: number, colIdx: number, val: string) => {
    const nextRows = activeRows.map((row, r) =>
      r === rowIdx ? row.map((cell, c) => (c === colIdx ? val : cell)) : row
    );
    commitTable(activeHeaders, nextRows);
  };

  const handleDeleteRow = (rowIdx: number) => {
    commitTable(
      activeHeaders,
      activeRows.filter((_, r) => r !== rowIdx)
    );
  };

  const handleClearTable = () => {
    setStatusMsg(null);
    onChange({
      refleksiCustomHeaders: [],
      refleksiCustomRows: [],
      refleksiMuridRows: [],
    });
  };

  const getHeaderWidthClass = (header: string) => {
    const h = header.toLowerCase().trim();
    if (h === 'no' || h === 'nomor' || h === 'kelas' || h === 'kls') return 'w-14 print:w-10';
    if (h === 'nama' || h.includes('nama lengkap') || h.includes('nama murid') || h.includes('nama siswa')) {
      return 'w-32 print:w-24';
    }
    return '';
  };

  const isCenterCol = (header: string) => {
    const h = header.toLowerCase().trim();
    return h === 'no' || h === 'nomor' || h === 'kelas' || h === 'kls' || h === 'l/p';
  };

  return (
    <section className="report-sub-section landscape-section mb-12 print:mb-0">
      <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
        REFLEKSI DAN UMPAN BALIK DARI MURID SELAMA PROSES PEMBELAJARAN {shortSubject.toUpperCase()}
        {materiHeading}
      </h2>

      {/* Controls (Hidden on Print) */}
      <div className="print:hidden bg-slate-50 border border-slate-200 rounded-xl p-3 mb-3 space-y-2.5">
        {/* Google Spreadsheet URL Pull */}
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[260px]">
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Link / ID Google Spreadsheet (Otomatis Sesuaikan Kolom):
            </label>
            <input
              type="text"
              value={sheetUrlInput}
              onChange={(e) => setSheetUrlInput(e.target.value)}
              placeholder="Tempel link https://docs.google.com/spreadsheets/d/... atau ID"
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="button"
            disabled={isLoadingSheet || !sheetUrlInput.trim()}
            onClick={handleFetchGoogleSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            {isLoadingSheet ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
            Tarik dari Spreadsheet
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleImportExcel}
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Upload File Excel / CSV
          </button>
        </div>

        {/* Sheet selector + Materi + Row/Col controls */}
        <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-200">
          {sheetNames.length > 1 && (
            <div className="min-w-[160px]">
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Pilih Sheet / Tab:
              </label>
              <select
                value={selectedSheet}
                onChange={(e) => {
                  const name = e.target.value;
                  if (workbookRef.current) applyWorkbookSheet(workbookRef.current, name);
                }}
                className="w-full text-xs px-2 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                {sheetNames.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Materi Pembelajaran (opsional untuk judul):
            </label>
            <input
              type="text"
              value={state.refleksiMateri}
              onChange={(e) => onChange({ refleksiMateri: e.target.value })}
              placeholder="Contoh: Atletik - Lari Estafet"
              className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Baris
          </button>
          <button
            type="button"
            onClick={handleAddColumn}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Kolom
          </button>
          <button
            type="button"
            onClick={handlePullFromReflectionCards}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Ambil Kartu Refleksi ({reflections.length})
          </button>
          {activeRows.length > 0 && (
            <button
              type="button"
              onClick={handleClearTable}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kosongkan
            </button>
          )}
        </div>

        <p className="text-[11px] text-slate-500">
          Kolom tabel otomatis mengikuti judul kolom di Spreadsheet (bisa hapus kolom seperti Timestamp/Email dengan tombol × pada header).
        </p>

        {statusMsg && (
          <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 font-medium">
            {statusMsg}
          </p>
        )}
        {importError && (
          <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 font-medium">
            {importError}
          </p>
        )}
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="print-bordered-table w-full text-[9.5pt] print:text-[8pt] print:leading-snug border-collapse border border-slate-900">
          <thead>
            <tr className="bg-slate-200 text-slate-900 font-bold text-center">
              {activeHeaders.map((header, colIdx) => (
                <th
                  key={colIdx}
                  className={`border border-slate-900 px-1.5 py-2 align-middle ${getHeaderWidthClass(header)}`}
                >
                  <span className="hidden print:inline font-bold">{header}</span>
                  <div className="print:hidden flex items-start gap-1">
                    <textarea
                      rows={2}
                      value={header}
                      onChange={(e) => handleUpdateHeader(colIdx, e.target.value)}
                      className="w-full bg-white/90 border border-slate-300 rounded px-1 py-0.5 text-[11px] font-bold text-slate-900"
                    />
                    {activeHeaders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveColumn(colIdx)}
                        className="p-0.5 text-rose-500 hover:bg-rose-100 rounded shrink-0 cursor-pointer"
                        title={`Hapus kolom "${header}"`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="border border-slate-900 px-1 py-2 w-8 print:hidden">Aksi</th>
            </tr>
          </thead>
          <tbody className="font-normal">
            {activeRows.length > 0 ? (
              activeRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="align-top">
                  {activeHeaders.map((header, colIdx) => {
                    const cellVal = row[colIdx] ?? '';
                    const centered = isCenterCol(header);
                    return (
                      <td
                        key={colIdx}
                        className={`border border-slate-900 px-1.5 py-1 font-normal ${
                          centered ? 'text-center' : 'text-left'
                        }`}
                      >
                        <span className="hidden print:inline whitespace-pre-line">
                          {cellVal || '-'}
                        </span>
                        <textarea
                          rows={centered ? 1 : 2}
                          value={cellVal}
                          onChange={(e) => handleUpdateCell(rowIdx, colIdx, e.target.value)}
                          className={`print:hidden w-full border border-slate-200 rounded px-1 py-0.5 text-[11px] font-normal ${
                            centered ? 'text-center' : 'text-left'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="border border-slate-900 px-1 py-1 text-center print:hidden">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(rowIdx)}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                      title="Hapus baris"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={activeHeaders.length + 1}
                  className="border border-slate-900 px-4 py-6 text-center text-slate-500 font-normal"
                >
                  Belum ada data refleksi murid. Tempel link Google Spreadsheet lalu klik &ldquo;Tarik dari Spreadsheet&rdquo; atau klik &ldquo;Upload File Excel / CSV&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

/* =====================================================================
 * 4. REFLEKSI GURU MODEL 4F (PDF Hal. 11–12)
 * ===================================================================== */
interface RefleksiGuruProps {
  state: ImplementationExtrasState;
  onChange: (patch: Partial<ImplementationExtrasState>) => void;
}

export const RefleksiGuruSection: React.FC<RefleksiGuruProps> = ({ state, onChange }) => {
  const renderLines = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return <p className="text-slate-400 italic">-</p>;
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    const isNumbered = lines.length > 1 && lines.every((l) => /^\d+[.)]\s*/.test(l));
    if (isNumbered) {
      return (
        <ol className="list-decimal list-outside pl-6 space-y-1 text-justify">
          {lines.map((l, i) => (
            <li key={i}>{l.replace(/^\d+[.)]\s*/, '')}</li>
          ))}
        </ol>
      );
    }
    return (
      <div className="space-y-1.5 text-justify">
        {lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
    );
  };

  return (
    <section className="report-sub-section report-portrait-section mb-12 print:mb-0">
      <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
        REFLEKSI GURU ATAS PROSES PEMBELAJARAN DAN STRATEGI YANG
        <br />
        TELAH DITERAPKAN SELAMA BULAN INI
      </h2>

      {/* Non-bold identity block matching PDF page 11 */}
      <table className="report-identity text-[11pt] print:text-[10.5pt] text-slate-900 font-normal mb-4 border-none">
        <tbody>
          <tr>
            <td className="py-0.5 pr-3 whitespace-nowrap font-normal w-36">Materi</td>
            <td className="py-0.5 pr-2 font-normal w-3">:</td>
            <td className="py-0.5 font-normal">
              <span className="hidden print:inline">{state.refleksiGuruMateri || state.refleksiMateri || '-'}</span>
              <input
                type="text"
                value={state.refleksiGuruMateri}
                onChange={(e) => onChange({ refleksiGuruMateri: e.target.value })}
                placeholder="Contoh: Atletik - Lari Estafet"
                className="print:hidden w-72 border border-slate-300 rounded px-2 py-1 text-xs"
              />
            </td>
          </tr>
          <tr>
            <td className="py-0.5 pr-3 whitespace-nowrap font-normal">Model Refleksi</td>
            <td className="py-0.5 pr-2 font-normal">:</td>
            <td className="py-0.5 font-normal">
              <span className="hidden print:inline">{state.refleksiGuruModel || '4F (Facts, Feelings, Findings, Future)'}</span>
              <input
                type="text"
                value={state.refleksiGuruModel}
                onChange={(e) => onChange({ refleksiGuruModel: e.target.value })}
                className="print:hidden w-72 border border-slate-300 rounded px-2 py-1 text-xs"
              />
            </td>
          </tr>
        </tbody>
      </table>

      <div className="text-[11pt] print:text-[10.5pt] text-slate-900 leading-relaxed">
        {(
          [
            ['refleksiGuruFacts', '1. Facts (Fakta)', 'Tuliskan fakta pelaksanaan pembelajaran bulan ini...'],
            ['refleksiGuruFeelings', '2. Feelings (Perasaan & Respon Emosional)', 'Tuliskan perasaan dan respon emosional guru selama mengajar...'],
            ['refleksiGuruFindings', '3. Findings (Pembelajaran & Analisis Kritis)', 'Tuliskan temuan penting dari proses pembelajaran...'],
            ['refleksiGuruFuture', '4. Future (Aksi Perbaikan & Rencana Tindak Lanjut)', 'Tulis rencana perbaikan (bisa bernomor 1., 2., 3., dst)...'],
            ['refleksiGuruKesimpulan', 'Kesimpulan Refleksi', 'Tuliskan kesimpulan refleksi pembelajaran...'],
          ] as [keyof ImplementationExtrasState, string, string][]
        ).map(([field, heading, placeholder]) => (
          <div key={field} className="report-sub-block">
            <h3 className="font-bold text-slate-900">{heading}</h3>
            <div className="hidden print:block">{renderLines(String(state[field] || ''))}</div>
            <textarea
              rows={field === 'refleksiGuruFuture' ? 6 : 4}
              value={String(state[field] || '')}
              onChange={(e) => onChange({ [field]: e.target.value } as Partial<ImplementationExtrasState>)}
              placeholder={placeholder}
              className="print:hidden w-full border border-slate-300 rounded-lg px-3 py-2 text-xs leading-relaxed mt-1"
            />
          </div>
        ))}
      </div>
    </section>
  );
};

/* =====================================================================
 * 5. DOKUMENTASI KEGIATAN SELAMA PEMBELAJARAN (PDF Hal. 13–17)
 * ===================================================================== */
interface DokumentasiPembelajaranProps {
  state: ImplementationExtrasState;
  onChange: (patch: Partial<ImplementationExtrasState>) => void;
  settings: AppSettings;
  reportDate: string;
}

export const DokumentasiPembelajaranSection: React.FC<DokumentasiPembelajaranProps> = ({
  state,
  onChange,
  settings,
  reportDate,
}) => {
  const pages = chunkArray(state.dokumentasiPembelajaran, 2);

  return (
    <section className="report-sub-section report-portrait-section mb-12 print:mb-0">
      <h2 className="text-[12pt] sm:text-base font-bold uppercase text-slate-900 text-center leading-snug mb-4">
        DOKUMENTASI KEGIATAN SELAMA PEMBELAJARAN
      </h2>

      <MultiVisualUploader
        label="Foto Dokumentasi Kegiatan Pembelajaran (Maps/GPS)"
        hint="Upload banyak foto atau PDF sekaligus. Saat dicetak, tampil 2 foto besar bertumpuk per halaman A4 potret dengan pengesahan di halaman terakhir."
        items={state.dokumentasiPembelajaran}
        onAddItems={(newItems) =>
          onChange({
            dokumentasiPembelajaran: [...state.dokumentasiPembelajaran, ...newItems],
          })
        }
        onRemoveItem={(id) =>
          onChange({
            dokumentasiPembelajaran: state.dokumentasiPembelajaran.filter((x) => x.id !== id),
          })
        }
        onClearAll={() => onChange({ dokumentasiPembelajaran: [] })}
        maxWidth={1000}
        quality={0.72}
      />

      {pages.length > 0 ? (
        <div className="space-y-6 print:space-y-0">
          {pages.map((pair, pageIdx) => (
            <div
              key={pageIdx}
              className={`space-y-3 break-inside-avoid ${
                pageIdx > 0 ? 'print:break-before-page' : ''
              }`}
            >
              {pair.map((item) => (
                <div
                  key={item.id}
                  className="relative border border-slate-200 print:border-none bg-white"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        dokumentasiPembelajaran: state.dokumentasiPembelajaran.filter(
                          (x) => x.id !== item.id
                        ),
                      })
                    }
                    className="print:hidden absolute top-2 right-2 p-1.5 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 cursor-pointer"
                    title="Hapus foto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <img
                    src={item.dataUrl}
                    alt={item.name}
                    className="w-full max-h-[112mm] object-cover mx-auto block"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="print:hidden p-10 text-center border border-dashed border-slate-300 rounded-xl text-slate-400 text-xs flex flex-col items-center gap-2">
          <ImageIcon className="w-8 h-8 text-slate-300" />
          <span>Belum ada foto dokumentasi kegiatan pembelajaran.</span>
        </div>
      )}

      <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="mt-8" />
    </section>
  );
};
