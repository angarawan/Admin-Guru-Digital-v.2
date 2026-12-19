import React from 'react';
import {
  Menu,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Calendar,
  User,
  GraduationCap,
  Cloud,
  Sun,
  Moon,
  LogIn,
  LogOut,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { PWAInstallButton } from '../ui/PWAInstallModal';

interface HeaderProps {
  settings: AppSettings;
  isCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
  syncStatus: {
    isSyncing: boolean;
    statusText: string;
    isError: boolean;
    lastSyncTime?: string;
  };
  onManualSync: () => void;
  onNavigateToSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onToggleSidebar,
  onOpenMobileSidebar,
  syncStatus,
  onManualSync,
  onNavigateToSettings,
}) => {
  const { isDarkMode, toggleDarkMode } = useTheme();
  const { user, isSigningIn, signInWithGoogle, signOutUser } = useAuth();

  // Indonesian Date Formatter
  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const hasAppsScript = Boolean(settings.appsScriptUrl);
  const isCloudConnected = Boolean(user && user.emailVerified);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 shadow-2xs px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors no-print">
      {/* Left zone: Toggle Button + App Branding / Title */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile toggle */}
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="hidden lg:flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Perkecil/Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {settings.schoolLogo && (
          <img
            src={settings.schoolLogo}
            alt="Logo Sekolah"
            className="w-8 h-8 rounded object-contain shrink-0 bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 hidden sm:block"
          />
        )}

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
              ADMINISTRASI GURU DIGITAL
            </span>
            <span className="hidden sm:inline-block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              · {settings.schoolName || 'Sekolah Penggerak'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300 truncate">
              <User className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
              {settings.teacherName || 'Guru Pengajar'}
            </span>
            <span className="hidden md:inline text-slate-300 dark:text-slate-600">|</span>
            <span className="hidden md:flex items-center gap-1 shrink-0">
              <GraduationCap className="w-3 h-3 text-slate-400 dark:text-slate-500" />
              TA {settings.academicYear} ({settings.semester})
            </span>
          </div>
        </div>
      </div>

      {/* Right zone: Date, Auth/Cloud Sync Status & Dark Mode Toggle */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Date Display */}
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{todayFormatted}</span>
        </div>

        {/* Dark Mode Toggle Button */}
        <button
          type="button"
          onClick={toggleDarkMode}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700"
          title={isDarkMode ? 'Beralih ke Tema Terang (Light Mode)' : 'Beralih ke Tema Gelap (Dark Mode)'}
          aria-label="Toggle tema gelap / terang"
        >
          {isDarkMode ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* PWA Install Button */}
        <PWAInstallButton />

        {/* Cloud / Google Account Controls */}
        {isCloudConnected && user ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onManualSync}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                syncStatus.isError
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100'
                  : syncStatus.isSyncing
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60 hover:bg-emerald-100'
              }`}
              title={`${user.email || ''} · ${syncStatus.statusText}. Klik untuk sinkron ulang sekarang.`}
            >
              {syncStatus.isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
              ) : syncStatus.isError ? (
                <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span className="hidden sm:inline truncate max-w-[140px]">
                {syncStatus.isSyncing
                  ? 'Menyimpan...'
                  : syncStatus.isError
                  ? 'Coba Sinkron'
                  : user.displayName?.split(' ')[0] || 'Cloud Aktif'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-slate-700 transition-colors"
              title={`Keluar dari akun ${user.email || 'Google'}`}
              aria-label="Keluar dari akun Google"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void signInWithGoogle()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-2xs transition-colors"
              title="Masuk dengan akun Google agar data HP & Laptop tersambung otomatis"
            >
              {isSigningIn ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {isSigningIn ? 'Menghubungkan...' : 'Masuk Google'}
              </span>
              <span className="sm:hidden">Masuk</span>
            </button>

            {hasAppsScript && (
              <button
                type="button"
                onClick={onManualSync}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                title="Sinkronkan dengan Google Spreadsheet"
              >
                <RefreshCw className={`w-4 h-4 ${syncStatus.isSyncing ? 'animate-spin' : ''}`} />
              </button>
            )}
            {!hasAppsScript && (
              <button
                type="button"
                onClick={onNavigateToSettings}
                className="hidden md:flex p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                title="Pengaturan Sinkronisasi & Google Sheets"
              >
                <Cloud className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

