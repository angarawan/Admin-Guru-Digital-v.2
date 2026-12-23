import React, { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Indent,
  Outdent,
  Undo2,
  Redo2,
  Heading3,
  FilePlus2,
  Trash2,
} from 'lucide-react';
import { AppSettings } from '../../types';
import { SchoolKopHeader } from '../ui/SchoolKopHeader';
import { OfficialSignatureBlock } from '../ui/OfficialSignatureBlock';
import { formatPersonName, formatSchoolName, formatSubjectTitle } from '../../utils/formatPersonName';
import { useConfirm } from '../../context/ConfirmContext';

interface WordStyleEditorProps {
  title: string;
  settings: AppSettings;
  semester: string;
  reportDate: string;
  value: string;
  onChange: (html: string) => void;
  customHeaderLines?: string[];
  headerExtraControls?: React.ReactNode;
  className?: string;
  orientation?: 'portrait' | 'landscape';
}

const ALLOWED_TAGS = new Set([
  'b',
  'strong',
  'i',
  'em',
  'u',
  'br',
  'p',
  'div',
  'ol',
  'ul',
  'li',
  'h2',
  'h3',
  'span',
]);

const ALLOWED_TEXT_ALIGN = new Set(['left', 'center', 'right', 'justify']);
const ALLOWED_LIST_TYPES = new Set([
  'decimal',
  'lower-alpha',
  'upper-alpha',
  'lower-roman',
  'upper-roman',
  'disc',
  'circle',
  'square',
]);

function extractSafeStyle(el: Element): React.CSSProperties {
  const styleAttr = el.getAttribute('style') || '';
  const style: React.CSSProperties = {};
  if (!styleAttr) return style;

  styleAttr.split(';').forEach((decl) => {
    const [rawProp, rawVal] = decl.split(':');
    if (!rawProp || !rawVal) return;
    const prop = rawProp.trim().toLowerCase();
    const val = rawVal.trim().toLowerCase();

    if (prop === 'text-align' && ALLOWED_TEXT_ALIGN.has(val)) {
      style.textAlign = val as React.CSSProperties['textAlign'];
    } else if (prop === 'list-style-type' && ALLOWED_LIST_TYPES.has(val)) {
      style.listStyleType = val;
    } else if (prop === 'margin-left' || prop === 'padding-left') {
      if (/^\d{1,3}(\.\d+)?(px|rem|em|pt)$/.test(val)) {
        if (prop === 'margin-left') style.marginLeft = val;
        if (prop === 'padding-left') style.paddingLeft = val;
      }
    }
  });

  return style;
}

/**
 * Safely converts an HTML string into React elements using DOMParser + strict allowlist.
 * Never uses dangerouslySetInnerHTML.
 */
