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
  rightRoleLabel = 'Guru Mata Pelajaran,',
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

  return (
    <div
      className={`official-signature-block pt-5 print:pt-4 border-t ${borderCol} text-[12pt] ${textMain} break-inside-avoid break-before-avoid print:break-before-avoid ${className}`}
    >
      {/* Synchronized 2-column grid so every row (including Nama & NIP) stays horizontally aligned */}
      <div className="overflow-x-auto print:overflow-visible">
        <div className="grid grid-cols-2 gap-x-6 sm:gap-x-10 items-start leading-[1.35] min-w-[480px] sm:min-w-0 print:min-w-0 text-[12pt]">
          {/* Row 1: Right has Tejakula above Mengetahui */}
          <div />
          <div className={`text-[12pt] ${textSub}`}>Tejakula, {formattedDate}</div>

          {/* Row 2: Left has Mengetahui */}
          <div className={`pl-[88px] print:pl-[82px] text-[12pt] ${textSub}`}>Mengetahui,</div>
          <div />

          {/* Row 3: Ditandatangani secara elektronik oleh : (underlined) <-> Guru Mata Pelajaran, */}
          <div className={`relative pl-[88px] print:pl-[82px] text-[12pt] ${textSub}`}>
            <img
              src="/assets/logo_provinsi.png"
              alt="Logo Provinsi Bali"
              className="pointer-events-none select-none absolute left-0 top-0.5 w-[76px] h-[76px] print:w-[72px] print:h-[72px] object-contain z-0"
            />
            <span className="relative z-10 underline underline-offset-2">
              Ditandatangani secara elektronik oleh :
            </span>
          </div>
          <div className={`text-[12pt] ${textSub}`}>{rightRoleLabel}</div>

          {/* Row 4: Kepala SMA Negeri 1 Tejakula, <-> Pendidikan Jasmani, Olahraga dan Kesehatan */}
          <div className={`relative pl-[88px] print:pl-[82px] font-medium text-[12pt] ${textMain}`}>
            <span className="relative z-10">Kepala {schoolDisplay},</span>
          </div>
          <div className={`font-medium text-[12pt] ${textMain}`}>
            {showSubjectLine ? subjectDisplay : '\u00A0'}
          </div>

          {/* Row 5: Compact middle spacer so names sit neatly below titles; TTD overlaps text above & below */}
          <div className="h-9 print:h-8" />
          <div className="relative h-9 print:h-8">
            <img
              src="/assets/ttd_guru.png"
              alt="Tanda Tangan Guru"
              className="pointer-events-none select-none absolute left-4 -top-6 print:-top-5 h-16 print:h-14 w-auto object-contain z-10"
            />
          </div>

          {/* Row 6: Principal Name & NIP strictly aligned horizontally with Teacher Name & NIPPPK */}
          <div className="relative z-10 pl-[88px] print:pl-[82px] text-[12pt]">
            <p className={`font-bold text-[12pt] ${textMain}`}>{principalDisplay}</p>
            <p className={`text-[12pt] ${textSub}`}>{principalNipDisplay}</p>
          </div>
          <div className="relative z-0 text-[12pt]">
            <p className={`font-bold text-[12pt] ${textMain}`}>{teacherDisplay}</p>
            <p className={`text-[12pt] ${textSub}`}>{teacherNipDisplay}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
