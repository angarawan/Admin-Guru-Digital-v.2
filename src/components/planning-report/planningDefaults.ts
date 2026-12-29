import { UploadedSheetData } from '../assessment-report/SpreadsheetUploadSection';

export interface CpElementSummary {
  element: string;
  description: string;
}

export interface JadwalManualRow {
  id: string;
  jam: string;
  waktu: string;
  senin: string;
  selasa: string;
  rabu: string;
  kamis: string;
  jumat: string;
}

export interface MingguEfektifRow {
  id: string;
  bulan: string;
  jmlMinggu: number;
  tidakEfektif: number;
  keterangan: string;
}

export interface ProtaItem {
  id: string;
  semester: 'Ganjil' | 'Genap';
  materi: string;
  alokasiWaktu: string;
  tujuanPembelajaran: string[];
}

export type PromesWeekTone =
  | ''
  | 'efektif'
  | 'kegiatan'
  | 'libur'
  | 'sumatif'
  | 'sts'
  | 'ujian'
  | 'cadangan'
  | 'rapat'
  | 'proyek';

export type PromesTextDir = 'auto' | 'vertical-bt' | 'vertical-tb' | 'horizontal';

export interface PromesWeekCell {
  value: string;
  tone: PromesWeekTone;
}

export interface PromesItem {
  id: string;
  semester: 'Ganjil' | 'Genap';
  judulMateri: string;
  alokasiWaktu: string;
  tujuanPembelajaran: string[];
  /** 6 bulan × 5 minggu = 30 sel */
  weeks: PromesWeekCell[];
}

export interface AtpRow {
  id: string;
  elemen: string;
  tujuanPembelajaran: string;
  kktp: string;
  materi: string;
  asesmen: string;
  kegiatanPembelajaran: string;
  dimensiProfil: string;
  kerangkaPembelajaran: string;
  alokasiWaktu: string;
}

export interface ModulAjarSection {
  id: string;
  komponen: string;
  uraian: string;
}

export interface LkmPeerRow {
  id: string;
  indikator: string;
}

export interface KktpItem {
  id: string;
  semester: 'Ganjil' | 'Genap';
  tujuanPembelajaran: string[];
  baruBerkembang: string;
  layak: string;
  cakap: string;
  mahir: string;
}

export interface PlanningReportState {
  faseKelas: string;
  jpPerMinggu: number;
  cadanganMinggu: number;
  tocPages: Record<string, string>;
  kalenderSkNomor: string;
  kalenderSkTanggal: string;
  kalenderAttachment: UploadedSheetData | null;
  jadwalRows: JadwalManualRow[];
  jadwalAttachment: UploadedSheetData | null;
  mingguEfektifGanjil: MingguEfektifRow[];
  mingguEfektifGenap: MingguEfektifRow[];
  cpSummaries: CpElementSummary[];
  protaItems: ProtaItem[];
  protaAttachment: UploadedSheetData | null;
  promesGanjil: PromesItem[];
  promesGenap: PromesItem[];
  promesCadanganGanjil?: string[];
  promesCadanganGenap?: string[];
  promesTextDir?: PromesTextDir;
  promesCatatan: string;
  promesAttachment: UploadedSheetData | null;
  atpRows: AtpRow[];
  atpAttachment: UploadedSheetData | null;
  modulTitle: string;
  modulAlokasiWaktu: string;
  modulRows: ModulAjarSection[];
  modulAttachment: UploadedSheetData | null;
  lkmMateri: string;
  lkmAlokasiWaktu: string;
  lkmRingkasan: string;
  lkmAktivitas: string;
  lkmAnalisis: string;
  lkmPeerRows: LkmPeerRow[];
  lkmAttachment: UploadedSheetData | null;
  kktpItems: KktpItem[];
  kktpAttachment: UploadedSheetData | null;
}

export const TOC_SECTIONS: { id: string; label: string; defaultPage: string }[] = [
  { id: 'kalender', label: 'Kalender Pendidikan', defaultPage: '1' },
  { id: 'jadwal', label: 'Jadwal Pelajaran', defaultPage: '10' },
  { id: 'minggu_efektif', label: 'Rincian Minggu Efektif atau Hari Efektif Belajar', defaultPage: '11' },
  { id: 'prota', label: 'Program Tahunan (Prota)', defaultPage: '13' },
  { id: 'promes', label: 'Program Semester (Promes)', defaultPage: '17' },
  { id: 'cp_atp', label: 'Capaian Pembelajaran dan Alur Tujuan Pembelajaran (CP-ATP)', defaultPage: '31' },
  { id: 'modul_ajar', label: 'Modul Ajar', defaultPage: '60' },
  { id: 'lkm', label: 'Lembar Kerja Murid (LKM)', defaultPage: '65' },
  { id: 'kktp', label: 'Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)', defaultPage: '68' },
];

export const MONTHS_GANJIL = ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const MONTHS_GENAP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];

function emptyWeeks(): PromesWeekCell[] {
  return Array.from({ length: 30 }, () => ({ value: '', tone: '' }));
}

