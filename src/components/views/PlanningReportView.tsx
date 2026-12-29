import React, { useEffect, useMemo, useState } from 'react';
import {
  Printer,
  BookOpen,
  List,
  Calendar,
  Clock,
  CalendarDays,
  FileSpreadsheet,
  Target,
  FileText,
  ClipboardList,
  CheckSquare,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { AppSettings, ClassItem, PeriodTime, ScheduleItem } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import { useConfirm } from '../../context/ConfirmContext';
import { formatSubjectTitle } from '../../utils/formatPersonName';
import { cleanTabLabel, printWithTitle } from '../../utils/printDocument';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';
import { ReportDaftarIsiPage } from '../assessment-report/ReportDaftarIsiPage';
import {
  createDefaultPlanningReport,
  PlanningReportState,
  TOC_SECTIONS,
} from '../planning-report/planningDefaults';
import {
  CpAtpSection,
  JadwalMengajarSection,
  KalenderPendidikanSection,
  KktpSectionView,
  LkmSectionView,
  MingguEfektifSection,
  ModulAjarSectionView,
  PromesSection,
  ProtaSection,
} from '../planning-report/PlanningTables';

interface PlanningReportViewProps {
  settings: AppSettings;
  classes: ClassItem[];
  periods: PeriodTime[];
  schedules: ScheduleItem[];
}

type PlanningTab =
  | 'all'
  | 'cover'
  | 'daftar_isi'
  | 'kalender'
  | 'jadwal'
  | 'minggu_efektif'
  | 'prota'
  | 'promes'
  | 'cp_atp'
  | 'modul_ajar'
  | 'lkm'
  | 'kktp';

function loadPlanningState(): PlanningReportState {
  const defaults = createDefaultPlanningReport();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PLANNING_REPORT);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PlanningReportState>;
    return {
      ...defaults,
      ...parsed,
      tocPages: { ...defaults.tocPages, ...(parsed.tocPages || {}) },
      jadwalRows: Array.isArray(parsed.jadwalRows) ? parsed.jadwalRows : defaults.jadwalRows,
    };
  } catch {
    return defaults;
  }
}

