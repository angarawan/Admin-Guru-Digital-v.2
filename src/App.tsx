import React, { useState, useEffect, useMemo } from 'react';
import {
  AppSettings,
  ClassItem,
  PeriodTime,
  Student,
  ScheduleItem,
  AttendanceRecord,
  TeachingJournal,
  KnowledgeAssessment,
  SkillAssessment,
  AttitudeAssessment,
  MentoringJournal,
  ReflectionCard,
  NavigationMenu,
} from './types';

import {
  getSettings,
  saveSettings,
  getClasses,
  saveClass,
  deleteClass,
  getPeriods,
  savePeriods,
  getStudents,
  saveStudent,
  batchSaveStudents,
  deleteStudent,
  deleteStudentsBatch,
  getSchedules,
  saveSchedule,
  deleteSchedule,
  deleteSchedulesBatch,
  getAttendance,
  saveAttendanceBatch,
  deleteAttendanceBatch,
  getJournals,
  saveJournal,
  deleteJournal,
  deleteJournalsBatch,
  getKnowledgeAssessments,
  saveKnowledgeAssessmentBatch,
  deleteKnowledgeAssessment,
  deleteKnowledgeAssessmentsBatch,
  getSkillAssessments,
  saveSkillAssessmentBatch,
  deleteSkillAssessment,
  deleteSkillAssessmentsBatch,
  getAttitudeAssessments,
  saveAttitudeAssessmentBatch,
  deleteAttitudeAssessment,
  deleteAttitudeAssessmentsBatch,
  getMentoringJournals,
  saveMentoringJournal,
  deleteMentoringJournal,
  deleteMentoringJournalsBatch,
  getReflections,
  saveReflection,
  deleteReflection,
  deleteReflectionsBatch,
  syncAllClassesWithData,
  resetClassesToPJOKDefaults,
  syncAllFromRemote,
  subscribeSyncStatus,
  applyCrossDeviceSyncFromUrl,
  forcePushLocalDataToCloud,
  forcePullCloudDataToLocal,
  purgeKnownDummyData,
} from './services/storage';
import {
  initializeCloudSession,
  resetCloudSessionCache,
  subscribeToRemoteSyncSignal,
} from './services/firestoreSync';
import { useAuth } from './context/AuthContext';
import { firebaseProjectId } from './firebase';
import { Cloud, LogIn, RefreshCw, X, AlertCircle, Copy, Check, ExternalLink } from 'lucide-react';

import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { BottomNavBar } from './components/layout/BottomNavBar';
import { DashboardView } from './components/views/DashboardView';
import { ClassesView } from './components/views/ClassesView';
import { StudentsView } from './components/views/StudentsView';
import { ScheduleView } from './components/views/ScheduleView';
import { AttendanceView } from './components/views/AttendanceView';
import { JournalView } from './components/views/JournalView';
import { KnowledgeAssessmentView } from './components/views/KnowledgeAssessmentView';
import { ProcessAssessmentView } from './components/views/ProcessAssessmentView';
import { StsSasAssessmentView } from './components/views/StsSasAssessmentView';
import { SkillAssessmentView } from './components/views/SkillAssessmentView';
import { AttitudeAssessmentView } from './components/views/AttitudeAssessmentView';
import { MentoringJournalView } from './components/views/MentoringJournalView';
import { ReflectionCardView } from './components/views/ReflectionCardView';
import { AttendanceRecapView } from './components/views/AttendanceRecapView';
import { JournalRecapView } from './components/views/JournalRecapView';
import { GradesRecapView } from './components/views/GradesRecapView';
import { LearningImplementationReportView } from './components/views/LearningImplementationReportView';
import { AssessmentReportView } from './components/views/AssessmentReportView';
import { PlanningReportView } from './components/views/PlanningReportView';
import { HomeroomReportView } from './components/views/HomeroomReportView';
import { SelfDevelopmentReportView } from './components/views/SelfDevelopmentReportView';
import { ExtracurricularReportView } from './components/views/ExtracurricularReportView';
import { GenericReportView } from './components/views/GenericReportView';
import { SettingsView } from './components/views/SettingsView';