function buildWeeks(
  entries: { index: number; value: string; tone: PromesWeekTone }[]
): PromesWeekCell[] {
  const arr = emptyWeeks();
  entries.forEach((e) => {
    if (e.index >= 0 && e.index < 30) {
      arr[e.index] = { value: e.value, tone: e.tone };
    }
  });
  return arr;
}

export const DEFAULT_CP_SUMMARIES: CpElementSummary[] = [
  {
    element: 'Terampil Bergerak',
    description:
      'Mengevaluasi keterampilan gerak spesifik di dalam berbagai situasi gerak yang menantang untuk meningkatkan kinerja gerak; mengevaluasi strategi gerak untuk mendapatkan keberhasilan capaian keterampilan gerak melintasi berbagai situasi gerak yang menantang.',
  },
  {
    element: 'Belajar Melalui Gerak',
    description:
      'Mengevaluasi strategi gerak yang telah dikuasai dalam situasi gerak baru yang menantang; mengevaluasi fair play dan merefleksikan pengaruh perilaku etis terhadap capaian aktivitas jasmani bagi individu dan kelompok; dan mengevaluasi strategi pengambilan keputusan dalam kerja tim yang mempertunjukkan keterampilan kepemimpinan dan kolaborasi.',
  },
  {
    element: 'Bergaya Hidup Aktif',
    description:
      'Berpartisipasi dalam aktivitas kebugaran dan mengevaluasi dampak partisipasi yang teratur terhadap kesehatan; mengevaluasi efektivitas strategi peningkatan aktivitas kebugaran untuk kesehatan.',
  },
  {
    element: 'Memilih Hidup yang Menyehatkan',
    description:
      'Mengadvokasi gaya hidup aktif dan sehat melalui aktivitas jasmani menggunakan berbagai media; mengadvokasi pola makan sehat dan bergizi seimbang kepada orang lain sesuai kebutuhan aktivitas jasmaninya; dan mempraktikkan tindakan penyelamatan hidup sesuai prosedur operasional standar (POS).',
  },
];

export const DEFAULT_MINGGU_EFEKTIF_GANJIL: MingguEfektifRow[] = [
  { id: 'meg-1', bulan: 'Juli 2026', jmlMinggu: 5, tidakEfektif: 3, keterangan: '- Akhir TA dan Awal TA/MPLS' },
  { id: 'meg-2', bulan: 'Agustus 2026', jmlMinggu: 4, tidakEfektif: 1, keterangan: '- Kegiatan HUT RI' },
  { id: 'meg-3', bulan: 'September 2026', jmlMinggu: 5, tidakEfektif: 0, keterangan: '' },
  { id: 'meg-4', bulan: 'Oktober 2026', jmlMinggu: 4, tidakEfektif: 2, keterangan: '- Sumatif Tengah Semester (STS)\n- Kegiatan Hari Raya Saraswati' },
  { id: 'meg-5', bulan: 'November 2026', jmlMinggu: 4, tidakEfektif: 1, keterangan: '- Hari Raya Pagerwesi' },
  { id: 'meg-6', bulan: 'Desember 2026', jmlMinggu: 4, tidakEfektif: 4, keterangan: '- Sumatif Akhir Semester (SAS)\n- Libur Semester' },
];

export const DEFAULT_MINGGU_EFEKTIF_GENAP: MingguEfektifRow[] = [
  { id: 'mep-1', bulan: 'Januari 2027', jmlMinggu: 4, tidakEfektif: 4, keterangan: '- Hari Raya Siwaratri\n- Hari Raya Galungan & Kuningan\n- Kegiatan HUT Sekolah' },
  { id: 'mep-2', bulan: 'Februari 2027', jmlMinggu: 4, tidakEfektif: 1, keterangan: '- Kegiatan Bulan Bahasa Bali' },
  { id: 'mep-3', bulan: 'Maret 2027', jmlMinggu: 4, tidakEfektif: 3, keterangan: '- Hari Raya Idul Fitri\n- Sumatif Tengah Semester (STS)\n- Ujian Sekolah' },
  { id: 'mep-4', bulan: 'April 2027', jmlMinggu: 5, tidakEfektif: 0, keterangan: '' },
  { id: 'mep-5', bulan: 'Mei 2027', jmlMinggu: 4, tidakEfektif: 3, keterangan: '- Sumatif Akhir Semester (SAS)' },
  { id: 'mep-6', bulan: 'Juni 2027', jmlMinggu: 4, tidakEfektif: 4, keterangan: '- Libur Semester 2' },
];

