import type { FlagsState } from '../../engine/types';

interface FlagPanelProps {
  flags: FlagsState;
  changedFlags: (keyof FlagsState)[];
  lastFlagReason: string | null;
}

const FLAG_META: Array<{ key: keyof FlagsState; hint: string }> = [
  { key: 'CF', hint: 'Carry — Borç / Elde / SHR son bit' },
  { key: 'ZF', hint: 'Zero — Sonuç 0 (Eşit)' },
  { key: 'SF', hint: 'Sign — İşaret biti (1 = negatif)' },
  { key: 'OF', hint: 'Overflow — İşaretli taşma' },
  { key: 'PF', hint: 'Parity — Alt byte 1 bitleri çiftse 1' },
  { key: 'IF', hint: 'Interrupt — 1=Açık (STI), 0=Kapalı (CLI)' },
];

export function FlagPanel({ flags, changedFlags, lastFlagReason }: FlagPanelProps) {
  const changed = new Set(changedFlags);

  return (
    <section className="rounded-lg bg-[#0f1626] px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {FLAG_META.map(({ key, hint }) => {
            const val = flags[key] ?? 0;
            const isChanged = changed.has(key);
            return (
              <span
                key={key}
                title={hint}
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-xs transition-colors ${
                  isChanged
                    ? 'bg-cyan-500/25 text-cyan-200 font-bold'
                    : val === 1
                      ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                      : 'bg-[#0a0f1c] text-slate-400'
                }`}
              >
                <span className="text-[11px]">{key}</span>
                <span>{val}</span>
              </span>
            );
          })}
        </div>
        {lastFlagReason && (
          <span
            className="truncate text-[11px] text-slate-400 max-w-[360px]"
            title={lastFlagReason}
          >
            {lastFlagReason}
          </span>
        )}
      </div>
    </section>
  );
}