function renderSafeRichNodes(html: string): React.ReactNode {
  if (!html || !html.trim()) return null;
  if (typeof DOMParser === 'undefined') return html;

  const doc = new DOMParser().parseFromString(html, 'text/html');

  const convertNode = (node: ChildNode, keyPath: string): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const el = node as Element;
    const tag = el.tagName.toLowerCase();

    if (!ALLOWED_TAGS.has(tag)) {
      // Unwrap disallowed element safely by rendering its children only
      return Array.from(el.childNodes).map((child, idx) =>
        convertNode(child, `${keyPath}-${idx}`)
      );
    }

    if (tag === 'br') {
      return <br key={keyPath} />;
    }

    const safeStyle = extractSafeStyle(el);
    const props: Record<string, unknown> = { key: keyPath };
    if (Object.keys(safeStyle).length > 0) {
      props.style = safeStyle;
    }

    if (tag === 'ol') {
      const listType = el.getAttribute('type');
      const className =
        listType === 'a' || safeStyle.listStyleType === 'lower-alpha'
          ? 'list-[lower-alpha] list-outside pl-7 my-1 space-y-1'
          : listType === 'A' || safeStyle.listStyleType === 'upper-alpha'
          ? 'list-[upper-alpha] list-outside pl-7 my-1 space-y-1'
          : listType === 'i' || safeStyle.listStyleType === 'lower-roman'
          ? 'list-[lower-roman] list-outside pl-7 my-1 space-y-1'
          : 'list-decimal list-outside pl-7 my-1 space-y-1';
      props.className = className;
    } else if (tag === 'ul') {
      props.className = 'list-disc list-outside pl-7 my-1 space-y-1';
    } else if (tag === 'h3' || tag === 'h2') {
      props.className = 'font-bold text-slate-900 mt-5 mb-0.5 text-[12pt]';
    } else if (tag === 'p' || tag === 'div') {
      props.className = safeStyle.textAlign
        ? 'my-1 leading-relaxed'
        : 'my-1 leading-relaxed text-justify';
    } else if (tag === 'li') {
      props.className = safeStyle.textAlign
        ? 'leading-relaxed pl-0.5'
        : 'leading-relaxed pl-0.5 text-justify';
    }

    const children = Array.from(el.childNodes).map((child, idx) =>
      convertNode(child, `${keyPath}-${idx}`)
    );

    return React.createElement(tag, props, children);
  };

  return Array.from(doc.body.childNodes).map((child, idx) => convertNode(child, `n-${idx}`));
}

const OUTLINE_TEMPLATE = `<h3><b>A. Identifikasi Hasil Penilaian</b></h3>
<ol>
  <li>Jumlah peserta didik tuntas KKTP: ... orang (...%)</li>
  <li>Jumlah peserta didik belum tuntas KKTP: ... orang (...%)</li>
  <li>Kompetensi / materi yang perlu penguatan: ...</li>
</ol>
<h3><b>B. Program Remedial</b></h3>
<ol>
  <li>Sasaran peserta didik: ...</li>
  <li>Bentuk kegiatan remedial:
    <ol style="list-style-type: lower-alpha;">
      <li>Pemberian bimbingan perorangan / kelompok kecil</li>
      <li>Latihan ulang materi yang belum dikuasai</li>
      <li>Penilaian ulang (tes / praktik perbaikan)</li>
    </ol>
  </li>
  <li>Jadwal pelaksanaan: ...</li>
</ol>
<h3><b>C. Program Pengayaan</b></h3>
<ol>
  <li>Sasaran peserta didik: ...</li>
  <li>Bentuk kegiatan pengayaan: pendalaman materi, tutor sebaya, atau tantangan praktik lanjutan.</li>
</ol>
<h3><b>D. Kesimpulan &amp; Target Berikutnya</b></h3>
<p>Tulis catatan evaluasi dan rencana perbaikan pembelajaran pada pertemuan berikutnya di sini...</p>`;

