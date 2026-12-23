import React, { useState } from 'react';
import {
  BookOpen,
  List,
  FileText,
  Users,
  CalendarRange,
  CheckSquare,
  Plus,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { STORAGE_KEYS } from '../../services/storageKeys';
import {
  formatNipLine,
  formatPersonName,
  formatSchoolName,
} from '../../utils/formatPersonName';
import { formatIndoDate } from '../../utils/dateFormat';
import { ReportCoverPage } from '../assessment-report/ReportCoverPage';

export interface PembinaSigner {
  name: string;
  nip: string;
  signatureUrl: string;
}

export interface OrgRoleRow {
  id: string;
  role: string;
  members: string; // newline-separated names (numbered automatically if > 1)
}

export interface MateriGroup {
  id: string;
  title: string;
  items: string; // newline-separated sub-items
}

export type CellColor = 'empty' | 'green' | 'black';

export interface ProgramScheduleRow {
  id: string;
  no: string;
  kegiatan: string;
  isSubRow?: boolean;
  isGroupHeader?: boolean;
  cells: Record<string, CellColor>; // key = `${monthKey}-${week}`
  ket: string;
}

export interface MonthSpec {
  key: string;
  label: string;
  weeks: number;
}

export interface ExtracurricularProgramState {
  tocPages: Record<string, string>;
  kataPengantar: string;
  latarBelakang: string;
  maksudTujuan: string;
  orgTitleYear: string;
  orgRoles: OrgRoleRow[];
  waktuLatihan: string;
  tempatLatihan: string;
  materiGroups: MateriGroup[];
  scheduleRowsGanjil: ProgramScheduleRow[];
  scheduleRowsGenap: ProgramScheduleRow[];
  penutup: string;
}

const MONTHS_GANJIL: MonthSpec[] = [
  { key: 'jul', label: 'Juli', weeks: 5 },
  { key: 'agt', label: 'Agustus', weeks: 4 },
  { key: 'sep', label: 'September', weeks: 4 },
  { key: 'okt', label: 'Oktober', weeks: 5 },
  { key: 'nov', label: 'Nopember', weeks: 4 },
  { key: 'des', label: 'Desember', weeks: 4 },
];

const MONTHS_GENAP: MonthSpec[] = [
  { key: 'jan', label: 'Januari', weeks: 4 },
  { key: 'feb', label: 'Februari', weeks: 4 },
  { key: 'mar', label: 'Maret', weeks: 4 },
  { key: 'apr', label: 'April', weeks: 5 },
  { key: 'mei', label: 'Mei', weeks: 4 },
  { key: 'jun', label: 'Juni', weeks: 4 },
];

const GANJIL_BLACK_WEEKS = [
  'jul-1',
  'jul-2',
  'jul-3',
  'agt-2',
  'okt-1',
  'okt-2',
  'okt-5',
  'des-1',
  'des-2',
  'des-3',
];

const GENAP_BLACK_WEEKS = ['jan-1', 'jan-2', 'mar-2', 'jun-3', 'jun-4'];

function makeCells(greenKeys: string[], blackKeys: string[]): Record<string, CellColor> {
  const cells: Record<string, CellColor> = {};
  blackKeys.forEach((k) => {
    cells[k] = 'black';
  });
  greenKeys.forEach((k) => {
    if (cells[k] !== 'black') cells[k] = 'green';
  });
  return cells;
}

const PROGRAM_TOC = [
  { id: 'kata_pengantar', label: 'A. Kata Pengantar', indent: false, defaultPage: 'i' },
  { id: 'daftar_isi', label: 'B. Daftar Isi', indent: false, defaultPage: 'ii' },
  { id: 'bab1', label: 'BAB I Pendahuluan', indent: false, defaultPage: '1' },
  { id: 'latar_belakang', label: '1. Latar Belakang', indent: true, defaultPage: '1' },
  { id: 'maksud_tujuan', label: '2. Maksud dan Tujuan', indent: true, defaultPage: '1' },
  { id: 'bab2', label: 'BAB II Program Kerja', indent: false, defaultPage: '2' },
  { id: 'pengorganisasian', label: '1. Pengorganisasian dan Anggota', indent: true, defaultPage: '2' },
  { id: 'waktu_tempat', label: '2. Waktu dan Tempat', indent: true, defaultPage: '3' },
  { id: 'materi', label: '3. Materi Kegiatan Ekstrakurikuler', indent: true, defaultPage: '3' },
  { id: 'program_kegiatan', label: '4. Program Kegiatan Ekstrakurikuler', indent: true, defaultPage: '5' },
  { id: 'penutup', label: 'Penutup', indent: false, defaultPage: '6' },
];

export function createDefaultProgramState(
  settings: AppSettings,
  academicYear: string
): ExtracurricularProgramState {
  const tocPages: Record<string, string> = {};
  PROGRAM_TOC.forEach((t) => {
    tocPages[t.id] = t.defaultPage;
  });

  const principalName = formatPersonName(settings.principalName, 'Nyoman Sukrada, S.Pd., M.Pd.');
  const teacherName = formatPersonName(
    settings.teacherName,
    'I Ketut Agus Nova Anggarawan, S.Pd.'
  );

  const tataUpacaraWeeks = ['sep-1', 'sep-2', 'sep-3', 'sep-4', 'okt-3', 'okt-4'];
  const rutinWeeks = [
    'jul-5',
    'agt-1',
    'agt-3',
    'agt-4',
    'sep-1',
    'sep-2',
    'sep-3',
    'sep-4',
    'okt-3',
    'okt-4',
    'nov-1',
    'nov-2',
    'nov-3',
    'nov-4',
  ];

  return {
    tocPages,
    kataPengantar:
      'Puji dan syukur kita panjatkan kehadirat Tuhan Yang Maha Esa karena berkat limpahan Rahmat dan Karunia-Nya sehingga penulis dapat menyusun program ekstrakurikuler ini tepat pada waktunya.\n\nDalam penyusunan program ekstrakurikuler ini, penulis banyak mendapat tantangan dan hambatan akan tetapi dengan bantuan dari berbagai pihak tantangan itu bisa teratasi. Olehnya itu, penulis mengucapkan terima kasih yang sebesar-besarnya kepada semua pihak yang telah membantu penulis dalam observasi dan penyusunan program ekstrakurikuler ini, semoga bantuannya mendapat balasan yang setimpal dari Tuhan Yang Maha Esa.\n\nPenulis menyadari bahwa penyusunan program ekstrakurikuler ini masih jauh dari kesempurnaan baik dari bentuk penyusunan maupun materinya. Kritik konstruktif dari pembaca sangat penulis harapkan untuk penyempurnaan program ekstrakurikuler selanjutnya.\n\nAkhir kata semoga program ekstrakurikuler ini dapat memberikan manfaat kepada kita sekalian.',
    latarBelakang:
      'Kegiatan ekstrakurikuler adalah kegiatan yang berada di luar jam sekolah yang tidak tertulis di kurikulum; umumnya pihak sekolah menyediakan waktu untuk pelaksanaan kegiatan ini. Kegiatan ekstrakurikuler sangat berguna untuk pengembangan hobi, minat, dan bakat siswa dalam bidang dan kelebihannya masing-masing. Di sisi lain, pelaksanaan kegiatan ini merupakan satu bentuk perhatian sekolah pada peserta didiknya agar dapat melakukan kegiatan yang lebih positif dan bermanfaat.\n\nDi SMA Negeri 1 Tejakula ini minat siswa cukup baik mengikuti kegiatan ekstrakurikuler di sekolah karena tujuan mereka sebagian besar untuk menyalurkan hobi-hobi mereka dan kegiatan ekstrakurikuler di sekolah ini diikuti secara berkelanjutan. Namun kegiatan ekstrakurikuler di sekolah ini bukan hanya karena hobi saja, ada juga siswa yang mengikuti kegiatan ini untuk mengembangkan bakat mereka; terkadang dari pihak pelatih ekstrakurikuler juga memantau apakah ada peserta didik yang berbakat.\n\nDalam kegiatan ekstrakurikuler ada juga beberapa unsur yang menunjang kegiatan tersebut seperti sarana prasarana dan tenaga pelatih ekstrakurikuler. Untuk kondisi sarana prasarana kegiatan ekstrakurikuler di SMA Negeri 1 Tejakula masih perlu peningkatan sedangkan untuk tenaga pelatihnya sudah cukup baik.\n\nDiharapkan di dalam pembuatan program kegiatan ekstrakurikuler ini, program-program yang dilaksanakan oleh SMA Negeri 1 Tejakula dapat berjalan secara teratur dan terorganisasi dan siswa pun bisa lebih maksimal mengembangkan bakat dan minat dalam program ekstrakurikuler di sekolah.',
    maksudTujuan:
      'Maksud dari dibentuknya ekstrakurikuler Paskibra ialah agar siswa anggota Paskibra yang merupakan insan-insan pengamal Pancasila dapat menerapkan dalam kehidupan sehari-hari. Mempersiapkan sedini mungkin Pasukan Pengibar Bendera yang merupakan suatu kebanggaan bagi anggota Paskibra dalam melaksanakan tugas. Tujuan dibentuknya ekstrakurikuler Paskibra yaitu untuk mewujudkan kebiasaan hidup ber-Pancasila dengan keluarga bahagia, ditata atas dasar falsafah dan pandangan hidup bangsa, untuk mengembangkan sikap positif seperti ketakwaan kepada Tuhan Yang Maha Esa, tertib, disiplin, gotong royong, dan kekeluargaan.',
    orgTitleYear: academicYear,
    orgRoles: [
      { id: 'r-pj', role: 'Penanggung Jawab', members: principalName },
      { id: 'r-koor', role: 'Koordinator Ekstrakurikuler', members: 'Gede Hari Wijaya, S.Pd., Gr.' },
      {
        id: 'r-pembina',
        role: 'Pembina',
        members: `${teacherName}\nNyoman Ayu Aristia Dewi, S.Pd.\nNi Putu Budi Utami, S.Pd.`,
      },
      { id: 'r-ketua', role: 'Ketua', members: 'I Made Abi Triawan' },
      { id: 'r-wakil1', role: 'Wakil Ketua 1', members: 'Gede Dio Pastia' },
      { id: 'r-wakil2', role: 'Wakil Ketua 2', members: 'Luh Nindita Ara Wasita' },
      {
        id: 'r-sekretaris',
        role: 'Sekretaris',
        members: 'Gusti Ayu Dya Sastra Swati\nPutu Sayu Lia Krisna Septriani',
      },
      {
        id: 'r-bendahara',
        role: 'Bendahara',
        members: 'Ayu Widya Trihapsari\nKomang Widya Pradnyani',
      },
      {
        id: 'r-upacara',
        role: 'Seksi Bidang Tata Upacara',
        members: 'Kadek Sujendra Dharma Dwija\nKomang Triada Pradipta Putra',
      },
      {
        id: 'r-lkbb',
        role: 'Seksi Bidang LKBB',
        members: 'Gede Yoga Pratama\nKetut Restiantari',
      },
      {
        id: 'r-humas',
        role: 'Seksi Bidang Humas',
        members:
          'Putu Michelle Diandra Renata\nKadek Ira Kristy Putri\nPutu Gadis Olivia Destiarani',
      },
      {
        id: 'r-ketrampilan',
        role: 'Seksi Bidang Keterampilan dan Kepaskibraan',
        members:
          'Putu Nikita Rusiana Dewi\nKomang Sayu Meidita Kirana Dewi\nGede Ngurah Rangga Aryatama',
      },
      {
        id: 'r-anggota',
        role: 'Anggota',
        members: [
          'Komang Dhini Pradnyamita Kesuma',
          'Ni Kadek Rena Dwiarta Febriani',
          'Putu Egalita Grazina Bendesa Mas',
          'Tyo Ferdiansyah',
          'Ketut Bama Kerti',
          'Luh Purnama Dewi',
          'Made Karunia Widyari',
          'Ni Luh Citra Ambar Wati',
          'Luh Manis Sri Ayuni',
          'Gede Darma Wibawa',
          'Gede Angga Septiawan',
          'I Komang Nala Waskita',
          'Ketut Ryuki Jayata',
          'Pande Gede Putra Kusuma Yasa',
        ].join('\n'),
      },
    ],
    waktuLatihan: 'Setiap hari Jumat, pukul 08.30 s.d. 09.30 WITA',
    tempatLatihan: 'Lapangan / Aula SMA Negeri 1 Tejakula',
    materiGroups: [
      { id: 'm-1', title: 'Pemahaman Kepaskibraan', items: '' },
      {
        id: 'm-2',
        title: 'Latihan Rutin/Fisik',
        items: [
          'Pemanasan dinamis',
          'Lari ketahanan',
          'Sprint',
          'Push up',
          'Sit up',
          'Squat jump',
          'Burpee',
          'Plank',
          'Shuttle Run',
          'Kelincahan',
          'Fleksibilitas',
        ].join('\n'),
      },
      {
        id: 'm-3',
        title: 'Latihan Keterampilan Baris-berbaris (LKBB)',
        items: [
          'Sikap sempurna',
          'Istirahat di tempat',
          'Penghormatan',
          'Lencang kanan',
          'Lencang depan',
          'Berhitung',
          'Hadap kanan',
          'Hadap kiri',
          'Balik kanan',
          'Jalan di tempat',
          'Langkah biasa',
          'Langkah tegap',
          'Langkah perlahan',
          'Buka tutup barisan',
          'Formasi',
          'Perubahan arah',
        ].join('\n'),
      },
      {
        id: 'm-4',
        title: 'Tata Upacara Bendera',
        items: [
          'Tata Upacara Bendera',
          'Pengibaran bendera',
          'Penurunan bendera',
          'Pengawalan pembina',
          'Protokol upacara',
          'Formasi petugas',
        ].join('\n'),
      },
      {
        id: 'm-5',
        title: 'Latihan Formasi',
        items: ['Formasi', 'Variasi gerakan', 'Kekompakan', 'Mental bertanding'].join('\n'),
      },
    ],
    scheduleRowsGanjil: [
      {
        id: 'sg-1',
        no: '1',
        kegiatan: 'Pemahaman Kepaskibraan',
        cells: makeCells(
          ['jul-4', 'jul-5', 'agt-1', 'agt-3', 'agt-4', 'sep-1', 'sep-2', 'sep-3', 'sep-4'],
          GANJIL_BLACK_WEEKS
        ),
        ket: '',
      },
      {
        id: 'sg-2',
        no: '2',
        kegiatan: 'Latihan Rutin/Fisik',
        cells: makeCells(rutinWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-3',
        no: '3',
        kegiatan: 'Latihan Keterampilan Baris-berbaris (LKBB)',
        cells: makeCells(rutinWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4',
        no: '4',
        kegiatan: 'Tata Upacara Bendera',
        isGroupHeader: true,
        cells: makeCells([], GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4a',
        no: '',
        kegiatan: '- Pemimpin Upacara',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4b',
        no: '',
        kegiatan: '- Pengatur Upacara',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4c',
        no: '',
        kegiatan: '- Pembawa Acara',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4d',
        no: '',
        kegiatan: '- Pembawa Naskah Pancasila',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4e',
        no: '',
        kegiatan: '- Pembacaan Teks UUD 1945',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4f',
        no: '',
        kegiatan: "- Pembaca Do'a",
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4g',
        no: '',
        kegiatan: '- Pengibar Bendera',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-4h',
        no: '',
        kegiatan: '- Pemimpin Pasukan',
        isSubRow: true,
        cells: makeCells(tataUpacaraWeeks, GANJIL_BLACK_WEEKS),
        ket: '',
      },
      {
        id: 'sg-5',
        no: '5',
        kegiatan: 'Latihan Formasi',
        cells: makeCells(['nov-1', 'nov-2', 'nov-3', 'nov-4'], GANJIL_BLACK_WEEKS),
        ket: '',
      },
    ],
    scheduleRowsGenap: [
      {
        id: 'sn-1',
        no: '1',
        kegiatan: 'Latihan Rutin/Fisik & Kebugaran',
        cells: makeCells(
          ['jan-3', 'jan-4', 'feb-1', 'feb-2', 'feb-3', 'feb-4', 'mar-1', 'apr-1', 'apr-2'],
          GENAP_BLACK_WEEKS
        ),
        ket: '',
      },
      {
        id: 'sn-2',
        no: '2',
        kegiatan: 'Latihan Keterampilan Baris-berbaris (LKBB)',
        cells: makeCells(
          ['jan-3', 'jan-4', 'feb-1', 'feb-2', 'feb-3', 'feb-4', 'mar-1', 'apr-1', 'apr-2'],
          GENAP_BLACK_WEEKS
        ),
        ket: '',
      },
      {
        id: 'sn-3',
        no: '3',
        kegiatan: 'Tata Upacara Bendera',
        cells: makeCells(
          ['feb-1', 'feb-2', 'feb-3', 'feb-4', 'mar-3', 'mar-4', 'apr-3', 'apr-4'],
          GENAP_BLACK_WEEKS
        ),
        ket: '',
      },
      {
        id: 'sn-4',
        no: '4',
        kegiatan: 'Latihan Formasi & Evaluasi',
        cells: makeCells(['apr-5', 'mei-1', 'mei-2', 'mei-3'], GENAP_BLACK_WEEKS),
        ket: '',
      },
    ],
    penutup:
      'Pola pembinaan dan pendidikan Paskibra merupakan sebuah sistem yang saling terkait satu sama lainnya sehingga perlu adanya sebuah kesinambungan dan kerjasama dalam melaksanakan pola pembinaan dan pendidikan ini agar dapat menghasilkan tujuan yang diharapkan.\n\nProgram kerja ini tidak dapat terlaksana tanpa adanya dukungan dari pihak sekolah. Oleh karena itu besar harapan kami sekolah dapat membantu serta mendukung program kerja ini, untuk membantu peran sekolah dalam melaksanakan pembinaan terhadap siswa-siswi pada umumnya dan anggota Paskibra pada khususnya, untuk mencapai tujuan yang diharapkan guna membentuk siswa yang terpelajar.\n\nDemikian program kerja ini kami buat, semoga program kerja ini dapat meningkatkan kualitas dan prestasi ekstrakurikuler khususnya ekstrakurikuler Paskibra.',
  };
}

export function loadProgramState(
  settings: AppSettings,
  academicYear: string
): ExtracurricularProgramState {
  const defaults = createDefaultProgramState(settings, academicYear);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXTRACURRICULAR_PROGRAM_REPORT);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ExtracurricularProgramState>;
    return {
      ...defaults,
      ...parsed,
      tocPages: { ...defaults.tocPages, ...(parsed.tocPages || {}) },
    };
  } catch {
    return defaults;
  }
}

export function saveProgramState(state: ExtracurricularProgramState): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.EXTRACURRICULAR_PROGRAM_REPORT, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export type ProgramTab =
  | 'all'
  | 'cover'
  | 'kata_pengantar'
  | 'daftar_isi'
  | 'bab1'
  | 'bab2_org'
  | 'bab2_program'
  | 'penutup';

interface EkskulProgramReportProps {
  settings: AppSettings;
  namaEkskul: string;
  watermarkDataUrl: string | null;
  semester: string;
  academicYear: string;
  reportDate: string;
  pembina: [PembinaSigner, PembinaSigner, PembinaSigner];
  onPembinaChange: (next: [PembinaSigner, PembinaSigner, PembinaSigner]) => void;
  state: ExtracurricularProgramState;
  onUpdateState: (partial: Partial<ExtracurricularProgramState>) => void;
  activeTab: ProgramTab;
}

export const PROGRAM_TABS: { id: ProgramTab; label: string; icon: React.ElementType }[] = [
  { id: 'all', label: 'Dokumen Lengkap', icon: BookOpen },
  { id: 'cover', label: 'Cover', icon: BookOpen },
  { id: 'kata_pengantar', label: 'Kata Pengantar', icon: FileText },
  { id: 'daftar_isi', label: 'Daftar Isi', icon: List },
  { id: 'bab1', label: 'BAB I Pendahuluan', icon: FileText },
  { id: 'bab2_org', label: 'BAB II Pengurus & Materi', icon: Users },
  { id: 'bab2_program', label: 'BAB II Program (Lanskap)', icon: CalendarRange },
  { id: 'penutup', label: 'BAB III Penutup & TTD', icon: CheckSquare },
];

export const EkskulProgramReport: React.FC<EkskulProgramReportProps> = ({
  settings,
  namaEkskul,
  watermarkDataUrl,
  semester,
  academicYear,
  reportDate,
  pembina,
  onPembinaChange,
  state,
  onUpdateState,
  activeTab,
}) => {
  const [cellPaintMode, setCellPaintMode] = useState<'cycle' | CellColor>('cycle');

  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const principalDisplay = formatPersonName(settings.principalName, 'Nyoman Sukrada, S.Pd., M.Pd.');
  const principalNipDisplay = formatNipLine(settings.principalNip, 'NIP', '19680105 199103 1 020');

  const show = (tab: Exclude<ProgramTab, 'all'>) => activeTab === 'all' || activeTab === tab;
  const isGenap = semester.toLowerCase() === 'genap';
  const months = isGenap ? MONTHS_GENAP : MONTHS_GANJIL;
  const scheduleKey = isGenap ? 'scheduleRowsGenap' : 'scheduleRowsGanjil';
  const scheduleRows = isGenap ? state.scheduleRowsGenap : state.scheduleRowsGanjil;

  const WatermarkLayer = () =>
    watermarkDataUrl ? (
      <img
        src={watermarkDataUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 m-auto w-80 h-80 object-contain opacity-15 z-0"
      />
    ) : null;

  const cycleColor = (current: CellColor): CellColor => {
    if (cellPaintMode !== 'cycle') return current === cellPaintMode ? 'empty' : cellPaintMode;
    if (current === 'empty') return 'green';
    if (current === 'green') return 'black';
    return 'empty';
  };

  const handleToggleCell = (rowId: string, cellKey: string) => {
    const nextRows = scheduleRows.map((row) => {
      if (row.id !== rowId) return row;
      const curr: CellColor = row.cells[cellKey] || 'empty';
      return {
        ...row,
        cells: { ...row.cells, [cellKey]: cycleColor(curr) },
      };
    });
    onUpdateState({ [scheduleKey]: nextRows });
  };

  const handleToggleWeekColumn = (cellKey: string) => {
    const allBlack = scheduleRows.every((r) => r.cells[cellKey] === 'black');
    const nextColor: CellColor = allBlack ? 'empty' : 'black';
    const nextRows = scheduleRows.map((row) => ({
      ...row,
      cells: { ...row.cells, [cellKey]: nextColor },
    }));
    onUpdateState({ [scheduleKey]: nextRows });
  };

  const handleUpdateScheduleRow = (rowId: string, patch: Partial<ProgramScheduleRow>) => {
    onUpdateState({
      [scheduleKey]: scheduleRows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    });
  };

  const handleAddScheduleRow = (isSubRow = false) => {
    const nextId = `sr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const nextNo = isSubRow
      ? ''
      : String(scheduleRows.filter((r) => !r.isSubRow).length + 1);
    onUpdateState({
      [scheduleKey]: [
        ...scheduleRows,
        {
          id: nextId,
          no: nextNo,
          kegiatan: isSubRow ? '- Sub Kegiatan Baru' : 'Kegiatan Baru',
          isSubRow,
          cells: {},
          ket: '',
        },
      ],
    });
  };

  const renderMemberLines = (raw: string) => {
    const lines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length <= 1) {
      return <span>: {lines[0] || '-'}</span>;
    }
    return (
      <div className="flex items-start gap-1">
        <span className="shrink-0">:</span>
        <ol className="list-decimal pl-5 space-y-0.5 italic">
          {lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </div>
    );
  };

  return (
    <>
      {show('cover') && (
        <ReportCoverPage
          coverKey="ekstrakurikuler_program"
          title={`PROGRAM KEGIATAN EKSTRAKURIKULER ${namaEkskul.toUpperCase()}`}
          subtitle="PEMBINA EKSTRAKURIKULER"
          settings={settings}
          semester={semester}
          academicYear={academicYear}
          extraMeta={[
            { label: 'Ekstrakurikuler', value: namaEkskul },
            { label: 'Jenis Dokumen', value: 'Program Kegiatan' },
          ]}
          className="report-first-section"
        />
      )}

      {/* KATA PENGANTAR */}
      {show('kata_pengantar') && (
        <section
          className={`report-sub-section report-portrait-section relative py-8 px-6 sm:px-10 ${
            activeTab === 'kata_pengantar' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10 text-[12pt] text-slate-900">
            <h2 className="text-[12pt] font-bold uppercase text-center mb-8 tracking-wide">
              KATA PENGANTAR
            </h2>
            <div className="hidden print:block space-y-4 text-justify leading-[1.8]">
              {state.kataPengantar
                .split(/\n\s*\n/)
                .filter(Boolean)
                .map((para, i) => (
                  <p key={i} className="indent-10">
                    {para.trim()}
                  </p>
                ))}
            </div>
            <textarea
              rows={12}
              value={state.kataPengantar}
              onChange={(e) => onUpdateState({ kataPengantar: e.target.value })}
              className="print:hidden w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-[12pt] leading-relaxed bg-white/95"
            />
          </div>
        </section>
      )}

      {/* DAFTAR ISI */}
      {show('daftar_isi') && (
        <section
          className={`report-sub-section report-portrait-section report-toc-section relative py-8 px-6 sm:px-10 ${
            activeTab === 'daftar_isi' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10">
            <div className="print:hidden flex justify-end max-w-2xl mx-auto mb-4 font-sans">
              <button
                type="button"
                onClick={() => {
                  const orgRowsCount = state.orgRoles.reduce(
                    (acc, r) => acc + Math.max(1, r.members.split('\n').filter((m) => m.trim()).length),
                    0
                  );
                  const orgPages = Math.max(1, Math.ceil(orgRowsCount / 28));
                  const materiPages = Math.max(1, Math.ceil(Math.max(state.materiGroups.length, 1) / 3));
                  const schedRows =
                    semester === 'Genap' ? state.scheduleRowsGenap : state.scheduleRowsGanjil;
                  const schedPages = Math.max(1, Math.ceil(Math.max(schedRows.length, 1) / 18));
                  const bab1 = 1;
                  const bab2 = bab1 + 1;
                  const waktu = bab2 + orgPages;
                  const materi = waktu;
                  const prog = materi + materiPages;
                  const penutup = prog + schedPages;
                  onUpdateState({
                    tocPages: {
                      kata_pengantar: 'i',
                      daftar_isi: 'ii',
                      bab1: String(bab1),
                      latar_belakang: String(bab1),
                      maksud_tujuan: String(bab1),
                      bab2: String(bab2),
                      pengorganisasian: String(bab2),
                      waktu_tempat: String(waktu),
                      materi: String(materi),
                      program_kegiatan: String(prog),
                      penutup: String(penutup),
                    },
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Urutkan Otomatis
              </button>
            </div>
            <h2 className="text-[12pt] font-bold uppercase text-center text-slate-900 mb-8 tracking-wide">
              DAFTAR ISI
            </h2>
            <div className="max-w-2xl mx-auto text-[12pt] text-slate-900">
              <div className="text-right font-semibold mb-3">Halaman</div>
              <div className="space-y-2.5">
                {PROGRAM_TOC.map((sec) => {
                  const displayLabel =
                    sec.id === 'pengorganisasian'
                      ? `1. Pengorganisasian dan Anggota ${namaEkskul} ${schoolDisplay} Tahun ${state.orgTitleYear || academicYear}`
                      : sec.id === 'materi'
                      ? `3. Materi Kegiatan Ekstrakurikuler ${namaEkskul}`
                      : sec.id === 'program_kegiatan'
                      ? `4. Program Kegiatan Ekstrakurikuler ${namaEkskul}`
                      : sec.label;
                  const isBold = !sec.indent;
                  return (
                    <div
                      key={sec.id}
                      className={`flex items-baseline gap-2 ${sec.indent ? 'pl-6' : ''} ${
                        isBold ? 'font-bold' : ''
                      }`}
                    >
                      <span className="shrink-0 max-w-[82%]">{displayLabel}</span>
                      <span className="flex-1 border-b border-dotted border-slate-700 translate-y-[-3px]" />
                      <span className="shrink-0 w-8 text-right hidden print:inline">
                        {state.tocPages[sec.id] || sec.defaultPage}
                      </span>
                      <input
                        type="text"
                        value={state.tocPages[sec.id] ?? sec.defaultPage}
                        onChange={(e) =>
                          onUpdateState({
                            tocPages: { ...state.tocPages, [sec.id]: e.target.value },
                          })
                        }
                        className="print:hidden w-12 text-right px-1.5 py-0.5 border border-slate-300 rounded text-[11pt] bg-white font-normal"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* BAB I PENDAHULUAN */}
      {show('bab1') && (
        <section
          className={`report-sub-section report-portrait-section relative py-6 px-4 sm:px-8 ${
            activeTab === 'bab1' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10 space-y-5 text-[12pt] text-slate-900">
            <div className="text-center font-bold uppercase leading-snug mb-6">
              <div>BAB I</div>
              <div>PENDAHULUAN</div>
            </div>

            <div className="report-sub-block">
              <h3 className="font-bold mb-2">1. Latar Belakang</h3>
              <div className="hidden print:block pl-5 space-y-2.5 text-justify leading-[1.65]">
                {state.latarBelakang
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((para, i) => (
                    <p key={i} className="indent-8">
                      {para.trim()}
                    </p>
                  ))}
              </div>
              <textarea
                rows={10}
                value={state.latarBelakang}
                onChange={(e) => onUpdateState({ latarBelakang: e.target.value })}
                className="print:hidden w-full px-3 py-2 border border-slate-300 rounded-lg text-[12pt] leading-relaxed bg-white/95"
              />
            </div>

            <div className="report-sub-block">
              <h3 className="font-bold mb-2">2. Maksud dan Tujuan</h3>
              <div className="hidden print:block pl-5 space-y-2.5 text-justify leading-[1.65]">
                {state.maksudTujuan
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((para, i) => (
                    <p key={i} className="indent-8">
                      {para.trim()}
                    </p>
                  ))}
              </div>
              <textarea
                rows={5}
                value={state.maksudTujuan}
                onChange={(e) => onUpdateState({ maksudTujuan: e.target.value })}
                className="print:hidden w-full px-3 py-2 border border-slate-300 rounded-lg text-[12pt] leading-relaxed bg-white/95"
              />
            </div>
          </div>
        </section>
      )}

      {/* BAB II: 1. Pengorganisasian, 2. Waktu & Tempat, 3. Materi */}
      {show('bab2_org') && (
        <section
          className={`report-sub-section report-portrait-section relative py-6 px-4 sm:px-8 ${
            activeTab === 'bab2_org' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10 space-y-6 text-[12pt] text-slate-900">
            <div className="text-center font-bold uppercase leading-snug mb-4">
              <div>BAB II</div>
              <div>PROGRAM KERJA</div>
            </div>

            {/* 1. Pengorganisasian dan Anggota */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">
                  1. Pengorganisasian dan Anggota {namaEkskul} {schoolDisplay} Tahun{' '}
                  {state.orgTitleYear || academicYear}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState({
                      orgRoles: [
                        ...state.orgRoles,
                        { id: `role-${Date.now()}`, role: 'Jabatan Baru', members: '' },
                      ],
                    })
                  }
                  className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 text-white text-xs font-semibold font-sans cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Jabatan
                </button>
              </div>

              {/* Print view */}
              <table className="hidden print:table w-full text-[11.5pt] border-none">
                <tbody>
                  {state.orgRoles.map((row) => {
                    const lines = row.members
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean);
                    const isPembina = row.role.toLowerCase().includes('pembina');
                    return (
                      <tr key={row.id} className="align-top">
                        <td className="py-0.5 pr-2 italic w-56">{row.role}</td>
                        <td className="py-0.5">
                          {lines.length <= 1 || isPembina ? (
                            <div className="space-y-0.5 italic">
                              {lines.map((l, i) => (
                                <div key={i}>: {l}</div>
                              ))}
                            </div>
                          ) : (
                            renderMemberLines(row.members)
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Edit view */}
              <div className="print:hidden space-y-2">
                {state.orgRoles.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 md:grid-cols-[230px_1fr_auto] gap-2 items-start p-2 rounded-lg border border-slate-200 bg-white/95"
                  >
                    <input
                      type="text"
                      value={row.role}
                      onChange={(e) =>
                        onUpdateState({
                          orgRoles: state.orgRoles.map((r) =>
                            r.id === row.id ? { ...r, role: e.target.value } : r
                          ),
                        })
                      }
                      className="text-xs font-semibold px-2.5 py-1.5 border border-slate-300 rounded font-sans"
                    />
                    <textarea
                      rows={Math.min(6, Math.max(1, row.members.split('\n').length))}
                      value={row.members}
                      onChange={(e) =>
                        onUpdateState({
                          orgRoles: state.orgRoles.map((r) =>
                            r.id === row.id ? { ...r, members: e.target.value } : r
                          ),
                        })
                      }
                      placeholder="Satu nama per baris"
                      className="text-xs px-2.5 py-1.5 border border-slate-300 rounded font-sans"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateState({
                          orgRoles: state.orgRoles.filter((r) => r.id !== row.id),
                        })
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      title="Hapus jabatan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Waktu dan Tempat Latihan */}
            <div className="break-inside-avoid space-y-1.5">
              <h3 className="font-bold">2. Waktu dan Tempat Latihan</h3>
              <table className="w-full text-[12pt] pl-4">
                <tbody>
                  <tr>
                    <td className="w-28 pl-5 py-0.5 align-top">Waktu</td>
                    <td className="w-4 py-0.5 align-top">:</td>
                    <td className="py-0.5">
                      <span className="hidden print:inline">{state.waktuLatihan}</span>
                      <input
                        type="text"
                        value={state.waktuLatihan}
                        onChange={(e) => onUpdateState({ waktuLatihan: e.target.value })}
                        className="print:hidden w-full px-2.5 py-1 border border-slate-300 rounded text-xs font-sans bg-white"
                      />
                    </td>
                  </tr>
                  <tr>
                    <td className="pl-5 py-0.5 align-top">Tempat</td>
                    <td className="py-0.5 align-top">:</td>
                    <td className="py-0.5">
                      <span className="hidden print:inline">{state.tempatLatihan}</span>
                      <input
                        type="text"
                        value={state.tempatLatihan}
                        onChange={(e) => onUpdateState({ tempatLatihan: e.target.value })}
                        className="print:hidden w-full px-2.5 py-1 border border-slate-300 rounded text-xs font-sans bg-white"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 3. Materi Kegiatan */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">3. Materi Kegiatan Ekstrakurikuler {namaEkskul}</h3>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState({
                      materiGroups: [
                        ...state.materiGroups,
                        { id: `mg-${Date.now()}`, title: 'Materi Baru', items: '' },
                      ],
                    })
                  }
                  className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-700 text-white text-xs font-semibold font-sans cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Materi
                </button>
              </div>

              {/* Print view */}
              <ol className="hidden print:block list-decimal pl-8 space-y-2.5">
                {state.materiGroups.map((mg) => {
                  const subItems = mg.items
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  return (
                    <li key={mg.id} className="break-inside-avoid">
                      <div className="font-normal">{mg.title}</div>
                      {subItems.length > 0 && (
                        <div className="pl-2 mt-0.5">
                          <div>Materi:</div>
                          <ul className="pl-5 space-y-0.5">
                            {subItems.map((si, idx) => (
                              <li key={idx} className="flex gap-2">
                                <span>–</span>
                                <span>{si}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {/* Edit view */}
              <div className="print:hidden space-y-2">
                {state.materiGroups.map((mg, idx) => (
                  <div
                    key={mg.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-white/95 space-y-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500 w-5">{idx + 1}.</span>
                      <input
                        type="text"
                        value={mg.title}
                        onChange={(e) =>
                          onUpdateState({
                            materiGroups: state.materiGroups.map((g) =>
                              g.id === mg.id ? { ...g, title: e.target.value } : g
                            ),
                          })
                        }
                        className="flex-1 text-xs font-semibold px-2.5 py-1 border border-slate-300 rounded font-sans"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateState({
                            materiGroups: state.materiGroups.filter((g) => g.id !== mg.id),
                          })
                        }
                        className="p-1 text-rose-600 cursor-pointer"
                        title="Hapus materi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={Math.min(6, Math.max(2, mg.items.split('\n').length))}
                      value={mg.items}
                      onChange={(e) =>
                        onUpdateState({
                          materiGroups: state.materiGroups.map((g) =>
                            g.id === mg.id ? { ...g, items: e.target.value } : g
                          ),
                        })
                      }
                      placeholder="Rincian materi (satu poin per baris, opsional)"
                      className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded font-sans"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* BAB II: 4. Program Kegiatan Ekstrakurikuler (LANDSCAPE MATRIX) */}
      {show('bab2_program') && (
        <section
          className={`report-sub-section report-landscape-section relative py-6 px-4 ${
            activeTab === 'bab2_program' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10 text-[12pt] text-slate-900">
            <div className="print:hidden mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-bold text-slate-700 mr-1">Mode Klik Sel:</span>
                {(
                  [
                    { id: 'cycle', label: 'Putar (Kosong → Hijau → Hitam)' },
                    { id: 'green', label: 'Hijau (Pelaksanaan)' },
                    { id: 'black', label: 'Hitam (Libur / Non-Efektif)' },
                    { id: 'empty', label: 'Hapus Warna' },
                  ] as { id: 'cycle' | CellColor; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCellPaintMode(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      cellPaintMode === opt.id
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddScheduleRow(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Kegiatan
                </button>
                <button
                  type="button"
                  onClick={() => handleAddScheduleRow(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Sub-Kegiatan
                </button>
              </div>
            </div>

            <h3 className="text-[12pt] font-bold mb-3">
              4. Program Kegiatan Ekstrakurikuler {namaEkskul}
            </h3>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full border-collapse border border-slate-900 text-[9.5pt] print:text-[8.5pt] bg-white/85">
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      className="border border-slate-900 px-1 py-1 text-center w-8"
                    >
                      No
                    </th>
                    <th
                      rowSpan={2}
                      className="border border-slate-900 px-2 py-1 text-center min-w-[200px]"
                    >
                      Kegiatan
                    </th>
                    {months.map((m) => (
                      <th
                        key={m.key}
                        colSpan={m.weeks}
                        className="border border-slate-900 px-1 py-1 text-center"
                      >
                        {m.label}
                      </th>
                    ))}
                    <th
                      rowSpan={2}
                      className="border border-slate-900 px-1.5 py-1 text-center w-16"
                    >
                      Ket.
                    </th>
                  </tr>
                  <tr>
                    {months.map((m) =>
                      Array.from({ length: m.weeks }, (_, i) => {
                        const wk = i + 1;
                        const cellKey = `${m.key}-${wk}`;
                        return (
                          <th
                            key={cellKey}
                            onClick={() => handleToggleWeekColumn(cellKey)}
                            title="Klik untuk menandai seluruh minggu libur/hitam atau reset"
                            className="border border-slate-900 px-0.5 py-0.5 text-center w-6 cursor-pointer print:cursor-default hover:bg-slate-200"
                          >
                            {wk}
                          </th>
                        );
                      })
                    )}
                  </tr>
                </thead>
                <tbody>
                  {scheduleRows.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-slate-900 px-1 py-1 text-center align-middle">
                        <span className="hidden print:inline">{row.no}</span>
                        <div className="print:hidden flex items-center justify-center gap-0.5">
                          <input
                            type="text"
                            value={row.no}
                            onChange={(e) =>
                              handleUpdateScheduleRow(row.id, { no: e.target.value })
                            }
                            className="w-6 text-center text-[9pt] border border-slate-200 rounded"
                          />
                        </div>
                      </td>
                      <td className="border border-slate-900 px-2 py-1 align-middle">
                        <span
                          className={`hidden print:inline ${row.isSubRow ? 'pl-2' : ''}`}
                        >
                          {row.kegiatan}
                        </span>
                        <div className="print:hidden flex items-center gap-1">
                          <input
                            type="text"
                            value={row.kegiatan}
                            onChange={(e) =>
                              handleUpdateScheduleRow(row.id, { kegiatan: e.target.value })
                            }
                            className={`flex-1 text-[9pt] px-1 py-0.5 border border-slate-200 rounded ${
                              row.isSubRow ? 'pl-3' : 'font-medium'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateState({
                                [scheduleKey]: scheduleRows.filter((r) => r.id !== row.id),
                              })
                            }
                            className="text-rose-600 cursor-pointer px-1"
                            title="Hapus baris"
                          >
                            ×
                          </button>
                        </div>
                      </td>
                      {months.map((m) =>
                        Array.from({ length: m.weeks }, (_, i) => {
                          const cellKey = `${m.key}-${i + 1}`;
                          const color: CellColor = row.cells[cellKey] || 'empty';
                          const bgClass =
                            color === 'green'
                              ? 'bg-[#6aa84f]'
                              : color === 'black'
                              ? 'bg-black'
                              : 'bg-white';
                          return (
                            <td
                              key={cellKey}
                              onClick={() => handleToggleCell(row.id, cellKey)}
                              title="Klik untuk ubah warna sel"
                              className={`border border-slate-900 p-0 w-6 h-6 cursor-pointer print:cursor-default ${bgClass}`}
                            />
                          );
                        })
                      )}
                      <td className="border border-slate-900 px-1 py-1 text-center">
                        <span className="hidden print:inline">{row.ket}</span>
                        <input
                          type="text"
                          value={row.ket}
                          onChange={(e) =>
                            handleUpdateScheduleRow(row.id, { ket: e.target.value })
                          }
                          className="print:hidden w-full text-[9pt] px-1 py-0.5 border border-slate-200 rounded"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="print:hidden mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-600 font-sans">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 inline-block border border-slate-700 bg-[#6aa84f]" />
                Pelaksanaan Kegiatan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 inline-block border border-slate-700 bg-black" />
                Libur / Kegiatan Sekolah / Non-Efektif
              </span>
              <span className="text-slate-500">
                Tips: Klik angka minggu di header tabel untuk menandai seluruh kolom hitam/kosong.
              </span>
            </div>
          </div>
        </section>
      )}

      {/* BAB III PENUTUP & TTD */}
      {show('penutup') && (
        <section
          className={`report-sub-section report-portrait-section relative py-6 px-4 sm:px-8 print:px-0 ${
            activeTab === 'penutup' ? 'report-first-section' : ''
          }`}
        >
          <WatermarkLayer />
          <div className="relative z-10 space-y-6 text-[12pt] text-slate-900">
            <div className="text-center font-bold uppercase leading-snug mb-6">
              <div>BAB III</div>
              <div>PENUTUP</div>
            </div>

            <div>
              <div className="hidden print:block space-y-2.5 text-justify leading-[1.7]">
                {state.penutup
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((para, i) => (
                    <p key={i} className="indent-10">
                      {para.trim()}
                    </p>
                  ))}
              </div>
              <textarea
                rows={7}
                value={state.penutup}
                onChange={(e) => onUpdateState({ penutup: e.target.value })}
                className="print:hidden w-full px-3 py-2 border border-slate-300 rounded-lg text-[12pt] leading-relaxed bg-white/95"
              />
            </div>

            {/* 3-Column Pembina Ekstrakurikuler Signatures above Centered Kepala Sekolah */}
            <div className="official-signature-block pt-6 break-inside-avoid break-before-avoid print:break-before-avoid">
              <div className="text-right mb-3 pr-1 text-[10.5pt] print:text-[10pt]">
                Tejakula, {formatIndoDate(reportDate)}
              </div>
              <div className="flex flex-col sm:flex-row print:flex-row sm:justify-between print:justify-between items-stretch sm:items-start print:items-start gap-x-2 print:gap-x-2 gap-y-4 text-left text-[9.5pt] print:text-[9.2pt] leading-[1.35]">
                {pembina.map((p, idx) => (
                  <div key={idx} className="shrink-0 space-y-0.5">
                    <div className="whitespace-nowrap">Pembina Ekstrakurikuler</div>
                    <div className="relative h-10 print:h-9">
                      {p.signatureUrl && (
                        <img
                          src={p.signatureUrl}
                          alt={`TTD ${p.name}`}
                          className="pointer-events-none select-none absolute left-2 print:left-1 -top-1 print:-top-0.5 h-16 print:h-[58px] w-auto object-contain z-10"
                        />
                      )}
                    </div>
                    <div className="relative z-10">
                      <span className="hidden print:inline font-bold whitespace-nowrap">
                        {p.name}
                      </span>
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => {
                          const next = [...pembina] as [
                            PembinaSigner,
                            PembinaSigner,
                            PembinaSigner,
                          ];
                          next[idx] = { ...next[idx], name: e.target.value };
                          onPembinaChange(next);
                        }}
                        placeholder={`Nama Pembina ${idx + 1}`}
                        className="print:hidden w-full font-bold border border-slate-200 rounded px-1.5 py-0.5 text-[10pt]"
                      />
                      <div className="mt-0.5">
                        <span className="hidden print:inline whitespace-nowrap">
                          {formatNipLine(p.nip, idx === 2 ? 'NIPPPK' : 'NIP', '-')}
                        </span>
                        <input
                          type="text"
                          value={p.nip}
                          onChange={(e) => {
                            const next = [...pembina] as [
                              PembinaSigner,
                              PembinaSigner,
                              PembinaSigner,
                            ];
                            next[idx] = { ...next[idx], nip: e.target.value };
                            onPembinaChange(next);
                          }}
                          placeholder="NIP / NIPPPK"
                          className="print:hidden w-full border border-slate-200 rounded px-1.5 py-0.5 text-[9.5pt] mt-0.5"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Centered Mengetahui Kepala Sekolah */}
              <div className="official-signature-block mt-8 flex justify-center text-[10.5pt] print:text-[10.5pt] break-inside-avoid break-before-avoid">
                <div className="relative pl-14 print:pl-[52px] leading-[1.35] text-center">
                  <div className="text-center">Mengetahui</div>
                  <div className="underline underline-offset-2 whitespace-nowrap text-center">
                    Ditandatangani secara elektronik oleh:
                  </div>
                  <div className="relative text-center">
                    <img
                      src="/assets/logo_provinsi.png"
                      alt="Logo Provinsi Bali"
                      className="pointer-events-none select-none absolute -left-14 print:-left-[52px] -top-1 w-[62px] h-[62px] print:w-[58px] print:h-[58px] object-contain z-0"
                    />
                    <span className="relative z-10">Kepala Sekolah</span>
                  </div>
                  <div className="h-9 print:h-8" />
                  <div className="relative z-10 font-bold underline underline-offset-2 text-center whitespace-nowrap">
                    {principalDisplay}
                  </div>
                  <div className="relative z-10 text-center whitespace-nowrap">{principalNipDisplay}</div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
};