export const DEFAULT_PROTA_ITEMS: ProtaItem[] = [
  {
    id: 'prota-1',
    semester: 'Ganjil',
    materi: 'Permainan Bola Basket',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep permainan bola basket, meliputi sejarah, manfaat, peraturan permainan, ukuran lapangan dan perlengkapan, posisi pemain, teknik dasar (chest pass, bounce pass, overhead pass, dribble, pivot, shooting, lay-up), serta prinsip penyerangan dan pertahanan sederhana.',
      'Murid mempraktikkan teknik chest pass, bounce pass, overhead pass, dribble, pivot, shooting, dan lay-up secara benar dalam latihan individu, berpasangan, dan permainan sederhana dengan memperhatikan koordinasi, akurasi, dan sportivitas.',
      'Murid mengevaluasi ketepatan teknik, efektivitas strategi menyerang dan bertahan, komunikasi, kerja sama tim, dan sportivitas dalam permainan bola basket menggunakan rubrik penilaian.',
      'Murid merefleksikan pengalaman belajar bola basket, mengidentifikasi kelebihan dan kekurangan teknik maupun kerja sama tim, serta menyusun target peningkatan keterampilan bermain.',
    ],
  },
  {
    id: 'prota-2',
    semester: 'Ganjil',
    materi: 'Permainan Bola Voli',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep permainan bola voli, meliputi sejarah, manfaat, peraturan permainan, ukuran lapangan, posisi pemain, sistem rotasi, teknik dasar (passing bawah, passing atas, servis bawah, servis atas, smash, blocking), serta strategi penyerangan dan pertahanan sederhana.',
      'Murid mempraktikkan teknik passing bawah, passing atas, servis bawah, servis atas, smash, dan blocking secara benar dalam latihan bertahap dan permainan sederhana dengan memperhatikan koordinasi, akurasi, dan kerja sama tim.',
      'Murid mengevaluasi ketepatan teknik, efektivitas strategi permainan, komunikasi, kerja sama tim, dan sportivitas dalam permainan bola voli berdasarkan rubrik penilaian.',
      'Murid merefleksikan hasil pembelajaran bola voli, mengidentifikasi perkembangan kemampuan teknik, kerja sama tim, dan sportivitas, serta menyusun target latihan untuk meningkatkan performa permainan.',
    ],
  },
  {
    id: 'prota-3',
    semester: 'Ganjil',
    materi: 'Permainan Bulutangkis',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep permainan bulu tangkis, sejarah, manfaat, peraturan permainan, ukuran lapangan, fungsi perlengkapan, teknik memegang raket (forehand dan backhand grip), sikap siap (ready position), pola gerak dasar, dan prinsip keselamatan dalam bermain.',
      'Murid mempraktikkan teknik memegang raket, sikap siap, gerak langkah (footwork), servis pendek (short service), dan servis panjang (long service) secara benar melalui latihan individu dan berpasangan.',
      'Murid mempraktikkan pukulan clear, drop shot, drive, dan smash dalam berbagai situasi permainan sederhana dengan memperhatikan koordinasi gerak dan akurasi pukulan.',
      'Murid menganalisis ketepatan teknik servis, pukulan, footwork, strategi sederhana, dan sportivitas selama permainan menggunakan rubrik penilaian.',
      'Murid merefleksikan pengalaman belajar, mengidentifikasi kelebihan dan kekurangan teknik, menyusun target latihan berikutnya, serta menunjukkan sikap sportif, disiplin, dan tanggung jawab selama pembelajaran.',
    ],
  },
  {
    id: 'prota-4',
    semester: 'Ganjil',
    materi: 'Atletik (Lari Estafet)',
    alokasiWaktu: '6 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep, sejarah, manfaat, nomor-nomor atletik, peraturan dasar, prinsip keselamatan, serta teknik lari estafet yang meliputi start, teknik membawa tongkat, teknik menerima dan memberikan tongkat, zona pergantian, dan strategi kerja sama tim.',
      'Murid mempraktikkan teknik start, membawa tongkat, menerima dan memberikan tongkat secara visual (upsweep, downsweep, push pass), berlari di zona pergantian, dan menerapkan strategi kerja sama dalam tim estafet.',
      'Murid mengevaluasi ketepatan teknik start, kecepatan lari, koordinasi pergantian tongkat, efektivitas strategi tim, dan kepatuhan terhadap peraturan perlombaan menggunakan rubrik penilaian.',
      'Murid merefleksikan pengalaman belajar lari estafet, mengidentifikasi kelebihan dan kekurangan teknik, kerja sama tim, serta menyusun target peningkatan performa pada latihan berikutnya.',
    ],
  },
  {
    id: 'prota-5',
    semester: 'Ganjil',
    materi: 'Aktivitas Kebugaran Jasmani',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep kebugaran jasmani, komponen kebugaran yang berhubungan dengan kesehatan dan keterampilan, prinsip latihan (FITT), serta manfaat kebugaran bagi kesehatan dan aktivitas sehari-hari.',
      'Murid mempraktikkan berbagai bentuk latihan kebugaran jasmani melalui latihan sirkuit (circuit training), interval, dan latihan beban tubuh (body weight exercise) sesuai prinsip keselamatan.',
      'Murid melakukan tes kebugaran jasmani (misalnya bleep test, push-up, sit-up, plank, sit and reach, shuttle run, vertical jump) serta mencatat dan menginterpretasikan hasil pengukuran kebugaran.',
      'Murid mengevaluasi tingkat kebugaran jasmani berdasarkan hasil tes, membandingkan dengan norma usia, serta menentukan strategi peningkatan kebugaran secara bertahap.',
      'Murid merefleksikan kondisi kebugaran diri, perkembangan hasil latihan, serta menyusun program latihan kebugaran pribadi yang realistis dan berkelanjutan.',
    ],
  },
  {
    id: 'prota-6',
    semester: 'Genap',
    materi: 'Senam Lantai',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep senam lantai, manfaat, prinsip keselamatan, penggunaan alat bantu, serta tahapan teknik guling depan (forward roll), guling belakang (backward roll), sikap lilin, handstand, meroda, loncat jongkok, dan loncat kangkang sesuai kemampuan.',
      'Murid mempraktikkan teknik guling depan, guling belakang, sikap lilin, loncat jongkok, loncat kangkang, dan meroda menjadi rangkaian sederhana dengan memperhatikan keselamatan, keluwesan, keseimbangan, dan koordinasi gerak.',
      'Murid mengevaluasi ketepatan teknik, keseimbangan, koordinasi, keluwesan, dan penerapan prosedur keselamatan selama melakukan rangkaian gerak senam lantai berdasarkan rubrik penilaian.',
      'Murid merefleksikan hasil pembelajaran senam lantai serta menyusun target latihan untuk meningkatkan kualitas gerak secara berkelanjutan.',
    ],
  },
  {
    id: 'prota-7',
    semester: 'Genap',
    materi: 'Aktivitas Gerak Berirama',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep aktivitas gerak berirama, manfaat bagi kebugaran jasmani, unsur-unsur gerak (ruang, waktu, tenaga), irama musik, tempo, hitungan (8 hitungan), pola langkah, koordinasi gerak, serta prinsip keselamatan.',
      'Murid mempraktikkan pola langkah dasar (march, step touch, V-step, grapevine, heel touch) serta kombinasi gerak langkah dan ayunan lengan menjadi rangkaian sederhana 32–64 hitungan dengan iringan musik.',
      'Murid mengevaluasi ketepatan gerak, kesesuaian tempo, koordinasi, ekspresi, kekompakan kelompok, dan kualitas penampilan menggunakan rubrik penilaian.',
      'Murid merefleksikan pengalaman belajar aktivitas gerak berirama serta menyusun target peningkatan kemampuan pada pembelajaran berikutnya.',
    ],
  },
  {
    id: 'prota-8',
    semester: 'Genap',
    materi: 'Kesehatan (HIV/AIDS)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: [
      'Murid memahami konsep HIV dan AIDS, perbedaan, penyebab, cara penularan, cara pencegahan, mitos dan fakta, dampak terhadap kesehatan, serta pentingnya sikap empati dan tidak melakukan diskriminasi terhadap ODHIV.',
      'Murid mempraktikkan keterampilan mencari, memilih, dan menyampaikan informasi kesehatan yang benar mengenai HIV/AIDS melalui poster, infografis, presentasi, atau kampanye sederhana.',
      'Murid mengevaluasi berbagai perilaku yang meningkatkan maupun menurunkan risiko penularan HIV berdasarkan informasi ilmiah serta pentingnya penghapusan stigma terhadap ODHIV.',
      'Murid merefleksikan pemahaman, sikap, dan perilaku yang mendukung pencegahan HIV/AIDS serta menghargai hak dan martabat setiap individu tanpa diskriminasi.',
    ],
  },
];

