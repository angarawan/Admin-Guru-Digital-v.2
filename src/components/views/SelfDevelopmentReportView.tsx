import React, { useRef, useState } from 'react';
import {
  Printer,
  BookOpen,
  FileText,
  Award,
  Upload,
  Trash2,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { useConfirm } from '../../context/ConfirmContext';
import { formatSchoolName } from '../../utils/formatPersonName';
import { cleanTabLabel, printWithTitle } from '../../utils/printDocument';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { FormattedManualText } from '../ui/FormattedManualText';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import { renderPdfFileToImages, RenderedPdfPage } from '../assessment-report/pdfToImages';

interface CertificateAttachment {
  id?: string;
  fileType: 'pdf' | 'image';
  fileName: string;
  imageDataUrl?: string;
  pdfPages?: RenderedPdfPage[];
  totalPdfPages?: number;
}

interface SelfDevState {
  namaKegiatan: string;
  penyelenggara: string;
  waktuTempat: string;
  materi: string;
  manfaat: string;
  tindakLanjut: string;
  buktiPengantar: string;
  sertifikat: CertificateAttachment | null;
  sertifikatList?: CertificateAttachment[];
  penutup: string;
}

const DEFAULT_SELF_DEV: SelfDevState = {
  namaKegiatan: 'Literasi Digital',
  penyelenggara: 'Lembaga Administrasi Negara Republik Indonesia',
  waktuTempat: 'Tanggal 2 November 2026 dan Pembelajaran mandiri dilaksanakan secara online melalui LMS SIBANGKOM',
  materi:
    'Materi pelatihan ini memuat tentang:\n1. Etika Digital (Kemampuan untuk menerapkan nilai-nilai moral, sopan santun, dan tanggung jawab dalam menggunakan teknologi digital. Sebagai aparatur sipil negara dan tenaga pendidik, penerapan etika digital diwujudkan melalui penggunaan media sosial dan platform digital secara bijak, profesional, bertanggung jawab, serta menjaga nama baik diri sendiri dan instansi).\n2. Budaya Digital (Kemampuan individu dalam membangun kebiasaan, pola pikir, dan perilaku yang positif dalam memanfaatkan teknologi digital, menghargai keberagaman, menjunjung nilai-nilai Pancasila, serta menggunakan teknologi untuk kegiatan yang produktif).\n3. Keamanan Digital (Kemampuan untuk melindungi data pribadi, informasi, perangkat, dan aktivitas digital dari berbagai ancaman kejahatan siber).\n4. Kecakapan Digital (Kemampuan individu dalam menggunakan teknologi informasi dan komunikasi secara efektif, kritis, kreatif, dan produktif untuk pembelajaran dan komunikasi daring).\n\nMelalui pembelajaran Literasi Digital ini, saya memahami bahwa kemampuan digital tidak hanya sebatas menguasai teknologi, tetapi juga harus disertai etika, budaya, keamanan, dan kecakapan dalam memanfaatkannya.',
  manfaat:
    'Manfaat yang saya peroleh adalah pemahaman yang lebih baik tentang pentingnya menggunakan teknologi secara bijak, aman, dan bertanggung jawab. Materi ini membantu saya meningkatkan kemampuan berkomunikasi secara santun di ruang digital, membangun budaya kolaborasi, menjaga keamanan data pribadi dan data murid, serta meningkatkan keterampilan dalam memanfaatkan berbagai aplikasi digital. Sebagai guru PJOK, pengetahuan ini sangat bermanfaat untuk mengembangkan pembelajaran yang lebih inovatif melalui LMS, Google Forms, Google Sites, dan kecerdasan buatan (AI), sehingga proses pembelajaran menjadi lebih efektif, menarik, dan sesuai dengan perkembangan teknologi.',
  tindakLanjut:
    'Sebagai tindak lanjut dari pembelajaran ini, saya akan menerapkan prinsip etika, budaya, keamanan, dan kecakapan digital dalam pelaksanaan tugas sehari-hari, khususnya dalam pembelajaran PJOK. Saya akan lebih bijak dalam menggunakan media digital, menjaga kerahasiaan data pribadi dan data murid, mengembangkan media pembelajaran digital yang kreatif dan interaktif, serta berbagi pengetahuan dengan rekan guru dan membimbing murid agar memanfaatkan teknologi secara positif, aman, dan bertanggung jawab.',
  buktiPengantar:
    'Berikut Sertifikat sebagai bukti dukung saya dalam mengikuti Pengembangan Diri:',
  sertifikat: null,
  sertifikatList: [],
  penutup:
    'Demikian laporan ini saya buat sebagai pertanggung jawaban saya atas tugas yang diberikan. Saya tidak lupa mohon maaf atas segala kekurangannya dan terima kasih atas dukungan dari berbagai pihak. Semoga bermanfaat.',
};

function getCertificateList(state: SelfDevState): CertificateAttachment[] {
  if (Array.isArray(state.sertifikatList) && state.sertifikatList.length > 0) {
    return state.sertifikatList;
  }
  if (state.sertifikat) {
    return [{ id: 'legacy-cert', ...state.sertifikat }];
  }
  return [];
}

function loadSelfDevState(): SelfDevState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SELF_DEV_REPORT);
    if (!raw) return { ...DEFAULT_SELF_DEV };
    const parsed = JSON.parse(raw) as Partial<SelfDevState>;
    const merged: SelfDevState = { ...DEFAULT_SELF_DEV, ...parsed };
    if ((!merged.sertifikatList || merged.sertifikatList.length === 0) && merged.sertifikat) {
      merged.sertifikatList = [{ id: 'legacy-cert', ...merged.sertifikat }];
    }
    return merged;
  } catch {
    return { ...DEFAULT_SELF_DEV };
  }
}

