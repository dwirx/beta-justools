import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { evaluateLines, tokenizeLine, Token, TokenType } from '../lib/calculator';

interface CalcEditorProps {
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  onCopy: (text: string) => void;
  widthIdx: number;
  onWidthChange: (i: number) => void;
}

const TOKEN_COLORS: Record<TokenType, string> = {
  number:   'text-blue-500',
  currency: 'text-emerald-500',
  operator: 'text-slate-400',
  keyword:  'text-violet-500',
  comment:  'text-slate-400',
  text:     'text-slate-600',
};

const WIDTHS = [
  { label: 'Narrow', max: '520px' },
  { label: 'Medium', max: '760px' },
  { label: 'Wide',   max: '1024px' },
  { label: 'Full',   max: '100%'  },
];

const FONT_SIZES = [13, 15, 17, 20];
const FONT_LABELS = ['S', 'M', 'L', 'XL'];

function HighlightedLine({ tokens }: { tokens: Token[] }) {
  return <>{tokens.map((t, i) => <span key={i} className={TOKEN_COLORS[t.type]}>{t.raw}</span>)}</>;
}

function splitResult(formatted: string): { num: string; iso: string } {
  const m = formatted.match(/^(.+?)\s+([A-Z]{2,6})$/);
  if (m) return { num: m[1], iso: m[2] };
  return { num: formatted, iso: '' };
}

export function CalcEditor({ value, onChange, onKeyDown, onCopy, widthIdx, onWidthChange }: CalcEditorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);   // single scroll container
  const overlayRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  // Font size persisted
  const [fontIdx, setFontIdx] = React.useState(() => Number(localStorage.getItem('fw_fontIdx') ?? '1'));
  const fontSize = FONT_SIZES[fontIdx];
  const lineH = Math.round(fontSize * 2); // comfortable line height

  useEffect(() => { taRef.current?.focus(); }, []);

  const lines = value.split('\n');
  const results = useMemo(() => evaluateLines(lines), [value]);
  const lineStyle = { height: lineH, lineHeight: `${lineH}px` };
  const PAD = `20px 24px 120px`;
  const FONT = `ui-monospace, 'Cascadia Code', 'Fira Mono', monospace`;

  // Sync textarea height to content so the single scroll container scrolls
  useEffect(() => {
    if (taRef.current) {
      taRef.current.style.height = 'auto';
      taRef.current.style.height = taRef.current.scrollHeight + 'px';
    }
  }, [value, fontSize]);

  const changeFontIdx = (i: number) => {
    setFontIdx(i);
    localStorage.setItem('fw_fontIdx', String(i));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3 px-4 py-1.5 border-b border-slate-100 bg-white shrink-0">
        {/* Width */}
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-slate-400 mr-0.5 font-medium">Lebar:</span>
          {WIDTHS.map((w, i) => (
            <button key={w.label} onClick={() => onWidthChange(i)}
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${widthIdx === i ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
              {w.label}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-slate-200" />
        {/* Font size */}
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-slate-400 mr-0.5 font-medium">Font:</span>
          {FONT_LABELS.map((lbl, i) => (
            <button key={lbl} onClick={() => changeFontIdx(i)}
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${fontIdx === i ? 'bg-slate-800 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* ── Editor: single scroll container ── */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex justify-center"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
      >
        <div className="flex w-full" style={{ maxWidth: WIDTHS[widthIdx].max }}>

          {/* Left: overlay + textarea stacked */}
          <div className="flex-1 min-w-0 relative">
            {/* Highlight overlay — absolutely positioned, same padding/font */}
            <div
              ref={overlayRef}
              aria-hidden
              className="absolute top-0 left-0 w-full pointer-events-none select-none"
              style={{ padding: PAD, fontFamily: FONT, fontSize, lineHeight: `${lineH}px` }}
            >
              {lines.map((line, i) => {
                const isHeader = /^#{1,6}\s/.test(line);
                const isSum = /^(sum|total)\s*$/i.test(line.trim());
                return (
                  <div key={i} className="whitespace-pre-wrap break-words" style={lineStyle}>
                    {isHeader
                      ? <span className="font-bold text-slate-800">{line || ' '}</span>
                      : isSum
                      ? <span className="text-violet-500">{line || ' '}</span>
                      : <HighlightedLine tokens={tokenizeLine(line)} />
                    }
                  </div>
                );
              })}
            </div>

            {/* Textarea — transparent text, caret visible, auto-height */}
            <textarea
              ref={taRef}
              value={value}
              onChange={e => onChange(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Start typing or calculating..."
              className="relative w-full resize-none focus:outline-none bg-transparent caret-slate-700 text-transparent placeholder-slate-300"
              style={{ padding: PAD, fontFamily: FONT, fontSize, lineHeight: `${lineH}px`, minHeight: '100%', display: 'block' }}
              spellCheck={false}
            />
          </div>

          {/* Divider */}
          <div className="w-px bg-slate-100 shrink-0" />

          {/* Right: results — same padding-top, no independent scroll */}
          <div
            ref={resultsRef}
            className="w-32 sm:w-48 shrink-0"
            style={{ paddingTop: 20, paddingBottom: 120, paddingLeft: 12, paddingRight: 16, fontFamily: FONT, fontSize }}
          >
            {results.map((res, i) => {
              if (!res.formatted) return <div key={i} style={lineStyle} />;
              const { num, iso } = splitResult(res.formatted);
              const isSum = res.isSum;
              return (
                <div
                  key={i}
                  className={`flex items-center justify-end gap-1.5 cursor-pointer group ${isSum ? 'font-semibold' : ''}`}
                  style={lineStyle}
                  onClick={() => onCopy(res.formatted)}
                  title="Click to copy"
                >
                  <span className={`tabular-nums text-right group-hover:text-slate-900 transition-colors ${isSum ? 'text-slate-800' : 'text-slate-400'}`}>
                    {num}
                  </span>
                  {iso && (
                    <span className={`font-medium shrink-0 ${isSum ? 'text-slate-500' : 'text-slate-300'}`} style={{ fontSize: fontSize - 2, minWidth: 28 }}>
                      {iso}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
