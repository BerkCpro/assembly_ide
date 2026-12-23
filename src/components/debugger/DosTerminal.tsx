import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Keyboard, Terminal } from 'lucide-react';
import type { WaitingForInput } from '../../engine';

interface DosTerminalProps {
  output: string;
  halted: boolean;
  exitCode: number | null;
  stepCount: number;
  hasError: boolean;
  waitingForInput?: WaitingForInput | null;
  onSubmitInput?: (text: string) => void;
}

export function DosTerminal({
  output,
  halted,
  stepCount,
  hasError,
  waitingForInput = null,
  onSubmitInput,
}: DosTerminalProps) {
  const normalized = output.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (waitingForInput) {
      setInputVal('');
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [waitingForInput]);

  const handleSubmit = (val = inputVal) => {
    if (!waitingForInput || !onSubmitInput) return;
    onSubmitInput(val);
    setInputVal('');
  };

  const ahHex = waitingForInput
    ? `${waitingForInput.ah.toString(16).toUpperCase().padStart(2, '0')}h`
    : '';
  const maxStrLen = waitingForInput?.maxLen ? Math.max(1, waitingForInput.maxLen - 1) : 128;

  return (
    <section className="overflow-hidden rounded-lg bg-[#080c16]">
      <div className="flex items-center justify-between border-b border-slate-800/70 px-3 py-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          Çıktı / Girdi (INT 21h)
          {waitingForInput && (
            <span className="ml-1 inline-flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
              <Keyboard className="h-3 w-3" />
              Girdi bekleniyor ({ahHex})
            </span>
          )}
        </div>
        <span className="font-mono text-[11px] text-slate-500">{stepCount} adım</span>
      </div>

      <div className="min-h-[64px] max-h-[140px] overflow-y-auto px-3 py-2 font-mono text-sm leading-relaxed text-emerald-300">
        {normalized.length > 0 ? (
          <pre className="whitespace-pre-wrap break-words">{normalized}</pre>
        ) : (
          <span className="text-xs text-slate-600">
            {waitingForInput
              ? 'Program klavye girdisi bekliyor...'
              : halted && !hasError
                ? '(Çıktı yok — RAM paneline bak)'
                : '—'}
          </span>
        )}
      </div>

      {waitingForInput && onSubmitInput && (
        <div className="border-t border-cyan-500/30 bg-[#0d1628] px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-cyan-200">
            <span>
              {waitingForInput.kind === 'char'
                ? `AH=${ahHex}: 1 karakter gir (veya Enter = CR)${!waitingForInput.echo ? ' · gizli (echo yok)' : ''}`
                : `AH=0Ah: Metin yazıp Enter'a bas (en fazla ${maxStrLen} karakter)`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-cyan-400">&gt;</span>
            {waitingForInput.kind === 'char' ? (
              <input
                ref={inputRef}
                type={waitingForInput.echo ? 'text' : 'password'}
                value={inputVal}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v.length > 0) {
                    handleSubmit(v);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit('\r');
                  }
                }}
                placeholder="Bir tuşa bas..."
                className="flex-1 rounded bg-[#080c16] px-2.5 py-1 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            ) : (
              <input
                ref={inputRef}
                type="text"
                maxLength={maxStrLen}
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSubmit(inputVal);
                  }
                }}
                placeholder="Metni yazıp Enter'a bas..."
                className="flex-1 rounded bg-[#080c16] px-2.5 py-1 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            )}
            <button
              type="button"
              onClick={() =>
                handleSubmit(waitingForInput.kind === 'char' && inputVal === '' ? '\r' : inputVal)
              }
              className="inline-flex items-center gap-1 rounded bg-cyan-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-cyan-500"
            >
              <CornerDownLeft className="h-3 w-3" />
              Gönder
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