export const DEFAULT_PROMES_GANJIL: PromesItem[] = [
  {
    id: 'prm-g-1',
    semester: 'Ganjil',
    judulMateri: 'Permainan Invasi (Permainan Bola Basket)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[0].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 3, value: '3', tone: 'efektif' },
      { index: 4, value: '3', tone: 'efektif' },
      { index: 5, value: '3', tone: 'efektif' },
      { index: 6, value: 'HUT RI', tone: 'kegiatan' },
    ]),
  },
  {
    id: 'prm-g-2',
    semester: 'Ganjil',
    judulMateri: 'Permainan Net (Permainan Bola Voli)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[1].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 7, value: '3', tone: 'efektif' },
      { index: 8, value: '3', tone: 'efektif' },
      { index: 10, value: '3', tone: 'efektif' },
    ]),
  },
  {
    id: 'prm-g-3',
    semester: 'Ganjil',
    judulMateri: 'Permainan Net (Permainan Bulutangkis)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[2].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 11, value: '3', tone: 'efektif' },
      { index: 12, value: '3', tone: 'efektif' },
      { index: 13, value: '3', tone: 'efektif' },
    ]),
  },
  {
    id: 'prm-g-4',
    semester: 'Ganjil',
    judulMateri: 'Atletik (Lari Estafet)',
    alokasiWaktu: '6 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[3].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 14, value: '3', tone: 'efektif' },
      { index: 15, value: 'STS', tone: 'libur' },
      { index: 16, value: '3', tone: 'efektif' },
    ]),
  },
  {
    id: 'prm-g-5',
    semester: 'Ganjil',
    judulMateri: 'Aktivitas Kebugaran Jasmani',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[4].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 17, value: '3', tone: 'efektif' },
      { index: 18, value: 'Saraswati', tone: 'libur' },
      { index: 20, value: 'Pagerwesi', tone: 'libur' },
      { index: 21, value: '3', tone: 'efektif' },
      { index: 22, value: '3', tone: 'efektif' },
      { index: 25, value: 'SAS', tone: 'sumatif' },
    ]),
  },
];

