let originalTitle: string | null = null;

export function sanitizePdfTitle(raw: string): string {
  return raw
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanTabLabel(label: string): string {
  return label
    .replace(/^\d+\.\s*/, '')
    .replace(/^[A-Z]\.\s*/, '')
    .replace(/\s*\((?:Lanskap|Potrait|Portrait|PDF\s*\/\s*Excel)\)\s*$/i, '')
    .trim();
}

/**
 * Sets document.title temporarily so the browser's "Save as PDF" dialog
 * suggests a clean filename matching the active report & section.
 */
export function printWithTitle(title: string): void {
  if (originalTitle === null) {
    originalTitle = document.title;
  }
  const safe = sanitizePdfTitle(title);
  if (safe) {
    document.title = safe;
  }
  const restore = () => {
    if (originalTitle !== null) {
      document.title = originalTitle;
    }
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
}
