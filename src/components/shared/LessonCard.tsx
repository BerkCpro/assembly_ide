import { AlertTriangle, PlayCircle } from 'lucide-react';
import type { LessonSection, SlideStepExample } from '../../curriculum/types';
import { RichText } from './RichText';

interface LessonCardProps {
  section: LessonSection;
  onTryCode?: (example: SlideStepExample) => void;
}

export function LessonCard({ section, onTryCode }: LessonCardProps) {
  return (
    <section className="rounded-xl bg-[#0f1626] p-5 space-y-4">
      <h2 className="text-base font-semibold text-cyan-300">
        <RichText text={section.heading} />
      </h2>

      {/* 1. Ne işe yarar? */}
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          1. Ne işe yarar? (Neden var?)
        </div>
        <p className="text-sm leading-relaxed text-slate-200">
          <RichText text={section.why} />
        </p>
      </div>

      {/* 2. Nasıl yazılır? (Sözdizimi) */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          2. Nasıl yazılır? (Sözdizimi)
        </div>
        <pre className="overflow-x-auto rounded-lg bg-[#090e1a] px-3 py-2 font-mono text-xs text-sky-200">
          {section.syntax.pattern}
        </pre>
        <ul className="mt-2 space-y-1 text-sm text-slate-300">
          {section.syntax.breakdown.map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-cyan-400" />
              <span className="leading-relaxed">
                <RichText text={b} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. Slayt Tarzı Adım Adım Örnekler */}
      {section.slideExamples.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            3. Slayt Tarzı Adım Adım Örnek
          </div>
          {section.slideExamples.map((ex, i) => (
            <div key={i} className="rounded-lg bg-[#0a0f1c] p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-300">
                  <RichText text={ex.title} />
                </span>
                {ex.runnableCode && onTryCode && (
                  <button
                    type="button"
                    onClick={() => onTryCode(ex)}
                    className="inline-flex items-center gap-1 rounded-md bg-cyan-600/90 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-cyan-500"
                  >
                    <PlayCircle className="h-3 w-3" />
                    Editörde Dene
                  </button>
                )}
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-emerald-200">
                {ex.lines.join('\n')}
              </pre>
              {ex.note && (
                <p className="mt-2 text-xs text-slate-400">
                  <RichText text={ex.note} />
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. Öncesi / Sonrası Tablosu */}
      {section.beforeAfter.length > 0 && (
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            4. Öncesi / Sonrası Tablosu
          </div>
          <div className="overflow-x-auto rounded-lg bg-[#0a0f1c]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800/80 text-[11px] text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-medium">Öğe</th>
                  <th className="px-3 py-2 font-medium">Öncesi</th>
                  <th className="px-3 py-2 font-medium text-emerald-300">Sonrası</th>
                  <th className="px-3 py-2 font-medium">Not</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50 text-slate-200">
                {section.beforeAfter.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="px-3 py-1.5 font-mono text-amber-200">
                      <RichText text={row.item} />
                    </td>
                    <td className="px-3 py-1.5 font-mono text-slate-400">
                      <RichText text={row.before} />
                    </td>
                    <td className="px-3 py-1.5 font-mono text-emerald-300">
                      <RichText text={row.after} />
                    </td>
                    <td className="px-3 py-1.5 text-slate-300">
                      <RichText text={row.note} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Sınav Tuzağı / Sık Hata */}
      <div className="flex items-start gap-2 rounded-lg bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        <div className="leading-relaxed">
          <strong className="mr-1 font-semibold text-rose-300">5. Sınav Tuzağı:</strong>
          <RichText text={section.examTrap} />
        </div>
      </div>
    </section>
  );
}