export const DEFAULT_PROMES_GENAP: PromesItem[] = [
  {
    id: 'prm-p-1',
    semester: 'Genap',
    judulMateri: 'Aktivitas Senam (Senam Lantai)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[5].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 0, value: 'HUT', tone: 'kegiatan' },
      { index: 1, value: 'Glg', tone: 'libur' },
      { index: 2, value: 'Kng', tone: 'libur' },
      { index: 3, value: 'HUT', tone: 'kegiatan' },
      { index: 5, value: '3', tone: 'efektif' },
      { index: 6, value: '3', tone: 'efektif' },
      { index: 7, value: 'BB', tone: 'kegiatan' },
      { index: 8, value: '3', tone: 'efektif' },
    ]),
  },
  {
    id: 'prm-p-2',
    semester: 'Genap',
    judulMateri: 'Aktivitas Gerak Berirama',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[6].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 10, value: '3', tone: 'efektif' },
      { index: 11, value: 'Idul Fitri', tone: 'kegiatan' },
      { index: 12, value: 'STS', tone: 'libur' },
      { index: 13, value: 'US', tone: 'sumatif' },
      { index: 15, value: '3', tone: 'efektif' },
      { index: 16, value: '3', tone: 'efektif' },
    ]),
  },
  {
    id: 'prm-p-3',
    semester: 'Genap',
    judulMateri: 'Kesehatan (HIV/AIDS)',
    alokasiWaktu: '9 JP',
    tujuanPembelajaran: DEFAULT_PROTA_ITEMS[7].tujuanPembelajaran,
    weeks: buildWeeks([
      { index: 17, value: '3', tone: 'efektif' },
      { index: 18, value: '3', tone: 'efektif' },
      { index: 19, value: '3', tone: 'efektif' },
      { index: 20, value: 'Kenaikan', tone: 'sumatif' },
      { index: 22, value: 'Waisak', tone: 'sumatif' },
      { index: 23, value: 'SAS', tone: 'kegiatan' },
    ]),
  },
];

