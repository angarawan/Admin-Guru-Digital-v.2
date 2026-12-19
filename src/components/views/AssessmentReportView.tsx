import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Printer,
  Download,
  Filter,
  Users,
  GraduationCap,
  HeartHandshake,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  School,
  FileSpreadsheet,
} from 'lucide-react';
import {
  Student,
  ClassItem,
  KnowledgeAssessment,
  SkillAssessment,
  AttitudeAssessment,
  AppSettings,
} from '../../types';
import { SchoolKopHeader } from '../ui/SchoolKopHeader';
import { formatPersonName } from '../../utils/formatPersonName';

interface AssessmentReportViewProps {
  students: Student[];
  classes: ClassItem[];
  knowledgeAssessments: KnowledgeAssessment[];
  skillAssessments: SkillAssessment[];
  attitudeAssessments: AttitudeAssessment[];
  settings: AppSettings;
}

type AssessmentTab = 'all' | 'leger' | 'pengetahuan' | 'keterampilan' | 'sikap' | 'pengesahan';

export const AssessmentReportView: React.FC<AssessmentReportViewProps> = ({
  students,
  classes,
  knowledgeAssessments,
  skillAssessments,
  attitudeAssessments,
  settings,
}) => {
  const [activeTab, setActiveTab] = useState<AssessmentTab>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || 'all');
  const [selectedSemester, setSelectedSemester] = useState<string>(settings.semester || 'Ganjil');
  const [kktpScore, setKktpScore] = useState<number>(75);
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (selectedClassId !== 'all' && classes.length > 0 && !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0]?.id || 'all');
    }
  }, [classes, selectedClassId]);

  // Filter students with class name fallback
  const filteredStudents = useMemo(() => {
    if (selectedClassId === 'all') return students;
    const curCls = classes.find((c) => c.id === selectedClassId);
    return students.filter((s) => {
      if (s.classId === selectedClassId) return true;
      if (curCls && s.classId.toLowerCase() === curCls.name.toLowerCase()) return true;
      return false;
    });
  }, [students, selectedClassId, classes]);

  // Filter assessments
  const filteredKnowledge = useMemo(() => {
    return knowledgeAssessments.filter((k) => {
      const matchClass = selectedClassId === 'all' || k.classId === selectedClassId;
      const matchSem = !k.semester || k.semester === selectedSemester;
      return matchClass && matchSem;
    });
  }, [knowledgeAssessments, selectedClassId, selectedSemester]);

  const filteredSkills = useMemo(() => {
    return skillAssessments.filter((s) => {
      const matchClass = selectedClassId === 'all' || s.classId === selectedClassId;
      const matchSem = !s.semester || s.semester === selectedSemester;
      return matchClass && matchSem;
    });
  }, [skillAssessments, selectedClassId, selectedSemester]);

  const filteredAttitudes = useMemo(() => {
    return attitudeAssessments.filter((a) => {
      const matchClass = selectedClassId === 'all' || a.classId === selectedClassId;
      const matchSem = !a.semester || a.semester === selectedSemester;
      return matchClass && matchSem;
    });
  }, [attitudeAssessments, selectedClassId, selectedSemester]);

  // Compute final student grades
  const studentGrades = useMemo(() => {
    return filteredStudents.map((st) => {
      // Pengetahuan
      const stKnow = filteredKnowledge.filter((k) => k.studentId === st.id);
      const knowAvg =
        stKnow.length > 0
          ? Math.round(stKnow.reduce((acc, cur) => acc + (cur.score || 0), 0) / stKnow.length)
          : 0;

      // Keterampilan
      const stSkill = filteredSkills.filter((s) => s.studentId === st.id);
      const skillAvg =
        stSkill.length > 0
          ? Math.round(stSkill.reduce((acc, cur) => acc + (cur.finalScore || 0), 0) / stSkill.length)
          : 0;

      // Sikap
      const stAtt = filteredAttitudes.filter((a) => a.studentId === st.id);
      const attAvg =
        stAtt.length > 0
          ? Math.round(
              stAtt.reduce((acc, cur) => {
                const s = cur.scores || {};
                const vals = [
                  s.discipline || 3,
                  s.responsibility || 3,
                  s.cooperation || 3,
                  s.sportsmanship || 3,
                  s.confidence || 3,
                ];
                const avg4 = vals.reduce((a, b) => a + b, 0) / vals.length;
                return acc + (avg4 / 4) * 100;
              }, 0) / stAtt.length
            )
          : 0;

      // Nilai Akhir PJOK (40% Keterampilan praktik, 30% Pengetahuan, 30% Sikap sportivitas jika lengkap, atau rerata aktif)
      let finalScore = 0;
      const activeScores = [];
      if (skillAvg > 0) activeScores.push({ val: skillAvg, weight: 0.4 });
      if (knowAvg > 0) activeScores.push({ val: knowAvg, weight: 0.3 });
      if (attAvg > 0) activeScores.push({ val: attAvg, weight: 0.3 });

      if (activeScores.length > 0) {
        const totalWeight = activeScores.reduce((acc, cur) => acc + cur.weight, 0);
        const weightedSum = activeScores.reduce((acc, cur) => acc + cur.val * cur.weight, 0);
        finalScore = Math.round(weightedSum / totalWeight);
      }

      // Predikat
      let predicate = 'D';
      if (finalScore >= 90) predicate = 'A';
      else if (finalScore >= 80) predicate = 'B';
      else if (finalScore >= kktpScore) predicate = 'C';

      const isPassed = finalScore >= kktpScore;

      // Deskripsi Capaian PJOK
      let description = '';
      if (finalScore >= 90) {
        description =
          'Sangat mahir dan konsisten dalam mempraktikkan keterampilan gerak, menguasai strategi taktik olahraga, serta menunjukkan sportivitas dan kerjasama yang luar biasa.';
      } else if (finalScore >= 80) {
        description =
          'Mampu mempraktikkan keterampilan gerak dasar dan kombinasi dengan baik, memahami konsep kebugaran jasmani, dan aktif bekerjasama dalam tim.';
      } else if (finalScore >= kktpScore) {
        description =
          'Cukup menguasai teknik dasar olahraga dan memahami konsep kesehatan jasmani, perlu sedikit peningkatan konsistensi dan kelenturan gerak.';
      } else if (finalScore > 0) {
        description =
          'Perlu bimbingan dan pendampingan remedial dalam penguasaan teknik dasar praktik lapangan serta peningkatan motivasi kebugaran jasmani.';
      } else {
        description = 'Belum ada penilaian yang tercatat pada semester ini.';
      }

      return {
        ...st,
        knowledgeAvg: knowAvg,
        skillAvg: skillAvg,
        attitudeAvg: attAvg,
        finalScore: finalScore,
        predicate: predicate,
        isPassed: isPassed,
        description: description,
      };
    });
  }, [filteredStudents, filteredKnowledge, filteredSkills, filteredAttitudes, kktpScore]);

  // Statistics
  const stats = useMemo(() => {
    const validScores = studentGrades.map((s) => s.finalScore).filter((v) => v > 0);
    if (validScores.length === 0) {
      return { avg: 0, highest: 0, lowest: 0, passedPercent: 0, passedCount: 0 };
    }
    const sum = validScores.reduce((a, b) => a + b, 0);
    const avg = Math.round(sum / validScores.length);
    const highest = Math.max(...validScores);
    const lowest = Math.min(...validScores);
    const passedCount = studentGrades.filter((s) => s.isPassed && s.finalScore > 0).length;
    const passedPercent = Math.round((passedCount / validScores.length) * 100);

    return { avg, highest, lowest, passedPercent, passedCount };
  }, [studentGrades]);

  const selectedClassName =
    selectedClassId === 'all'
      ? 'Semua Kelas'
      : classes.find((c) => c.id === selectedClassId)?.name || 'Kelas';

  const formatIndoDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const [y, m, d] = dateStr.split('-');
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
      ];
      return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
    } catch {
      return dateStr;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'No',
      'NISN',
      'Nama Murid',
      'L/P',
      'Kelas',
      'Nilai Pengetahuan',
      'Nilai Keterampilan',
      'Nilai Sikap',
      'Nilai Akhir PJOK',
      'Predikat',
      'Status KKTP',
      'Deskripsi Capaian',
    ];

    const rows = studentGrades.map((s, idx) => [
      idx + 1,
      `'${s.nisn || s.nis || ''}`,
      `"${s.name}"`,
      s.gender,
      classes.find((c) => c.id === s.classId)?.name || '',
      s.knowledgeAvg,
      s.skillAvg,
      s.attitudeAvg,
      s.finalScore,
      s.predicate,
      s.isPassed ? 'TUNTAS' : 'BELUM TUNTAS',
      `"${s.description}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Laporan_Penilaian_PJOK_${selectedClassName.replace(/\s+/g, '_')}_Semester_${selectedSemester}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header and Controls (Hidden when printing) */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs text-white mb-2">
                <Award className="w-3.5 h-3.5" />
                Laporan Asesmen & Leger Rapor PJOK
              </span>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Laporan Penilaian Capaian Pembelajaran
              </h1>
              <p className="text-xs text-emerald-100 max-w-2xl mt-1 leading-relaxed">
                Rekapitulasi resmi nilai Pengetahuan, Keterampilan Praktik Olahraga, dan Sikap Sportivitas
                peserta didik dilengkapi predikat, status ketercapaian KKTP, dan lembar pengesahan tanda tangan.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-xs shadow-md hover:bg-emerald-900 transition-all border border-emerald-500/50"
              >
                <Download className="w-4 h-4" />
                Ekspor Excel / CSV
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-800 font-bold text-xs shadow-md hover:bg-emerald-50 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>

        {/* Filter controls */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Pilih Kelas:
              </label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">Semua Kelas</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Kelas {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Semester:
              </label>
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Kriteria Ketuntasan (KKTP):
              </label>
              <input
                type="number"
                min={50}
                max={100}
                value={kktpScore}
                onChange={(e) => setKktpScore(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Tanggal Pengesahan:
              </label>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {[
              { id: 'all', label: 'Laporan Lengkap (Semua Bagian)', icon: FileSpreadsheet },
              { id: 'leger', label: '1. Rekap Nilai Akhir & Rapor (Leger)', icon: BarChart3 },
              { id: 'pengetahuan', label: `2. Penilaian Pengetahuan (${filteredKnowledge.length})`, icon: GraduationCap },
              { id: 'keterampilan', label: `3. Penilaian Keterampilan (${filteredSkills.length})`, icon: Award },
              { id: 'sikap', label: `4. Penilaian Sikap (${filteredAttitudes.length})`, icon: HeartHandshake },
              { id: 'pengesahan', label: '5. Lembar Pengesahan Nilai', icon: School },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as AssessmentTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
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

        {/* Statistical Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">Total Siswa</span>
            <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
              {studentGrades.length} <span className="text-xs font-normal text-slate-500">murid</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">Rata-rata Kelas</span>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
              {stats.avg}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block">Nilai Tertinggi</span>
            <div className="text-xl font-black text-blue-700 dark:text-blue-300 mt-1 font-mono">
              {stats.highest}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block">Nilai Terendah</span>
            <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1 font-mono">
              {stats.lowest}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 block">Ketuntasan KKTP</span>
            <div className="text-xl font-black text-teal-700 dark:text-teal-300 mt-1 font-mono">
              {stats.passedPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* Printable Assessment Document Container */}
      <div className="printable-area bg-white text-slate-900 shadow-xl rounded-2xl p-6 sm:p-10 border border-slate-200 print:border-none print:shadow-none print:p-0 print:rounded-none font-sans space-y-12 print:space-y-0">
        {/* ======================= BAGIAN 1: REKAPITULASI NILAI AKHIR (LEGER) ======================= */}
        {(activeTab === 'all' || activeTab === 'leger') && (
          <section className="report-sub-section">
            <div className="mb-4">
              <SchoolKopHeader
                forceLight
                title="I. REKAPITULASI NILAI AKHIR & RAPOR (LEGER)"
                subtitle={
                  <span className="font-semibold text-slate-700">
                    Mata Pelajaran: {settings.subject || 'PJOK'} • Kelas: {selectedClassName} • Semester: {selectedSemester} • Tahun Ajaran: {settings.academicYear || '2024/2025'}
                  </span>
                }
                rightMeta={
                  <>
                    <div><strong>KKTP:</strong> {kktpScore}</div>
                    <div><strong>Guru:</strong> {settings.teacherName || '-'}</div>
                    <div><strong>NIP:</strong> {settings.teacherNip || '-'}</div>
                  </>
                }
              />
            </div>

            {studentGrades.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] print:text-[8px] print:leading-snug border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800 text-center">
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-8 print:w-auto">No</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-24 print:w-auto">NISN</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 text-left">Nama Murid</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-10 print:w-auto">L/P</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto">Kelas</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-20 print:w-auto bg-amber-50 text-amber-900">
                        Peng.<br />(30%)
                      </th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-20 print:w-auto bg-emerald-50 text-emerald-900">
                        Ket.<br />(40%)
                      </th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-20 print:w-auto bg-rose-50 text-rose-900">
                        Sikap<br />(30%)
                      </th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto bg-blue-100 text-blue-900 font-black">
                        Nilai Akhir
                      </th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-14 print:w-auto">Pred.</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-24 print:w-auto">KKTP</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 text-left w-64 print:w-auto">
                        Deskripsi Capaian Kompetensi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentGrades.map((st, idx) => (
                      <tr key={st.id} className="hover:bg-slate-50/50">
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-bold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-mono text-[10px] print:text-[7.5px]">
                          {st.nisn || st.nis || '-'}
                        </td>
                        <td className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 font-bold text-slate-900">
                          {st.name}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-semibold">
                          {st.gender}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center">
                          {classes.find((c) => c.id === st.classId)?.name || '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-mono font-semibold">
                          {st.knowledgeAvg > 0 ? st.knowledgeAvg : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-mono font-semibold">
                          {st.skillAvg > 0 ? st.skillAvg : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-mono font-semibold">
                          {st.attitudeAvg > 0 ? st.attitudeAvg : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-mono font-black text-sm print:text-[9px] bg-blue-50/50 text-blue-900">
                          {st.finalScore > 0 ? st.finalScore : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-bold">
                          {st.finalScore > 0 ? st.predicate : '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 text-center font-bold text-[10px] print:text-[7.5px]">
                          {st.finalScore > 0 ? (
                            st.isPassed ? (
                              <span className="text-emerald-800 font-bold">TUNTAS</span>
                            ) : (
                              <span className="text-rose-800 font-bold">BELUM TUNTAS</span>
                            )
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 text-slate-700 leading-relaxed text-[10px] print:text-[7.5px]">
                          {st.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-800 text-center">
                      <td colSpan={5} className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 text-right">
                        RATA-RATA KELAS:
                      </td>
                      <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 font-mono">
                        {Math.round(
                          studentGrades.reduce((a, b) => a + b.knowledgeAvg, 0) /
                            (studentGrades.filter((s) => s.knowledgeAvg > 0).length || 1)
                        ) || '-'}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 font-mono">
                        {Math.round(
                          studentGrades.reduce((a, b) => a + b.skillAvg, 0) /
                            (studentGrades.filter((s) => s.skillAvg > 0).length || 1)
                        ) || '-'}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 font-mono">
                        {Math.round(
                          studentGrades.reduce((a, b) => a + b.attitudeAvg, 0) /
                            (studentGrades.filter((s) => s.attitudeAvg > 0).length || 1)
                        ) || '-'}
                      </td>
                      <td className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 font-mono font-black text-blue-900 bg-blue-100">
                        {stats.avg || '-'}
                      </td>
                      <td colSpan={3} className="border border-slate-800 px-3 py-2 print:px-1 print:py-1 text-left text-[10px] print:text-[8px]">
                        Tingkat Ketuntasan: <strong>{stats.passedPercent}%</strong> ({stats.passedCount} dari {studentGrades.length} murid)
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data murid pada kelas ini.
              </div>
            )}
          </section>
        )}

        {/* ======================= BAGIAN 2: RINCIAN PENGETAHUAN ======================= */}
        {(activeTab === 'all' || activeTab === 'pengetahuan') && (
          <section className="report-sub-section">
            <div className="mb-4">
              <SchoolKopHeader
                forceLight
                title="II. DAFTAR NILAI ASESMEN PENGETAHUAN (KOGNITIF & FORMATIF)"
                subtitle={
                  <span className="font-semibold text-slate-700">
                    Mata Pelajaran: {settings.subject || 'PJOK'} • Kelas: {selectedClassName} • Semester: {selectedSemester} • Tahun Ajaran: {settings.academicYear || '2024/2025'}
                  </span>
                }
                rightMeta={
                  <>
                    <div><strong>Total Catatan:</strong> {filteredKnowledge.length}</div>
                    <div><strong>Guru:</strong> {settings.teacherName || '-'}</div>
                  </>
                }
              />
            </div>

            {filteredKnowledge.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] print:text-[8.5px] print:leading-snug border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800 text-center">
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-8 print:w-auto">No</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 w-24 print:w-auto">Tanggal</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Nama Siswa</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto">Kelas</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Materi / Pokok Bahasan</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-20 print:w-auto">Jenis Asesmen</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto font-mono font-black">Nilai</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Catatan Guru</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredKnowledge.map((k, idx) => (
                      <tr key={k.id} className="hover:bg-slate-50/50">
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-bold">{idx + 1}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1.5 print:py-1 text-center">{formatIndoDate(k.date)}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-bold text-slate-900">{k.studentName}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center">{classes.find((c) => c.id === k.classId)?.name || '-'}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-semibold text-slate-900">{k.topic}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-medium">{k.assessmentType || 'Tes Tertulis'}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-mono font-bold text-sm print:text-[9px]">{k.score}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 text-slate-700">{k.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data asesmen pengetahuan yang tersimpan.
              </div>
            )}
          </section>
        )}

        {/* ======================= BAGIAN 3: RINCIAN KETERAMPILAN ======================= */}
        {(activeTab === 'all' || activeTab === 'keterampilan') && (
          <section className="report-sub-section">
            <div className="mb-4">
              <SchoolKopHeader
                forceLight
                title="III. DAFTAR NILAI ASESMEN KETERAMPILAN (PRAKTIK UNJUK KERJA)"
                subtitle={
                  <span className="font-semibold text-slate-700">
                    Mata Pelajaran: {settings.subject || 'PJOK'} • Kelas: {selectedClassName} • Semester: {selectedSemester} • Tahun Ajaran: {settings.academicYear || '2024/2025'}
                  </span>
                }
                rightMeta={
                  <>
                    <div><strong>Total Catatan:</strong> {filteredSkills.length}</div>
                    <div><strong>Guru:</strong> {settings.teacherName || '-'}</div>
                  </>
                }
              />
            </div>

            {filteredSkills.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] print:text-[8.5px] print:leading-snug border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800 text-center">
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-8 print:w-auto">No</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 w-24 print:w-auto">Tanggal</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Nama Siswa</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto">Kelas</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Keterampilan Gerak / Olahraga</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Indikator Kinerja</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto font-mono font-black">Nilai</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Catatan Gerak</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSkills.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/50">
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-bold">{idx + 1}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1.5 print:py-1 text-center">{formatIndoDate(s.date)}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-bold text-slate-900">{s.studentName}</td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center">{classes.find((c) => c.id === s.classId)?.name || '-'}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-semibold text-slate-900">{s.topic}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 text-slate-700">
                          {s.indicators && s.indicators.length > 0
                            ? s.indicators.map((i) => i.name).join(', ')
                            : s.practiceType || '-'}
                        </td>
                        <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-mono font-bold text-sm print:text-[9px]">{s.finalScore}</td>
                        <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 text-slate-700">{s.notes || s.feedback || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data asesmen keterampilan yang tersimpan.
              </div>
            )}
          </section>
        )}

        {/* ======================= BAGIAN 4: RINCIAN SIKAP ======================= */}
        {(activeTab === 'all' || activeTab === 'sikap') && (
          <section className="report-sub-section">
            <div className="mb-4">
              <SchoolKopHeader
                forceLight
                title="IV. DAFTAR NILAI ASESMEN SIKAP (SPORTIVITAS & PROFIL PELAJAR PANCASILA)"
                subtitle={
                  <span className="font-semibold text-slate-700">
                    Mata Pelajaran: {settings.subject || 'PJOK'} • Kelas: {selectedClassName} • Semester: {selectedSemester} • Tahun Ajaran: {settings.academicYear || '2024/2025'}
                  </span>
                }
                rightMeta={
                  <>
                    <div><strong>Total Catatan:</strong> {filteredAttitudes.length}</div>
                    <div><strong>Guru:</strong> {settings.teacherName || '-'}</div>
                  </>
                }
              />
            </div>

            {filteredAttitudes.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] print:text-[8.5px] print:leading-snug border-collapse border border-slate-800">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800 text-center">
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-8 print:w-auto">No</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1.5 print:py-1 w-24 print:w-auto">Tanggal</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Nama Siswa</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto">Kelas</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Aspek Sikap / Nilai Karakter</th>
                      <th className="border border-slate-800 px-2 py-2 print:px-1 print:py-1 w-16 print:w-auto font-mono font-black">Nilai</th>
                      <th className="border border-slate-800 px-3 py-2 print:px-1.5 print:py-1 text-left">Catatan Pengamatan Guru</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttitudes.map((a, idx) => {
                      const vals = [
                        a.scores.discipline || 3,
                        a.scores.responsibility || 3,
                        a.scores.cooperation || 3,
                        a.scores.sportsmanship || 3,
                        a.scores.confidence || 3,
                      ];
                      const attitudeScore = Math.round((vals.reduce((x, y) => x + y, 0) / 20) * 100);
                      return (
                        <tr key={a.id} className="hover:bg-slate-50/50">
                          <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-bold">{idx + 1}</td>
                          <td className="border border-slate-800 px-2 py-1.5 print:px-1.5 print:py-1 text-center">{formatIndoDate(a.date)}</td>
                          <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-bold text-slate-900">{a.studentName}</td>
                          <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center">{classes.find((c) => c.id === a.classId)?.name || '-'}</td>
                          <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 font-semibold text-slate-900">
                            Disiplin, Tanggung Jawab, Kerjasama, Sportivitas, Percaya Diri
                          </td>
                          <td className="border border-slate-800 px-2 py-1.5 print:px-1 print:py-1 text-center font-mono font-bold text-sm print:text-[9px]">
                            {attitudeScore}
                          </td>
                          <td className="border border-slate-800 px-3 py-1.5 print:px-1.5 print:py-1 text-slate-700">
                            {a.behaviorNotes || a.resultSummary || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed border-slate-300 rounded-lg text-slate-500 text-xs">
                Belum ada data asesmen sikap yang tersimpan.
              </div>
            )}
          </section>
        )}

        {/* ======================= BAGIAN 5: LEMBAR PENGESAHAN NILAI ======================= */}
        {(activeTab === 'all' || activeTab === 'pengesahan') && (
          <section className="report-sub-section pt-4 print:pt-0">
            <div className="mb-4">
              <SchoolKopHeader
                forceLight
                title="V. LEMBAR PENGESAHAN LAPORAN PENILAIAN CAPAIAN PEMBELAJARAN"
                subtitle={
                  <span className="font-semibold text-slate-700">
                    Mata Pelajaran: {settings.subject || 'PJOK'} • Kelas: {selectedClassName} • Semester: {selectedSemester} • Tahun Ajaran: {settings.academicYear || '2024/2025'}
                  </span>
                }
                rightMeta={
                  <>
                    <div><strong>KKTP:</strong> {kktpScore}</div>
                    <div><strong>Rata-rata Kelas:</strong> {stats.avg || '-'}</div>
                  </>
                }
              />
            </div>

            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700">
                <div>
                  Laporan penilaian ini sah digunakan sebagai dasar pengisian nilai rapor semester dan
                  evaluasi ketercapaian tujuan pembelajaran peserta didik.
                </div>
                <div className="font-semibold text-slate-800 shrink-0">
                  Ditetapkan di: {settings.schoolName || 'Sekolah'}, {formatIndoDate(reportDate)}
                </div>
              </div>

              {/* Ringkasan Capaian Penilaian */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="border border-slate-300 rounded-lg p-3 text-center">
                  <div className="text-lg font-black text-slate-900 font-mono">{studentGrades.length}</div>
                  <div className="text-[11px] font-semibold text-slate-600">Total Murid</div>
                </div>
                <div className="border border-slate-300 rounded-lg p-3 text-center">
                  <div className="text-lg font-black text-emerald-700 font-mono">{stats.avg}</div>
                  <div className="text-[11px] font-semibold text-slate-600">Rata-rata Kelas</div>
                </div>
                <div className="border border-slate-300 rounded-lg p-3 text-center">
                  <div className="text-lg font-black text-blue-700 font-mono">{stats.highest} / {stats.lowest}</div>
                  <div className="text-[11px] font-semibold text-slate-600">Tertinggi / Terendah</div>
                </div>
                <div className="border border-slate-300 rounded-lg p-3 text-center">
                  <div className="text-lg font-black text-teal-700 font-mono">{stats.passedPercent}%</div>
                  <div className="text-[11px] font-semibold text-slate-600">Ketuntasan KKTP ({kktpScore})</div>
                </div>
              </div>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-2 gap-8 sm:gap-16 pt-10 text-xs">
                <div className="space-y-16 text-left">
                  <div>
                    <p className="font-semibold text-slate-700">Mengetahui,</p>
                    <p className="font-bold text-slate-900 uppercase">Kepala Sekolah</p>
                  </div>
                  <div>
                    <p className="font-bold underline text-slate-900 text-sm">
                      {formatPersonName(settings.principalName, 'Nama Kepala Sekolah')}
                    </p>
                    <p className="text-slate-600 font-mono">
                      NIP. {settings.principalNip || '_________________________'}
                    </p>
                  </div>
                </div>

                <div className="space-y-16 text-left justify-self-end min-w-[210px]">
                  <div>
                    <p className="font-semibold text-slate-700">
                      {settings.schoolName ? `${settings.schoolName.split(' ').slice(-1)[0]}, ` : ''}
                      {formatIndoDate(reportDate)}
                    </p>
                    <p className="font-bold text-slate-900 uppercase">
                      Guru Pengampu {settings.subject || 'PJOK'}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold underline text-slate-900 text-sm">
                      {formatPersonName(settings.teacherName, 'Nama Guru PJOK')}
                    </p>
                    <p className="text-slate-600 font-mono">
                      NIP. {settings.teacherNip || '_________________________'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
