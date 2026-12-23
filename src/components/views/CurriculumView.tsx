import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Eye,
  Lightbulb,
  PlayCircle,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_MODULES,
  LEARNING_MODULES,
  type CodingMission,
  type MiniExample,
  type SlideStepExample,
} from '../../curriculum';
import type { CurriculumMode, SessionState, UserProgress } from '../../store/progressStore';
import { IdeWorkspace } from '../shared/IdeWorkspace';
import { LessonCard } from '../shared/LessonCard';
import { RichText } from '../shared/RichText';

interface CurriculumViewProps {
  progress: UserProgress;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  onCompleteMission: (missionId: string) => void;
  onViewExample: (exampleId: string) => void;
  onSaveCode: (key: string, code: string) => void;
  onUpdateSession: (patch: Partial<SessionState>) => void;
  onGoToExam?: () => void;
}

export function CurriculumView({
  progress,
  drawerOpen,
  onCloseDrawer,
  onCompleteMission,
  onViewExample,
  onSaveCode,
  onUpdateSession,
  onGoToExam,
}: CurriculumViewProps) {
  const safeInitModuleIdx = Math.min(
    Math.max(0, progress.sessionState.curriculumModuleIdx ?? 0),
    LEARNING_MODULES.length - 1,
  );
  const initMod = LEARNING_MODULES[safeInitModuleIdx];
  const initExample =
    initMod.examples.find((e) => e.id === progress.sessionState.curriculumExampleId) ??
    initMod.examples[0] ??
    null;
  const initMission =
    initMod.missions.find((m) => m.id === progress.sessionState.curriculumMissionId) ??
    initMod.missions[0] ??
    null;
  const initMode: CurriculumMode = progress.sessionState.curriculumMode ?? 'lesson';

  const [selectedModuleIdx, setSelectedModuleIdx] = useState(safeInitModuleIdx);
  const currentModule = LEARNING_MODULES[selectedModuleIdx];

  const [activeMode, setActiveModeState] = useState<CurriculumMode>(initMode);
  const setActiveMode = (mode: CurriculumMode) => {
    setActiveModeState(mode);
    onUpdateSession({ curriculumMode: mode });
  };

  const [selectedExample, setSelectedExample] = useState<MiniExample | null>(initExample);
  const [exampleCode, setExampleCode] = useState<string>(initExample?.code ?? '');
  const [exampleWrapper, setExampleWrapper] = useState<
    { prefix: string; suffix: string } | undefined
  >(initExample?.runWrapper);

  const [selectedMission, setSelectedMission] = useState<CodingMission | null>(initMission);
  const [revealedHints, setRevealedHints] = useState(0);

  // Interactive concept task answers (Modül 0 & 1)
  const [conceptAnswers, setConceptAnswers] = useState<Record<string, string>>({});
  const [conceptResults, setConceptResults] = useState<Record<string, boolean>>({});
  const [conceptHints, setConceptHints] = useState<Record<string, boolean>>({});

  const completedSet = useMemo(
    () => new Set(progress.completedMissions),
    [progress.completedMissions],
  );

  const hasConcepts = (currentModule.conceptTasks?.length ?? 0) > 0;
  const hasExamples = currentModule.examples.length > 0;
  const hasMissions = currentModule.missions.length > 0;

  const handleSelectModule = (idx: number) => {
    setSelectedModuleIdx(idx);
    const mod = LEARNING_MODULES[idx];
    const firstEx = mod.examples[0] ?? null;
    const firstMis = mod.missions[0] ?? null;
    setSelectedExample(firstEx);
    setExampleCode(firstEx?.code ?? '');
    setExampleWrapper(firstEx?.runWrapper);
    setSelectedMission(firstMis);
    setRevealedHints(0);
    setActiveModeState('lesson');
    onUpdateSession({
      curriculumModuleIdx: idx,
      curriculumMode: 'lesson',
      curriculumExampleId: firstEx?.id,
      curriculumMissionId: firstMis?.id,
    });
    onCloseDrawer();
  };

  const handleLoadExample = (ex: MiniExample) => {
    setSelectedExample(ex);
    setExampleCode(ex.code);
    setExampleWrapper(ex.runWrapper);
    onViewExample(ex.id);
    setActiveModeState('examples');
    onUpdateSession({ curriculumMode: 'examples', curriculumExampleId: ex.id });
    onCloseDrawer();
  };

  const handleTrySlideCode = (slideEx: SlideStepExample) => {
    if (!slideEx.runnableCode) return;
    const tempEx: MiniExample = {
      id: `slide-try-${currentModule.id}`,
      title: slideEx.title,
      description: slideEx.note ?? '',
      focusPoint: '',
      code: slideEx.runnableCode,
      runWrapper: slideEx.runWrapper,
    };
    setSelectedExample(tempEx);
    setExampleCode(slideEx.runnableCode);
    setExampleWrapper(slideEx.runWrapper);
    setActiveMode('examples');
  };

  const handleSelectMission = (m: CodingMission) => {
    setSelectedMission(m);
    setRevealedHints(0);
    setActiveModeState('missions');
    onUpdateSession({ curriculumMode: 'missions', curriculumMissionId: m.id });
    onCloseDrawer();
  };

  const handleCheckConcept = (qId: string, accepted: string[]) => {
    const raw = (conceptAnswers[qId] ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
    const normAccepted = accepted.map((a) => a.trim().toLowerCase().replace(/\s+/g, ' '));
    const ok = normAccepted.includes(raw) || normAccepted.includes(raw.replace(/\s+/g, ''));
    setConceptResults((prev) => ({ ...prev, [qId]: ok }));
    if (ok) onCompleteMission(qId);
  };

  const currentExampleIdx = selectedExample
    ? currentModule.examples.findIndex((e) => e.id === selectedExample.id)
    : -1;
  const currentMissionIdx = selectedMission
    ? currentModule.missions.findIndex((m) => m.id === selectedMission.id)
    : -1;
  const hasPrevModule = selectedModuleIdx > 0;
  const hasNextModule = selectedModuleIdx < LEARNING_MODULES.length - 1;

  const handlePrevExample = () => {
    if (currentExampleIdx > 0) {
      handleLoadExample(currentModule.examples[currentExampleIdx - 1]);
    } else {
      setActiveMode('lesson');
    }
  };

  const handleNextExample = () => {
    if (currentExampleIdx >= 0 && currentExampleIdx < currentModule.examples.length - 1) {
      handleLoadExample(currentModule.examples[currentExampleIdx + 1]);
    } else if (hasMissions) {
      handleSelectMission(currentModule.missions[0]);
    } else if (hasNextModule) {
      handleSelectModule(selectedModuleIdx + 1);
    }
  };

  const handlePrevMission = () => {
    if (currentMissionIdx > 0) {
      handleSelectMission(currentModule.missions[currentMissionIdx - 1]);
    } else if (hasPrevModule) {
      const prevMod = LEARNING_MODULES[selectedModuleIdx - 1];
      setSelectedModuleIdx(selectedModuleIdx - 1);
      const firstEx = prevMod.examples[0] ?? null;
      setSelectedExample(firstEx);
      setExampleCode(firstEx?.code ?? '');
      setExampleWrapper(firstEx?.runWrapper);
      const lastMis = prevMod.missions[prevMod.missions.length - 1] ?? null;
      setSelectedMission(lastMis);
      setActiveMode(lastMis ? 'missions' : 'lesson');
      setRevealedHints(0);
    }
  };

  const handleNextMission = () => {
    if (currentMissionIdx < currentModule.missions.length - 1) {
      handleSelectMission(currentModule.missions[currentMissionIdx + 1]);
    } else if (hasNextModule) {
      handleSelectModule(selectedModuleIdx + 1);
    } else if (onGoToExam) {
      onGoToExam();
    }
  };

  const nextMissionLabel =
    currentMissionIdx < currentModule.missions.length - 1
      ? 'Sonraki Görev'
      : hasNextModule
        ? `Modül ${LEARNING_MODULES[selectedModuleIdx + 1].number}'e Geç`
        : 'Sınav (1–10)';

  const missionCode = selectedMission
    ? (progress.savedCode[selectedMission.id] ?? selectedMission.starterCode)
    : '';

  return (
    <div className="relative">
      {/* Slide-over Curriculum Drawer (all 14 modules: 0..13) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"
            onClick={onCloseDrawer}
          />
          <aside className="relative z-50 flex h-full w-full max-w-sm flex-col border-r border-slate-800 bg-[#0d1424] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div>
                <span className="text-sm font-semibold text-white">Müfredat (Modül 0–13)</span>
                <p className="text-[11px] text-slate-400">
                  Ön hazırlık → Köprüler → Slayt → PDF Sınav
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Müfredatı kapat"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-3">
              {ALL_MODULES.map((mod, idx) => {
                const isExamArena = mod.id === 'mod-13';
                const totalItems = mod.missions.length + (mod.conceptTasks?.length ?? 0);
                const doneCount =
                  mod.missions.filter((m) => completedSet.has(m.id)).length +
                  (mod.conceptTasks?.filter((q) => completedSet.has(q.id)).length ?? 0);
                const isSelected = !isExamArena && idx === selectedModuleIdx;

                return (
                  <div key={mod.id} className="rounded-lg bg-[#0a0f1c]/70">
                    <button
                      type="button"
                      onClick={() => {
                        if (isExamArena) {
                          onCloseDrawer();
                          if (onGoToExam) onGoToExam();
                        } else {
                          handleSelectModule(idx);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                        isSelected
                          ? 'bg-cyan-500/15 font-semibold text-cyan-200'
                          : isExamArena
                            ? 'text-amber-300 hover:bg-amber-500/15'
                            : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              isExamArena ? 'text-amber-400' : 'text-cyan-400'
                            }`}
                          >
                            {mod.number}.
                          </span>
                          <span className="rounded bg-slate-800/80 px-1 py-0.2 text-[9px] font-medium text-slate-400">
                            {mod.tag}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate">{mod.title}</span>
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 font-mono text-[10px] ${
                          totalItems > 0 && doneCount === totalItems
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {totalItems > 0 && doneCount === totalItems && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {doneCount}/{totalItems}
                      </span>
                    </button>

                    {isSelected && (
                      <div className="flex flex-wrap gap-1 px-2 pb-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMode('lesson');
                            onCloseDrawer();
                          }}
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] ${
                            activeMode === 'lesson'
                              ? 'bg-slate-800 text-white'
                              : 'bg-[#0d1424] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <BookOpen className="h-3 w-3 text-cyan-400" />
                          Konu
                        </button>
                        {(mod.conceptTasks?.length ?? 0) > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMode('concepts');
                              onCloseDrawer();
                            }}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] ${
                              activeMode === 'concepts'
                                ? 'bg-indigo-500/20 text-indigo-200'
                                : 'bg-[#0d1424] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3 text-indigo-400" />
                            Sorular ({mod.conceptTasks!.length})
                          </button>
                        )}
                        {mod.examples.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleLoadExample(mod.examples[0])}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] ${
                              activeMode === 'examples'
                                ? 'bg-slate-800 text-cyan-200'
                                : 'bg-[#0d1424] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <PlayCircle className="h-3 w-3 text-cyan-400" />
                            Örnekler ({mod.examples.length})
                          </button>
                        )}
                        {mod.missions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSelectMission(mod.missions[0])}
                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] ${
                              activeMode === 'missions'
                                ? 'bg-indigo-500/20 text-indigo-200'
                                : 'bg-[#0d1424] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Code2 className="h-3 w-3 text-indigo-400" />
                            Görevler ({mod.missions.length})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Compact sub-header bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1626] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 font-mono text-xs font-semibold text-cyan-400">
            Modül {currentModule.number}
          </span>
          <span className="shrink-0 rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
            {currentModule.tag}
          </span>
          <h1 className="truncate text-sm font-medium text-slate-100">{currentModule.title}</h1>
        </div>

        <div className="flex items-center gap-1 rounded-md bg-[#0a0f1c] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveMode('lesson')}
            className={`rounded px-2.5 py-1 font-medium transition ${
              activeMode === 'lesson'
                ? 'bg-slate-700/80 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Konu
          </button>
          {hasConcepts && (
            <button
              type="button"
              onClick={() => setActiveMode('concepts')}
              className={`rounded px-2.5 py-1 font-medium transition ${
                activeMode === 'concepts'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sorular (
              {currentModule.conceptTasks!.filter((q) => completedSet.has(q.id)).length}/
              {currentModule.conceptTasks!.length})
            </button>
          )}
          {hasExamples && (
            <button
              type="button"
              onClick={() => {
                if (!selectedExample) handleLoadExample(currentModule.examples[0]);
                else setActiveMode('examples');
              }}
              className={`rounded px-2.5 py-1 font-medium transition ${
                activeMode === 'examples'
                  ? 'bg-slate-700/80 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Örnekler ({currentModule.examples.length})
            </button>
          )}
          {hasMissions && (
            <button
              type="button"
              onClick={() => {
                if (!selectedMission) handleSelectMission(currentModule.missions[0]);
                else setActiveMode('missions');
              }}
              className={`rounded px-2.5 py-1 font-medium transition ${
                activeMode === 'missions'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Görevler ({currentModule.missions.filter((m) => completedSet.has(m.id)).length}/
              {currentModule.missions.length})
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: 5-Part Slide-Style Lesson Cards */}
      {activeMode === 'lesson' && (
        <div className="mx-auto max-w-4xl space-y-4">
          {currentModule.sections.map((sec, idx) => (
            <LessonCard key={idx} section={sec} onTryCode={handleTrySlideCode} />
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleSelectModule(selectedModuleIdx - 1)}
              disabled={!hasPrevModule}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0f1626] px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-800 disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Önceki Modül
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {hasConcepts && (
                <button
                  type="button"
                  onClick={() => setActiveMode('concepts')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
                >
                  Sorulara Geç
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {hasExamples && (
                <button
                  type="button"
                  onClick={() => handleLoadExample(currentModule.examples[0])}
                  className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-cyan-500"
                >
                  Örneklere Geç
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {hasMissions && (
                <button
                  type="button"
                  onClick={() => handleSelectMission(currentModule.missions[0])}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-500"
                >
                  Görevlere Geç
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {!hasMissions && !hasConcepts && hasNextModule && (
                <button
                  type="button"
                  onClick={() => handleSelectModule(selectedModuleIdx + 1)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-500"
                >
                  Modül {LEARNING_MODULES[selectedModuleIdx + 1].number}&apos;e Geç
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODE 1B: Interactive Concept Tasks (Modül 0 & 1) */}
      {activeMode === 'concepts' && hasConcepts && (
        <div className="mx-auto max-w-4xl space-y-4">
          {currentModule.conceptTasks!.map((q, idx) => {
            const val = conceptAnswers[q.id] ?? '';
            const res = conceptResults[q.id];
            const solved = completedSet.has(q.id);
            return (
              <div key={q.id} className="rounded-xl bg-[#0f1626] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-400">
                      Soru {idx + 1}
                    </span>
                    <h3 className="text-sm font-semibold text-white">
                      <RichText text={q.title} />
                    </h3>
                    {solved && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConceptHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-1 text-[11px] text-amber-300 hover:bg-amber-500/25"
                  >
                    <Lightbulb className="h-3 w-3" />
                    İpucu
                  </button>
                </div>

                {/* 4-part structured prompt */}
                <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#0a0f1c] p-3 text-xs md:grid-cols-2">
                  <div>
                    <div className="font-semibold text-cyan-300">Görev (Ne yapacaksın?)</div>
                    <p className="mt-0.5 text-slate-200">
                      <RichText text={q.taskGoal} />
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-amber-300">Hazır Veriler</div>
                    <p className="mt-0.5 text-slate-200">
                      <RichText text={q.givenData} />
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-300">Adım Adım İstenenler</div>
                    <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-slate-300">
                      {q.stepChecklist.map((s, sIdx) => (
                        <li key={sIdx}>
                          <RichText text={s} />
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <div className="font-semibold text-emerald-300">Beklenen Sonuç</div>
                    <p className="mt-0.5 text-slate-200">
                      <RichText text={q.expectedSummary} />
                    </p>
                  </div>
                </div>

                {conceptHints[q.id] && (
                  <p className="rounded bg-amber-950/25 px-3 py-1.5 text-xs text-amber-100">
                    <RichText text={q.hint} />
                  </p>
                )}

                {q.inputType === 'choice' ? (
                  <div className="flex flex-wrap gap-2">
                    {q.choices?.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() =>
                          setConceptAnswers((prev) => ({ ...prev, [q.id]: ch }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          val === ch
                            ? 'bg-cyan-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={val}
                    onChange={(e) =>
                      setConceptAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Cevabını yaz..."
                    className="w-full max-w-xs rounded-lg bg-[#0a0f1c] px-3 py-1.5 font-mono text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleCheckConcept(q.id, q.acceptedAnswers)}
                    className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Kontrol Et
                  </button>
                  {res !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${
                        res ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {res ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Doğru!
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" /> Tekrar dene
                        </>
                      )}
                    </span>
                  )}
                </div>

                {res !== undefined && (
                  <p className="rounded-md bg-[#0a0f1c] px-3 py-2 text-xs text-slate-300">
                    <RichText text={q.explanation} />
                  </p>
                )}
              </div>
            );
          })}

          {hasNextModule && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => handleSelectModule(selectedModuleIdx + 1)}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Modül {LEARNING_MODULES[selectedModuleIdx + 1].number}&apos;e Geç
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Full-width 55/45 Examples Workspace */}
      {activeMode === 'examples' && selectedExample && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {currentModule.examples.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleLoadExample(ex)}
                  className={`rounded-md px-2.5 py-1 text-xs transition ${
                    selectedExample.id === ex.id
                      ? 'bg-cyan-500/20 font-medium text-cyan-200'
                      : 'bg-[#0f1626] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {ex.title}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevExample}
                title="Önceki örnek"
                className="inline-flex items-center gap-1 rounded-md bg-[#0f1626] px-2 py-1 text-xs text-slate-300 transition hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNextExample}
                className="inline-flex items-center gap-1 rounded-md bg-cyan-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-cyan-500"
              >
                {currentExampleIdx >= 0 && currentExampleIdx < currentModule.examples.length - 1
                  ? 'Sonraki Örnek'
                  : hasMissions
                    ? 'Görevlere Geç'
                    : 'Sonraki Modül'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <IdeWorkspace
            editorKey={selectedExample.id}
            code={exampleCode}
            onCodeChange={setExampleCode}
            runWrapper={exampleWrapper}
            editorTitle={selectedExample.title}
            extraHeaderActions={
              <button
                type="button"
                onClick={() => setExampleCode(selectedExample.code)}
                title="Örneği sıfırla"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            }
          />
        </div>
      )}

      {/* MODE 3: 4-Part Structured Mission + Full-width 55/45 IDE */}
      {activeMode === 'missions' && selectedMission && (
        <div className="space-y-2.5">
          <div className="rounded-lg bg-[#0f1626] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <select
                  value={selectedMission.id}
                  onChange={(e) => {
                    const found = currentModule.missions.find((m) => m.id === e.target.value);
                    if (found) handleSelectMission(found);
                  }}
                  className="rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs font-medium text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {currentModule.missions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {completedSet.has(m.id) ? '✓ ' : ''}
                      {m.title}
                    </option>
                  ))}
                </select>
                <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                  {selectedMission.usesBadge}
                </span>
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
                  onClick={() => onSaveCode(selectedMission.id, selectedMission.solutionCode)}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300"
                >
                  <Eye className="h-3 w-3" />
                  Çözüm
                </button>
                <button
                  type="button"
                  onClick={() => onSaveCode(selectedMission.id, selectedMission.starterCode)}
                  title="Şablona dön"
                  className="rounded-md bg-slate-800 p-1 text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <div className="ml-1 flex items-center gap-1 border-l border-slate-800 pl-2">
                  <button
                    type="button"
                    onClick={handlePrevMission}
                    disabled={currentMissionIdx === 0 && !hasPrevModule}
                    title="Önceki görev"
                    className="rounded-md bg-[#0a0f1c] p-1 text-slate-300 transition hover:bg-slate-800 disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMission}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-600/90 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-500"
                  >
                    {nextMissionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* 4-part crystal-clear mission prompt (never hidden!) */}
            <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#0a0f1c] p-3 text-xs md:grid-cols-4">
              <div>
                <div className="font-semibold text-cyan-300">Görev (Ne yapacaksın?)</div>
                <p className="mt-0.5 leading-relaxed text-slate-200">
                  <RichText text={selectedMission.taskGoal} />
                </p>
              </div>
              <div>
                <div className="font-semibold text-amber-300">Hazır Veriler</div>
                <p className="mt-0.5 leading-relaxed text-slate-200">
                  <RichText text={selectedMission.givenData} />
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-300">Adım Adım İstenenler</div>
                <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-slate-300">
                  {selectedMission.stepChecklist.map((s, i) => (
                    <li key={i}>
                      <RichText text={s} />
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <div className="font-semibold text-emerald-300">Beklenen Sonuç</div>
                <p className="mt-0.5 font-mono text-emerald-200">
                  <RichText text={selectedMission.expectedSummary} />
                </p>
              </div>
            </div>

            {revealedHints > 0 && (
              <div className="space-y-1 rounded-md bg-amber-950/25 px-3 py-2 text-xs text-amber-100">
                {selectedMission.hints.slice(0, revealedHints).map((h, i) => (
                  <div key={i}>
                    <strong className="text-amber-300">İpucu {i + 1}:</strong>{' '}
                    <RichText text={h} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <IdeWorkspace
            editorKey={selectedMission.id}
            code={missionCode}
            onCodeChange={(next) => onSaveCode(selectedMission.id, next)}
            validationSpec={selectedMission.validation}
            onValidationPass={() => onCompleteMission(selectedMission.id)}
            onNext={handleNextMission}
            nextLabel={nextMissionLabel}
            editorTitle={selectedMission.title}
          />
        </div>
      )}
    </div>
  );
}
