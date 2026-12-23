import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { EXAM_BRIDGE_SECTIONS, EXAM_EXERCISES } from '../../curriculum';
import type { SessionState, UserProgress } from '../../store/progressStore';
import { IdeWorkspace } from '../shared/IdeWorkspace';
import { LessonCard } from '../shared/LessonCard';
import { RichText } from '../shared/RichText';

interface ExamArenaViewProps {
  progress: UserProgress;
  onCompleteMission: (missionId: string) => void;
  onSaveCode: (key: string, code: string) => void;
  onUpdateSession: (patch: Partial<SessionState>) => void;
}

export function ExamArenaView({
  progress,
  onCompleteMission,
  onSaveCode,
  onUpdateSession,
}: ExamArenaViewProps) {
  const safeInitIdx = Math.min(
    Math.max(0, progress.sessionState.examExerciseIdx ?? 0),
    EXAM_EXERCISES.length - 1,
  );
  const [selectedIdx, setSelectedIdx] = useState(safeInitIdx);
  const [revealedHints, setRevealedHints] = useState(0);
  const [bridgesOpen, setBridgesOpen] = useState(false);

  const exercise = EXAM_EXERCISES[selectedIdx];
  const completedSet = useMemo(
    () => new Set(progress.completedMissions),
    [progress.completedMissions],
  );
  const code = progress.savedCode[exercise.id] ?? exercise.starterCode;

  const handleSelect = (idx: number) => {
    setSelectedIdx(idx);
    setRevealedHints(0);
    onUpdateSession({ examExerciseIdx: idx });
  };

  return (
    <div className="space-y-2.5">
      {/* Compact single-row Exercise switcher + Bridge toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1626] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setBridgesOpen((v) => !v)}
            className={`mr-1 inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              bridgesOpen
                ? 'bg-amber-600 text-white'
                : 'bg-[#0a0f1c] text-amber-300 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Köprüler (SHR / DIV 10)
            {bridgesOpen ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>

          {EXAM_EXERCISES.map((ex, idx) => {
            const active = idx === selectedIdx;
            const solved = completedSet.has(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-xs font-medium transition ${
                  active
                    ? 'bg-cyan-600 text-white'
                    : solved
                      ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-[#0a0f1c] text-slate-400 hover:text-slate-200'
                }`}
              >
                {solved && <CheckCircle2 className="h-3 w-3" />}
                Ex {ex.pdfNumber}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-400">
            {EXAM_EXERCISES.filter((e) => completedSet.has(e.id)).length}/10 çözüldü
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSelect(selectedIdx - 1)}
              disabled={selectedIdx === 0}
              title="Önceki egzersiz"
              className="rounded-md bg-[#0a0f1c] p-1 text-slate-300 transition hover:bg-slate-800 disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleSelect(selectedIdx + 1)}
              disabled={selectedIdx === EXAM_EXERCISES.length - 1}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-35"
            >
              Sonraki
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Bridge Cards (SHR & DIV 10) */}
      {bridgesOpen && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {EXAM_BRIDGE_SECTIONS.map((sec, i) => (
            <LessonCard key={i} section={sec} />
          ))}
        </div>
      )}

      {/* 4-part structured PDF Exercise card */}
      <div className="rounded-lg bg-[#0f1626] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-white">{exercise.title}</span>
            {exercise.prereqModules && (
              <span className="rounded bg-[#0a0f1c] px-2 py-0.5 text-[11px] text-cyan-300">
                {exercise.prereqModules}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRevealedHints((h) => Math.min(3, h + 1))}
              disabled={revealedHints >= 3}
              className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 disabled:opacity-40"
            >
              <Lightbulb className="h-3 w-3" />
              İpucu ({revealedHints}/3)
            </button>
            <button
              type="button"
              onClick={() => onSaveCode(exercise.id, exercise.solutionCode)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300"
            >
              <Eye className="h-3 w-3" />
              Çözüm
            </button>
            <button
              type="button"
              onClick={() => onSaveCode(exercise.id, exercise.starterCode)}
              title="Şablona dön"
              className="rounded-md bg-slate-800 p-1 text-slate-400 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#0a0f1c] p-3 text-xs md:grid-cols-4">
          <div>
            <div className="font-semibold text-cyan-300">Görev (Ne yapacaksın?)</div>
            <p className="mt-0.5 leading-relaxed text-slate-200">
              <RichText text={exercise.taskGoal} />
            </p>
          </div>
          <div>
            <div className="font-semibold text-amber-300">Hazır Veriler</div>
            <p className="mt-0.5 leading-relaxed text-slate-200">
              <RichText text={exercise.givenData} />
            </p>
          </div>
          <div>
            <div className="font-semibold text-slate-300">Adım Adım İstenenler</div>
            <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-slate-300">
              {exercise.stepChecklist.map((s, i) => (
                <li key={i}>
                  <RichText text={s} />
                </li>
              ))}
            </ol>
          </div>
          <div>
            <div className="font-semibold text-emerald-300">Beklenen Sonuç</div>
            <p className="mt-0.5 font-mono text-emerald-200">
              <RichText text={exercise.expectedSummary} />
            </p>
          </div>
        </div>

        {revealedHints > 0 && (
          <div className="space-y-1 rounded-md bg-amber-950/25 px-3 py-2 text-xs text-amber-100">
            {exercise.hints.slice(0, revealedHints).map((h, i) => (
              <div key={i}>
                <strong className="text-amber-300">İpucu {i + 1}:</strong>{' '}
                <RichText text={h} />
              </div>
            ))}
          </div>
        )}
      </div>

      <IdeWorkspace
        editorKey={exercise.id}
        code={code}
        onCodeChange={(next) => onSaveCode(exercise.id, next)}
        validationSpec={exercise.validation}
        onValidationPass={() => onCompleteMission(exercise.id)}
        onNext={
          selectedIdx < EXAM_EXERCISES.length - 1
            ? () => handleSelect(selectedIdx + 1)
            : undefined
        }
        nextLabel={
          selectedIdx < EXAM_EXERCISES.length - 1
            ? `Exercise ${selectedIdx + 2}'ye Geç`
            : undefined
        }
        editorTitle={`PDF Exercise ${exercise.pdfNumber}`}
      />
    </div>
  );
}
