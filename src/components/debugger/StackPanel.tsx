import type { StackEntry } from '../../engine/types';

interface StackPanelProps {
  stack: StackEntry[];
  sp: number;
}

export function StackPanel({ stack, sp }: StackPanelProps) {
  const reversed = [...stack].reverse();

  return (
    <section className="rounded-lg bg-[#0f1626] px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Stack
        </span>
        <span className="font-mono text-[11px] text-purple-300">
          SP {sp.toString(16).toUpperCase().padStart(4, '0')}h
        </span>
      </div>

      {reversed.length === 0 ? (
        <p className="mt-1 text-xs text-slate-500">Boş</p>
      ) : (
        <div className="mt-1.5 max-h-[110px] space-y-1 overflow-y-auto pr-1 font-mono text-[11px]">
          {reversed.map((entry, idx) => (
            <div
              key={`${entry.sp}-${idx}`}
              className={`flex items-center justify-between rounded px-2 py-1 ${
                idx === 0 ? 'bg-purple-500/20 text-purple-100' : 'bg-[#0a0f1c] text-slate-300'
              }`}
            >
              <span className="text-slate-400">
                {entry.sp.toString(16).toUpperCase().padStart(4, '0')}h
              </span>
              <span className={entry.kind === 'call' ? 'text-cyan-300' : 'text-amber-300'}>
                {entry.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
