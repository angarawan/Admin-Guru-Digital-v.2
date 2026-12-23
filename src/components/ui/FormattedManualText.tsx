import React from 'react';

interface FormattedManualTextProps {
  text: string;
  className?: string;
  paragraphClassName?: string;
  /** Use 'left' inside narrow table columns to avoid awkward stretched word gaps. */
  align?: 'justify' | 'left';
}

const LIST_MARKER_RE = /^(\s*)(\d+[.)]|[a-zA-Z][.)]|[-•–*])(\s+)(.*)$/;

/**
 * Renders manually typed multi-line text with clean hanging indents for
 * numbered/lettered/bulleted items so wrapped lines align strictly with the
 * first letter after the marker (never underneath the number/bullet).
 */
export const FormattedManualText: React.FC<FormattedManualTextProps> = ({
  text,
  className = '',
  paragraphClassName = '',
  align = 'justify',
}) => {
  if (!text || !text.trim()) return null;

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const alignClass = align === 'left' ? 'text-left' : 'text-justify';

  return (
    <div className={`space-y-1 ${alignClass} ${className}`}>
      {lines.map((rawLine, idx) => {
        if (!rawLine.trim()) {
          return <div key={idx} className="h-1.5" aria-hidden="true" />;
        }

        const match = rawLine.match(LIST_MARKER_RE);
        if (match) {
          const [, leadingSpace, marker, , body] = match;
          const extraIndent = Math.min(Math.floor(leadingSpace.length / 2), 4);
          return (
            <div
              key={idx}
              className={`manual-list-row flex items-start gap-1.5 ${alignClass}`}
              style={extraIndent > 0 ? { paddingLeft: `${extraIndent * 1.15}rem` } : undefined}
            >
              <span className="shrink-0 min-w-[1.25rem] text-left tabular-nums select-none">
                {marker}
              </span>
              <span className={`flex-1 min-w-0 leading-snug ${alignClass}`}>{body}</span>
            </div>
          );
        }

        return (
          <p key={idx} className={`leading-snug ${alignClass} ${paragraphClassName}`}>
            {rawLine}
          </p>
        );
      })}
    </div>
  );
};
