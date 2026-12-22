const INDO_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * Normalizes any stored date string (YYYY-MM-DD, ISO timestamp from Google Sheets such as
 * "2026-11-08T16:00:00.000Z" in Asia/Makassar WITA, or DD/MM/YYYY) into canonical YYYY-MM-DD.
 */
export function normalizeIsoDate(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // ISO timestamp with timezone (e.g. Google Sheets serializing Asia/Makassar midnight as UTC T16:00:00.000Z)
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    if (!hasTz) {
      return trimmed.slice(0, 10);
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      try {
        return new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Makassar',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(parsed);
      } catch {
        const wita = new Date(parsed.getTime() + 8 * 60 * 60 * 1000);
        const y = wita.getUTCFullYear();
        const m = String(wita.getUTCMonth() + 1).padStart(2, '0');
        const d = String(wita.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }
    return trimmed.slice(0, 10);
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }

  return trimmed;
}

/**
 * Formats any date string into compact dd/mm/yyyy.
 */
export function formatDateDmy(raw?: string | null): string {
  const iso = normalizeIsoDate(raw);
  if (!iso) return '-';
  const parts = iso.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return iso;
}

/**
 * Formats any date string into Indonesian long format (e.g. "19 Desember 2026").
 */
export function formatIndoDate(raw?: string | null): string {
  if (!raw) {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  const iso = normalizeIsoDate(raw);
  const parts = iso.split('-');
  if (parts.length === 3) {
    const y = parts[0];
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!Number.isNaN(d) && !Number.isNaN(m) && INDO_MONTHS[m - 1]) {
      return `${d} ${INDO_MONTHS[m - 1]} ${y}`;
    }
  }
  return iso || '-';
}
