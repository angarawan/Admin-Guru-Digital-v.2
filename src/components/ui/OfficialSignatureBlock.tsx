import React from 'react';
import { AppSettings } from '../../types';
import {
  formatNipLine,
  formatPersonName,
  formatSchoolName,
  formatSubjectTitle,
} from '../../utils/formatPersonName';
import { formatIndoDate } from '../../utils/dateFormat';

interface OfficialSignatureBlockProps {
  settings: AppSettings;
  dateStr?: string;
  forceLight?: boolean;
  className?: string;
  rightRoleLabel?: string;
  showSubjectLine?: boolean;
}

export const OfficialSignatureBlock: React.FC<OfficialSignatureBlockProps> = ({
  settings,
  dateStr,
  forceLight = false,
  className = '',
  rightRoleLabel = 'Guru Mata Pelajaran',
  showSubjectLine = true,
}) => {
  const schoolDisplay = formatSchoolName(settings.schoolName, 'SMA Negeri 1 Tejakula');
  const principalDisplay = formatPersonName(settings.principalName, '.............................');
  const principalNipDisplay = formatNipLine(settings.principalNip, 'NIP', '.....................');

  const teacherDisplay = formatPersonName(
    settings.teacherName,
    'I Ketut Agus Nova Anggarawan, S.Pd.'
  );
  const teacherNipDisplay = formatNipLine(
    settings.teacherNip,
    'NIPPPK',
    '19881115 202221 1 012'
  );
  const subjectDisplay = formatSubjectTitle(
    settings.subject,
    'Pendidikan Jasmani, Olahraga dan Kesehatan'
  );
  const formattedDate = formatIndoDate(dateStr);

  const textMain = forceLight ? 'text-slate-900' : 'text-slate-900 dark:text-slate-100';
  const textSub = forceLight ? 'text-slate-700' : 'text-slate-700 dark:text-slate-300';
  const borderCol = forceLight ? 'border-slate-200' : 'border-slate-200 dark:border-slate-800';
  const roleRight = rightRoleLabel.replace(/,\s*$/, '');

  return (
    <div
      className={`official-signature-block pt-4 print:pt-3 border-t ${borderCol} text-[10.5pt] print:text-[10pt] ${textMain} break-inside-avoid break-before-avoid print:break-before-avoid ${className}`}
    >
      <div className="overflow-x-auto print:overflow-visible">
        {/*
          Matches FORMAT_TTD reference:
          - Compact signature gap so ttd_guru.png overlaps "Guru Mata Pelajaran" above & teacher name below.
          - Logo Provinsi Bali tucked tightly against the left edge of "Kepala Sekolah" / Principal name.
          - Both principal & teacher Nama/NIP sit on identical horizontal baselines.
        */}
        <div
          className="grid gap-x-6 print:gap-x-6 items-start leading-[1.3] min-w-[540px] sm:min-w-0 print:min-w-0 w-full"
          style={{ gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.95fr)' }}
        >
          {/* Row 1: Right has date slightly above Mengetahui */}
          <div />
          <div className={`text-[10.5pt] print:text-[10pt] ${textSub}`}>
            Tejakula, {formattedDate}
          </div>

          {/* Row 2: Mengetahui */}
          <div className={`pl-14 print:pl-[52px] text-[10.5pt] print:text-[10pt] ${textSub}`}>
            Mengetahui
          </div>
          <div />

          {/* Row 3: Ditandatangani secara elektronik oleh: (single underlined line) <-> Guru Mata Pelajaran */}
          <div className={`pl-14 print:pl-[52px] text-[10.5pt] print:text-[10pt] ${textSub}`}>
            <span className="underline underline-offset-2 whitespace-nowrap">
              Ditandatangani secara elektronik oleh:
            </span>
          </div>
          <div className={`text-[10.5pt] print:text-[10pt] ${textSub}`}>{roleRight}</div>

          {/* Row 4: Kepala Sekolah <-> Nama Mata Pelajaran (same baseline!) */}
          <div className={`relative pl-14 print:pl-[52px] font-normal text-[10.5pt] print:text-[10pt] ${textMain}`}>
            {/* Logo Bali tucked tightly right beside "Kepala Sekolah" down to Principal name */}
            <img
              src="/assets/logo_provinsi.png"
              alt="Logo Provinsi Bali"
              className="pointer-events-none select-none absolute left-0.5 print:left-0 -top-1 w-[62px] h-[62px] print:w-[58px] print:h-[58px] object-contain z-0"
            />
            <span className="relative z-10">Kepala {schoolDisplay}</span>
          </div>
          <div className={`relative z-0 font-normal text-[10.5pt] print:text-[10pt] ${textMain}`}>
            {showSubjectLine ? subjectDisplay : '\u00A0'}
          </div>

          {/* Row 5: Compact gap — TTD overlaps role title above AND name below */}
          <div className="h-9 print:h-8" />
          <div className="relative h-9 print:h-8">
            <img
              src="/assets/ttd_guru.png"
              alt="Tanda Tangan Guru"
              className="pointer-events-none select-none absolute left-2 -top-6 print:-top-5 h-[72px] print:h-[66px] w-auto object-contain z-10"
            />
          </div>

          {/* Row 6: Bold underlined Nama + NIP strictly aligned horizontally */}
          <div className="relative z-10 pl-14 print:pl-[52px] text-[10.5pt] print:text-[10pt]">
            <p className={`font-bold underline underline-offset-2 text-[10.5pt] print:text-[10pt] ${textMain}`}>
              {principalDisplay}
            </p>
            <p className={`text-[10.5pt] print:text-[10pt] ${textSub}`}>{principalNipDisplay}</p>
          </div>
          <div className="relative z-0 text-[10.5pt] print:text-[10pt]">
            <p className={`font-bold underline underline-offset-2 text-[10.5pt] print:text-[10pt] ${textMain}`}>
              {teacherDisplay}
            </p>
            <p className={`text-[10.5pt] print:text-[10pt] ${textSub}`}>{teacherNipDisplay}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
