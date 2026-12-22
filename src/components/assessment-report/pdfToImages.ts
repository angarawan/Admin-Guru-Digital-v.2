import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Renders every page of an uploaded PDF File into JPEG data URLs using pdfjs-dist.
 * Ensures uploaded PDFs display cleanly on screen AND print reliably via window.print().
 */
export async function renderPdfFileToImages(
  file: File,
  options?: { maxPages?: number; scale?: number; quality?: number }
): Promise<{ pages: RenderedPdfPage[]; totalPages: number; truncated: boolean }> {
  const maxPages = options?.maxPages ?? 20;
  const scale = options?.scale ?? 1.45;
  const quality = options?.quality ?? 0.82;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const renderCount = Math.min(totalPages, maxPages);
  const pages: RenderedPdfPage[] = [];

  for (let pageNum = 1; pageNum <= renderCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) continue;

    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));

    await page.render({
      canvas,
      canvasContext: context,
      viewport,
    }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    pages.push({
      pageNumber: pageNum,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
    });
  }

  return {
    pages,
    totalPages,
    truncated: totalPages > maxPages,
  };
}