function savePlanningState(state: PlanningReportState): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.PLANNING_REPORT, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const PlanningReportView: React.FC<PlanningReportViewProps> = ({
  settings,
  classes,
  periods,
  schedules,
}) => {
  const { confirmAction } = useConfirm();
  const [activeTab, setActiveTab] = useState<PlanningTab>('all');
  const [semester, setSemester] = useState<'Ganjil' | 'Genap'>(
    settings.semester === 'Genap' ? 'Genap' : 'Ganjil'
  );
  const [academicYear, setAcademicYear] = useState<string>(settings.academicYear || '2026/2027');
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [state, setState] = useState<PlanningReportState>(loadPlanningState);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    if (settings.semester === 'Genap' || settings.semester === 'Ganjil') {
      setSemester(settings.semester);
    }
  }, [settings.semester]);

  useEffect(() => {
    if (settings.academicYear) setAcademicYear(settings.academicYear);
  }, [settings.academicYear]);

  const updateState = (partial: Partial<PlanningReportState>) => {
    setStorageWarning(null);
    setState((prev) => {
      const next: PlanningReportState = { ...prev, ...partial };
      const ok = savePlanningState(next);
      if (!ok) {
        setStorageWarning(
          'Penyimpanan lokal browser penuh. Kurangi ukuran file PDF yang diupload agar perubahan dapat disimpan.'
        );
      }
      return next;
    });
  };

  const handleResetDefaults = async () => {
    const ok = await confirmAction(
      'Kembalikan seluruh isi dokumen Perencanaan Pembelajaran ke contoh bawaan 2026/2027?'
    );
    if (!ok) return;
    const defaults = createDefaultPlanningReport();
    setState(defaults);
    savePlanningState(defaults);
    setStorageWarning(null);
  };

  const tabs: { id: PlanningTab; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'Dokumen Lengkap', icon: BookOpen },
    { id: 'cover', label: 'Cover', icon: BookOpen },
    { id: 'daftar_isi', label: 'Daftar Isi', icon: List },
    { id: 'kalender', label: 'Kalender Pendidikan', icon: Calendar },
    { id: 'jadwal', label: 'Jadwal Pelajaran', icon: Clock },
    { id: 'minggu_efektif', label: 'Minggu Efektif', icon: CalendarDays },
    { id: 'prota', label: 'Prota', icon: FileSpreadsheet },
    { id: 'promes', label: 'Promes (Lanskap)', icon: FileSpreadsheet },
    { id: 'cp_atp', label: 'CP - ATP (Lanskap)', icon: Target },
    { id: 'modul_ajar', label: 'Modul Ajar', icon: FileText },
    { id: 'lkm', label: 'LKM', icon: ClipboardList },
    { id: 'kktp', label: 'KKTP', icon: CheckSquare },
  ];

  const show = (tab: Exclude<PlanningTab, 'all'>) => activeTab === 'all' || activeTab === tab;
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );

  const computedTocPages = useMemo<Record<string, string>>(() => {
    const attPages = (
      att: typeof state.kalenderAttachment,
      fallback: number
    ) => {
      if (!att) return Math.max(1, fallback);
      if (att.fileType === 'pdf') return Math.max(1, att.pdfPages?.length || 1);
      return Math.max(1, Math.ceil((att.rows?.length || 1) / 30));
    };
    const protaRows = state.protaItems.reduce(
      (acc, it) => acc + Math.max(1, it.tujuanPembelajaran?.length || 1),
      0
    );
    const promesList = semester === 'Ganjil' ? state.promesGanjil : state.promesGenap;
    const promesRows = promesList.length;
    let cursor = 1;
    const next: Record<string, string> = {};
    next.kalender = String(cursor);
    cursor += attPages(state.kalenderAttachment, 1);
    next.jadwal = String(cursor);
    cursor += attPages(state.jadwalAttachment, 1);
    next.minggu_efektif = String(cursor);
    cursor += 1;
    next.prota = String(cursor);
    cursor += attPages(state.protaAttachment, Math.ceil(Math.max(protaRows, 1) / 10));
    next.promes = String(cursor);
    cursor += attPages(state.promesAttachment, Math.ceil(Math.max(promesRows, 1) / 2));
    next.cp_atp = String(cursor);
    cursor += attPages(state.atpAttachment, Math.ceil(Math.max(state.atpRows.length, 1) / 6));
    next.modul_ajar = String(cursor);
    cursor += attPages(
      state.modulAttachment,
      Math.ceil(Math.max(state.modulRows.length, 1) / 3)
    );
    next.lkm = String(cursor);
    cursor += attPages(state.lkmAttachment, 2);
    next.kktp = String(cursor);
    return next;
  }, [
    semester,
    state.kalenderAttachment,
    state.jadwalAttachment,
    state.protaItems,
    state.protaAttachment,
    state.promesGanjil,
    state.promesGenap,
    state.promesAttachment,
    state.atpAttachment,
    state.atpRows.length,
    state.modulAttachment,
    state.modulRows.length,
    state.lkmAttachment,
  ]);

  useEffect(() => {
    const hasDiff = Object.keys(computedTocPages).some(
      (key) => (state.tocPages[key] ?? '') !== computedTocPages[key]
    );
    if (hasDiff) {
      updateState({ tocPages: { ...state.tocPages, ...computedTocPages } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computedTocPages]);

  return (
    <div className="space-y-6 pb-12 print:space-y-0 print:pb-0">
      <style>{`
        @media print {
          ${
            activeTab === 'promes' || activeTab === 'cp_atp'
              ? `@page { size: A4 landscape; margin: 2.5cm 2.5cm 3cm 2.5cm; counter-increment: page 1; @bottom-center { content: none; } @bottom-right { content: counter(page); font-family: "Times New Roman", Times, Georgia, serif; font-size: 10pt; color: #0f172a; vertical-align: top; padding-top: 8pt; } }`
              : ''
          }
          .report-landscape-section {
            page: landscape_page !important;
            page-break-before: always;
            break-before: page;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
            box-sizing: border-box !important;
          }
          .report-portrait-section:not(.report-cover-page):not(.report-toc-section):not(.report-frontmatter-section) {
            page: portrait_page !important;
            page-break-before: always;
            break-before: page;
            overflow: visible !important;
          }
          .report-first-section {
            page-break-before: auto !important;
            break-before: auto !important;
          }
        }
      `}</style>

      {/* Header & Controls (hidden on print) */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-teal-700 via-cyan-700 to-blue-700 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                Perangkat Ajar &amp; Portofolio Guru
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan Perencanaan Pembelajaran
              </h1>
              <p className="text-xs text-cyan-100 max-w-2xl mt-1 leading-relaxed">
                Struktur lengkap sesuai dokumen contoh: Cover, Daftar Isi, Kalender Pendidikan, Jadwal Pelajaran, Rincian Minggu Efektif, Prota, Promes, CP-ATP, Modul Ajar, LKM, dan KKTP.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-auto">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/25 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Contoh
              </button>
              <button
                type="button"
                onClick={() => {
                  const activeLabel =
                    tabs.find((t) => t.id === activeTab)?.label || 'Dokumen Lengkap';
                  printWithTitle(`Perencanaan_${cleanTabLabel(activeLabel)}`);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-800 font-bold text-xs shadow-md hover:bg-teal-50 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Semester:
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as 'Ganjil' | 'Genap')}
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
                Fase / Kelas:
              </label>
              <input
                type="text"
                value={state.faseKelas}
                onChange={(e) => updateState({ faseKelas: e.target.value })}
                placeholder="F / XI"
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
                      ? 'bg-teal-600 text-white shadow-xs'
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
      <div className="printable-area report-document-tnr bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:w-auto print:max-w-none print:overflow-visible print:border-none print:shadow-none print:p-0 print:rounded-none space-y-10 print:space-y-0">
        {show('cover') && (
          <ReportCoverPage
            coverKey="perencanaan"
            title="PERENCANAAN PEMBELAJARAN"
            subtitle={subjectDisplay}
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            extraMeta={[{ label: 'Fase / Kelas', value: state.faseKelas }]}
            className="report-first-section"
          />
        )}

        {show('daftar_isi') && (
          <ReportDaftarIsiPage
            storageKey={STORAGE_KEYS.PLANNING_TOC}
            defaultItems={TOC_SECTIONS.map((s) => ({
              id: s.id,
              label: s.label,
              page: s.defaultPage,
            }))}
            autoPages={computedTocPages}
            className={activeTab === 'daftar_isi' ? 'report-first-section' : ''}
          />
        )}

        {show('kalender') && (
          <KalenderPendidikanSection
            settings={settings}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            skNomor={state.kalenderSkNomor}
            skTanggal={state.kalenderSkTanggal}
            attachment={state.kalenderAttachment}
            onChangeMeta={(field, val) => updateState({ [field]: val })}
            onChangeAttachment={(next) => updateState({ kalenderAttachment: next })}
            className={activeTab === 'kalender' ? 'report-first-section' : ''}
          />
        )}

        {show('jadwal') && (
          <JadwalMengajarSection
            settings={settings}
            classes={classes}
            periods={periods}
            schedules={schedules}
            rows={state.jadwalRows}
            onChangeRows={(next) => updateState({ jadwalRows: next })}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            attachment={state.jadwalAttachment}
            onChangeAttachment={(next) => updateState({ jadwalAttachment: next })}
            className={activeTab === 'jadwal' ? 'report-first-section' : ''}
          />
        )}

        {show('minggu_efektif') && (
          <MingguEfektifSection
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            jpPerMinggu={state.jpPerMinggu}
            cadanganMinggu={state.cadanganMinggu}
            rows={semester === 'Ganjil' ? state.mingguEfektifGanjil : state.mingguEfektifGenap}
            onChangeRows={(next) =>
              updateState(
                semester === 'Ganjil'
                  ? { mingguEfektifGanjil: next }
                  : { mingguEfektifGenap: next }
              )
            }
            onChangeConfig={(field, val) => updateState({ [field]: val })}
            className={activeTab === 'minggu_efektif' ? 'report-first-section' : ''}
          />
        )}

        {show('prota') && (
          <ProtaSection
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            cpSummaries={state.cpSummaries}
            items={state.protaItems}
            attachment={state.protaAttachment}
            onChangeItems={(next) => updateState({ protaItems: next })}
            onChangeAttachment={(next) => updateState({ protaAttachment: next })}
            className={activeTab === 'prota' ? 'report-first-section' : ''}
          />
        )}

        {show('promes') && (
          <PromesSection
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            cpSummaries={state.cpSummaries}
            items={semester === 'Ganjil' ? state.promesGanjil : state.promesGenap}
            cadanganWeeks={
              semester === 'Ganjil'
                ? state.promesCadanganGanjil || Array(30).fill('')
                : state.promesCadanganGenap || Array(30).fill('')
            }
            textDir={state.promesTextDir || 'auto'}
            catatan={state.promesCatatan}
            cadanganJp={state.cadanganMinggu * state.jpPerMinggu}
            attachment={state.promesAttachment}
            onChangeItems={(next) =>
              updateState(
                semester === 'Ganjil' ? { promesGanjil: next } : { promesGenap: next }
              )
            }
            onChangeCadanganWeeks={(next) =>
              updateState(
                semester === 'Ganjil'
                  ? { promesCadanganGanjil: next }
                  : { promesCadanganGenap: next }
              )
            }
            onChangeTextDir={(dir) => updateState({ promesTextDir: dir })}
            onChangeCatatan={(val) => updateState({ promesCatatan: val })}
            onChangeAttachment={(next) => updateState({ promesAttachment: next })}
            className={activeTab === 'promes' ? 'report-first-section' : ''}
          />
        )}

        {show('cp_atp') && (
          <CpAtpSection
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            cpSummaries={state.cpSummaries}
            rows={state.atpRows}
            attachment={state.atpAttachment}
            onChangeRows={(next) => updateState({ atpRows: next })}
            onChangeAttachment={(next) => updateState({ atpAttachment: next })}
            className={activeTab === 'cp_atp' ? 'report-first-section' : ''}
          />
        )}

        {show('modul_ajar') && (
          <ModulAjarSectionView
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            modulTitle={state.modulTitle}
            modulAlokasiWaktu={state.modulAlokasiWaktu}
            rows={state.modulRows}
            attachment={state.modulAttachment}
            onChangeField={(field, val) => updateState({ [field]: val })}
            onChangeRows={(next) => updateState({ modulRows: next })}
            onChangeAttachment={(next) => updateState({ modulAttachment: next })}
            className={activeTab === 'modul_ajar' ? 'report-first-section' : ''}
          />
        )}

        {show('lkm') && (
          <LkmSectionView
            settings={settings}
            state={state}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            onChange={updateState}
            className={activeTab === 'lkm' ? 'report-first-section' : ''}
          />
        )}

        {show('kktp') && (
          <KktpSectionView
            settings={settings}
            faseKelas={state.faseKelas}
            semester={semester}
            academicYear={academicYear}
            reportDate={reportDate}
            cpSummaries={state.cpSummaries}
            items={state.kktpItems}
            attachment={state.kktpAttachment}
            onChangeItems={(next) => updateState({ kktpItems: next })}
            onChangeAttachment={(next) => updateState({ kktpAttachment: next })}
            className={activeTab === 'kktp' ? 'report-first-section' : ''}
          />
        )}
      </div>
    </div>
  );
};
