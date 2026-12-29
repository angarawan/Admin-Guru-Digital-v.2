import React, { useEffect, useState } from 'react';
import { RotateCcw, Plus, Trash2 } from 'lucide-react';

export type TocLeaderStyle = 'dotted' | 'dashed' | 'solid' | 'none' | 'custom';

export interface DaftarIsiItem {
  id: string;
  label: string;
  page: string;
  indent?: boolean;
  bold?: boolean;
  leader?: string;
}

interface DaftarIsiMeta {
  title: string;
  pageHeader: string;
  leaderStyle: TocLeaderStyle;
  customLeader: string;
}

interface ReportDaftarIsiPageProps {
  storageKey: string;
  defaultItems: DaftarIsiItem[];
  numbered?: boolean;
  className?: string;
  autoPages?: Record<string, string>;
  watermark?: React.ReactNode;
}

const DEFAULT_META: DaftarIsiMeta = {
  title: 'DAFTAR ISI',
  pageHeader: 'Halaman',
  leaderStyle: 'dotted',
  customLeader: '.',
};

function loadItems(storageKey: string, defaultItems: DaftarIsiItem[]): DaftarIsiItem[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaultItems;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore parse error
  }
  return defaultItems;
}

function saveItems(storageKey: string, items: DaftarIsiItem[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    // ignore storage error
  }
}

function loadMeta(storageKey: string): DaftarIsiMeta {
  try {
    const raw = localStorage.getItem(`${storageKey}_meta`);
    if (!raw) return DEFAULT_META;
    const parsed = JSON.parse(raw) as Partial<DaftarIsiMeta>;
    return {
      title: typeof parsed.title === 'string' ? parsed.title : DEFAULT_META.title,
      pageHeader:
        typeof parsed.pageHeader === 'string' ? parsed.pageHeader : DEFAULT_META.pageHeader,
      leaderStyle:
        parsed.leaderStyle === 'dotted' ||
        parsed.leaderStyle === 'dashed' ||
        parsed.leaderStyle === 'solid' ||
        parsed.leaderStyle === 'none' ||
        parsed.leaderStyle === 'custom'
          ? parsed.leaderStyle
          : DEFAULT_META.leaderStyle,
      customLeader:
        typeof parsed.customLeader === 'string' ? parsed.customLeader : DEFAULT_META.customLeader,
    };
  } catch {
    return DEFAULT_META;
  }
}

function saveMeta(storageKey: string, meta: DaftarIsiMeta) {
  try {
    localStorage.setItem(`${storageKey}_meta`, JSON.stringify(meta));
  } catch {
    // ignore storage error
  }
}

function renderLeaderElement(item: DaftarIsiItem, meta: DaftarIsiMeta) {
  const rowLeader = item.leader;
  if (rowLeader !== undefined && rowLeader !== '') {
    if (rowLeader.trim() === '') {
      return <span className="flex-1 min-w-[16px]" />;
    }
    return (
      <span
        aria-hidden="true"
        className="flex-1 min-w-[20px] overflow-hidden whitespace-nowrap text-left font-normal select-none leading-[1.2]"
      >
        {rowLeader.repeat(180)}
      </span>
    );
  }

  if (meta.leaderStyle === 'none') {
    return <span className="flex-1 min-w-[16px]" />;
  }
  if (meta.leaderStyle === 'dashed') {
    return <span className="flex-1 min-w-[24px] border-b border-dashed border-slate-900 mb-[5px]" />;
  }
  if (meta.leaderStyle === 'solid') {
    return <span className="flex-1 min-w-[24px] border-b border-solid border-slate-900 mb-[5px]" />;
  }
  if (meta.leaderStyle === 'custom') {
    const pattern = meta.customLeader || '.';
    if (pattern.trim() === '') {
      return <span className="flex-1 min-w-[16px]" />;
    }
    return (
      <span
        aria-hidden="true"
        className="flex-1 min-w-[20px] overflow-hidden whitespace-nowrap text-left font-normal select-none leading-[1.2]"
      >
        {pattern.repeat(180)}
      </span>
    );
  }
  return <span className="flex-1 min-w-[24px] border-b border-dotted border-slate-900 mb-[5px]" />;
}

