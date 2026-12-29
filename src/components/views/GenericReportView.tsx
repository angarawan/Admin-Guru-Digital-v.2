import React, { useEffect, useState } from 'react';
import {
  Printer,
  FileText,
  BookOpen,
  Camera,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { formatSubjectTitle } from '../../utils/formatPersonName';
import { cleanTabLabel, printWithTitle } from '../../utils/printDocument';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import {
  SpreadsheetUploadSection,
  UploadedSheetData,
} from '../assessment-report/SpreadsheetUploadSection';
import { WordStyleEditor } from '../assessment-report/WordStyleEditor';
import {
  DocumentationSection,
  DocumentationPhotoItem,
} from '../assessment-report/DocumentationSection';

export type GenericReportKey =
  | 'perencanaan'
  | 'guru_wali'
  | 'wali_kelas'
  | 'ekstrakurikuler'
  | 'pengembangan_diri';

interface GenericReportState {
  narrative: string;
  attachment: UploadedSheetData | null;
  docs: DocumentationPhotoItem[];
}

type StoredGenericReportsMap = Partial<Record<GenericReportKey, GenericReportState>>;

function loadGenericReport(key: GenericReportKey): GenericReportState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GENERIC_REPORTS);
    if (!raw) return { narrative: '', attachment: null, docs: [] };
    const parsed = JSON.parse(raw) as StoredGenericReportsMap;
    const item = parsed?.[key];
    return {
      narrative: item?.narrative || '',
      attachment: item?.attachment || null,
      docs: Array.isArray(item?.docs) ? item.docs : [],
    };
  } catch {
    return { narrative: '', attachment: null, docs: [] };
  }
}

function saveGenericReport(key: GenericReportKey, value: GenericReportState): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GENERIC_REPORTS);
    const current: StoredGenericReportsMap = raw ? JSON.parse(raw) : {};
    current[key] = value;
    localStorage.setItem(STORAGE_KEYS.GENERIC_REPORTS, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

interface GenericReportViewProps {
  reportKey: GenericReportKey;
  title: string;
  coverTitle: string;
  description: string;
  settings: AppSettings;
}

type GenericTab = 'all' | 'cover' | 'isi' | 'lampiran' | 'dokumentasi';

export const GenericReportView: React.FC<GenericReportViewProps> = ({
  reportKey,
  title,
  coverTitle,
  description,
  settings,
}) => {
  const [activeTab, setActiveTab] = useState<GenericTab>('all');
  const [semester, setSemester] = useState<string>(settings.semester || 'Ganjil');
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<GenericReportState>(() => loadGenericReport(reportKey));
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Reload state when switching between report modules (Perencanaan / Guru Wali / Wali Kelas / etc.)
  useEffect(() => {
    setState(loadGenericReport(reportKey));
    setActiveTab('all');
    setStorageWarning(null);
  }, [reportKey]);

  useEffect(() => {
    if (settings.semester) setSemester(settings.semester);
  }, [settings.semester]);

  useEffect(() => {
    if (settings.academicYear) setAcademicYear(settings.academicYear);
  }, [settings.academicYear]);

  const updateState = (partial: Partial<GenericReportState>) => {
    setStorageWarning(null);
    setState((prev) => {
      const next: GenericReportState = { ...prev, ...partial };
      const ok = saveGenericReport(reportKey, next);
      if (!ok) {
        setStorageWarning(
          'Ruang penyimpanan lokal browser penuh. Kurangi ukuran/jumlah foto atau PDF yang diupload.'
        );
      }
      return next;
    });
  };

  const handlePrint = () => {
    const label =
      activeTab === 'all'
        ? 'Dokumen Lengkap'
        : cleanTabLabel(tabs.find((t) => t.id === activeTab)?.label || 'Dokumen Lengkap');
    printWithTitle(`${title}_${label}`);
  };

  const subjectDisplay = formatSubjectTitle(settings.subject) || 'Pendidikan Jasmani, Olahraga dan Kesehatan';

  const tabs: { id: GenericTab; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'Laporan Lengkap', icon: FileSpreadsheet },
    { id: 'cover', label: '1. Cover', icon: BookOpen },
    { id: 'isi', label: '2. Isi Laporan', icon: FileText },
    { id: 'lampiran', label: '3. Lampiran (PDF / Excel)', icon: FileSpreadsheet },
    { id: 'dokumentasi', label: '4. Dokumentasi', icon: Camera },
  ];

  const show = (tab: Exclude<GenericTab, 'all'>) => activeTab === 'all' || activeTab === tab;

  return (
    <div className="space-y-6 pb-12">
      <style>{`
        @media print {
          .report-landscape-section {
            page: landscape_page;
            page-break-before: always;
            break-before: page;
          }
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

      {/* Header & Controls (hidden on print) */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-700 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                Portofolio Laporan Guru
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan {title}
              </h1>
              <p className="text-xs text-blue-100 max-w-2xl mt-1 leading-relaxed">
                {description}
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-800 font-bold text-xs shadow-md hover:bg-blue-50 transition-all cursor-pointer shrink-0 self-start md:self-auto"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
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
                placeholder="2026/2027"
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Tanda Tangan:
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

        {storageWarning && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}
      </div>

      {/* Printable Document Container (Times New Roman 12pt) */}
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {show('cover') && (
          <ReportCoverPage
            coverKey={reportKey}
            title={coverTitle}
            subtitle={subjectDisplay}
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            className="report-first-section"
          />
        )}

        {show('isi') && (
          <WordStyleEditor
            title={`Laporan ${title}`}
            settings={{ ...settings, academicYear }}
            semester={semester}
            reportDate={reportDate}
            value={state.narrative}
            onChange={(html) => updateState({ narrative: html })}
            className={activeTab === 'isi' ? 'report-first-section' : ''}
          />
        )}

        {show('lampiran') && (
          <SpreadsheetUploadSection
            sectionKey="lampiran_umum"
            title={`Lampiran ${title}`}
            description="Upload dokumen pendukung berupa file PDF, Excel (.xlsx/.xls), atau CSV; tampilan otomatis mengikuti isi file yang diupload."
            settings={{ ...settings, academicYear }}
            semester={semester}
            reportDate={reportDate}
            data={state.attachment}
            allowPdf
            hideTemplateDownload
            onChange={(next) => updateState({ attachment: next })}
            className={activeTab === 'lampiran' ? 'report-first-section' : ''}
          />
        )}

        {show('dokumentasi') && (
          <DocumentationSection
            title={`Dokumentasi ${title}`}
            settings={{ ...settings, academicYear }}
            semester={semester}
            reportDate={reportDate}
            items={state.docs}
            onChange={(next) => updateState({ docs: next })}
            className={activeTab === 'dokumentasi' ? 'report-first-section' : ''}
          />
        )}
      </div>
    </div>
  );
};
