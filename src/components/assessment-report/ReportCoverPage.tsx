import React, { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { AppSettings } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { useConfirm } from '../../context/ConfirmContext';
import {
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';

function loadCoverImage(coverKey?: string): string | null {
  if (!coverKey) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REPORT_COVERS);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[coverKey] || null;
  } catch {
    return null;
  }
}

function saveCoverImage(coverKey: string, dataUrl: string | null): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REPORT_COVERS);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    if (dataUrl) {
      map[coverKey] = dataUrl;
    } else {
      delete map[coverKey];
    }
    localStorage.setItem(STORAGE_KEYS.REPORT_COVERS, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

function compressCoverToA4(file: File, maxWidth = 1240, quality = 0.84): Promise<string> {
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
      img.onerror = () => reject(new Error('Gagal membaca gambar cover'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal memuat file gambar'));
    reader.readAsDataURL(file);
  });
}

interface ReportCoverPageProps {
  coverKey?: string;
  title: string;
  subtitle?: string;
  settings: AppSettings;
  semester: string;
  academicYear?: string;
  extraMeta?: { label: string; value: string }[];
  className?: string;
}

export const ReportCoverPage: React.FC<ReportCoverPageProps> = ({
  coverKey,
  title,
  subtitle,
  settings,
  semester,
  academicYear,
  extraMeta,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { confirmAction } = useConfirm();
  const [uploadedCover, setUploadedCover] = useState<string | null>(() =>
    loadCoverImage(coverKey)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setUploadedCover(loadCoverImage(coverKey));
    setErrorMsg(null);
  }, [coverKey]);

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !coverKey) return;
    setErrorMsg(null);

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Pilih file gambar cover (JPG, PNG, atau WebP) ukuran A4 Potrait.');
      e.target.value = '';
      return;
    }

    setIsBusy(true);
    try {
      const dataUrl = await compressCoverToA4(file);
      const saved = saveCoverImage(coverKey, dataUrl);
      if (!saved) {
        setErrorMsg(
          'Penyimpanan browser penuh. Gunakan gambar cover dengan ukuran file lebih kecil.'
        );
        return;
      }
      setUploadedCover(dataUrl);
    } catch {
      setErrorMsg('Gagal memproses gambar cover.');
    } finally {
      setIsBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveCover = async () => {
    if (!coverKey) return;
    const ok = await confirmAction('Hapus gambar cover yang diunggah dan kembali ke cover standar?');
    if (!ok) return;
    saveCoverImage(coverKey, null);
    setUploadedCover(null);
    setErrorMsg(null);
  };

  const schoolDisplay = formatSchoolName(settings.schoolName) || 'SMA Negeri 1 Tejakula';
  const subjectDisplay =
    formatSubjectTitle(settings.subject) || 'Pendidikan Jasmani, Olahraga dan Kesehatan';
  const teacherDisplay = formatPersonName(settings.teacherName) || '-';
  const teacherNipDisplay = settings.teacherNip || '-';
  const principalDisplay = formatPersonName(settings.principalName) || '-';
  const principalNipDisplay = settings.principalNip || '-';
  const yearDisplay = academicYear || settings.academicYear || '2026/2027';

  return (
    <section
      className={`report-sub-section report-portrait-section report-cover-page ${
        uploadedCover ? 'report-cover-uploaded' : ''
      } ${className}`}
    >
      {/* Upload Cover Controls (hidden on print) */}
      {coverKey && (
        <div className="print:hidden mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 font-sans">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>Cover Laporan (A4 Potrait)</strong> —{' '}
              {uploadedCover
                ? 'Menggunakan gambar cover yang Anda unggah.'
                : 'Unggah gambar cover A4 Potrait (JPG/PNG) untuk mengganti cover standar.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelectFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {isBusy
                ? 'Memproses...'
                : uploadedCover
                ? 'Ganti Gambar Cover'
                : 'Upload Cover A4 (Gambar)'}
            </button>
            {uploadedCover && (
              <button
                type="button"
                onClick={handleRemoveCover}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            )}
          </div>
          {errorMsg && (
            <div className="w-full flex items-center gap-1.5 text-xs text-rose-700 font-medium pt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      )}

      {/* Uploaded Full A4 Portrait Cover Image */}
      {uploadedCover ? (
        <div className="w-full max-w-[210mm] aspect-[210/297] mx-auto bg-white border border-slate-300 shadow-sm overflow-hidden print:max-w-none print:w-[210mm] print:h-[296mm] print:border-none print:shadow-none print:m-0">
          <img
            src={uploadedCover}
            alt={`Cover ${title}`}
            className="w-full h-full object-fill block"
          />
        </div>
      ) : (
        /* Default Generated Cover (A4 Portrait fallback) */
        <div className="min-h-[900px] flex flex-col justify-between p-8 sm:p-12 border-4 border-double border-slate-800 rounded-xl print:mb-0 print:min-h-[25cm] print:p-8 print:rounded-none print:border-4 print:border-double print:border-slate-900 bg-white text-slate-900">
          {/* Kop Sekolah Resmi */}
          <div className="pb-4">
            <img
              src="/assets/kop_sekolah.png"
              alt={`Kop Sekolah ${schoolDisplay}`}
              className="w-full max-w-3xl mx-auto h-auto object-contain block"
            />
          </div>

          {/* Judul Cover */}
          <div className="text-center my-8 sm:my-10 print:my-6 space-y-4">
            <div className="inline-block px-4 py-1.5 bg-slate-100 border border-slate-400 rounded-md text-[12pt] font-bold uppercase tracking-widest text-slate-800">
              DOKUMEN RESMI PORTOFOLIO GURU
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold uppercase text-slate-900 tracking-tight leading-snug">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[12pt] font-bold text-slate-800">{subtitle}</p>
            )}
            <div className="w-28 h-1 bg-slate-800 mx-auto" />
            <p className="text-[12pt] font-semibold text-slate-800">
              Semester {semester}
              <br />
              Tahun Ajaran {yearDisplay}
            </p>
          </div>

          {/* Identitas Penyusun & Pengesahan */}
          <div className="border border-slate-400 rounded-md p-6 print:p-5 max-w-xl mx-auto w-full text-[12pt] bg-slate-50/60 print:bg-white">
            <table className="report-cover-table w-full text-slate-900">
              <tbody>
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top w-48">
                    Mata Pelajaran
                  </td>
                  <td className="py-1 pr-2 font-bold align-top w-3">:</td>
                  <td className="py-1 font-bold">{subjectDisplay}</td>
                </tr>
                {extraMeta?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                      {item.label}
                    </td>
                    <td className="py-1 pr-2 font-bold align-top">:</td>
                    <td className="py-1 font-bold">{item.value}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                    Guru Pengampu
                  </td>
                  <td className="py-1 pr-2 font-bold align-top">:</td>
                  <td className="py-1 font-bold">{teacherDisplay}</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                    NIP / NIPPPK Guru
                  </td>
                  <td className="py-1 pr-2 font-bold align-top">:</td>
                  <td className="py-1 font-bold">{teacherNipDisplay}</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                    Kepala Sekolah
                  </td>
                  <td className="py-1 pr-2 font-bold align-top">:</td>
                  <td className="py-1 font-bold">{principalDisplay}</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                    NIP Kepala Sekolah
                  </td>
                  <td className="py-1 pr-2 font-bold align-top">:</td>
                  <td className="py-1 font-bold">{principalNipDisplay}</td>
                </tr>
                <tr>
                  <td className="py-1 pr-3 font-semibold text-slate-700 whitespace-nowrap align-top">
                    Unit Kerja
                  </td>
                  <td className="py-1 pr-2 font-bold align-top">:</td>
                  <td className="py-1 font-bold">{schoolDisplay}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Footer Cover */}
          <div className="text-center pt-6 text-[12pt] font-semibold text-slate-700 border-t border-slate-400">
            {schoolDisplay.toUpperCase()}
            <br />
            TAHUN AJARAN {yearDisplay}
          </div>
        </div>
      )}
    </section>
  );
};
