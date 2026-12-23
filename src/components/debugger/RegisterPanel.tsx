import { useState } from 'react';
import { toSigned } from '../../engine/flags';
import type { RegistersState } from '../../engine/types';

interface RegisterPanelProps {
  registers: RegistersState;
  changedRegisters: string[];
}

function fmtHex(v: number, width: 2 | 4): string {
  return `${(v & (width === 2 ? 0xff : 0xffff)).toString(16).toUpperCase().padStart(width, '0')}h`;
}

function fmtBin8(v: number): string {
  const raw = (v & 0xff).toString(2).padStart(8, '0');
  return `${raw.slice(0, 4)} ${raw.slice(4)}`;
}

export function RegisterPanel({ registers, changedRegisters }: RegisterPanelProps) {
  const [format, setFormat] = useState<'dec' | 'hex'>('dec');
  const [showDetails, setShowDetails] = useState(false);
  const changed = new Set(changedRegisters);

  const generalRegs: Array<{ name: 'AX' | 'BX' | 'CX' | 'DX'; hi: string; lo: string }> = [
    { name: 'AX', hi: 'AH', lo: 'AL' },
    { name: 'BX', hi: 'BH', lo: 'BL' },
    { name: 'CX', hi: 'CH', lo: 'CL' },
    { name: 'DX', hi: 'DH', lo: 'DL' },
  ];

  const pointerRegs: Array<'SI' | 'DI' | 'SP' | 'DS' | 'IP'> = ['SI', 'DI', 'SP', 'DS', 'IP'];

  const display16 = (v: number) => (format === 'hex' ? fmtHex(v, 4) : String(v & 0xffff));
  const display8 = (v: number) => (format === 'hex' ? fmtHex(v, 2) : String(v & 0xff));

  return (
    <section className="rounded-lg bg-[#0f1626] px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Registers
        </span>
        <div className="flex items-center gap-1.5">
          <div className="flex rounded-md bg-[#0a0f1c] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setFormat('dec')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                format === 'dec' ? 'bg-slate-700/80 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dec
            </button>
            <button
              type="button"
              onClick={() => setFormat('hex')}
              className={`rounded px-2 py-0.5 font-medium transition ${
                format === 'hex' ? 'bg-slate-700/80 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Hex
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
              showDetails
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'bg-[#0a0f1c] text-slate-400 hover:text-slate-200'
            }`}
          >
            Detay
          </button>
        </div>
      </div>

      {/* Compact single-table view for AX, BX, CX, DX */}
      <table className="w-full font-mono text-xs">
        <thead className="border-b border-slate-800/80 text-[10px] text-slate-500">
          <tr>
            <th className="py-1 text-left font-normal">REG</th>
            <th className="py-1 text-right font-normal">16-bit</th>
            <th className="py-1 text-right font-normal">H (üst)</th>
            <th className="py-1 text-right font-normal">L (alt)</th>
            {showDetails && (
              <th className="py-1 pl-3 text-right font-normal">Signed / Binary (L)</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/50">
          {generalRegs.map(({ name, hi, lo }) => {
            const val16 = registers[name] & 0xffff;
            const hiVal = (val16 >> 8) & 0xff;
            const loVal = val16 & 0xff;
            const rowFlash = changed.has(name) || changed.has(hi) || changed.has(lo);
            const tooltip = `${name}: ${fmtHex(val16, 4)} | u:${val16} | s:${toSigned(val16, 16)}\n${hi}: ${fmtHex(hiVal, 2)} (u:${hiVal}, s:${toSigned(hiVal, 8)}, ${fmtBin8(hiVal)})\n${lo}: ${fmtHex(loVal, 2)} (u:${loVal}, s:${toSigned(loVal, 8)}, ${fmtBin8(loVal)})`;

            return (
              <tr
                key={name}
                title={tooltip}
                className={`transition-colors ${rowFlash ? 'bg-cyan-500/12' : 'hover:bg-slate-800/30'}`}
              >
                <td className="py-1.5 font-semibold text-amber-300">
                  {name}
                  <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                    ({hi}/{lo})
                  </span>
                </td>
                <td
                  className={`py-1.5 text-right tabular-nums ${
                    changed.has(name) ? 'font-bold text-cyan-300' : 'text-slate-100'
                  }`}
                >
                  {display16(val16)}
                </td>
                <td
                  className={`py-1.5 text-right tabular-nums ${
                    changed.has(hi) ? 'font-bold text-cyan-300' : 'text-slate-400'
                  }`}
                >
                  {display8(hiVal)}
                </td>
                <td
                  className={`py-1.5 text-right tabular-nums ${
                    changed.has(lo) ? 'font-bold text-cyan-300' : 'text-slate-300'
                  }`}
                >
                  {display8(loVal)}
                </td>
                {showDetails && (
                  <td className="py-1.5 pl-3 text-right text-[11px] tabular-nums text-slate-400">
                    <span className="text-sky-300">{toSigned(loVal, 8)}</span>
                    <span className="mx-1.5 text-slate-700">|</span>
                    <span className="text-slate-500">{fmtBin8(loVal)}</span>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Single slim row for SI, DI, SP, DS, IP */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 font-mono text-[11px]">
        {pointerRegs.map((reg) => {
          const val = registers[reg] & 0xffff;
          const isChanged = changed.has(reg);
          return (
            <div
              key={reg}
              title={`${reg}: ${fmtHex(val, 4)} (dec: ${val})`}
              className={`flex items-baseline gap-1 rounded px-1.5 py-0.5 transition-colors ${
                isChanged ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-300'
              }`}
            >
              <span className="text-[10px] font-semibold text-purple-300">{reg}</span>
              <span className="tabular-nums">{display16(val)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