export const DEFAULT_ATP_ROWS: AtpRow[] = [
  {
    id: 'atp-1',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid memahami konsep permainan bola basket, peraturan, posisi pemain, dan teknik dasar (chest pass, bounce pass, overhead pass, dribble, pivot, shooting, lay-up).',
    kktp: 'Menjelaskan konsep, teknik dasar, peraturan, posisi pemain, dan strategi sederhana bola basket dengan benar (≥75%).',
    materi: 'Konsep dasar permainan bola basket',
    asesmen: 'Asesmen diagnostik, tes tertulis, tanya jawab',
    kegiatanPembelajaran: 'Mengamati video, diskusi, demonstrasi guru, analisis teknik',
    dimensiProfil: 'Keimanan, Kewargaan, Penalaran Kritis, Komunikasi',
    kerangkaPembelajaran: 'Pembelajaran Mendalam, Diferensiasi, Literasi',
    alokasiWaktu: '9 JP',
  },
  {
    id: 'atp-2',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid mempraktikkan teknik dasar bola basket secara benar dalam latihan individu, berpasangan, dan permainan sederhana.',
    kktp: 'Melaksanakan teknik dasar bola basket sesuai rubrik keterampilan minimal kategori Baik.',
    materi: 'Teknik dasar bola basket',
    asesmen: 'Unjuk kerja, observasi praktik',
    kegiatanPembelajaran: 'Demonstrasi, drill, latihan berpasangan, permainan modifikasi',
    dimensiProfil: 'Kesehatan, Kolaborasi, Kemandirian',
    kerangkaPembelajaran: 'Deep Learning, Praktik Berulang',
    alokasiWaktu: '',
  },
  {
    id: 'atp-3',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid memahami konsep, peraturan, rotasi, dan teknik dasar permainan bola voli (passing bawah, passing atas, servis, smash, blocking).',
    kktp: 'Menjelaskan konsep, teknik dasar, rotasi, dan peraturan permainan bola voli dengan benar (≥75%).',
    materi: 'Konsep dasar permainan bola voli',
    asesmen: 'Asesmen diagnostik, tes tertulis, tanya jawab',
    kegiatanPembelajaran: 'Mengamati video, diskusi, demonstrasi guru',
    dimensiProfil: 'Keimanan, Kewargaan, Penalaran Kritis, Komunikasi',
    kerangkaPembelajaran: 'Pembelajaran Mendalam, Diferensiasi, Literasi',
    alokasiWaktu: '9 JP',
  },
  {
    id: 'atp-4',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid mempraktikkan teknik dasar bola voli dan mengevaluasi efektivitas strategi permainan serta sportivitas.',
    kktp: 'Melaksanakan teknik dasar bola voli minimal kategori Baik dan memberikan evaluasi performa.',
    materi: 'Teknik & analisis permainan bola voli',
    asesmen: 'Unjuk kerja, penilaian diri, penilaian teman sebaya',
    kegiatanPembelajaran: 'Drill, latihan kelompok, permainan modifikasi, analisis video',
    dimensiProfil: 'Kesehatan, Kolaborasi, Penalaran Kritis',
    kerangkaPembelajaran: 'Problem Based Learning, Praktik Berulang',
    alokasiWaktu: '',
  },
  {
    id: 'atp-5',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid memahami dan mempraktikkan permainan bulutangkis (grip, footwork, servis pendek/panjang, clear, drop shot, drive, smash).',
    kktp: 'Menampilkan minimal 3 dari 4 teknik dengan benar sesuai indikator keterampilan.',
    materi: 'Konsep & teknik dasar bulutangkis',
    asesmen: 'Diagnostik, unjuk kerja, rubrik praktik',
    kegiatanPembelajaran: 'Demonstrasi, latihan bertahap, drill berpasangan, permainan modifikasi',
    dimensiProfil: 'Kreativitas, Kesehatan, Kolaborasi',
    kerangkaPembelajaran: 'Deep Learning, Pembelajaran Berbasis Aktivitas',
    alokasiWaktu: '9 JP',
  },
  {
    id: 'atp-6',
    elemen: 'Terampil Bergerak',
    tujuanPembelajaran: 'Murid memahami dan mempraktikkan teknik lari estafet (start, membawa tongkat, upsweep/downsweep/push pass, zona pergantian).',
    kktp: 'Melaksanakan teknik start dan pergantian tongkat dengan benar minimal kategori Baik.',
    materi: 'Atletik (Lari Estafet)',
    asesmen: 'Diagnostik, unjuk kerja, observasi keterampilan',
    kegiatanPembelajaran: 'Demonstrasi, drill, latihan beregu, permainan estafet',
    dimensiProfil: 'Kesehatan, Kolaborasi, Kemandirian, Komunikasi',
    kerangkaPembelajaran: 'Deep Learning, Reflektif dan Kolaboratif',
    alokasiWaktu: '6 JP',
  },
  {
    id: 'atp-7',
    elemen: 'Bergaya Hidup Aktif',
    tujuanPembelajaran: 'Murid memahami konsep kebugaran jasmani, prinsip FITT, mempraktikkan circuit/interval training, serta melakukan dan mengevaluasi tes kebugaran.',
    kktp: 'Melaksanakan tes kebugaran sesuai prosedur dan menyusun program latihan pribadi sesuai prinsip FITT.',
    materi: 'Aktivitas Kebugaran Jasmani',
    asesmen: 'Tes tertulis, unjuk kerja, lembar hasil tes, portofolio',
    kegiatanPembelajaran: 'Latihan sirkuit, monitoring denyut nadi, pelaksanaan tes, analisis data',
    dimensiProfil: 'Penalaran Kritis, Kesehatan, Kemandirian, Kolaborasi',
    kerangkaPembelajaran: 'Inkuiri Berbasis Data, Problem Based Learning',
    alokasiWaktu: '9 JP',
  },
  {
    id: 'atp-8',
    elemen: 'Memilih Hidup yang Menyehatkan',
    tujuanPembelajaran: 'Murid memahami konsep HIV/AIDS, cara penularan & pencegahan, serta mengadvokasi penghapusan stigma terhadap ODHIV.',
    kktp: 'Menjelaskan konsep HIV/AIDS (≥75%) dan menyusun media edukasi yang akurat dan komunikatif.',
    materi: 'Kesehatan (HIV/AIDS)',
    asesmen: 'Diagnostik, tes tertulis, penilaian proyek, refleksi',
    kegiatanPembelajaran: 'Mengamati video edukasi, studi kasus, Project Based Learning, presentasi',
    dimensiProfil: 'Keimanan, Kewargaan, Penalaran Kritis, Kreativitas',
    kerangkaPembelajaran: 'Project Based Learning (PjBL), Deep Learning',
    alokasiWaktu: '9 JP',
  },
];

