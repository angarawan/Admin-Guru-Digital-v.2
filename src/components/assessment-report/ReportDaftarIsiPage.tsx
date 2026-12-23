import React, { useState } from 'react';
import { RotateCcw, Plus, Trash2 } from 'lucide-react';

export interface DaftarIsiItem {
  id: string;
  label: string;
  page: string;
}

interface ReportDaftarIsiPageProps {
  storageKey: string;
  defaultItems: DaftarIsiItem[];
  numbered?: boolean;
  className?: string;
  autoPages?: Record<string, string>;
}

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

export const ReportDaftarIsiPage: React.FC<ReportDaftarIsiPageProps> = ({
  storageKey,
  defaultItems,
  numbered = false,
  className = '',
  autoPages,
}) => {
  const [items, setItems] = useState<DaftarIsiItem[]>(() =>
    loadItems(storageKey, defaultItems)
  );

  const updateItems = (next: DaftarIsiItem[]) => {
    setItems(next);
    saveItems(storageKey, next);
  };

  const applyAutoPages = () => {
    if (!autoPages) return;
    updateItems(
      items.map((it) => (autoPages[it.id] ? { ...it, page: autoPages[it.id] } : it))
    );
  };

  const handleReset = () => {
    if (autoPages) {
      updateItems(
        defaultItems.map((it) => (autoPages[it.id] ? { ...it, page: autoPages[it.id] } : it))
      );
      return;
    }
    updateItems(defaultItems);
  };

  const handleAdd = () => {
    updateItems([
      ...items,
      { id: `toc-${Date.now()}`, label: 'Bagian Baru', page: '' },
    ]);
  };

  return (
    <section
      className={`report-sub-section report-portrait-section report-toc-section py-8 px-6 sm:px-10 mb-10 print:mb-0 ${className}`}
    >
      {/* Controls (hidden on print) */}
      <div className="print:hidden mb-6 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 font-sans">
        <span className="text-xs text-slate-700 font-medium">
          Nomor halaman tercetak otomatis; klik <strong>Urutkan Otomatis</strong> untuk menyamakan Daftar Isi.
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

      <div className="max-w-2xl mx-auto text-[12pt] text-slate-900">
        <h2 className="text-[12pt] font-bold uppercase text-center tracking-wide mb-10">
          DAFTAR ISI
        </h2>

        <div className="text-right mb-4 pr-1">Halaman</div>

        {/* Print layout: matches official dotted-leader Table of Contents */}
        <div className="hidden print:block space-y-3">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-end gap-2 leading-[1.6]">
              {numbered && (
                <span className="shrink-0 w-6 self-start">{idx + 1}.</span>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-end gap-1.5">
                  <span className="text-left">{item.label}</span>
                  <span className="flex-1 min-w-[24px] border-b border-dotted border-slate-900 mb-[5px]" />
                </div>
              </div>
              <span className="shrink-0 w-10 text-right tabular-nums">{item.page}</span>
            </div>
          ))}
        </div>

        {/* Screen editable layout */}
        <div className="print:hidden space-y-2.5">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center gap-2">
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
                className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-lg text-[11pt] bg-white text-slate-900"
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
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                title="Hapus baris"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
