import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  StepForward,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  assemble,
  Emulator8086,
  validateExercise,
  type CompiledProgram,
  type Diagnostic,
  type ExecutionState,
  type ExerciseValidationSpec,
  type ValidationReport,
} from '../../engine';
import { CodeEditor } from '../editor/CodeEditor';
import { RegisterPanel } from '../debugger/RegisterPanel';
import { FlagPanel } from '../debugger/FlagPanel';
import { MemoryPanel } from '../debugger/MemoryPanel';
import { StackPanel } from '../debugger/StackPanel';
import { DosTerminal } from '../debugger/DosTerminal';
import { RichText } from './RichText';

interface IdeWorkspaceProps {
  code: string;
  onCodeChange: (next: string) => void;
  editorKey?: string | number;
  validationSpec?: ExerciseValidationSpec;
  onValidationPass?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  editorTitle?: string;
  extraHeaderActions?: React.ReactNode;
  editorHeightClass?: string;
  runWrapper?: { prefix: string; suffix: string };
}

export function IdeWorkspace({
  code,
  onCodeChange,
  editorKey,
  validationSpec,
  onValidationPass,
  onNext,
  nextLabel = 'Sonraki',
  editorTitle = 'Kod',
  extraHeaderActions,
  editorHeightClass = 'h-[calc(100vh-205px)] min-h-[380px]',
  runWrapper,
}: IdeWorkspaceProps) {
  const effectiveWrapper = runWrapper ?? validationSpec?.testWrapper;
  const prefixLineCount = effectiveWrapper?.prefix
    ? effectiveWrapper.prefix.replace(/\r\n/g, '\n').split('\n').length
    : 0;

  const wrapForRun = useCallback(
    (src: string) =>
      effectiveWrapper
        ? `${effectiveWrapper.prefix}\n${src}\n${effectiveWrapper.suffix}`
        : src,
    [effectiveWrapper],
  );

  const remapLine = useCallback(
    (line: number | null) =>
      line === null ? null : prefixLineCount > 0 ? Math.max(1, line - prefixLineCount) : line,
    [prefixLineCount],
  );

  const remapDiagnostics = useCallback(
    (list: Diagnostic[]) =>
      prefixLineCount > 0
        ? list.map((d) => ({ ...d, line: Math.max(1, d.line - prefixLineCount) }))
        : list,
    [prefixLineCount],
  );
  const cpuRef = useRef<Emulator8086 | null>(null);
  const compiledRef = useRef<CompiledProgram | null>(null);
  const playTimerRef = useRef<number | null>(null);
  const resumeModeRef = useRef<'run' | 'play' | 'step' | null>(null);

  const [execState, setExecState] = useState<ExecutionState | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(450);
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [codeDirtySinceCompile, setCodeDirtySinceCompile] = useState(true);
  const [scrollToActiveKey, setScrollToActiveKey] = useState(0);

  const stopPlayback = useCallback(() => {
    if (playTimerRef.current !== null) {
      window.clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const handleCodeChange = useCallback(
    (next: string) => {
      stopPlayback();
      onCodeChange(next);
      setCodeDirtySinceCompile(true);
      setValidationReport(null);
    },
    [onCodeChange, stopPlayback],
  );

  const prevCodePropRef = useRef(code);
  useEffect(() => {
    if (prevCodePropRef.current !== code) {
      prevCodePropRef.current = code;
      stopPlayback();
      setCodeDirtySinceCompile(true);
      setValidationReport(null);
      const compiled = assemble(wrapForRun(code));
      compiledRef.current = compiled;
      if (compiled.ok) {
        const cpu = new Emulator8086(compiled);
        cpuRef.current = cpu;
        setDiagnostics(remapDiagnostics(compiled.diagnostics));
        setExecState(cpu.getState());
        setCodeDirtySinceCompile(false);
      } else {
        cpuRef.current = null;
        setDiagnostics(remapDiagnostics(compiled.diagnostics));
        setExecState(null);
      }
    }
  }, [code, stopPlayback, wrapForRun, remapDiagnostics]);

  useEffect(() => {
    const compiled = assemble(wrapForRun(code));
    compiledRef.current = compiled;
    setDiagnostics(remapDiagnostics(compiled.diagnostics));
    if (compiled.ok) {
      const cpu = new Emulator8086(compiled);
      cpuRef.current = cpu;
      setExecState(cpu.getState());
      setCodeDirtySinceCompile(false);
    } else {
      cpuRef.current = null;
      setExecState(null);
    }
    return () => stopPlayback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ensureCompiledCpu = useCallback(
    (forceReset = false): Emulator8086 | null => {
      if (codeDirtySinceCompile || forceReset || !cpuRef.current) {
        const compiled = assemble(wrapForRun(code));
        compiledRef.current = compiled;
        setDiagnostics(remapDiagnostics(compiled.diagnostics));
        setCodeDirtySinceCompile(false);
        if (!compiled.ok) {
          cpuRef.current = null;
          setExecState(null);
          return null;
        }
        const cpu = new Emulator8086(compiled);
        cpuRef.current = cpu;
        setExecState(cpu.getState());
        return cpu;
      }
      return cpuRef.current;
    },
    [code, codeDirtySinceCompile, wrapForRun, remapDiagnostics],
  );

  const handleRun = () => {
    stopPlayback();
    resumeModeRef.current = 'run';
    const cpu = ensureCompiledCpu(true);
    if (!cpu) return;
    const state = cpu.run();
    setExecState(state);
    if (!state.waitingForInput) {
      resumeModeRef.current = null;
    }
    if (state.error) {
      setDiagnostics([state.error]);
    }
  };

  const handleStep = useCallback(() => {
    const cpu = ensureCompiledCpu(false);
    if (!cpu) return;
    if (cpu.getState().waitingForInput) return;
    if (cpu.getState().halted) {
      cpu.reset();
    }
    resumeModeRef.current = 'step';
    const state = cpu.step(true);
    setExecState(state);
    setScrollToActiveKey((k) => k + 1);
    if (state.error) {
      setDiagnostics([state.error]);
      stopPlayback();
    } else if (state.halted) {
      stopPlayback();
    }
  }, [ensureCompiledCpu, stopPlayback]);

  const handleStepBack = () => {
    stopPlayback();
    resumeModeRef.current = null;
    if (!cpuRef.current || !cpuRef.current.canStepBack()) return;
    const state = cpuRef.current.stepBack();
    setExecState(state);
    setScrollToActiveKey((k) => k + 1);
    setDiagnostics([]);
  };

  const handleReset = () => {
    stopPlayback();
    resumeModeRef.current = null;
    setValidationReport(null);
    ensureCompiledCpu(true);
  };

  const handleSubmitInput = useCallback(
    (text: string) => {
      const cpu = cpuRef.current;
      if (!cpu) return;
      let next = cpu.provideInput(text);
      if (next.error) {
        setExecState(next);
        setDiagnostics([next.error]);
        resumeModeRef.current = null;
        return;
      }
      if (resumeModeRef.current === 'run' && !next.halted) {
        next = cpu.run();
        if (!next.waitingForInput) {
          resumeModeRef.current = null;
        }
        if (next.error) {
          setDiagnostics([next.error]);
        }
      } else if (resumeModeRef.current === 'play' && !next.halted && !next.waitingForInput) {
        setIsPlaying(true);
      } else {
        resumeModeRef.current = null;
      }
      setExecState(next);
      setScrollToActiveKey((k) => k + 1);
    },
    [],
  );

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    const cpu = ensureCompiledCpu(false);
    if (!cpu) return;
    if (cpu.getState().halted) {
      cpu.reset();
      setExecState(cpu.getState());
    }
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!isPlaying) return;
    playTimerRef.current = window.setInterval(() => {
      const cpu = cpuRef.current;
      if (!cpu) {
        stopPlayback();
        return;
      }
      const next = cpu.step(true);
      setExecState(next);
      setScrollToActiveKey((k) => k + 1);
      if (next.waitingForInput) {
        resumeModeRef.current = 'play';
        stopPlayback();
      } else if (next.error) {
        setDiagnostics([next.error]);
        stopPlayback();
      } else if (next.halted) {
        stopPlayback();
      }
    }, speedMs);

    return () => {
      if (playTimerRef.current !== null) {
        window.clearInterval(playTimerRef.current);
        playTimerRef.current = null;
      }
    };
  }, [isPlaying, speedMs, stopPlayback]);

  const handleValidate = () => {
    if (!validationSpec) return;
    stopPlayback();
    const report = validateExercise(code, validationSpec);
    setValidationReport(report);
    compiledRef.current = report.compiled;
    setCodeDirtySinceCompile(false);

    if (!report.compiled.ok) {
      setDiagnostics(report.compiled.diagnostics);
      setExecState(null);
      return;
    }

    if (report.execution) {
      setExecState(report.execution);
      setDiagnostics(report.execution.error ? [report.execution.error] : []);
    }

    if (report.passed && onValidationPass) {
      onValidationPass();
    }
  };

  const errorLines = useMemo(() => diagnostics.map((d) => d.line), [diagnostics]);
  const activeLine = remapLine(execState?.currentLine ?? execState?.lastExecutedLine ?? null);
  const dataSymbols = compiledRef.current?.dataSymbols ?? [];

  const emptyRegs = {
    AX: 0,
    BX: 0,
    CX: 0,
    DX: 0,
    SI: 0,
    DI: 0,
    BP: 0,
    SP: 0x100,
    DS: 0,
    ES: 0,
    SS: 0x900,
    CS: 0x800,
    IP: 0,
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[55fr_45fr]">
      {/* Left 55%: Editor + Single-Row Toolbar + Diagnostics + Validation */}
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="overflow-hidden rounded-lg bg-[#0c1220] ring-1 ring-slate-800/80">
          {/* Single sleek toolbar row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0f1626] px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-xs font-medium text-slate-300">{editorTitle}</span>
              {effectiveWrapper && (
                <span
                  title="Bu parça test ve çalıştırma için arka planda görünmez bir şablonla sarılır."
                  className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300"
                >
                  İzole Parça
                </span>
              )}
              {execState?.lastMacroName && (
                <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-mono text-[10px] text-purple-300">
                  {execState.lastMacroName}
                </span>
              )}
              {extraHeaderActions}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-500"
              >
                <Zap className="h-3.5 w-3.5" />
                Çalıştır
              </button>
              <button
                type="button"
                onClick={handleStep}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-cyan-300 transition hover:bg-slate-700"
              >
                <StepForward className="h-3.5 w-3.5" />
                Adım
              </button>
              <button
                type="button"
                onClick={handleStepBack}
                disabled={!cpuRef.current?.canStepBack()}
                title="Geri adım"
                className="rounded-md bg-slate-800 p-1 text-slate-300 transition hover:bg-slate-700 disabled:opacity-35"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                title="Yavaş oynat"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                  isPlaying
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              {isPlaying && (
                <div className="flex items-center gap-1 rounded-md bg-[#0a0f1c] px-1.5 py-0.5 text-[10px] text-slate-400">
                  <Timer className="h-3 w-3 text-amber-300" />
                  <input
                    type="range"
                    min={120}
                    max={1200}
                    step={60}
                    value={1320 - speedMs}
                    onChange={(e) => setSpeedMs(1320 - Number(e.target.value))}
                    className="h-1 w-14 accent-amber-400"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={handleReset}
                title="Sıfırla"
                className="rounded-md bg-slate-800 p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              {validationSpec && (
                <button
                  type="button"
                  onClick={handleValidate}
                  className="ml-1 inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-500"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Doğrula
                </button>
              )}
            </div>
          </div>

          <CodeEditor
            key={editorKey}
            value={code}
            onChange={handleCodeChange}
            activeLine={activeLine}
            errorLines={errorLines}
            scrollToActiveKey={scrollToActiveKey}
            heightClass={editorHeightClass}
          />
        </div>

        {/* Minimal Turkish Diagnostics */}
        {diagnostics.length > 0 && (
          <div className="space-y-1.5 rounded-lg bg-rose-950/30 p-3 text-xs">
            {diagnostics.map((d, idx) => (
              <div key={`${d.code}-${d.line}-${idx}`} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <div>
                  <span className="font-mono font-semibold text-rose-300">Satır {d.line}: </span>
                  <span className="font-medium text-rose-100">{d.title}</span>
                  <p className="mt-0.5 text-slate-300">
                    <RichText text={d.message} />
                  </p>
                  <p className="mt-0.5 text-emerald-300">
                    <RichText text={d.suggestion} />
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Minimal Validation Results */}
        {validationReport && (
          <div
            className={`rounded-lg px-3 py-2.5 text-xs ${
              validationReport.passed ? 'bg-emerald-950/35' : 'bg-amber-950/25'
            }`}
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-semibold">
              <div className="flex items-center gap-1.5">
                {validationReport.passed ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">Tüm kontroller geçti</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-amber-400" />
                    <span className="text-amber-300">Bazı kontroller başarısız</span>
                  </>
                )}
              </div>
              {validationReport.passed && onNext && (
                <button
                  type="button"
                  onClick={onNext}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  {nextLabel} →
                </button>
              )}
            </div>
            <ul className="space-y-1">
              {validationReport.checks.map((c) => (
                <li key={c.id} className="flex items-start gap-1.5">
                  {c.passed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <span className={c.passed ? 'text-slate-300' : 'text-rose-200'}>
                    <strong className="font-medium">{c.label}:</strong>{' '}
                    <RichText text={c.detail} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right 45%: Compact Debugger Stack (Registers + Flags ALWAYS visible above fold!) */}
      <div className="flex min-w-0 flex-col gap-2.5">
        <RegisterPanel
          registers={execState?.registers ?? emptyRegs}
          changedRegisters={execState?.changedRegisters ?? []}
        />

        <FlagPanel
          flags={execState?.flags ?? { CF: 0, ZF: 0, SF: 0, OF: 0, PF: 0 }}
          changedFlags={execState?.changedFlags ?? []}
          lastFlagReason={execState?.lastFlagReason ?? null}
        />

        {(compiledRef.current?.metadata.instructionsUsed.includes('IN') ||
          compiledRef.current?.metadata.instructionsUsed.includes('OUT')) &&
          execState && (
            <section className="rounded-lg bg-[#0f1626] px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium uppercase tracking-wider text-slate-400">
                  Sanal I/O Portları (Mock)
                </span>
                <span className="text-slate-500">IN / OUT</span>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                {[0x60, 0x64, 0x70, 0x0378, 0x02f8].map((port) => {
                  const val = execState.ports[port] ?? 0;
                  const changed = execState.changedPorts.includes(port);
                  return (
                    <span
                      key={port}
                      className={`rounded px-2 py-0.5 ${
                        changed
                          ? 'bg-cyan-500/25 font-bold text-cyan-200'
                          : 'bg-[#0a0f1c] text-slate-300'
                      }`}
                    >
                      {port.toString(16).toUpperCase().padStart(port > 255 ? 4 : 2, '0')}h=
                      {val.toString(16).toUpperCase().padStart(2, '0')}h
                    </span>
                  );
                })}
              </div>
            </section>
          )}

        <DosTerminal
          output={execState?.output ?? ''}
          halted={execState?.halted ?? false}
          exitCode={execState?.exitCode ?? null}
          stepCount={execState?.stepCount ?? 0}
          hasError={diagnostics.length > 0 || Boolean(execState?.error)}
          waitingForInput={execState?.waitingForInput ?? null}
          onSubmitInput={handleSubmitInput}
        />

        <MemoryPanel
          memory={execState?.memory ?? new Uint8Array(0)}
          symbols={dataSymbols}
          changedMemoryOffsets={execState?.changedMemoryOffsets ?? []}
        />

        <StackPanel
          stack={execState?.stack ?? []}
          sp={execState?.registers.SP ?? 0x100}
        />
      </div>
    </div>
  );
}
