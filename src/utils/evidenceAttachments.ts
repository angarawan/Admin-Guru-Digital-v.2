import type { RenderedPdfPage } from '../components/assessment-report/pdfToImages';

export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.8
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: String(reader.result),
            width: img.width || 800,
            height: img.height || 600,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', quality),
          width,
          height,
        });
      };
      img.onerror = () => reject(new Error('Gagal memproses gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

export function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
}

export function isSpreadsheetFile(file: File): boolean {
  return /\.(xlsx|xls|csv)$/i.test(file.name);
}

export async function filesToVisualPages(
  files: File[],
  options?: {
    maxPagesPerPdf?: number;
    maxImageWidth?: number;
    scale?: number;
    quality?: number;
    startPageNumber?: number;
  }
): Promise<{
  pages: RenderedPdfPage[];
  totalPages: number;
  fileNames: string[];
  truncated: boolean;
}> {
  const maxPagesPerPdf = options?.maxPagesPerPdf ?? 12;
  const maxImageWidth = options?.maxImageWidth ?? 1200;
  const scale = options?.scale ?? 1.35;
  const quality = options?.quality ?? 0.78;
  let nextPageNum = options?.startPageNumber ?? 1;

  const pages: RenderedPdfPage[] = [];
  const fileNames: string[] = [];
  let totalPages = 0;
  let truncated = false;

  for (const file of files) {
    if (isPdfFile(file)) {
      const { renderPdfFileToImages } = await import(
        '../components/assessment-report/pdfToImages'
      );
      const res = await renderPdfFileToImages(file, {
        maxPages: maxPagesPerPdf,
        scale,
        quality,
      });
      if (res.pages.length > 0) {
        fileNames.push(file.name);
        totalPages += res.totalPages;
        if (res.truncated) truncated = true;
        for (const pg of res.pages) {
          pages.push({
            pageNumber: nextPageNum++,
            dataUrl: pg.dataUrl,
            width: pg.width,
            height: pg.height,
          });
        }
      }
    } else if (isImageFile(file)) {
      const compressed = await compressImageFile(file, maxImageWidth, quality);
      fileNames.push(file.name);
      totalPages += 1;
      pages.push({
        pageNumber: nextPageNum++,
        dataUrl: compressed.dataUrl,
        width: compressed.width,
        height: compressed.height,
      });
    }
  }

  return { pages, totalPages, fileNames, truncated };
}

/**
 * Backward-compatible parser for MentoringJournal.documentationPhoto
 * (stores single string directly or JSON array string for multiple photos).
 */
export function parsePhotoList(value?: string): string[] {
  if (!value || !value.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
      }
    } catch {
      return [trimmed];
    }
  }
  return [trimmed];
}

export function serializePhotoList(list: string[]): string {
  const clean = list.filter(Boolean);
  if (clean.length === 0) return '';
  if (clean.length === 1) return clean[0];
  return JSON.stringify(clean);
}