export const WordStyleEditor: React.FC<WordStyleEditorProps> = ({
  title,
  settings,
  semester,
  reportDate,
  value,
  onChange,
  customHeaderLines,
  headerExtraControls,
  className = '',
  orientation = 'portrait',
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const { confirmAction } = useConfirm();

  // Keep contentEditable synced when value changes externally (e.g. template insert / clear)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(el.innerHTML);
  };

  const execCmd = (command: string, commandValue?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleInsertAlphaList = () => {
    editorRef.current?.focus();
    document.execCommand('insertOrderedList', false);
    const sel = window.getSelection();
    if (sel && sel.anchorNode) {
      const node =
        sel.anchorNode.nodeType === Node.ELEMENT_NODE
          ? (sel.anchorNode as Element)
          : sel.anchorNode.parentElement;
      const ol = node?.closest('ol');
      if (ol) {
        ol.setAttribute('style', 'list-style-type: lower-alpha;');
      }
    }
    emitChange();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        execCmd('outdent');
      } else {
        execCmd('indent');
        // Auto-switch nested <ol> to lower-alpha (a. b. c.) like Microsoft Word!
        const sel = window.getSelection();
        if (sel && sel.anchorNode) {
          const node =
            sel.anchorNode.nodeType === Node.ELEMENT_NODE
              ? (sel.anchorNode as Element)
              : sel.anchorNode.parentElement;
          const ol = node?.closest('ol');
          if (ol && ol.parentElement?.closest('ol')) {
            ol.setAttribute('style', 'list-style-type: lower-alpha;');
          }
        }
        emitChange();
      }
    }
  };

  const handleInsertOutline = async () => {
    if (value.trim()) {
      const ok = await confirmAction('Ganti isi saat ini dengan kerangka Rencana Tindak Lanjut?');
      if (!ok) return;
    }
    onChange(OUTLINE_TEMPLATE);
  };

  const handleClear = async () => {
    if (!value.trim()) return;
    const ok = await confirmAction('Kosongkan seluruh isi Rencana Tindak Lanjut?');
    if (!ok) return;
    onChange('');
  };

  const schoolDisplay = formatSchoolName(settings.schoolName) || '-';
  const subjectDisplay = formatSubjectTitle(settings.subject) || '-';
  const teacherDisplay = formatPersonName(settings.teacherName) || '-';

  return (
    <section
      className={`report-sub-section ${
        orientation === 'landscape' ? 'report-landscape-section' : 'report-portrait-section'
      } ${className}`}
    >
      {/* Editor Toolbar Header (hidden on print) */}
      <div className="print:hidden mb-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                orientation === 'landscape'
                  ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              {orientation === 'landscape' ? 'Lanskap' : 'Potrait'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleInsertOutline}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-blue-50 text-[11px] font-semibold cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 text-blue-600" />
              Sisipkan Kerangka
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kosongkan
            </button>
          </div>
        </div>

        {/* Word-style Formatting Toolbar */}
        <div className="flex flex-wrap items-center gap-1 px-3 py-2 bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={() => execCmd('undo')}
            title="Urungkan (Undo)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('redo')}
            title="Ulangi (Redo)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onClick={() => execCmd('formatBlock', 'h3')}
            title="Subjudul Bagian"
            className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Heading3 className="w-4 h-4" />
            <span className="hidden sm:inline">Judul</span>
          </button>
          <button
            type="button"
            onClick={() => execCmd('bold')}
            title="Tebal (Ctrl+B)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('italic')}
            title="Miring (Ctrl+I)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('underline')}
            title="Garis Bawah (Ctrl+U)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Underline className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onClick={() => execCmd('insertOrderedList')}
            title="Penomoran (1. 2. 3.)"
            className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <ListOrdered className="w-4 h-4" />
            <span>1.2.3</span>
          </button>
          <button
            type="button"
            onClick={handleInsertAlphaList}
            title="Sub-penomoran Huruf (a. b. c.)"
            className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold font-mono cursor-pointer"
          >
            a.b.c
          </button>
          <button
            type="button"
            onClick={() => execCmd('insertUnorderedList')}
            title="Poin (Bullet)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <List className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onClick={() => execCmd('outdent')}
            title="Geser Kiri (Shift+Tab)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Outdent className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('indent')}
            title="Geser Kanan (Tab)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Indent className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onClick={() => execCmd('justifyLeft')}
            title="Rata Kiri"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyCenter')}
            title="Rata Tengah"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyRight')}
            title="Rata Kanan"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyFull')}
            title="Rata Kiri-Kanan (Justify)"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <AlignJustify className="w-4 h-4" />
          </button>
        </div>
        <div className="px-3.5 py-1.5 bg-blue-50/70 dark:bg-blue-950/30 border-t border-slate-200 dark:border-slate-700 text-[11px] text-blue-800 dark:text-blue-200 font-sans">
          Tips: Tekan <strong>Enter</strong> untuk lanjut ke nomor berikutnya, tekan <strong>Tab</strong> untuk membuat sub-poin (<strong>a, b, c</strong>), dan <strong>Shift+Tab</strong> untuk kembali ke nomor utama. Perubahan tersimpan otomatis.
        </div>
        {headerExtraControls && (
          <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 font-sans">
            {headerExtraControls}
          </div>
        )}
      </div>

      {/* Printable Header */}
      <div className="mb-4">
        {customHeaderLines && customHeaderLines.length > 0 ? (
          <div className="space-y-3">
            <img
              src="/assets/kop_sekolah.png"
              alt={`Kop Sekolah ${schoolDisplay}`}
              className="w-full max-w-4xl print:max-w-full print:w-full mx-auto h-auto object-contain block"
            />
            <div className="text-center border-b-2 border-slate-900 pb-2.5 space-y-0.5">
              {customHeaderLines.map((line, i) => (
                <div
                  key={i}
                  className="text-[12pt] font-bold uppercase text-slate-900 leading-snug text-center"
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <SchoolKopHeader
            forceLight
            title={title.toUpperCase()}
            subtitle={
              <table className="report-identity text-[12pt] text-slate-900 font-normal mx-auto mt-1 text-left">
                <tbody>
                  <tr>
                    <td className="pr-2 whitespace-nowrap font-normal">Nama Sekolah</td>
                    <td className="pr-2 font-normal">:</td>
                    <td className="font-normal">{schoolDisplay}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 whitespace-nowrap font-normal">Mata Pelajaran</td>
                    <td className="pr-2 font-normal">:</td>
                    <td className="font-normal">{subjectDisplay}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 whitespace-nowrap font-normal">Semester</td>
                    <td className="pr-2 font-normal">:</td>
                    <td className="font-normal">{semester}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 whitespace-nowrap font-normal">Tahun Ajaran</td>
                    <td className="pr-2 font-normal">:</td>
                    <td className="font-normal">{settings.academicYear || '-'}</td>
                  </tr>
                  <tr>
                    <td className="pr-2 whitespace-nowrap font-normal">Guru</td>
                    <td className="pr-2 font-normal">:</td>
                    <td className="font-normal">{teacherDisplay}</td>
                  </tr>
                </tbody>
              </table>
            }
          />
        )}
      </div>

      {/* Screen Interactive Word-like Editable Area (hidden in print) */}
      <div className="print:hidden border border-slate-300 rounded-xl bg-white shadow-inner">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onKeyDown={handleKeyDown}
          onBlur={emitChange}
          className="min-h-[360px] p-6 text-[12pt] leading-relaxed text-slate-900 text-justify focus:outline-hidden [&_ol]:list-decimal [&_ol]:list-outside [&_ol]:pl-7 [&_ol]:my-1 [&_ol_ol]:list-[lower-alpha] [&_ul]:list-disc [&_ul]:list-outside [&_ul]:pl-7 [&_ul]:my-1 [&_h3]:text-[12pt] [&_h3]:font-bold [&_h3]:mt-5 [&_h3]:mb-0.5 [&_li]:my-0.5 [&_li]:text-justify [&_p]:text-justify"
        />
        {!value.trim() && (
          <div className="px-6 pb-4 -mt-8 text-[12pt] text-slate-400 pointer-events-none">
            Tulis rencana tindak lanjut Anda di area ini (atau klik tombol &ldquo;Sisipkan Kerangka&rdquo; di atas).
          </div>
        )}
      </div>

      {/* Print-Safe Rendered Document View (uses strict React AST, zero raw HTML injection) */}
      <div className="hidden print:block min-h-[260px] border border-slate-300 rounded p-5 text-[12pt] leading-relaxed text-slate-900">
        {value.trim() ? (
          renderSafeRichNodes(value)
        ) : (
          <div className="text-slate-400 italic text-[12pt]">
            Belum ada isi yang dituliskan.
          </div>
        )}
      </div>

      <OfficialSignatureBlock settings={settings} dateStr={reportDate} forceLight className="pt-8 print:pt-6" />
    </section>
  );
};