export const ReportDaftarIsiPage: React.FC<ReportDaftarIsiPageProps> = ({
  storageKey,
  defaultItems,
  numbered = false,
  className = '',
  autoPages,
  watermark,
}) => {
  const [items, setItems] = useState<DaftarIsiItem[]>(() =>
    loadItems(storageKey, defaultItems)
  );
  const [meta, setMeta] = useState<DaftarIsiMeta>(() => loadMeta(storageKey));

  const updateItems = (next: DaftarIsiItem[]) => {
    setItems(next);
    saveItems(storageKey, next);
  };

  const updateMeta = (partial: Partial<DaftarIsiMeta>) => {
    setMeta((prev) => {
      const next = { ...prev, ...partial };
      saveMeta(storageKey, next);
      return next;
    });
  };

  // Keep local state in sync when storageKey changes (e.g. switching SAS <-> STS mode)
  useEffect(() => {
    setItems(loadItems(storageKey, defaultItems));
    setMeta(loadMeta(storageKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Auto-sync ONLY page numbers when autoPages changes (never overwrites custom labels or leaders)
  useEffect(() => {
    if (!autoPages) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((it) => {
        const expected = autoPages[it.id];
        if (expected !== undefined && it.page !== expected) {
          changed = true;
          return { ...it, page: expected };
        }
        return it;
      });
      if (!changed) return prev;
      saveItems(storageKey, next);
      return next;
    });
  }, [autoPages, storageKey]);

  const applyAutoPages = () => {
    if (!autoPages) return;
    updateItems(
      items.map((it) => (autoPages[it.id] !== undefined ? { ...it, page: autoPages[it.id] } : it))
    );
  };

  const handleReset = () => {
    const resetItems = autoPages
      ? defaultItems.map((it) => (autoPages[it.id] !== undefined ? { ...it, page: autoPages[it.id] } : it))
      : defaultItems;
    updateItems(resetItems);
    setMeta(DEFAULT_META);
    saveMeta(storageKey, DEFAULT_META);
  };

  const handleAdd = () => {
    updateItems([
      ...items,
      { id: `toc-${Date.now()}`, label: 'Bagian Baru', page: '' },
    ]);
  };

  return (
    <section
      className={`report-sub-section report-portrait-section report-toc-section relative py-8 px-6 sm:px-10 mb-10 print:mb-0 ${className}`}
    >
      {watermark}
      <div className="relative z-10">
        {/* Controls (hidden on print) */}
        <div className="print:hidden mb-6 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 font-sans">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-700 font-medium">
              Ubah <strong>kata-kata</strong>, <strong>tanda titik-titik</strong>, atau <strong>nomor halaman</strong> sesuai kebutuhan. Penomoran isi dimulai halaman <strong>1</strong> setelah Daftar Isi.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {autoPages && (
                <button
                  type="button"
                  onClick={applyAutoPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Urutkan Otomatis
                </button>
              )}
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Standar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 text-xs">
            <div className="flex items-center gap-1.5">
              <label className="text-slate-600 font-semibold whitespace-nowrap">Tanda Penghubung:</label>
              <select
                value={meta.leaderStyle}
                onChange={(e) => updateMeta({ leaderStyle: e.target.value as TocLeaderStyle })}
                className="px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-900 font-medium"
              >
                <option value="dotted">Titik-titik (........)</option>
                <option value="dashed">Garis putus (--------)</option>
                <option value="solid">Garis lurus (________)</option>
                <option value="none">Tanpa tanda (kosong)</option>
                <option value="custom">Tanda kustom (ketik sendiri)</option>
              </select>
            </div>
            {meta.leaderStyle === 'custom' && (
              <div className="flex items-center gap-1.5">
                <label className="text-slate-600 font-semibold whitespace-nowrap">Pola tanda:</label>
                <input
                  type="text"
                  value={meta.customLeader}
                  onChange={(e) => updateMeta({ customLeader: e.target.value })}
                  placeholder="mis. . atau .. atau -"
                  className="w-28 px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-900"
                />
              </div>
            )}
            <span className="text-[11px] text-slate-500">
              Kolom <em>Tanda</em> pada tiap baris juga bisa diketik manual (kosongkan untuk mengikuti pilihan di atas).
            </span>
          </div>
        </div>

        <div className="max-w-2xl mx-auto text-[12pt] text-slate-900">
          {/* Editable title */}
          <h2 className="hidden print:block text-[12pt] font-bold uppercase text-center tracking-wide mb-10">
            {meta.title}
          </h2>
          <div className="print:hidden mb-6 text-center">
            <input
              type="text"
              value={meta.title}
              onChange={(e) => updateMeta({ title: e.target.value })}
              aria-label="Judul Daftar Isi"
              className="w-full max-w-sm text-center text-[12pt] font-bold uppercase tracking-wide px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-900"
            />
          </div>

          {/* Editable page column header */}
          <div className="hidden print:block text-right mb-4 pr-1">{meta.pageHeader}</div>
          <div className="print:hidden flex justify-end mb-2">
            <input
              type="text"
              value={meta.pageHeader}
              onChange={(e) => updateMeta({ pageHeader: e.target.value })}
              aria-label="Label Kolom Halaman"
              className="w-28 text-right text-[11pt] px-2 py-1 border border-slate-300 rounded-lg bg-white text-slate-900"
            />
          </div>

          {/* Print layout */}
          <div className="hidden print:block space-y-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`flex items-end gap-2 leading-[1.6] ${item.indent ? 'pl-6' : ''} ${
                  item.bold ? 'font-bold' : ''
                }`}
              >
                {numbered && (
                  <span className="shrink-0 w-6 self-start">{idx + 1}.</span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-end gap-1.5">
                    <span className="text-left">{item.label}</span>
                    {renderLeaderElement(item, meta)}
                  </div>
                </div>
                <span className="shrink-0 w-10 text-right tabular-nums">{item.page}</span>
              </div>
            ))}
          </div>

          {/* Screen editable layout */}
          <div className="print:hidden space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-sans font-semibold text-slate-500 px-1">
              {numbered && <span className="shrink-0 w-6 text-right">No</span>}
              <span className="flex-1 min-w-0">Kata-kata / Judul Bagian</span>
              <span className="w-20 text-center">Tanda (....)</span>
              <span className="w-16 text-right">Hal</span>
              <span className="w-7" />
            </div>
            {items.map((item, idx) => (
              <div key={item.id} className={`flex items-center gap-2 ${item.indent ? 'pl-5' : ''}`}>
                {numbered && (
                  <span className="shrink-0 w-6 text-right font-semibold text-slate-600">
                    {idx + 1}.
                  </span>
                )}
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) =>
                    updateItems(
                      items.map((it) =>
                        it.id === item.id ? { ...it, label: e.target.value } : it
                      )
                    )
                  }
                  placeholder="Tulis judul bagian..."
                  className={`flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-lg text-[11pt] bg-white text-slate-900 ${
                    item.bold ? 'font-bold' : ''
                  }`}
                />
                <input
                  type="text"
                  value={item.leader ?? ''}
                  onChange={(e) =>
                    updateItems(
                      items.map((it) =>
                        it.id === item.id ? { ...it, leader: e.target.value } : it
                      )
                    )
                  }
                  placeholder="auto"
                  title="Kosongkan untuk mengikuti tanda penghubung di atas, atau ketik manual mis. .... atau ---"
                  className="w-20 text-center px-1.5 py-1.5 border border-slate-300 rounded-lg text-[11pt] bg-white text-slate-900"
                />
                <input
                  type="text"
                  value={item.page}
                  onChange={(e) =>
                    updateItems(
                      items.map((it) =>
                        it.id === item.id ? { ...it, page: e.target.value } : it
                      )
                    )
                  }
                  placeholder="Hal"
                  className="w-16 text-right px-2 py-1.5 border border-slate-300 rounded-lg text-[11pt] bg-white text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => updateItems(items.filter((it) => it.id !== item.id))}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
                  title="Hapus baris"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
