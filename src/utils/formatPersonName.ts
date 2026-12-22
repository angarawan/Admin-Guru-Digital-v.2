const PREFIX_DEGREE_MAP: Record<string, string> = {
  dr: 'Dr.',
  dra: 'Dra.',
  drs: 'Drs.',
  prof: 'Prof.',
  ir: 'Ir.',
  h: 'H.',
  hj: 'Hj.',
  kh: 'K.H.',
  ns: 'Ns.',
  apt: 'Apt.',
  drg: 'drg.',
};

const SUFFIX_DEGREE_MAP: Record<string, string> = {
  // Sarjana (S1)
  spd: 'S.Pd.',
  spdi: 'S.Pd.I.',
  spdsd: 'S.Pd.SD.',
  spdjas: 'S.Pd.Jas.',
  spdk: 'S.Pd.K.',
  sor: 'S.Or.',
  ssi: 'S.Si.',
  ssos: 'S.Sos.',
  sag: 'S.Ag.',
  se: 'S.E.',
  sh: 'S.H.',
  shi: 'S.H.I.',
  skom: 'S.Kom.',
  st: 'S.T.',
  sikom: 'S.I.Kom.',
  sip: 'S.IP.',
  spsi: 'S.Psi.',
  ssn: 'S.Sn.',
  skep: 'S.Kep.',
  sgz: 'S.Gz.',
  skm: 'S.KM.',
  sm: 'S.M.',
  sak: 'S.Ak.',
  sp: 'S.P.',
  spt: 'S.Pt.',
  spi: 'S.Pi.',
  shut: 'S.Hut.',
  shum: 'S.Hum.',
  sfil: 'S.Fil.',
  sth: 'S.Th.',
  spar: 'S.Par.',
  stror: 'S.Tr.Or.',
  strkes: 'S.Tr.Kes.',
  strkom: 'S.Tr.Kom.',
  // Magister (S2)
  mpd: 'M.Pd.',
  mpdi: 'M.Pd.I.',
  mpdk: 'M.Pd.K.',
  mor: 'M.Or.',
  msi: 'M.Si.',
  mm: 'M.M.',
  mh: 'M.H.',
  mhi: 'M.H.I.',
  mkom: 'M.Kom.',
  mt: 'M.T.',
  ma: 'M.A.',
  mag: 'M.Ag.',
  mkes: 'M.Kes.',
  mhum: 'M.Hum.',
  msc: 'M.Sc.',
  meng: 'M.Eng.',
  mpsi: 'M.Psi.',
  msn: 'M.Sn.',
  me: 'M.E.',
  mak: 'M.Ak.',
  mstat: 'M.Stat.',
  mba: 'M.B.A.',
  mkn: 'M.Kn.',
  // Profesi / Diploma / Doktor / Lainnya
  gr: 'Gr.',
  phd: 'Ph.D.',
  edd: 'Ed.D.',
  dmin: 'D.Min.',
  amd: 'A.Md.',
  amdkep: 'A.Md.Kep.',
  amdkes: 'A.Md.Kes.',
  amdkeb: 'A.Md.Keb.',
  amdkom: 'A.Md.Kom.',
  ama: 'A.Ma.',
  amapd: 'A.Ma.Pd.',
  bed: 'B.Ed.',
  ba: 'B.A.',
  bsc: 'B.Sc.',
};

const KNOWN_DEGREE_SEGMENTS: Record<string, string> = {
  s: 'S',
  m: 'M',
  a: 'A',
  b: 'B',
  d: 'D',
  e: 'E',
  h: 'H',
  i: 'I',
  k: 'K',
  p: 'P',
  t: 'T',
  pd: 'Pd',
  or: 'Or',
  si: 'Si',
  sos: 'Sos',
  kom: 'Kom',
  ag: 'Ag',
  kes: 'Kes',
  kep: 'Kep',
  keb: 'Keb',
  hum: 'Hum',
  psi: 'Psi',
  par: 'Par',
  sn: 'Sn',
  ak: 'Ak',
  gz: 'Gz',
  ip: 'IP',
  km: 'KM',
  sd: 'SD',
  mi: 'MI',
  tk: 'TK',
  tr: 'Tr',
  md: 'Md',
  ma: 'Ma',
  sc: 'Sc',
  eng: 'Eng',
  ed: 'Ed',
  ph: 'Ph',
  gr: 'Gr',
  jas: 'Jas',
  dr: 'Dr',
  dra: 'Dra',
  drs: 'Drs',
  prof: 'Prof',
  ir: 'Ir',
  hj: 'Hj',
  ns: 'Ns',
  apt: 'Apt',
};

const PRESERVE_ACRONYMS = new Set([
  'SMA',
  'SMAN',
  'SMK',
  'SMKN',
  'SMP',
  'SMPN',
  'SD',
  'SDN',
  'SLB',
  'MA',
  'MAN',
  'MTS',
  'MI',
  'TK',
  'PAUD',
  'PJOK',
  'IPA',
  'IPS',
  'PKN',
  'PPKN',
  'TIK',
  'PAI',
  'BK',
  'SBK',
  'KKTP',
  'STS',
  'SAS',
  'II',
  'III',
  'IV',
  'VI',
  'VII',
  'VIII',
  'IX',
  'XI',
  'XII',
]);

const LOWERCASE_CONNECTORS = new Set(['dan', 'atau', 'di', 'ke', 'dari', 'yang', 'serta']);