function saveSelfDevState(state: SelfDevState): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.SELF_DEV_REPORT, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function compressImage(file: File, maxWidth = 1200, quality = 0.82): Promise<string> {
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

interface SelfDevelopmentReportViewProps {
  settings: AppSettings;
}

type SelfDevTab = 'all' | 'cover' | 'isi' | 'bukti';

export const SelfDevelopmentReportView: React.FC<SelfDevelopmentReportViewProps> = ({
  settings,
}) => {
  const { confirmAction } = useConfirm();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<SelfDevTab>('all');
  const [semester, setSemester] = useState<string>(settings.semester || 'Ganjil');
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<SelfDevState>(loadSelfDevState);
  const [isProcessing, setIsProcessing] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const updateState = (partial: Partial<SelfDevState>) => {
    setWarning(null);
    setState((prev) => {
      const next = { ...prev, ...partial };
      if (!saveSelfDevState(next)) {
        setWarning(
          'Penyimpanan lokal browser penuh. Kurangi ukuran file sertifikat yang diunggah.'
        );
      }
      return next;
    });
  };

  const certList = getCertificateList(state);

  const handleUploadCertificate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setWarning(null);
    setIsProcessing(true);
    try {
      const additions: CertificateAttachment[] = [];
      for (const file of files) {
        const lower = file.name.toLowerCase();
        if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
          const res = await renderPdfFileToImages(file, {
            maxPages: 8,
            scale: 1.4,
            quality: 0.8,
          });
          if (res.pages.length > 0) {
            additions.push({
              id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              fileType: 'pdf',
              fileName: file.name,
              pdfPages: res.pages,
              totalPdfPages: res.totalPages,
            });
          }
        } else if (file.type.startsWith('image/')) {
          const dataUrl = await compressImage(file);
          additions.push({
            id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            fileType: 'image',
            fileName: file.name,
            imageDataUrl: dataUrl,
          });
        }
      }

      if (additions.length === 0) {
        setWarning('Pilih file sertifikat/bukti berformat PDF, JPG, PNG, atau WebP.');
        return;
      }

      const nextList = [...certList, ...additions];
      updateState({
        sertifikatList: nextList,
        sertifikat: nextList[0] || null,
      });
    } catch {
      setWarning('Gagal memproses file bukti dukung. Coba gunakan ukuran file yang lebih kecil.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveCertificate = (idx: number) => {
    const nextList = certList.filter((_, i) => i !== idx);
    updateState({
      sertifikatList: nextList,
      sertifikat: nextList[0] || null,
    });
  };

  const handleReset = async () => {
    const ok = await confirmAction(
      'Kembalikan isi Laporan Pengembangan Diri ke contoh awal (Literasi Digital)?'
    );
    if (!ok) return;
    const next = { ...DEFAULT_SELF_DEV };
    setState(next);
    saveSelfDevState(next);
    setWarning(null);
  };

  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const show = (tab: Exclude<SelfDevTab, 'all'>) => activeTab === 'all' || activeTab === tab;

  const tabs: { id: SelfDevTab; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'Laporan Lengkap', icon: BookOpen },
    { id: 'cover', label: 'Cover', icon: BookOpen },
    { id: 'isi', label: 'Isi Laporan (A–H)', icon: FileText },
    { id: 'bukti', label: 'Bukti Dukung / Sertifikat', icon: Award },
  ];

  return (
    <div className="space-y-6 pb-12">
      <style>{`
        @media print {
          .report-portrait-section {
            page: portrait_page;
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
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <Award className="w-3.5 h-3.5" />
                Portofolio Pelatihan Mandiri (Potrait)
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan Pengembangan Diri
              </h1>
              <p className="text-xs text-blue-100 max-w-2xl mt-1 leading-relaxed">
                Sesuai format contoh: Cover, poin A–H (Nama Kegiatan/Topik, Penyelenggara, Waktu &amp; Tempat, Materi Pelatihan, Manfaat, Tindak Lanjut, Bukti Dukung Sertifikat PDF/Gambar, dan Penutup).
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
                onClick={() => {
                  const label =
                    activeTab === 'all'
                      ? 'Dokumen Lengkap'
                      : cleanTabLabel(
                          tabs.find((t) => t.id === activeTab)?.label || 'Dokumen Lengkap'
                        );
                  printWithTitle(`Pengembangan Diri_${label}`);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-800 font-bold text-xs shadow-md hover:bg-blue-50 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

        {warning && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{warning}</span>
          </div>
        )}
      </div>

      {/* Printable Document (Times New Roman 12pt, Portrait) */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {show('cover') && (
          <ReportCoverPage
            coverKey="pengembangan_diri"
            title="LAPORAN PENGEMBANGAN DIRI"
            subtitle={`TOPIK: ${state.namaKegiatan.toUpperCase()}`}
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            extraMeta={[
              { label: 'Topik / Kegiatan', value: state.namaKegiatan || '-' },
              { label: 'Penyelenggara', value: state.penyelenggara || '-' },
            ]}
            className="report-first-section"
          />
        )}

        {show('isi') && (
          <section
            className={`report-sub-section report-portrait-section ${
              activeTab === 'isi' ? 'report-first-section' : ''
            }`}
          >
            <div className="mb-5 space-y-3">
              <img
                src="/assets/kop_sekolah.png"
                alt={`Kop Sekolah ${schoolDisplay}`}
                className="w-full max-w-3xl mx-auto h-auto object-contain block"
              />
              <h2 className="text-[12pt] font-bold uppercase text-center text-slate-900">
                LAPORAN PENGEMBANGAN DIRI
              </h2>
            </div>

            <div className="space-y-4 text-[12pt] text-slate-900 leading-relaxed">
              <div>
                <h3 className="font-bold uppercase">A. NAMA KEGIATAN/TOPIK</h3>
                <p className="hidden print:block pl-6 mt-1">{state.namaKegiatan}</p>
                <input
                  type="text"
                  value={state.namaKegiatan}
                  onChange={(e) => updateState({ namaKegiatan: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-1.5 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>

              <div>
                <h3 className="font-bold uppercase">B. PENYELENGGARA KEGIATAN</h3>
                <p className="hidden print:block pl-6 mt-1">{state.penyelenggara}</p>
                <input
                  type="text"
                  value={state.penyelenggara}
                  onChange={(e) => updateState({ penyelenggara: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-1.5 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>

              <div>
                <h3 className="font-bold uppercase">C. WAKTU DAN TEMPAT PELAKSANAAN KEGIATAN</h3>
                <FormattedManualText text={state.waktuTempat} className="hidden print:block pl-6 mt-1" />
                <textarea
                  rows={2}
                  value={state.waktuTempat}
                  onChange={(e) => updateState({ waktuTempat: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-1.5 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>

              <div>
                <h3 className="font-bold uppercase">D. MATERI PELATIHAN</h3>
                <FormattedManualText text={state.materi} className="hidden print:block pl-6 mt-1" />
                <textarea
                  rows={9}
                  value={state.materi}
                  onChange={(e) => updateState({ materi: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>

              <div>
                <h3 className="font-bold uppercase">E. MANFAAT KEGIATAN</h3>
                <FormattedManualText text={state.manfaat} className="hidden print:block pl-6 mt-1" />
                <textarea
                  rows={5}
                  value={state.manfaat}
                  onChange={(e) => updateState({ manfaat: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>

              <div>
                <h3 className="font-bold uppercase">F. TINDAK LANJUT</h3>
                <FormattedManualText text={state.tindakLanjut} className="hidden print:block pl-6 mt-1" />
                <textarea
                  rows={5}
                  value={state.tindakLanjut}
                  onChange={(e) => updateState({ tindakLanjut: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>
            </div>
          </section>
        )}

        {show('bukti') && (
          <section
            className={`report-sub-section report-portrait-section ${
              activeTab === 'bukti' ? 'report-first-section' : ''
            }`}
          >
            <div className="space-y-4 text-[12pt] text-slate-900 leading-relaxed">
              <div>
                <h3 className="font-bold uppercase">G. BUKTI DUKUNG</h3>
                <p className="hidden print:block pl-6 mt-1">{state.buktiPengantar}</p>
                <input
                  type="text"
                  value={state.buktiPengantar}
                  onChange={(e) => updateState({ buktiPengantar: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-1.5 border border-slate-300 rounded-lg text-[12pt]"
                />

                <div className="print:hidden mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
                  <div className="text-xs text-slate-700">
                    {certList.length > 0 ? (
                      <span>
                        Total bukti dukung: <strong>{certList.length} file</strong> (bisa tambah lebih dari 1 foto/PDF).
                      </span>
                    ) : (
                      <span>Unggah 1 atau lebih sertifikat/bukti berformat PDF, JPG, PNG, atau WebP.</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,image/*"
                      multiple
                      className="hidden"
                      onChange={handleUploadCertificate}
                    />
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isProcessing
                        ? 'Memproses...'
                        : certList.length > 0
                        ? 'Tambah Bukti (PDF / Foto)'
                        : 'Upload Bukti (PDF / Foto)'}
                    </button>
                    {certList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateState({ sertifikat: null, sertifikatList: [] })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus Semua
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-4">
                  {certList.length > 0 ? (
                    certList.map((cert, certIdx) => (
                      <div
                        key={cert.id || `${cert.fileName}-${certIdx}`}
                        className="border border-slate-300 print:border-none rounded-lg overflow-hidden bg-white break-inside-avoid"
                      >
                        <div className="print:hidden px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 font-sans">
                          <span className="text-[11px] font-semibold text-slate-700 truncate">
                            {certIdx + 1}. {cert.fileName}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveCertificate(certIdx)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                        {cert.fileType === 'pdf' && cert.pdfPages ? (
                          <div className="space-y-3 print:space-y-2">
                            {cert.pdfPages.map((pg) => (
                              <div key={pg.pageNumber} className="break-inside-avoid">
                                <img
                                  src={pg.dataUrl}
                                  alt={`${cert.fileName} halaman ${pg.pageNumber}`}
                                  className="w-full h-auto max-h-[225mm] object-contain block mx-auto"
                                />
                              </div>
                            ))}
                          </div>
                        ) : cert.imageDataUrl ? (
                          <img
                            src={cert.imageDataUrl}
                            alt={cert.fileName}
                            className="w-full h-auto max-h-[225mm] object-contain mx-auto block"
                          />
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-500 text-[12pt]">
                      Belum ada sertifikat / bukti dukung yang diunggah.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 break-inside-avoid">
                <h3 className="font-bold uppercase">H. PENUTUP</h3>
                <FormattedManualText text={state.penutup} className="hidden print:block pl-6 mt-1" />
                <textarea
                  rows={3}
                  value={state.penutup}
                  onChange={(e) => updateState({ penutup: e.target.value })}
                  className="print:hidden w-full mt-1 px-3 py-2 border border-slate-300 rounded-lg text-[12pt]"
                />
              </div>
            </div>

            <OfficialSignatureBlock
              settings={{ ...settings, academicYear }}
              dateStr={reportDate}
              forceLight
              className="pt-8"
            />
          </section>
        )}
      </div>
    </div>
  );
};