export const DEFAULT_MODUL_ROWS: ModulAjarSection[] = [
  {
    id: 'mod-1',
    komponen: 'I. Capaian Pembelajaran (CP)',
    uraian:
      'Berdasarkan Keputusan Ka BSKAP Kemendikdasmen Nomor 046/H/KR/2025.\nPada akhir Fase F, murid mampu menunjukkan, menerapkan, menghaluskan, dan mengevaluasi keterampilan gerak spesifik permainan bola voli dalam berbagai situasi permainan yang menantang untuk meningkatkan kinerja gerak. Keterampilan tersebut meliputi passing bawah, passing atas, servis, smash, dan block, dipadukan dengan strategi menyerang dan bertahan, komunikasi, kerja sama tim, sportivitas, tanggung jawab, dan disiplin.',
  },
  {
    id: 'mod-2',
    komponen: 'II. Lingkup Materi',
    uraian: 'Permainan bola voli, meliputi:\n- Passing bawah\n- Passing atas',
  },
  {
    id: 'mod-3',
    komponen: 'III. Tujuan Pembelajaran',
    uraian:
      '1. Murid mampu menjelaskan pengertian dasar permainan bola voli serta peraturan utamanya.\n2. Murid mampu menjelaskan posisi tubuh yang benar saat melakukan passing bawah dan passing atas.\n3. Murid mampu mempraktikkan gerak passing bawah dengan posisi tangan dan perkenaan bola yang benar.\n4. Murid mampu mempraktikkan gerak passing atas dengan arah bola yang baik ke sasaran atau teman.\n5. Murid mampu mengombinasikan teknik passing bawah dan passing atas secara bergantian dalam permainan yang dimodifikasi.\n6. Murid mampu mengidentifikasi kekurangan, menganalisis kesalahan umum, dan menyusun rencana perbaikan teknik untuk pembelajaran berikutnya.',
  },
  {
    id: 'mod-4',
    komponen: 'IV. Langkah-Langkah Pembelajaran (2 × 45 menit)',
    uraian:
      'Kegiatan Pendahuluan (15 menit)\n- Salam, doa, presensi, motivasi, dan cek kesiapan belajar.\n- Latihan pernapasan 1–2 menit untuk fokus dan kesiapan fisik/mental.\n- Pertanyaan pemantik & asesmen diagnostik passing berpasangan 2–3 menit.\n- Menyampaikan tujuan pembelajaran, aktivitas, dan kriteria keberhasilan.\n- Pemanasan peregangan statis dan dinamis serta lari ringan.\n\nKegiatan Inti (60 menit)\n- Guru menjelaskan materi & teknik dasar bola voli serta menampilkan video kesalahan teknik passing.\n- Guru memperagakan teknik passing (tangan, kaki, perkenaan bola, gerak lanjutan).\n- Pembagian kelompok heterogen (4–6 orang) untuk latihan berpasangan dan permainan modifikasi 3 lawan 3.\n- Diskusi kelompok tentang penyebab kesalahan teknik dan solusinya, lalu pengerjaan LKM.\n\nKegiatan Penutup dan Refleksi (15 menit)\n- Pendinginan peregangan statis dan latihan pernapasan.\n- Refleksi murid, penguatan guru, informasi materi berikutnya, doa, dan salam.',
  },
  {
    id: 'mod-5',
    komponen: 'V. Rencana Asesmen',
    uraian:
      'Asesmen di Awal Pembelajaran: Pertanyaan lisan/kuis singkat tentang tujuan, perbedaan passing bawah dan passing atas, servis bawah, komunikasi tim, dan teknik dasar bola voli.\n\nAsesmen Formatif (Selama Proses Pembelajaran):\n1. Aspek Sikap: Observasi disiplin, sportivitas, kerja sama, tanggung jawab, percaya diri.\n2. Aspek Pengetahuan: Pilihan ganda / pertanyaan pemahaman konsep.\n3. Aspek Keterampilan: Rubrik penilaian unjuk kerja passing atas dan passing bawah.',
  },
  {
    id: 'mod-6',
    komponen: 'VI. Lampiran',
    uraian:
      '1. Lembar Kerja Murid (LKM)\n2. Rubrik Observasi Sikap\n3. Rubrik Penilaian Keterampilan (Unjuk Kerja)\n4. Rubrik Penilaian Pengetahuan',
  },
  {
    id: 'mod-7',
    komponen: 'VII. Daftar Pustaka',
    uraian:
      '1. Kementerian Pendidikan Dasar dan Menengah RI (2025). Keputusan Kepala BSKAP Nomor 046/H/KR/2025 tentang Capaian Pembelajaran. Jakarta: Kemendikdasmen.\n2. Kemendikbudristek RI (2022). Buku Panduan Guru PJOK SMA/SMK Kelas XI. Jakarta: Pusat Perbukuan.\n3. Kemendikbudristek RI (2022). Buku Siswa PJOK SMA/SMK Kelas XI. Jakarta: Pusat Perbukuan.',
  },
];

export const DEFAULT_LKM_PEER_ROWS: LkmPeerRow[] = [
  { id: 'lkm-1', indikator: 'Passing Bawah: Posisi kedua lengan lurus, rapat, dan terkunci saat perkenaan bola.' },
  { id: 'lkm-2', indikator: 'Passing Bawah: Ayunan lengan searah target dengan sumber gerakan dari bahu disertai lutut mengeper.' },
  { id: 'lkm-3', indikator: 'Passing Atas: Perkenaan bola hanya pada bantalan jari-jari tangan (bukan telapak tangan).' },
  { id: 'lkm-4', indikator: 'Passing Atas: Terdapat dorongan serentak dari pelurusan lengan dan koordinasi tungkai kaki.' },
  { id: 'lkm-5', indikator: 'Sikap/Karakter: Menunjukkan sikap kerja sama, disiplin, dan komunikatif selama aktivitas kelompok.' },
];