function toTitleCaseWord(word: string): string {
  if (!word) return '';
  return word
    .split('-')
    .map((part) => {
      if (!part) return '';
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    })
    .join('-');
}

function formatDottedDegree(rawToken: string): string {
  const cleaned = rawToken.trim();
  const segments = cleaned.split('.').filter(Boolean);
  if (segments.length === 0) return cleaned;
  const formatted = segments.map((seg) => {
    const lower = seg.toLowerCase();
    if (KNOWN_DEGREE_SEGMENTS[lower]) return KNOWN_DEGREE_SEGMENTS[lower];
    return seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase();
  });
  return `${formatted.join('.')}.`;
}

function formatToken(token: string, afterComma: boolean, isStartOfName: boolean): string {
  if (!token) return '';
  const stripped = token.replace(/\./g, '').toLowerCase();
  const hasDot = token.includes('.');

  if (afterComma) {
    if (SUFFIX_DEGREE_MAP[stripped]) {
      return SUFFIX_DEGREE_MAP[stripped];
    }
    if (PREFIX_DEGREE_MAP[stripped]) {
      return PREFIX_DEGREE_MAP[stripped];
    }
    if (hasDot) {
      return formatDottedDegree(token);
    }
    return toTitleCaseWord(token);
  }

  // Before comma: handle prefixes (Dr., H., Hj., Drs., Prof., etc.) or dotted initials/degrees
  if (hasDot) {
    if (PREFIX_DEGREE_MAP[stripped]) {
      return PREFIX_DEGREE_MAP[stripped];
    }
    if (SUFFIX_DEGREE_MAP[stripped]) {
      return SUFFIX_DEGREE_MAP[stripped];
    }
    return formatDottedDegree(token);
  }

  // Common dotless prefix titles at the very beginning or directly preceding name (e.g. "DR H Ahmad", "H Ahmad")
  if (isStartOfName && ['dr', 'dra', 'drs', 'prof', 'ir', 'hj'].includes(stripped)) {
    return PREFIX_DEGREE_MAP[stripped];
  }

  return toTitleCaseWord(token);
}

/**
 * Formats person names into proper Title Case (only first letter of each name word capitalized)
 * while normalizing Indonesian academic titles & honorifics (e.g. Dr., H., Hj., S.Pd., M.Pd., S.Or., Gr.).
 */
export function formatPersonName(rawName: string | undefined | null, fallback = '-'): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) return fallback;

  // Split by comma to distinguish main name part and trailing academic degrees
  const commaParts = trimmed
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (commaParts.length === 0) return fallback;

  const formattedSegments = commaParts.map((segment, segIdx) => {
    const afterComma = segIdx > 0;
    const words = segment.split(/\s+/).filter(Boolean);
    return words
      .map((w, wordIdx) => formatToken(w, afterComma, segIdx === 0 && wordIdx <= 1))
      .join(' ');
  });

  return formattedSegments.join(', ');
}

function formatTextWithAcronyms(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) => {
      const m = word.match(/^([("']*)([A-Za-z0-9-]+)([)"',.:;]*)$/);
      if (!m) return toTitleCaseWord(word);
      const [, prefix, core, suffix] = m;
      const upper = core.toUpperCase();
      const lower = core.toLowerCase();
      if (PRESERVE_ACRONYMS.has(upper)) {
        const canonical = upper === 'MTS' ? 'MTs' : upper === 'PPKN' ? 'PPKn' : upper;
        return `${prefix}${canonical}${suffix}`;
      }
      if (idx > 0 && LOWERCASE_CONNECTORS.has(lower)) {
        return `${prefix}${lower}${suffix}`;
      }
      return `${prefix}${toTitleCaseWord(core)}${suffix}`;
    })
    .join(' ');
}

/**
 * Formats school names cleanly (e.g., "SMA NEGERI 1 TEJAKULA" -> "SMA Negeri 1 Tejakula").
 */
export function formatSchoolName(rawSchool: string | undefined | null, fallback = 'SMA Negeri 1 Tejakula'): string {
  const trimmed = (rawSchool || '').trim();
  if (!trimmed) return fallback;
  return formatTextWithAcronyms(trimmed);
}

/**
 * Formats subject names cleanly (e.g., "PJOK" -> "Pendidikan Jasmani, Olahraga dan Kesehatan",
 * preserving acronyms like PJOK while keeping words in Title Case).
 */
export function formatSubjectTitle(
  rawSubject: string | undefined | null,
  fallback = 'Pendidikan Jasmani, Olahraga dan Kesehatan'
): string {
  const trimmed = (rawSubject || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.toUpperCase() === 'PJOK') {
    return 'Pendidikan Jasmani, Olahraga dan Kesehatan';
  }
  return formatTextWithAcronyms(trimmed);
}

/**
 * Formats NIP / NIPPPK line consistently without duplicating prefix.
 */
export function formatNipLine(
  rawNip: string | undefined | null,
  defaultLabel: 'NIP' | 'NIPPPK' = 'NIP',
  fallbackValue = '.....................'
): string {
  const trimmed = (rawNip || '').trim();
  if (!trimmed) return `${defaultLabel}. ${fallbackValue}`;
  if (/^(NIPPPK|NIP)\b/i.test(trimmed)) {
    return trimmed
      .replace(/^nipppk\.?\s*/i, 'NIPPPK. ')
      .replace(/^nip\.?\s*/i, 'NIP. ');
  }
  return `${defaultLabel}. ${trimmed}`;
}
