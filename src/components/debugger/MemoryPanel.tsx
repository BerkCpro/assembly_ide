import { useState } from 'react';
import { toSigned } from '../../engine/flags';
import type { DataSymbol } from '../../engine/types';

interface MemoryPanelProps {
  memory: Uint8Array;
  symbols: DataSymbol[];
  changedMemoryOffsets: number[];
}

export function MemoryPanel({ memory, symbols, changedMemoryOffsets }: MemoryPanelProps) {
  const [viewMode, setViewMode] = useState<'signed' | 'dec' | 'hex'>('signed');
  const changedSet = new Set(changedMemoryOffsets);

  return (
    <section className="rounded-lg bg-[#0f1626] px-3 py-2.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Bellek (.data)
        </span>
        {symbols.length > 0 && (
          <div className="flex rounded-md bg-[#0a0f1c] p-0.5 text-[11px]">
            {(['signed', 'dec', 'hex'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  viewMode === m ? 'bg-slate-700/80 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m === 'signed' ? 'İşaretli' : m === 'dec' ? 'Dec' : 'Hex'}
              </button>
            ))}
          </div>
        )}
      </div>

      {symbols.length === 0 ? (
        <p className="py-1 text-xs text-slate-500">Tanımlı değişken yok.</p>
      ) : (
        <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
          {symbols.map((sym) => {
            if (sym.isString) {
              let preview = '';
              for (let i = 0; i < sym.byteLength; i++) {
                const b = memory[sym.offset + i];
                if (b === 13) preview += '\\r';
                else if (b === 10) preview += '\\n';
                else preview += String.fromCharCode(b);
              }
              return (
                <div
                  key={sym.key}
                  className="flex items-center justify-between gap-3 border-b border-slate-800/50 pb-1.5 font-mono text-xs last:border-0 last:pb-0"
                >
                  <span className="shrink-0 text-slate-300">{sym.name}</span>
                  <span className="truncate text-emerald-300/90">&apos;{preview}&apos;</span>
                </div>
              );
            }

            const cells: Array<{ idx: number; raw: number; signedVal: number; hexStr: string; changed: boolean }> = [];
            for (let i = 0; i < sym.count; i++) {
              const addr = sym.offset + i * sym.elementSize;
              let raw = 0;
              let changed = false;
              const hexBytes: string[] = [];
              for (let b = 0; b < sym.elementSize; b++) {
                const byteVal = memory[addr + b] ?? 0;
                if (b < 4) raw += byteVal * Math.pow(256, b);
                if (changedSet.has(addr + b)) changed = true;
                hexBytes.unshift(byteVal.toString(16).toUpperCase().padStart(2, '0'));
              }
              const hexStr = `${hexBytes.join('')}h`;
              const signedVal =
                sym.elementSize === 1
                  ? toSigned(raw, 8)
                  : sym.elementSize === 2
                    ? toSigned(raw, 16)
                    : raw;
              cells.push({
                idx: i,
                raw,
                signedVal,
                hexStr,
                changed,
              });
            }

            const dirLabel =
              sym.elementSize === 1
                ? 'db'
                : sym.elementSize === 2
                  ? 'dw'
                  : sym.elementSize === 4
                    ? 'dd'
                    : sym.elementSize === 8
                      ? 'dq'
                      : 'dt';

            return (
              <div
                key={sym.key}
                className="flex flex-wrap items-center gap-2 border-b border-slate-800/50 pb-2 last:border-0 last:pb-0"
              >
                <span className="min-w-[74px] font-mono text-xs font-medium text-sky-300">
                  {sym.name}
                  <span className="ml-1 text-[10px] text-slate-500">{dirLabel}</span>
                </span>
                <div className="flex flex-wrap gap-1">
                  {cells.map((cell) => {
                    const display =
                      viewMode === 'hex' || sym.elementSize > 2
                        ? cell.hexStr
                        : viewMode === 'signed'
                          ? String(cell.signedVal)
                          : String(cell.raw);
                    return (
                      <span
                        key={cell.idx}
                        title={`${sym.name}[${cell.idx}] = ${display}`}
                        className={`min-w-[34px] rounded px-1.5 py-0.5 text-center font-mono text-xs tabular-nums transition-colors ${
                          cell.changed
                            ? 'bg-emerald-500/25 font-bold text-emerald-200'
                            : 'bg-[#0a0f1c] text-slate-200'
                        }`}
                      >
                        {display}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
