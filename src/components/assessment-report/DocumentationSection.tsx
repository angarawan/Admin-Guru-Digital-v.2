import React, { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  ImagePlus,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { SchoolKopHeader } from '../ui/SchoolKopHeader';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { formatPersonName, formatSchoolName, formatSubjectTitle } from '../../utils/formatPersonName';
import { formatIndoDate } from '../../utils/dateFormat';
import { useConfirm } from '../../context/ConfirmContext';
import { isImageFile, isPdfFile } from '../../utils/evidenceAttachments';

export interface DocumentationPhotoItem {
  id: string;
  title: string;
  caption: string;
  date: string;
  imageDataUrl: string;
}

interface DocumentationSectionProps {
  title: string;
  settings: AppSettings;
  semester: string;
  reportDate: string;
  items: DocumentationPhotoItem[];
  onChange: (next: DocumentationPhotoItem[]) => void;
  className?: string;
  orientation?: 'portrait' | 'landscape';
}

function compressImageToDataUrl(file: File, maxWidth = 1000, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Gagal memproses gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file foto'));
    reader.readAsDataURL(file);
  });
}

export const DocumentationSection: React.FC<DocumentationSectionProps> = ({
  title,
  settings,
  semester,
  reportDate,
  items,
  onChange,
  className = '',
  orientation = 'portrait',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { confirmAction } = useConfirm();
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(reportDate);
  const [newCaption, setNewCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setErrorMsg(null);
    setIsUploading(true);

    try {
      const additions: DocumentationPhotoItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fallbackName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        if (isPdfFile(file)) {
          const { renderPdfFileToImages } = await import('./pdfToImages');
          const res = await renderPdfFileToImages(file, {
            maxPages: 12,
            scale: 1.35,
            quality: 0.78,
          });
          for (const pg of res.pages) {
            additions.push({
              id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              title:
                res.pages.length > 1
                  ? `${fallbackName} (Hal. ${pg.pageNumber})`
                  : fallbackName || `Dokumen ${items.length + additions.length + 1}`,
              caption: newCaption.trim(),
              date: newDate || reportDate,
              imageDataUrl: pg.dataUrl,
            });
          }
          continue;
        }
        if (!isImageFile(file)) {
          continue;
        }
        const compressed = await compressImageToDataUrl(file);
        const chosenTitle =
          newTitle.trim() && files.length === 1
            ? newTitle.trim()
            : newTitle.trim()
            ? `${newTitle.trim()} (${i + 1})`
            : fallbackName || `Dokumentasi ${items.length + additions.length + 1}`;

        additions.push({
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: chosenTitle,
          caption: newCaption.trim(),
          date: newDate || reportDate,
          imageDataUrl: compressed,
        });
      }

      if (additions.length === 0) {
        setErrorMsg('Pilih file gambar (JPG, PNG, WebP) atau PDF yang valid.');
      } else {
        onChange([...items, ...additions]);
        setNewTitle('');
        setNewCaption('');
      }
    } catch {
      setErrorMsg('Gagal memproses foto. Coba gunakan ukuran gambar yang lebih kecil.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUpdateField = (
    id: string,
    field: 'title' | 'caption' | 'date',
    value: string
  ) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const handleDelete = async (id: string, itemTitle: string) => {
    const ok = await confirmAction(`Hapus foto dokumentasi "${itemTitle}"?`);
    if (!ok) return;
    onChange(items.filter((item) => item.id !== id));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const temp = next[index];
    next[index] = next[targetIdx];
    next[targetIdx] = temp;
    onChange(next);
  };

  const schoolDisplay = formatSchoolName(settings.schoolName) || '-';
  const subjectDisplay = formatSubjectTitle(settings.subject) || '-';
  const teacherDisplay = formatPersonName(settings.teacherName) || '-';

  return (
    <section
      className={`report-sub-section ${
        orientation === 'landscape' ? 'report-landscape-section' : 'report-portrait-section'
      } ${className}`}
    >
      {/* Upload Form (hidden on print) */}
      <div className="print:hidden mb-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-sky-600 shrink-0" />
            <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                orientation === 'landscape'
                  ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              {orientation === 'landscape' ? 'Lanskap' : 'Potrait'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            Total foto: <strong>{items.length}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Nama / Judul Dokumentasi
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Pelaksanaan Penilaian Praktik"
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Tanggal Kegiatan
            </label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Keterangan Singkat (Opsional)
            </label>
            <input
              type="text"
              value={newCaption}
              onChange={(e) => setNewCaption(e.target.value)}
              placeholder="Lokasi / kelas / catatan singkat"
              className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {isUploading ? 'Memproses...' : 'Upload Foto / PDF Dokumentasi'}
          </button>
          <span className="text-[11px] text-slate-500">
            Bisa pilih lebih dari 1 foto atau PDF sekaligus. Judul &amp; keterangan dapat diedit langsung pada setiap kartu.
          </span>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Printable Header */}
      <div className="mb-4">
        <SchoolKopHeader
          forceLight
          title={title.toUpperCase()}
          subtitle={
            <div className="text-[11px] print:text-[9.5px] text-slate-700 grid grid-cols-2 gap-x-6 gap-y-0.5 text-left mt-1.5 border border-slate-300/80 rounded px-3 py-1.5 bg-slate-50/70">
              <div><span className="text-slate-500">Nama Sekolah:</span> <strong>{schoolDisplay}</strong></div>
              <div><span className="text-slate-500">Mata Pelajaran:</span> <strong>{subjectDisplay}</strong></div>
              <div><span className="text-slate-500">Semester:</span> <strong>{semester}</strong></div>
              <div><span className="text-slate-500">Tahun Ajaran:</span> <strong>{settings.academicYear || '-'}</strong></div>
            </div>
          }
          rightMeta={
            <>
              <div><strong>Guru:</strong> {teacherDisplay}</div>
              <div><strong>NIP:</strong> {settings.teacherNip || '-'}</div>
            </>
          }
        />
      </div>

      {/* Photo Grid (2 columns on A4 Portrait) */}
      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 print:gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="border border-slate-300 print:border-slate-700 rounded-lg overflow-hidden bg-white break-inside-avoid flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-200 print:border-slate-400">
                <img
                  src={item.imageDataUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Screen Editable Metadata */}
              <div className="print:hidden p-2.5 space-y-1.5 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">
                    Foto {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                      title="Pindah ke atas"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                      title="Pindah ke bawah"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.title)}
                      className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => handleUpdateField(item.id, 'title', e.target.value)}
                  placeholder="Nama / judul foto"
                  className="w-full text-xs font-bold px-2 py-1 border border-slate-200 rounded text-slate-900"
                />
                <input
                  type="date"
                  value={item.date}
                  onChange={(e) => handleUpdateField(item.id, 'date', e.target.value)}
                  className="w-full text-[11px] font-mono px-2 py-1 border border-slate-200 rounded text-slate-700"
                />
                <input
                  type="text"
                  value={item.caption}
                  onChange={(e) => handleUpdateField(item.id, 'caption', e.target.value)}
                  placeholder="Keterangan singkat (opsional)"
                  className="w-full text-[11px] px-2 py-1 border border-slate-200 rounded text-slate-600"
                />
              </div>

              {/* Print Metadata */}
              <div className="hidden print:block p-2 text-center">
                <div className="text-[9.5px] font-bold text-slate-900">
                  {idx + 1}. {item.title || `Dokumentasi ${idx + 1}`}
                </div>
                {item.date && (
                  <div className="text-[8.5px] text-slate-600 mt-0.5">
                    Tanggal: {formatIndoDate(item.date)}
                  </div>
                )}
                {item.caption && (
                  <div className="text-[8.5px] text-slate-700 mt-0.5">{item.caption}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-10 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50 text-slate-500 text-xs space-y-2">
          <ImagePlus className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="font-semibold text-slate-700">
            Belum ada foto dokumentasi yang ditambahkan.
          </p>
          <p className="text-[11px] print:hidden">
            Isi nama kegiatan dan klik <strong>Upload Foto Dokumentasi</strong> di atas.
          </p>
        </div>
      )}

      <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="pt-6 print:pt-4" />
    </section>
  );
};
