import { useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  Flame,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  generatePredictQuestion,
  PREDICT_CATEGORIES,
  type PredictQuestion,
  type PredictTargetKey,
} from '../../drills/predictGenerator';
import { generateBugHuntChallenge, type BugHuntChallenge } from '../../drills/bugHuntGenerator';
import {
  checkConceptAnswer,
  generateConceptDrill,
  type ConceptDrillQuestion,
} from '../../drills/conceptGenerator';
import {
  DEFAULT_CODING_TOPIC,
  generateSprintChallenge,
  getTopicMeta,
  SPRINT_DIFFICULTIES,
  SPRINT_TOPICS,
  type SprintChallenge,
} from '../../drills/sprintGenerator';
import type { DrillMode, SessionState, UserProgress } from '../../store/progressStore';
import { IdeWorkspace } from '../shared/IdeWorkspace';
import { RichText } from '../shared/RichText';

interface DrillViewProps {
  progress: UserProgress;
  onRecordPredict: (correct: boolean) => void;
  onRecordBugSolved: () => void;
  onRecordSprintSolved: () => void;
  onUpdateSession: (patch: Partial<SessionState>) => void;
}

export function DrillView({
  progress,
  onRecordPredict,
  onRecordBugSolved,
  onRecordSprintSolved,
  onUpdateSession,
}: DrillViewProps) {
  const initTopic =
    progress.sessionState.drillTopic &&
    SPRINT_TOPICS.includes(progress.sessionState.drillTopic)
      ? progress.sessionState.drillTopic
      : DEFAULT_CODING_TOPIC;
  const initDiff = progress.sessionState.drillDifficulty || 'Tümü';
  const initMode: DrillMode = progress.sessionState.drillMode ?? 'coding';

  const [mode, setModeState] = useState<DrillMode>(initMode);
  const setMode = (next: DrillMode) => {
    setModeState(next);
    onUpdateSession({ drillMode: next });
  };

  // --- Mode 1: 14-Module Infinite Practice (Concept for Modül 0–1, Code for Modül 2–13) ---
  const [sprintTopic, setSprintTopic] = useState<string>(initTopic);
  const [sprintDiff, setSprintDiff] = useState<string>(initDiff);
  const [sprint, setSprint] = useState<SprintChallenge>(() =>
    generateSprintChallenge(
      getTopicMeta(initTopic).kind === 'code' ? initTopic : DEFAULT_CODING_TOPIC,
      initDiff,
    ),
  );
  const [sprintCode, setSprintCode] = useState<string>(sprint.starterCode);
  const [sprintHints, setSprintHints] = useState(0);
  const [sprintSolvedCurrent, setSprintSolvedCurrent] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);

  // Concept drill state (for Modül 0 & Modül 1)
  const [conceptQ, setConceptQ] = useState<ConceptDrillQuestion>(() => {
    const meta = getTopicMeta(initTopic);
    return generateConceptDrill(meta.moduleNumber === 1 ? 1 : 0);
  });
  const [conceptInput, setConceptInput] = useState('');
  const [conceptResult, setConceptResult] = useState<boolean | undefined>(undefined);
  const [conceptHintOpen, setConceptHintOpen] = useState(false);
  const [conceptSolvedCurrent, setConceptSolvedCurrent] = useState(false);

  const currentTopicMeta = getTopicMeta(sprintTopic);

  const handleNewSprint = (topic = sprintTopic, diff = sprintDiff) => {
    const meta = getTopicMeta(topic);
    if (meta.kind === 'concept' && (meta.moduleNumber === 0 || meta.moduleNumber === 1)) {
      setConceptQ(generateConceptDrill(meta.moduleNumber));
      setConceptInput('');
      setConceptResult(undefined);
      setConceptHintOpen(false);
      setConceptSolvedCurrent(false);
      return;
    }
    const next = generateSprintChallenge(topic, diff);
    setSprint(next);
    setSprintCode(next.starterCode);
    setSprintHints(0);
    setSprintSolvedCurrent(false);
  };

  const handleCheckConcept = () => {
    const ok = checkConceptAnswer(conceptQ, conceptInput);
    setConceptResult(ok);
    if (ok && !conceptSolvedCurrent) {
      setConceptSolvedCurrent(true);
      onRecordSprintSolved();
    }
  };

  // --- Mode 2: Register & Flag Predict ---
  const [predictCat, setPredictCat] = useState<string>('Tümü (Karışık)');
  const [question, setQuestion] = useState<PredictQuestion>(() => generatePredictQuestion());
  const [answers, setAnswers] = useState<Partial<Record<PredictTargetKey, string>>>({});
  const [predictChecked, setPredictChecked] = useState(false);
  const [predictCorrect, setPredictCorrect] = useState(false);
  const [showPredictDebugger, setShowPredictDebugger] = useState(false);

  const handleNewPredict = (cat = predictCat) => {
    setQuestion(generatePredictQuestion(cat));
    setAnswers({});
    setPredictChecked(false);
    setPredictCorrect(false);
    setShowPredictDebugger(false);
  };

  const handleCheckPredict = () => {
    if (predictChecked) return;
    const allRight = question.askTargets.every((k) => {
      const raw = (answers[k] ?? '').trim();
      if (raw === '') return false;
      const parsed = raw.toLowerCase().endsWith('h')
        ? parseInt(raw.slice(0, -1), 16)
        : Number(raw);
      return !Number.isNaN(parsed) && parsed === question.expected[k];
    });
    setPredictChecked(true);
    setPredictCorrect(allRight);
    onRecordPredict(allRight);
  };

  // --- Mode 3: Bug Hunt ---
  const [bugChallenge, setBugChallenge] = useState<BugHuntChallenge>(() =>
    generateBugHuntChallenge(),
  );
  const [bugCode, setBugCode] = useState<string>(bugChallenge.buggyCode);
  const [bugHintOpen, setBugHintOpen] = useState(false);
  const [bugSolvedCurrent, setBugSolvedCurrent] = useState(false);

  const handleNewBug = () => {
    const next = generateBugHuntChallenge();
    setBugChallenge(next);
    setBugCode(next.buggyCode);
    setBugHintOpen(false);
    setBugSolvedCurrent(false);
  };

  const stats = progress.drillStats;

  return (
    <div className="space-y-2.5">
      {/* Minimal single-row mode bar + subtle counters */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1626] px-3 py-2">
        <div className="flex items-center gap-1 rounded-md bg-[#0a0f1c] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('coding')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium transition ${
              mode === 'coding'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Modül Pratiği ({stats.sprintSolved})
          </button>
          <button
            type="button"
            onClick={() => setMode('predict')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium transition ${
              mode === 'predict'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            Tahmin ({stats.predictCorrect}/{stats.predictTotal})
          </button>
          <button
            type="button"
            onClick={() => setMode('bughunt')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium transition ${
              mode === 'bughunt'
                ? 'bg-rose-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bug className="h-3.5 w-3.5" />
            Bug Avı ({stats.bugHuntSolved})
          </button>
        </div>

        <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-300">
          <Flame className="h-3.5 w-3.5" />
          Seri: {stats.streak}
        </span>
      </div>

      {/* MODE 1: 14-MODULE INFINITE PRACTICE */}
      {mode === 'coding' && (
        <div className="space-y-2.5">
          {/* Topic (Modül 0–13 + Karışık) & Difficulty bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1626] px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sprintTopic}
                onChange={(e) => {
                  const nextTopic = e.target.value;
                  setSprintTopic(nextTopic);
                  onUpdateSession({ drillTopic: nextTopic });
                  handleNewSprint(nextTopic, sprintDiff);
                }}
                className="max-w-full rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs font-medium text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {SPRINT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              {currentTopicMeta.kind === 'code' && (
                <div className="flex rounded-md bg-[#0a0f1c] p-0.5 text-[11px]">
                  {SPRINT_DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setSprintDiff(d);
                        onUpdateSession({ drillDifficulty: d });
                        handleNewSprint(sprintTopic, d);
                      }}
                      className={`rounded px-2 py-0.5 font-medium transition ${
                        sprintDiff === d
                          ? 'bg-slate-700/90 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGuideOpen((v) => !v)}
                className="rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs text-cyan-300 hover:bg-slate-800"
              >
                {guideOpen ? 'Özeti Gizle' : 'Konu Özeti'}
              </button>
              <button
                type="button"
                onClick={() => handleNewSprint()}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Yeni Soru
              </button>
            </div>
          </div>

          {/* Slim Topic Micro-Guide matching Curriculum tags */}
          {guideOpen && (
            <div className="rounded-lg bg-[#0d1424] px-3 py-2 text-xs text-slate-300">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                  {currentTopicMeta.tag}
                </span>
                <span className="leading-relaxed">
                  <RichText text={currentTopicMeta.shortGuide} />
                </span>
              </div>
              <div className="font-mono text-[11px] text-cyan-300/90">
                {currentTopicMeta.syntaxSnippet}
              </div>
            </div>
          )}

          {/* Modül 0 & Modül 1: Interactive 4-part Concept Question Card */}
          {currentTopicMeta.kind === 'concept' ? (
            <div className="mx-auto max-w-4xl space-y-3 rounded-xl bg-[#0f1626] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                    {conceptQ.moduleTag}
                  </span>
                  <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                    {conceptQ.usesBadge}
                  </span>
                  <h3 className="text-sm font-semibold text-white">
                    <RichText text={conceptQ.title} />
                  </h3>
                  {conceptSolvedCurrent && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                </div>
                <button
                  type="button"
                  onClick={() => setConceptHintOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25"
                >
                  <Lightbulb className="h-3 w-3" />
                  İpucu
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#0a0f1c] p-3 text-xs md:grid-cols-2">
                <div>
                  <div className="font-semibold text-cyan-300">Görev (Ne yapacaksın?)</div>
                  <p className="mt-0.5 text-slate-200">
                    <RichText text={conceptQ.taskGoal} />
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-amber-300">Hazır Veriler</div>
                  <p className="mt-0.5 text-slate-200">
                    <RichText text={conceptQ.givenData} />
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-300">Adım Adım İstenenler</div>
                  <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-slate-300">
                    {conceptQ.stepChecklist.map((s, idx) => (
                      <li key={idx}>
                        <RichText text={s} />
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <div className="font-semibold text-emerald-300">Beklenen Sonuç</div>
                  <p className="mt-0.5 text-slate-200">
                    <RichText text={conceptQ.expectedSummary} />
                  </p>
                </div>
              </div>

              {conceptHintOpen && (
                <p className="rounded bg-amber-950/25 px-3 py-1.5 text-xs text-amber-100">
                  <RichText text={conceptQ.hint} />
                </p>
              )}

              {conceptQ.inputType === 'choice' ? (
                <div className="flex flex-wrap gap-2">
                  {conceptQ.choices?.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setConceptInput(ch)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        conceptInput === ch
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
                  value={conceptInput}
                  onChange={(e) => setConceptInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCheckConcept();
                  }}
                  placeholder="Cevabını yaz..."
                  className="w-full max-w-xs rounded-lg bg-[#0a0f1c] px-3 py-1.5 font-mono text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCheckConcept}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                >
                  Kontrol Et
                </button>
                <button
                  type="button"
                  onClick={() => handleNewSprint()}
                  className="rounded-md bg-cyan-600/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-cyan-500"
                >
                  Sonraki Soru →
                </button>
                {conceptResult !== undefined && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      conceptResult ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {conceptResult ? (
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

              {conceptResult !== undefined && (
                <p className="rounded-md bg-[#0a0f1c] px-3 py-2 text-xs text-slate-300">
                  <RichText text={conceptQ.explanation} />
                </p>
              )}
            </div>
          ) : (
            /* Modül 2–13: Always-visible 4-part mission card + IDE Workspace */
            <>
              <div className="space-y-2.5 rounded-lg bg-[#0f1626] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                      {sprint.moduleTag}
                    </span>
                    <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-purple-300">
                      {sprint.usesBadge}
                    </span>
                    <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                      {sprint.difficulty}
                    </span>
                    <span className="text-sm font-semibold text-white">
                      <RichText text={sprint.title} />
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSprintHints((h) => Math.min(3, h + 1))}
                      disabled={sprintHints >= 3}
                      className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 disabled:opacity-40"
                    >
                      <Lightbulb className="h-3 w-3" />
                      İpucu ({sprintHints}/3)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSprintCode(sprint.solutionCode)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300"
                    >
                      <Eye className="h-3 w-3" />
                      Çözüm
                    </button>
                    <button
                      type="button"
                      onClick={() => setSprintCode(sprint.starterCode)}
                      title="Şablona dön"
                      className="rounded-md bg-slate-800 p-1 text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Always-visible 4-part structured mission prompt */}
                <div className="grid grid-cols-1 gap-2 rounded-lg bg-[#0a0f1c] p-3 text-xs md:grid-cols-4">
                  <div>
                    <div className="font-semibold text-cyan-300">Görev (Ne yapacaksın?)</div>
                    <p className="mt-0.5 leading-relaxed text-slate-200">
                      <RichText text={sprint.taskGoal} />
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-amber-300">Hazır Veriler</div>
                    <p className="mt-0.5 leading-relaxed text-slate-200">
                      <RichText text={sprint.givenData} />
                    </p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-300">Adım Adım İstenenler</div>
                    <ol className="mt-0.5 list-decimal space-y-0.5 pl-4 text-slate-300">
                      {sprint.stepChecklist.map((s, i) => (
                        <li key={i}>
                          <RichText text={s} />
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <div className="font-semibold text-emerald-300">Beklenen Sonuç</div>
                    <p className="mt-0.5 font-mono text-emerald-200">
                      <RichText text={sprint.expectedSummary} />
                    </p>
                  </div>
                </div>

                {sprintHints > 0 && (
                  <div className="space-y-1 rounded-md bg-amber-950/25 px-3 py-2 text-xs text-amber-100">
                    {sprint.hints.slice(0, sprintHints).map((h, i) => (
                      <div key={i}>
                        <strong className="text-amber-300">İpucu {i + 1}:</strong>{' '}
                        <RichText text={h} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <IdeWorkspace
                editorKey={sprint.id}
                code={sprintCode}
                onCodeChange={setSprintCode}
                validationSpec={sprint.validation}
                onValidationPass={() => {
                  if (!sprintSolvedCurrent) {
                    setSprintSolvedCurrent(true);
                    onRecordSprintSolved();
                  }
                }}
                onNext={() => handleNewSprint()}
                nextLabel="Sonraki Soru"
                editorTitle={`Modül ${sprint.moduleNumber} · ${sprint.usesBadge}`}
              />
            </>
          )}
        </div>
      )}

      {/* MODE 2: REGISTER & FLAG PREDICT */}
      {mode === 'predict' && (
        <div className="space-y-3">
          <div className="rounded-lg bg-[#0f1626] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <select
                value={predictCat}
                onChange={(e) => {
                  setPredictCat(e.target.value);
                  handleNewPredict(e.target.value);
                }}
                className="rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                {PREDICT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleNewPredict()}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3 py-1 text-xs font-medium text-white hover:bg-cyan-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Yeni Soru
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                    {question.moduleLabel}
                  </span>
                  <h2 className="text-sm font-semibold text-white">
                    <RichText text={question.title} />
                  </h2>
                </div>
                <pre className="mt-2 rounded-lg bg-[#090e1a] p-4 font-mono text-sm leading-relaxed text-sky-200">
                  {question.code}
                </pre>
              </div>

              <div className="flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  {question.askTargets.map((target) => {
                    const isFlag = target === 'CF' || target === 'ZF' || target === 'SF';
                    const val = answers[target] ?? '';
                    const truth = question.expected[target];
                    const parsed = val.toLowerCase().endsWith('h')
                      ? parseInt(val.slice(0, -1), 16)
                      : Number(val);
                    const isRight = predictChecked && val.trim() !== '' && parsed === truth;

                    return (
                      <div
                        key={target}
                        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${
                          predictChecked
                            ? isRight
                              ? 'bg-emerald-950/35'
                              : 'bg-rose-950/35'
                            : 'bg-[#0a0f1c]'
                        }`}
                      >
                        <span className="font-mono text-sm font-bold text-amber-300">
                          {target}
                        </span>

                        {isFlag ? (
                          <div className="flex gap-1.5">
                            {(['0', '1'] as const).map((bit) => (
                              <button
                                key={bit}
                                type="button"
                                disabled={predictChecked}
                                onClick={() => setAnswers((a) => ({ ...a, [target]: bit }))}
                                className={`h-8 w-12 rounded-md font-mono text-xs font-bold transition ${
                                  val === bit
                                    ? 'bg-cyan-600 text-white'
                                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                }`}
                              >
                                {bit}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <input
                            type="text"
                            disabled={predictChecked}
                            value={val}
                            onChange={(e) =>
                              setAnswers((a) => ({ ...a, [target]: e.target.value }))
                            }
                            placeholder="dec veya hex"
                            className="w-36 rounded-md bg-slate-800/80 px-2.5 py-1 font-mono text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400"
                          />
                        )}

                        {predictChecked && (
                          <span className="font-mono text-xs text-emerald-300">
                            {truth}
                            {!isFlag && ` (${truth.toString(16).toUpperCase()}h)`}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!predictChecked ? (
                  <button
                    type="button"
                    onClick={handleCheckPredict}
                    className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    Kontrol Et
                  </button>
                ) : (
                  <div
                    className={`rounded-lg p-3 text-xs ${
                      predictCorrect
                        ? 'bg-emerald-950/35 text-emerald-100'
                        : 'bg-rose-950/35 text-rose-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {predictCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          <span>Doğru!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-rose-400" />
                          <span>Yanlış</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-slate-200">
                      <RichText text={question.explanation} />
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPredictDebugger((v) => !v)}
                        className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-slate-700"
                      >
                        {showPredictDebugger ? 'Gizle' : 'Adım Adım İzle'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNewPredict()}
                        className="rounded-md bg-cyan-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-cyan-500"
                      >
                        Sonraki →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {showPredictDebugger && (
            <IdeWorkspace
              editorKey={question.id}
              code={question.code}
              onCodeChange={() => {}}
              editorTitle="Doğrulama"
              editorHeightClass="h-[240px]"
            />
          )}
        </div>
      )}

      {/* MODE 3: BUG HUNT */}
      {mode === 'bughunt' && (
        <div className="space-y-2.5">
          <div className="rounded-lg bg-[#0f1626] px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="rounded bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                  {bugChallenge.moduleLabel}
                </span>
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                  {bugChallenge.trapType}
                </span>
                <span className="text-sm font-semibold text-white">
                  <RichText text={bugChallenge.title} />
                </span>
                <span className="truncate text-xs text-slate-400">
                  <RichText text={bugChallenge.symptom} />
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBugHintOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25"
                >
                  <Lightbulb className="h-3 w-3" />
                  İpucu
                </button>
                <button
                  type="button"
                  onClick={() => setBugCode(bugChallenge.fixedCode)}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-cyan-300"
                >
                  <Eye className="h-3 w-3" />
                  Çözüm
                </button>
                <button
                  type="button"
                  onClick={handleNewBug}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-rose-500"
                >
                  <RefreshCw className="h-3 w-3" />
                  Yeni Hata
                </button>
              </div>
            </div>
            {bugHintOpen && (
              <p className="mt-2 rounded bg-amber-950/25 px-2.5 py-1.5 text-xs text-amber-200">
                <RichText text={bugChallenge.hint} />
              </p>
            )}
          </div>

          <IdeWorkspace
            editorKey={bugChallenge.id}
            code={bugCode}
            onCodeChange={setBugCode}
            validationSpec={bugChallenge.validation}
            onValidationPass={() => {
              if (!bugSolvedCurrent) {
                setBugSolvedCurrent(true);
                onRecordBugSolved();
              }
            }}
            onNext={handleNewBug}
            nextLabel="Sonraki Hata"
            editorTitle={`${bugChallenge.moduleLabel} · ${bugChallenge.trapType}`}
          />
        </div>
      )}
    </div>
  );
}