export const DEFAULT_KKTP_ITEMS: KktpItem[] = DEFAULT_PROTA_ITEMS.map((item, idx) => ({
  id: `kktp-${idx + 1}`,
  semester: item.semester,
  tujuanPembelajaran: item.tujuanPembelajaran,
  baruBerkembang: '0 – 40%',
  layak: '41 – 60%',
  cakap: '61 – 80%',
  mahir: '81 – 100%',
}));

export function createDefaultJadwalRows(): JadwalManualRow[] {
  return Array.from({ length: 11 }, (_, idx) => ({
    id: `jdw-${idx}`,
    jam: String(idx),
    waktu: '',
    senin: '',
    selasa: '',
    rabu: '',
    kamis: '',
    jumat: '',
  }));
}

export function createDefaultPlanningReport(): PlanningReportState {
  const tocPages: Record<string, string> = {};
  TOC_SECTIONS.forEach((s) => {
    tocPages[s.id] = s.defaultPage;
  });

  return {
    faseKelas: 'F / XI',
    jpPerMinggu: 3,
    cadanganMinggu: 1,
    tocPages,
    kalenderSkNomor: 'B.10.400.3.8.1/1122 / SMAN 1 TEJAKULA/DIKPORA',
    kalenderSkTanggal: '18 Juni 2026',
    kalenderAttachment: null,
    jadwalRows: createDefaultJadwalRows(),
    jadwalAttachment: null,
    mingguEfektifGanjil: DEFAULT_MINGGU_EFEKTIF_GANJIL,
    mingguEfektifGenap: DEFAULT_MINGGU_EFEKTIF_GENAP,
    cpSummaries: DEFAULT_CP_SUMMARIES,
    protaItems: DEFAULT_PROTA_ITEMS,
    protaAttachment: null,
    promesGanjil: DEFAULT_PROMES_GANJIL,
    promesGenap: DEFAULT_PROMES_GENAP,
    promesCatatan: 'Note: Alokasi waktu sudah termasuk penilaian harian.',
    promesAttachment: null,
    atpRows: DEFAULT_ATP_ROWS,
    atpAttachment: null,
    modulTitle: 'PERMAINAN BOLA VOLI',
    modulAlokasiWaktu: '2 JP (1 Pertemuan)',
    modulRows: DEFAULT_MODUL_ROWS,
    modulAttachment: null,
    lkmMateri: 'Permainan Bola Voli',
    lkmAlokasiWaktu: '3 × 45 Menit',
    lkmRingkasan:
      '1. Permainan bola voli merupakan cabang olahraga beregu yang dimainkan oleh dua tim di atas lapangan persegi panjang yang dipisahkan net, bertujuan menjatuhkan bola di area lawan untuk mencetak poin.\n2. Passing Bawah: Digunakan untuk menerima servis, smash, atau bola pantul rendah. Kaki dibuka selebar bahu, lutut ditekuk, kedua lengan lurus rapat di depan badan, perkenaan di lengan bawah, ayunan dari bahu.\n3. Passing Atas: Digunakan untuk menerima bola lambung tinggi atau memberi umpan (setting). Tangan di atas depan dahi membentuk mangkuk, perkenaan pada bantalan jari-jari dengan dorongan serentak lengan dan tungkai.',
    lkmAktivitas:
      'Aktivitas 1: Praktik Mandiri\n- Lakukan passing bawah secara mandiri ke atas sebanyak 5 kali repetisi tanpa jatuh.\n- Lakukan passing atas secara mandiri ke atas sebanyak 5 kali repetisi dengan kontrol penuh.\nAktivitas 2: Kerja Berpasangan / Berkelompok\n- Murid A melambungkan bola, Murid B melakukan passing bawah/atas kembali secara akurat (bergantian).\n- Kombinasi Dinamis: Murid A passing bawah, diterima Murid B passing atas, lalu dioper kembali.',
    lkmAnalisis:
      '1. Analisis Gerak Passing Bawah: Mengapa saat melakukan passing bawah bola sering melenceng ke samping atau tidak melambung stabil? Analisis kesalahan pada posisi tangan atau tumpuan tubuh!\n2. Analisis Gerak Passing Atas: Bagaimana cara mengatur perkenaan bola pada jari-jari tangan agar bola melambung akurat dan tidak terdengar bunyi "plak"?\n3. Studi Kasus Taktis: Jika tim dalam posisi bertahan menerima smash keras dan cepat, teknik passing mana yang paling efektif digunakan? Berikan alasan taktisnya!',
    lkmPeerRows: DEFAULT_LKM_PEER_ROWS,
    lkmAttachment: null,
    kktpItems: DEFAULT_KKTP_ITEMS,
    kktpAttachment: null,
  };
}