export default function App() {
  // Navigation State
  const [currentMenu, setCurrentMenu] = useState<NavigationMenu>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Entities State
  const [settings, setSettings] = useState<AppSettings>(getSettings());
  const [classes, setClasses] = useState<ClassItem[]>(getClasses());
  const [periods, setPeriods] = useState<PeriodTime[]>(getPeriods());
  const [students, setStudents] = useState<Student[]>(getStudents());
  const [schedules, setSchedules] = useState<ScheduleItem[]>(getSchedules());
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(getAttendance());
  const [journals, setJournals] = useState<TeachingJournal[]>(getJournals());
  const [knowledgeAssessments, setKnowledgeAssessments] = useState<KnowledgeAssessment[]>(
    getKnowledgeAssessments()
  );
  const [skillAssessments, setSkillAssessments] = useState<SkillAssessment[]>(
    getSkillAssessments()
  );
  const [attitudeAssessments, setAttitudeAssessments] = useState<AttitudeAssessment[]>(
    getAttitudeAssessments()
  );
  const pureAttitudeAssessments = useMemo(
    () => attitudeAssessments.filter((a) => !a.id.startsWith('proc-')),
    [attitudeAssessments]
  );
  const processAssessments = useMemo(
    () => attitudeAssessments.filter((a) => a.id.startsWith('proc-')),
    [attitudeAssessments]
  );
  const [mentoringJournals, setMentoringJournals] = useState<MentoringJournal[]>(
    getMentoringJournals()
  );
  const [reflections, setReflections] = useState<ReflectionCard[]>(getReflections());

  const { user, authReady, authError, unauthorizedDomain, isSigningIn, signInWithGoogle, clearAuthError } = useAuth();
  const [hideCloudBanner, setHideCloudBanner] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Storage and Sync Status
  const [syncStatus, setSyncStatus] = useState<{
    isSyncing: boolean;
    statusText: string;
    isError: boolean;
    lastSyncTime?: string;
  }>({
    isSyncing: false,
    statusText: settings.appsScriptUrl ? 'Tersambung ke Google Spreadsheet' : 'Penyimpanan Lokal Aktif',
    isError: false,
  });

  // Subscribe to background sync updates
  useEffect(() => {
    const unsubscribe = subscribeSyncStatus((status) => {
      setSyncStatus(status);
    });
    return () => unsubscribe();
  }, []);

  // Apply cross-device sync link if present, then auto-sync with Google Spreadsheet on startup
  useEffect(() => {
    const initSyncAndIntegrity = async () => {
      const appliedLink = applyCrossDeviceSyncFromUrl();
      if (appliedLink) {
        reloadAllLocalData();
      }

      const activeSettings = getSettings();
      if (activeSettings.appsScriptUrl) {
        const res = await syncAllFromRemote();
        if (res.success) {
          reloadAllLocalData();
        }
      }

      const dummyPurged = await purgeKnownDummyData();
      if (dummyPurged) {
        reloadAllLocalData();
      }

      const integrity = await syncAllClassesWithData();
      if (integrity.studentsSynced > 0 || integrity.journalsSynced > 0) {
        setStudents(getStudents());
        setJournals(getJournals());
      }
    };

    void initSyncAndIntegrity();
  }, []);

  // Cloud Firestore session bootstrap & cross-device listener when signed in with Google
  const uid = user?.uid;
  const emailVerified = Boolean(user?.emailVerified);
  useEffect(() => {
    if (!authReady) return;
    if (!uid || !emailVerified || !user) {
      resetCloudSessionCache();
      return;
    }

    let cancelled = false;
    setSyncStatus({
      isSyncing: true,
      statusText: 'Menyambungkan data akun Google Anda...',
      isError: false,
    });

    void initializeCloudSession(user)
      .then(async (outcome) => {
        if (cancelled) return;
        await purgeKnownDummyData(true);
        reloadAllLocalData();
        const integrity = await syncAllClassesWithData();
        if (integrity.studentsSynced > 0 || integrity.journalsSynced > 0) {
          reloadAllLocalData();
        }
        setSyncStatus({
          isSyncing: false,
          statusText:
            outcome === 'bootstrapped'
              ? 'Data Perangkat Diunggah ke Akun Google'
              : 'Tersinkron Otomatis ke Akun Google',
          isError: false,
          lastSyncTime: new Date().toLocaleTimeString('id-ID'),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setSyncStatus({
          isSyncing: false,
          statusText: 'Gagal menyambungkan ke Cloud',
          isError: true,
        });
      });

    const unsubscribeRemote = subscribeToRemoteSyncSignal(uid, () => {
      reloadAllLocalData();
      setSyncStatus({
        isSyncing: false,
        statusText: 'Diperbarui otomatis dari perangkat lain',
        isError: false,
        lastSyncTime: new Date().toLocaleTimeString('id-ID'),
      });
    });

    return () => {
      cancelled = true;
      unsubscribeRemote();
    };
  }, [authReady, uid, emailVerified, user]);

  // Reload all states from storage helper
  const reloadAllLocalData = () => {
    setSettings(getSettings());
    setClasses(getClasses());
    setPeriods(getPeriods());
    setStudents(getStudents());
    setSchedules(getSchedules());
    setAttendance(getAttendance());
    setJournals(getJournals());
    setKnowledgeAssessments(getKnowledgeAssessments());
    setSkillAssessments(getSkillAssessments());
    setAttitudeAssessments(getAttitudeAssessments());
    setMentoringJournals(getMentoringJournals());
    setReflections(getReflections());
  };

  // Sync with Cloud & optional Apps Script
  const handleManualSync = async () => {
    if (user && user.emailVerified) {
      const cloudRes = await forcePullCloudDataToLocal();
      if (cloudRes.success) {
        reloadAllLocalData();
      }
    }
    const activeSettings = getSettings();
    if (activeSettings.appsScriptUrl) {
      const res = await syncAllFromRemote();
      if (res.success) {
        reloadAllLocalData();
      }
    }
  };

  const handleForcePushCloud = async () => {
    return await forcePushLocalDataToCloud();
  };

  const handleForcePullCloud = async () => {
    const res = await forcePullCloudDataToLocal();
    if (res.success) {
      await purgeKnownDummyData(true);
      reloadAllLocalData();
    }
    return res;
  };

  // Entity Handlers
  const handleSaveSettings = async (newSettings: AppSettings) => {
    const res = await saveSettings(newSettings);
    setSettings(newSettings);
    return res;
  };

  const handleSaveClass = async (item: ClassItem) => {
    await saveClass(item);
    setClasses(getClasses());
    setJournals(getJournals());
  };

  const handleDeleteClass = async (id: string, reassignToClassId?: string) => {
    await deleteClass(id, reassignToClassId);
    setClasses(getClasses());
    setStudents(getStudents());
    setJournals(getJournals());
  };

  const handleSyncAllClasses = async () => {
    const res = await syncAllClassesWithData();
    reloadAllLocalData();
    return res;
  };

  const handleResetToPJOKDefaults = async () => {
    await resetClassesToPJOKDefaults();
    reloadAllLocalData();
  };

  const handleSavePeriods = async (newPeriods: PeriodTime[]) => {
    await savePeriods(newPeriods);
    setPeriods(newPeriods);
  };

  const handleSaveStudent = async (student: Student) => {
    await saveStudent(student);
    setStudents(getStudents());
  };

  const handleBatchSaveStudents = async (newStudents: Student[]) => {
    await batchSaveStudents(newStudents);
    setStudents(getStudents());
  };

  const handleDeleteStudent = async (id: string) => {
    await deleteStudent(id);
    setStudents(getStudents());
  };

  const handleSaveSchedule = async (item: ScheduleItem) => {
    await saveSchedule(item);
    setSchedules(getSchedules());
  };

  const handleDeleteSchedule = async (id: string) => {
    await deleteSchedule(id);
    setSchedules(getSchedules());
  };

  const handleSaveAttendanceBatch = async (records: AttendanceRecord[]) => {
    await saveAttendanceBatch(records);
    setAttendance(getAttendance());
  };

  const handleDeleteAttendanceBatch = async (ids: string[]) => {
    await deleteAttendanceBatch(ids);
    setAttendance(getAttendance());
  };

  const handleSaveJournal = async (journal: TeachingJournal) => {
    await saveJournal(journal);
    setJournals(getJournals());
  };

  const handleDeleteJournal = async (id: string) => {
    await deleteJournal(id);
    setJournals(getJournals());
  };

  const handleSaveKnowledgeBatch = async (records: KnowledgeAssessment[]) => {
    await saveKnowledgeAssessmentBatch(records);
    setKnowledgeAssessments(getKnowledgeAssessments());
  };

  const handleDeleteKnowledge = async (id: string) => {
    await deleteKnowledgeAssessment(id);
    setKnowledgeAssessments(getKnowledgeAssessments());
  };

  const handleSaveSkillBatch = async (records: SkillAssessment[]) => {
    await saveSkillAssessmentBatch(records);
    setSkillAssessments(getSkillAssessments());
  };

  const handleDeleteSkill = async (id: string) => {
    await deleteSkillAssessment(id);
    setSkillAssessments(getSkillAssessments());
  };

  const handleSaveAttitudeBatch = async (records: AttitudeAssessment[]) => {
    await saveAttitudeAssessmentBatch(records);
    setAttitudeAssessments(getAttitudeAssessments());
  };

  const handleDeleteAttitude = async (id: string) => {
    await deleteAttitudeAssessment(id);
    setAttitudeAssessments(getAttitudeAssessments());
  };

  const handleSaveMentoringJournal = async (journal: MentoringJournal) => {
    await saveMentoringJournal(journal);
    setMentoringJournals(getMentoringJournals());
  };

  const handleDeleteMentoringJournal = async (id: string) => {
    await deleteMentoringJournal(id);
    setMentoringJournals(getMentoringJournals());
  };

  const handleSaveReflection = async (card: ReflectionCard) => {
    await saveReflection(card);
    setReflections(getReflections());
  };

  const handleDeleteReflection = async (id: string) => {
    await deleteReflection(id);
    setReflections(getReflections());
  };

  const handleBatchDeleteStudents = async (ids: string[]) => {
    await deleteStudentsBatch(ids);
    setStudents(getStudents());
  };

  const handleBatchDeleteSchedules = async (ids: string[]) => {
    await deleteSchedulesBatch(ids);
    setSchedules(getSchedules());
  };

  const handleBatchDeleteAttendance = async (ids: string[]) => {
    await deleteAttendanceBatch(ids);
    setAttendance(getAttendance());
  };

  const handleBatchDeleteJournals = async (ids: string[]) => {
    await deleteJournalsBatch(ids);
    setJournals(getJournals());
  };

  const handleBatchDeleteKnowledge = async (ids: string[]) => {
    await deleteKnowledgeAssessmentsBatch(ids);
    setKnowledgeAssessments(getKnowledgeAssessments());
  };

  const handleBatchDeleteSkills = async (ids: string[]) => {
    await deleteSkillAssessmentsBatch(ids);
    setSkillAssessments(getSkillAssessments());
  };

  const handleBatchDeleteAttitude = async (ids: string[]) => {
    await deleteAttitudeAssessmentsBatch(ids);
    setAttitudeAssessments(getAttitudeAssessments());
  };

  const handleBatchDeleteMentoring = async (ids: string[]) => {
    await deleteMentoringJournalsBatch(ids);
    setMentoringJournals(getMentoringJournals());
  };

  const handleBatchDeleteReflections = async (ids: string[]) => {
    await deleteReflectionsBatch(ids);
    setReflections(getReflections());
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex print:block print:overflow-visible print:max-w-none print:bg-white print:text-slate-900 transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar
        currentMenu={currentMenu}
        onSelectMenu={(menu) => setCurrentMenu(menu)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        settings={settings}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out print:block print:pl-0 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        {/* Top Header / Taskbar */}
        <Header
          settings={settings}
          isCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          syncStatus={syncStatus}
          onManualSync={handleManualSync}
          onNavigateToSettings={() => setCurrentMenu('pengaturan')}
        />

        {/* Viewport Content */}
        <main className="flex-1 min-w-0 overflow-x-clip p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-24 print:p-0 print:pb-0 print:overflow-visible print:max-w-none print:w-full print:mx-0 max-w-7xl w-full mx-auto">
          {authError && (
            <div className="mb-4 no-print flex items-start justify-between gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs">
              <div className="flex items-start gap-2.5 flex-1">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <p className="font-semibold">{authError}</p>
                  {unauthorizedDomain && (
                    <div className="p-3 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-200/80 dark:border-rose-800/60 space-y-2 text-slate-700 dark:text-slate-200">
                      <p className="text-[11px] leading-relaxed">
                        <strong>Langkah Cepat (30 detik):</strong> Daftarkan domain di bawah ini di Firebase Console → <strong>Authentication</strong> → tab <strong>Settings</strong> → <strong>Authorized domains</strong> → klik <strong>Add domain</strong>:
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-900 dark:text-slate-100 break-all">
                          {unauthorizedDomain}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(unauthorizedDomain);
                            setCopiedDomain(true);
                            setTimeout(() => setCopiedDomain(false), 2500);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-semibold"
                        >
                          {copiedDomain ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedDomain ? 'Domain Disalin' : 'Salin Domain'}
                        </button>
                        <a
                          href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Buka Pengaturan Firebase Auth
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                className="p-1 rounded-md hover:bg-rose-100 dark:hover:bg-rose-900/50"
                aria-label="Tutup pesan"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {authReady && !user && !hideCloudBanner && (
            <div className="mb-5 no-print rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/80 dark:bg-blue-950/30 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-blue-600 text-white shrink-0">
                  <Cloud className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    Sambungkan HP &amp; Laptop Otomatis (Data Aman Per Guru)
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Klik <strong>Masuk Google</strong> agar semua data kelas, murid, absensi, dan nilai tersimpan aman di akun Anda sendiri dan langsung muncul saat dibuka di HP maupun Laptop.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-2xs transition-colors"
                >
                  {isSigningIn ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LogIn className="w-3.5 h-3.5" />
                  )}
                  {isSigningIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
                </button>
                <button
                  type="button"
                  onClick={() => setHideCloudBanner(true)}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800"
                  title="Tutup info ini sementara"
                  aria-label="Tutup banner sinkronisasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {currentMenu === 'dashboard' && (
            <DashboardView
              settings={settings}
              classes={classes}
              students={students}
              schedules={schedules}
              attendance={attendance}
              journals={journals}
              mentoringJournals={mentoringJournals}
              onNavigate={(menu) => setCurrentMenu(menu)}
            />
          )}

          {currentMenu === 'kelas' && (
            <ClassesView
              classes={classes}
              students={students}
              settings={settings}
              onSaveClass={handleSaveClass}
              onDeleteClass={handleDeleteClass}
              onSyncAllClasses={handleSyncAllClasses}
              onResetToPJOKDefaults={handleResetToPJOKDefaults}
              onNavigate={(menu) => setCurrentMenu(menu)}
            />
          )}

          {currentMenu === 'murid' && (
            <StudentsView
              students={students}
              classes={classes}
              settings={settings}
              onSaveStudent={handleSaveStudent}
              onBatchSaveStudents={handleBatchSaveStudents}
              onDeleteStudent={handleDeleteStudent}
              onBatchDeleteStudents={handleBatchDeleteStudents}
              onNavigateToClasses={() => setCurrentMenu('kelas')}
            />
          )}

          {currentMenu === 'jadwal' && (
            <ScheduleView
              schedules={schedules}
              classes={classes}
              periods={periods}
              settings={settings}
              onSaveSchedule={handleSaveSchedule}
              onDeleteSchedule={handleDeleteSchedule}
              onBatchDeleteSchedules={handleBatchDeleteSchedules}
            />
          )}

          {currentMenu === 'absensi' && (
            <AttendanceView
              students={students}
              classes={classes}
              periods={periods}
              settings={settings}
              existingAttendance={attendance}
              onSaveAttendanceBatch={handleSaveAttendanceBatch}
              onDeleteAttendanceBatch={handleDeleteAttendanceBatch}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'jurnal' && (
            <JournalView
              journals={journals}
              classes={classes}
              periods={periods}
              settings={settings}
              onSaveJournal={handleSaveJournal}
              onDeleteJournal={handleDeleteJournal}
              onBatchDeleteJournals={handleBatchDeleteJournals}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'nilai_pengetahuan' && (
            <KnowledgeAssessmentView
              students={students}
              classes={classes}
              settings={settings}
              existingAssessments={knowledgeAssessments}
              onSaveAssessmentBatch={handleSaveKnowledgeBatch}
              onDeleteAssessment={handleDeleteKnowledge}
              onBatchDeleteAssessments={handleBatchDeleteKnowledge}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'nilai_proses' && (
            <ProcessAssessmentView
              students={students}
              classes={classes}
              settings={settings}
              existingAssessments={processAssessments}
              onSaveAssessmentBatch={handleSaveAttitudeBatch}
              onDeleteAssessment={handleDeleteAttitude}
              onBatchDeleteAssessments={handleBatchDeleteAttitude}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'nilai_sts_sas' && (
            <StsSasAssessmentView
              students={students}
              classes={classes}
              settings={settings}
              existingAssessments={knowledgeAssessments}
              onSaveAssessmentBatch={handleSaveKnowledgeBatch}
              onDeleteAssessment={handleDeleteKnowledge}
              onBatchDeleteAssessments={handleBatchDeleteKnowledge}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'nilai_keterampilan' && (
            <SkillAssessmentView
              students={students}
              classes={classes}
              settings={settings}
              existingAssessments={skillAssessments}
              attendance={attendance}
              onSaveAssessmentBatch={handleSaveSkillBatch}
              onDeleteAssessment={handleDeleteSkill}
              onBatchDeleteAssessments={handleBatchDeleteSkills}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'nilai_sikap' && (
            <AttitudeAssessmentView
              students={students}
              classes={classes}
              settings={settings}
              existingAssessments={pureAttitudeAssessments}
              onSaveAssessmentBatch={handleSaveAttitudeBatch}
              onDeleteAssessment={handleDeleteAttitude}
              onBatchDeleteAssessments={handleBatchDeleteAttitude}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'pendampingan' && (
            <MentoringJournalView
              journals={mentoringJournals}
              students={students}
              classes={classes}
              settings={settings}
              onSaveJournal={handleSaveMentoringJournal}
              onDeleteJournal={handleDeleteMentoringJournal}
              onBatchDeleteJournals={handleBatchDeleteMentoring}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'refleksi' && (
            <ReflectionCardView
              reflections={reflections}
              students={students}
              classes={classes}
              settings={settings}
              onSaveReflection={handleSaveReflection}
              onDeleteReflection={handleDeleteReflection}
              onBatchDeleteReflections={handleBatchDeleteReflections}
              onNavigateToDashboard={() => setCurrentMenu('dashboard')}
            />
          )}

          {currentMenu === 'rekap_absensi' && (
            <AttendanceRecapView
              students={students}
              classes={classes}
              attendance={attendance}
              settings={settings}
            />
          )}

          {currentMenu === 'rekap_jurnal' && (
            <JournalRecapView
              journals={journals}
              classes={classes}
              settings={settings}
            />
          )}

          {currentMenu === 'rekap_nilai' && (
            <GradesRecapView
              students={students}
              classes={classes}
              knowledgeAssessments={knowledgeAssessments}
              skillAssessments={skillAssessments}
              attitudeAssessments={pureAttitudeAssessments}
              attendance={attendance}
              settings={settings}
              onSaveKnowledgeBatch={handleSaveKnowledgeBatch}
              onBatchDeleteKnowledge={handleBatchDeleteKnowledge}
              onSaveSkillBatch={handleSaveSkillBatch}
              onBatchDeleteSkills={handleBatchDeleteSkills}
            />
          )}

          {currentMenu === 'laporan_perencanaan' && (
            <PlanningReportView
              settings={settings}
              classes={classes}
              periods={periods}
              schedules={schedules}
            />
          )}

          {currentMenu === 'laporan_pelaksanaan' && (
            <LearningImplementationReportView
              journals={journals}
              attendance={attendance}
              mentoringJournals={mentoringJournals}
              reflections={reflections}
              classes={classes}
              students={students}
              settings={settings}
            />
          )}

          {currentMenu === 'laporan_penilaian' && (
            <AssessmentReportView
              students={students}
              classes={classes}
              knowledgeAssessments={knowledgeAssessments}
              skillAssessments={skillAssessments}
              attitudeAssessments={pureAttitudeAssessments}
              attendance={attendance}
              settings={settings}
            />
          )}

          {currentMenu === 'laporan_guru_wali' && (
            <GenericReportView
              reportKey="guru_wali"
              title="Guru Wali"
              coverTitle="LAPORAN GURU WALI"
              description="Dokumen laporan tugas Guru Wali lengkap dengan halaman cover, uraian pembinaan, lampiran PDF/Excel, dan dokumentasi."
              settings={settings}
            />
          )}

          {currentMenu === 'laporan_wali_kelas' && (
            <HomeroomReportView
              settings={settings}
              classes={classes}
              students={students}
              attendance={attendance}
              mentoringJournals={mentoringJournals}
            />
          )}

          {currentMenu === 'laporan_ekstrakurikuler' && (
            <ExtracurricularReportView settings={settings} />
          )}

          {currentMenu === 'laporan_pengembangan_diri' && (
            <SelfDevelopmentReportView settings={settings} />
          )}

          {currentMenu === 'pengaturan' && (
            <SettingsView
              settings={settings}
              classes={classes}
              periods={periods}
              onSaveSettings={handleSaveSettings}
              onSaveClass={handleSaveClass}
              onDeleteClass={handleDeleteClass}
              onSavePeriods={handleSavePeriods}
              onSyncAllClasses={handleSyncAllClasses}
              onForcePushCloud={handleForcePushCloud}
              onForcePullCloud={handleForcePullCloud}
            />
          )}
        </main>
      </div>

      {/* Bottom Navigation Bar */}
      <BottomNavBar
        currentMenu={currentMenu}
        onSelectMenu={(menu) => setCurrentMenu(menu)}
        isSidebarCollapsed={isSidebarCollapsed}
      />
    </div>
  );
}
