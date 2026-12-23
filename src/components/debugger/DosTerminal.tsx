import { Terminal } from 'lucide-react';

interface DosTerminalProps {
  output: string;
  halted: boolean;
  exitCode: number | null;
  stepCount: number;
  hasError: boolean;
}

export function DosTerminal({
  output,
  halted,
  stepCount,
  hasError,
}: DosTerminalProps) {
  const normalized = output.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  return (
    <section className="overflow-hidden rounded-lg bg-[#080c16]">
      <div className="flex items-center justify-between border-b border-slate-800/70 px-3 py-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <Terminal className="h-3.5 w-3.5 text-emerald-400" />
          Çıktı (INT 21h)
        </div>
        <span className="font-mono text-[11px] text-slate-500">{stepCount} adım</span>
      </div>

      <div className="min-h-[64px] max-h-[120px] overflow-y-auto px-3 py-2 font-mono text-sm leading-relaxed text-emerald-300">
        {normalized.length > 0 ? (
          <pre className="whitespace-pre-wrap break-words">{normalized}</pre>
        ) : (
          <span className="text-xs text-slate-600">
            {halted && !hasError ? '(Çıktı yok — RAM paneline bak)' : '—'}
          </span>
        )}
      </div>
    </section>
  );
}
