import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  BookOpenCheck,
  Award,
  FileSpreadsheet,
  FileText,
  CalendarCheck,
  UserCheck,
  MessageSquareHeart,
  ListChecks,
  GraduationCap,
  HeartHandshake,
  BarChart3,
  X,
  ClipboardList,
  ShieldCheck,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { NavigationMenu } from '../../types';

interface BottomNavBarProps {
  currentMenu: NavigationMenu;
  onSelectMenu: (menu: NavigationMenu) => void;
  isSidebarCollapsed: boolean;
}

type NavTabId = 'dashboard' | 'admin_guru' | 'penilaian' | 'rekapan' | 'laporan';

interface SubItem {
  id: NavigationMenu;
  label: string;
  icon: React.ElementType;
  iconColor: string;
}

interface NavGroupConfig {
  id: Exclude<NavTabId, 'dashboard'>;
  label: string;
  icon: React.ElementType;
  items: SubItem[];
}

const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'admin_guru',
    label: 'Admin Guru',
    icon: BookOpenCheck,
    items: [
      {
        id: 'jurnal',
        label: 'Jurnal Mengajar',
        icon: BookOpenCheck,
        iconColor: 'text-sky-600 dark:text-sky-400',
      },
      {
        id: 'absensi',
        label: 'Absensi Murid',
        icon: CalendarCheck,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
      },
      {
        id: 'pendampingan',
        label: 'Jurnal Pendampingan',
        icon: UserCheck,
        iconColor: 'text-indigo-600 dark:text-indigo-400',
      },
      {
        id: 'refleksi',
        label: 'Kartu Refleksi',
        icon: MessageSquareHeart,
        iconColor: 'text-pink-600 dark:text-pink-400',
      },
    ],
  },
  {
    id: 'penilaian',
    label: 'Penilaian',
    icon: Award,
    items: [
      {
        id: 'nilai_proses',
        label: 'Proses',
        icon: ListChecks,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
      },
      {
        id: 'nilai_keterampilan',
        label: 'Keterampilan',
        icon: Award,
        iconColor: 'text-orange-600 dark:text-orange-400',
      },
      {
        id: 'nilai_pengetahuan',
        label: 'Pengetahuan',
        icon: GraduationCap,
        iconColor: 'text-amber-600 dark:text-amber-400',
      },
      {
        id: 'nilai_sts_sas',
        label: 'STS & SAS',
        icon: FileSpreadsheet,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
      },
      {
        id: 'nilai_sikap',
        label: 'Sikap',
        icon: HeartHandshake,
        iconColor: 'text-rose-600 dark:text-rose-400',
      },
    ],
  },
  {
    id: 'rekapan',
    label: 'Rekapan',
    icon: FileSpreadsheet,
    items: [
      {
        id: 'rekap_jurnal',
        label: 'Rekap Jurnal',
        icon: FileText,
        iconColor: 'text-violet-600 dark:text-violet-400',
      },
      {
        id: 'rekap_absensi',
        label: 'Rekap Absen',
        icon: FileSpreadsheet,
        iconColor: 'text-purple-600 dark:text-purple-400',
      },
      {
        id: 'rekap_nilai',
        label: 'Rekap Nilai',
        icon: BarChart3,
        iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
      },
    ],
  },
  {
    id: 'laporan',
    label: 'Laporan',
    icon: FileText,
    items: [
      {
        id: 'laporan_perencanaan',
        label: 'Perencanaan',
        icon: ClipboardList,
        iconColor: 'text-indigo-600 dark:text-indigo-400',
      },
      {
        id: 'laporan_pelaksanaan',
        label: 'Pelaksanaan',
        icon: FileText,
        iconColor: 'text-sky-600 dark:text-sky-400',
      },
      {
        id: 'laporan_penilaian',
        label: 'Penilaian',
        icon: Award,
        iconColor: 'text-emerald-600 dark:text-emerald-400',
      },
      {
        id: 'laporan_guru_wali',
        label: 'Guru Wali',
        icon: UserCheck,
        iconColor: 'text-teal-600 dark:text-teal-400',
      },
      {
        id: 'laporan_wali_kelas',
        label: 'Wali Kelas',
        icon: ShieldCheck,
        iconColor: 'text-cyan-600 dark:text-cyan-400',
      },
      {
        id: 'laporan_ekstrakurikuler',
        label: 'Ekstrakurikuler',
        icon: Trophy,
        iconColor: 'text-amber-600 dark:text-amber-400',
      },
      {
        id: 'laporan_pengembangan_diri',
        label: 'Pengembangan Diri',
        icon: Sparkles,
        iconColor: 'text-pink-600 dark:text-pink-400',
      },
    ],
  },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentMenu,
  onSelectMenu,
  isSidebarCollapsed,
}) => {
  const [openGroupId, setOpenGroupId] = useState<Exclude<NavTabId, 'dashboard'> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenGroupId(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenGroupId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const getActiveTab = (): NavTabId | null => {
    if (currentMenu === 'dashboard') return 'dashboard';
    for (const group of NAV_GROUPS) {
      if (group.items.some((item) => item.id === currentMenu)) {
        return group.id;
      }
    }
    return null;
  };

  const activeTab = getActiveTab();
  const activePopupGroup = openGroupId
    ? NAV_GROUPS.find((g) => g.id === openGroupId) || null
    : null;

  const handleSelectSubItem = (menu: NavigationMenu) => {
    onSelectMenu(menu);
    setOpenGroupId(null);
  };

  const handleToggleGroup = (groupId: Exclude<NavTabId, 'dashboard'>) => {
    setOpenGroupId((prev) => (prev === groupId ? null : groupId));
  };

  return (
    <div
      ref={containerRef}
      className={`fixed bottom-0 right-0 left-0 z-30 transition-all duration-300 ease-in-out no-print ${
        isSidebarCollapsed ? 'lg:left-20' : 'lg:left-72'
      }`}
    >
      {/* Backdrop on mobile when submenu sheet is open */}
      {activePopupGroup && (
        <div
          className="fixed inset-0 bg-slate-950/25 backdrop-blur-[1px] sm:hidden -z-10"
          onClick={() => setOpenGroupId(null)}
        />
      )}

      {/* Submenu Popover Sheet */}
      {activePopupGroup && (
        <div className="w-full max-w-3xl mx-auto px-2 sm:px-3 pb-2 overflow-x-clip">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/15 overflow-hidden max-h-[70vh] flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white min-w-0">
                <activePopupGroup.icon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="truncate">Menu {activePopupGroup.label}</span>
              </div>
              <button
                type="button"
                onClick={() => setOpenGroupId(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 cursor-pointer shrink-0"
                aria-label="Tutup menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div
              className={`p-2 grid gap-1.5 overflow-y-auto ${
                activePopupGroup.items.length > 5
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
              }`}
            >
              {activePopupGroup.items.map((item) => {
                const Icon = item.icon;
                const isSelected = currentMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSubItem(item.id)}
                    className={`min-w-0 flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-center transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80 hover:bg-blue-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-white' : item.iconColor
                      }`}
                    />
                    <span className="w-full break-words text-[10.5px] sm:text-[11px] font-semibold leading-tight">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah"
        className="w-full overflow-x-clip bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_16px_-4px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="w-full max-w-3xl mx-auto px-1 sm:px-4 h-16 grid grid-cols-5 items-center gap-0.5 sm:gap-1">
          {/* 1. Dashboard */}
          <button
            type="button"
            onClick={() => {
              onSelectMenu('dashboard');
              setOpenGroupId(null);
            }}
            className={`relative min-w-0 overflow-hidden flex flex-col items-center justify-center h-full px-0.5 sm:px-1 rounded-xl transition-colors cursor-pointer ${
              activeTab === 'dashboard' && !openGroupId
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'dashboard' && !openGroupId && (
              <span className="w-8 h-1 rounded-b-full bg-blue-600 dark:bg-blue-400 absolute top-0" />
            )}
            <LayoutDashboard className="w-5 h-5 mb-0.5 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-semibold leading-tight truncate max-w-full">
              Dashboard
            </span>
          </button>

          {/* 2..5. Grouped Tabs: Admin Guru, Penilaian, Rekapan, Laporan */}
          {NAV_GROUPS.map((group) => {
            const Icon = group.icon;
            const isActive = activeTab === group.id || openGroupId === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleToggleGroup(group.id)}
                aria-expanded={openGroupId === group.id}
                className={`relative min-w-0 overflow-hidden flex flex-col items-center justify-center h-full px-0.5 sm:px-1 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <span className="w-8 h-1 rounded-b-full bg-blue-600 dark:bg-blue-400 absolute top-0" />
                )}
                <Icon className="w-5 h-5 mb-0.5 shrink-0" />
                <span className="text-[10px] sm:text-[11px] font-semibold leading-tight truncate max-w-full">
                  {group.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
