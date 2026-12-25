import { assemble } from './assembler';
import { DEFAULT_MAX_STEPS, Emulator8086 } from './cpu';
import type { CompiledProgram, ExecutionState } from './types';

export interface MemoryAssertion {
  symbol: string;
  expected: number[];
  signed?: boolean;
  label?: string;
}

export interface RegisterAssertion {
  reg:
    | 'AL'
    | 'AH'
    | 'AX'
    | 'BL'
    | 'BH'
    | 'BX'
    | 'CL'
    | 'CH'
    | 'CX'
    | 'DL'
    | 'DH'
    | 'DX'
    | 'SI'
    | 'DI'
    | 'DS'
    | 'ES'
    | 'SS'
    | 'CS';
  expected: number;
  signed?: boolean;
}

export interface SymbolAssertion {
  name: string;
  elementSize?: 1 | 2 | 4 | 8 | 10;
  minCount?: number;
}

export interface PortAssertion {
  port: number;
  value: number;
}

export interface TestWrapper {
  prefix: string;
  suffix: string;
}

export interface ExerciseValidationSpec {
  /** Expected DOS terminal output (normalized CRLF -> LF). Use `null` if no screen output required. */
  expectedOutput?: string | null;
  /** Require empty screen output */
  expectNoOutput?: boolean;
  /** Expected final RAM array/variable values */
  expectedMemory?: MemoryAssertion[];
  /** Expected final register values (useful for Module 0–1 mini missions) */
  expectedRegisters?: RegisterAssertion[];
  /** Expected final CPU flags (useful for Module 5, 6 & Interrupt CLI/STI tasks) */
  expectedFlags?: Partial<Record<'CF' | 'ZF' | 'SF' | 'OF' | 'PF' | 'IF', 0 | 1>>;
  /** Expected final virtual I/O port values (useful for Module 12 IN/OUT tasks) */
  expectedPorts?: PortAssertion[];
  /** Required .data symbol declarations (useful for Module 4 data-only tasks) */
  requireSymbols?: SymbolAssertion[];
  /** Required directives (e.g. ['DB', 'DW', 'DUP', 'EQU', 'ORG']) */
  requireDirectives?: string[];
  /** Require Full Segment Definition (`SEGMENT`/`ENDS` + `ASSUME`) */
  requireFullSegment?: boolean;
  /** Forbid `.model small` / `.code` boilerplate in template-free beginner tasks */
  forbidTemplate?: boolean;
  /** Invisible wrapper used to run/test isolated fragments (PROC, MACRO, DB/DW, INT 21h) */
  testWrapper?: TestWrapper;
  /** Require .model small + DS setup + INT 21h/4Ch */
  requireTemplate?: boolean;
  /** Required macro names (case-insensitive) that must be defined and invoked */
  requireMacros?: string[];
  /** Required parameterized macro names */
  requireParamMacros?: string[];
  /** Required procedure names (case-insensitive) that must be defined */
  requireProcs?: string[];
  /** Every listed instruction must be used */
  requireInstructions?: string[];
  /** At least one instruction from each inner array must be used (e.g. [['JC', 'JNC']]) */
  requireAnyInstructions?: string[][];
  /** Forbidden instructions (e.g. ['JA', 'JAE', 'JB', 'JBE', 'JG', 'JGE', 'JL', 'JLE'] in Ex 10) */
  forbidInstructions?: string[];
  /** Required registers (e.g. ['SI', 'DI'] in Ex 7) */
  requireRegisters?: string[];
  /** Custom step limit */
  maxSteps?: number;
}

export interface ValidationCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ValidationReport {
  passed: boolean;
  checks: ValidationCheckItem[];
  compiled: CompiledProgram;
  execution: ExecutionState | null;
}

export function normalizeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

export function validateExercise(
  source: string,
  spec: ExerciseValidationSpec,
): ValidationReport {
  const checks: ValidationCheckItem[] = [];
  const hasWrapper = Boolean(spec.testWrapper);
  const prefixLines = spec.testWrapper?.prefix
    ? spec.testWrapper.prefix.replace(/\r\n/g, '\n').split('\n').length
    : 0;
  const effectiveSource = spec.testWrapper
    ? `${spec.testWrapper.prefix}\n${source}\n${spec.testWrapper.suffix}`
    : source;

  const compiled = assemble(effectiveSource);
  if (hasWrapper && prefixLines > 0) {
    compiled.diagnostics = compiled.diagnostics.map((d) => ({
      ...d,
      line: Math.max(1, d.line - prefixLines),
    }));
  }

  if (!compiled.ok) {
    checks.push({
      id: 'compile',
      label: 'Derleme (Assembler)',
      passed: false,
      detail: `${compiled.diagnostics.length} derleme hatası var: ${compiled.diagnostics[0]?.title ?? 'Hata'}`,
    });
    return { passed: false, checks, compiled, execution: null };
  }

  checks.push({
    id: 'compile',
    label: 'Derleme (Assembler)',
    passed: true,
    detail: 'Kod hatasız derlendi.',
  });

  const cpu = new Emulator8086(compiled);
  const exec =
    compiled.instructions.length > 0
      ? cpu.run(spec.maxSteps ?? DEFAULT_MAX_STEPS)
      : { ...cpu.getState(), halted: true };

  if (exec.error) {
    if (hasWrapper && prefixLines > 0) {
      exec.error = { ...exec.error, line: Math.max(1, exec.error.line - prefixLines) };
    }
    checks.push({
      id: 'runtime',
      label: 'Çalıştırma (Runtime)',
      passed: false,
      detail: `${exec.error.title}: ${exec.error.message}`,
    });
    return { passed: false, checks, compiled, execution: exec };
  }

  checks.push({
    id: 'runtime',
    label: 'Çalıştırma (Runtime)',
    passed: true,
    detail:
      compiled.instructions.length > 0
        ? `Program ${exec.stepCount} adımda hatasız sonlandı.`
        : 'Segment / veri tanımları hatasız ayrıştırıldı.',
  });

  const meta = compiled.metadata;

  // Forbid template boilerplate in pure beginner tasks
  if (spec.forbidTemplate) {
    const hasBoilerplate = /\.(model|stack|data|code)\b/i.test(source);
    checks.push({
      id: 'forbid_template',
      label: 'Şablonsuz Saf Komut Kontrolü',
      passed: !hasBoilerplate,
      detail: !hasBoilerplate
        ? 'Şablonsuz saf komutlar yazıldı.'
        : 'Bu görevde .model / .stack / .data / .code şablonu kullanmamalısın.',
    });
  }

  // Full segment definition check (Module 3 & 7)
  if (spec.requireFullSegment) {
    const ok = meta.hasFullSegment && meta.hasAssume;
    checks.push({
      id: 'full_segment',
      label: 'SEGMENT / ENDS / ASSUME Yapısı',
      passed: ok,
      detail: ok
        ? `Segment yapısı doğrulandı (${meta.segmentsDefined.join(', ')}).`
        : !meta.hasFullSegment
          ? 'En az bir `AD SEGMENT ... AD ENDS` bloğu tanımlanmalı.'
          : 'Kod segmenti içinde `ASSUME CS:..., DS:...` satırı bulunmalı.',
    });
  }

  // Required directives check
  if (spec.requireDirectives) {
    const usedDirSet = new Set(meta.directivesUsed.map((d) => d.toUpperCase()));
    const userSourceUpper = source.toUpperCase();
    for (const dir of spec.requireDirectives) {
      const up = dir.toUpperCase();
      const ok =
        usedDirSet.has(up) ||
        (hasWrapper && new RegExp(`\\b${up.replace('.', '\\.')}\\b`, 'i').test(userSourceUpper));
      checks.push({
        id: `dir_${up}`,
        label: `Zorunlu Direktif: ${up}`,
        passed: ok,
        detail: ok ? `${up} direktifi kullanıldı.` : `Bu görevde ${up} direktifini kullanmanız gerekiyor.`,
      });
    }
  }

  // Required .data symbol declarations check
  if (spec.requireSymbols) {
    for (const symAssert of spec.requireSymbols) {
      const found = compiled.dataSymbolMap.get(symAssert.name.toLowerCase());
      const sizeOk = !symAssert.elementSize || (found && found.elementSize === symAssert.elementSize);
      const countOk = !symAssert.minCount || (found && found.count >= symAssert.minCount);
      const ok = Boolean(found && sizeOk && countOk);
      checks.push({
        id: `sym_${symAssert.name}`,
        label: `Değişken: ${symAssert.name}`,
        passed: ok,
        detail: !found
          ? `'${symAssert.name}' değişkeni tanımlanmamış.`
          : !sizeOk
            ? `'${symAssert.name}' boyutu ${symAssert.elementSize} byte olmalı (bulunan: ${found.elementSize} byte).`
            : !countOk
              ? `'${symAssert.name}' en az ${symAssert.minCount} elemanlı olmalı (bulunan: ${found.count}).`
              : `'${symAssert.name}' doğru tanımlandı (${found.elementSize}B × ${found.count}).`,
      });
    }
  }

  // Template check
  if (spec.requireTemplate) {
    const ok = meta.hasModelSmall && meta.hasDataSetup && meta.hasDosExit;
    const missing: string[] = [];
    if (!meta.hasModelSmall) missing.push('.model small');
    if (!meta.hasDataSetup) missing.push('DS kurulumu (mov ax, @data / mov ds, ax)');
    if (!meta.hasDosExit) missing.push('DOS çıkışı (mov ah, 4ch / int 21h)');
    checks.push({
      id: 'template',
      label: '.model small şablonu',
      passed: ok,
      detail: ok
        ? '.model small, DS kurulumu ve INT 21h (4Ch) çıkışı mevcut.'
        : `Eksik şablon parçaları: ${missing.join(', ')}`,
    });
  }

  // Output check
  if (spec.expectedOutput !== undefined && spec.expectedOutput !== null) {
    const actualNorm = normalizeOutput(exec.output);
    const expectedNorm = normalizeOutput(spec.expectedOutput);
    const ok = actualNorm === expectedNorm;
    checks.push({
      id: 'output',
      label: 'Ekran Çıktısı (DOS Terminali)',
      passed: ok,
      detail: ok
        ? `Beklenen çıktı birebir eşleşti: "${expectedNorm.replace(/\n/g, ' ↵ ')}"`
        : `Beklenen: "${expectedNorm.replace(/\n/g, ' ↵ ')}" | Alınan: "${actualNorm.replace(/\n/g, ' ↵ ')}"`,
    });
  } else if (spec.expectNoOutput) {
    const ok = exec.output.length === 0;
    checks.push({
      id: 'output',
      label: 'Ekran Çıktısı (Beklenmiyor)',
      passed: ok,
      detail: ok
        ? 'Beklendiği gibi ekran çıktısı yok (sonuç bellekte saklanıyor).'
        : `Bu görevde ekran çıktısı beklenmiyor, ancak "${exec.output}" yazdırıldı.`,
    });
  }

  // Memory assertions
  if (spec.expectedMemory) {
    for (const memAssert of spec.expectedMemory) {
      const actual = cpu.readSymbolValues(memAssert.symbol, memAssert.signed ?? false);
      const ok =
        actual !== null &&
        actual.length === memAssert.expected.length &&
        actual.every((v, idx) => v === memAssert.expected[idx]);
      checks.push({
        id: `mem_${memAssert.symbol}`,
        label: memAssert.label ?? `Bellek: ${memAssert.symbol}`,
        passed: ok,
        detail: actual === null
          ? `'${memAssert.symbol}' değişkeni .data bölümünde bulunamadı.`
          : ok
            ? `${memAssert.symbol} = [${actual.join(', ')}] (Doğru!)`
            : `Beklenen: [${memAssert.expected.join(', ')}] | RAM'deki son hâli: [${actual.join(', ')}]`,
      });
    }
  }

  // Register assertions
  if (spec.expectedRegisters) {
    for (const regAssert of spec.expectedRegisters) {
      const rawVal = cpu.getReg(regAssert.reg);
      const is8 = regAssert.reg.endsWith('L') || regAssert.reg.endsWith('H');
      const actual = regAssert.signed
        ? is8
          ? rawVal >= 128
            ? rawVal - 256
            : rawVal
          : rawVal >= 32768
            ? rawVal - 65536
            : rawVal
        : rawVal;
      const ok = actual === regAssert.expected;
      checks.push({
        id: `reg_${regAssert.reg}`,
        label: `Register: ${regAssert.reg}`,
        passed: ok,
        detail: ok
          ? `${regAssert.reg} = ${actual} (Doğru!)`
          : `Beklenen: ${regAssert.expected} | Gerçekleşen: ${actual}`,
      });
    }
  }

  // Expected flags check
  if (spec.expectedFlags) {
    for (const [flagKey, expectedVal] of Object.entries(spec.expectedFlags)) {
      const k = flagKey as 'CF' | 'ZF' | 'SF' | 'OF' | 'PF' | 'IF';
      const actualVal = exec.flags[k] ?? 0;
      const ok = actualVal === expectedVal;
      checks.push({
        id: `flag_${k}`,
        label: `Bayrak: ${k}`,
        passed: ok,
        detail: ok
          ? `${k} = ${actualVal} (Doğru!)`
          : `Beklenen: ${k}=${expectedVal} | Gerçekleşen: ${k}=${actualVal}`,
      });
    }
  }

  // Expected virtual I/O ports check
  if (spec.expectedPorts) {
    for (const pAssert of spec.expectedPorts) {
      const actualVal = exec.ports[pAssert.port] ?? 0;
      const ok = actualVal === (pAssert.value & 0xff);
      const portHex = `${pAssert.port.toString(16).toUpperCase().padStart(pAssert.port > 255 ? 4 : 2, '0')}h`;
      checks.push({
        id: `port_${portHex}`,
        label: `Port ${portHex}`,
        passed: ok,
        detail: ok
          ? `Port ${portHex} = ${actualVal.toString(16).toUpperCase().padStart(2, '0')}h (Doğru!)`
          : `Beklenen: ${pAssert.value.toString(16).toUpperCase().padStart(2, '0')}h | Gerçekleşen: ${actualVal.toString(16).toUpperCase().padStart(2, '0')}h`,
      });
    }
  }

  // Required macros
  if (spec.requireMacros) {
    for (const mName of spec.requireMacros) {
      const found = meta.macros.find((m) => m.key === mName.toLowerCase());
      const ok = Boolean(found && found.callCount > 0);
      checks.push({
        id: `macro_${mName}`,
        label: `MACRO: ${mName}`,
        passed: ok,
        detail: !found
          ? `'${mName}' adında bir MACRO tanımlanmamış.`
          : found.callCount === 0
            ? `'${mName}' makrosu tanımlanmış ama kodda hiç çağrılmamış.`
            : `'${mName}' makrosu tanımlı ve ${found.callCount} kez kullanıldı.`,
      });
    }
  }

  // Required parameterized macros
  if (spec.requireParamMacros) {
    for (const mName of spec.requireParamMacros) {
      const found = meta.macros.find((m) => m.key === mName.toLowerCase());
      const ok = Boolean(found && found.params.length > 0 && found.callCount > 0);
      checks.push({
        id: `pmacro_${mName}`,
        label: `Parametreli MACRO: ${mName}`,
        passed: ok,
        detail: !found
          ? `'${mName}' adında bir MACRO tanımlanmamış.`
          : found.params.length === 0
            ? `'${mName}' makrosu parametre almıyor; en az 1 parametre (örn. \`${mName} macro msg\`) almalıdır.`
            : found.callCount === 0
              ? `'${mName}' makrosu hiç çağrılmamış.`
              : `'${mName}' parametreli makrosu (${found.params.join(', ')}) ${found.callCount} kez kullanıldı.`,
      });
    }
  }

  // Required procedures
  if (spec.requireProcs) {
    const calledLabels = new Set(
      compiled.instructions
        .filter((i) => i.mnemonic === 'CALL' && i.operands[0]?.kind === 'label')
        .map((i) => (i.operands[0] as { kind: 'label'; key: string }).key),
    );
    for (const pName of spec.requireProcs) {
      const key = pName.toLowerCase();
      const found = meta.procedures.find((p) => p.key === key);
      const isCalled = calledLabels.has(key);
      const ok = Boolean(found && isCalled);
      checks.push({
        id: `proc_${pName}`,
        label: `PROC: ${pName}`,
        passed: ok,
        detail: !found
          ? `'${pName}' adında bir prosedür (\`${pName} proc ... ${pName} endp\`) tanımlanmamış.`
          : !isCalled
            ? `'${pName}' prosedürü tanımlanmış ama \`call ${pName}\` ile çağrılmamış.`
            : `'${pName}' prosedürü tanımlı ve CALL ile çağrıldı.`,
      });
    }
  }

  const usedInst = new Set(meta.instructionsUsed);

  // Required instructions
  if (spec.requireInstructions) {
    for (const req of spec.requireInstructions) {
      const up = req.toUpperCase();
      const ok = usedInst.has(up);
      checks.push({
        id: `inst_${up}`,
        label: `Zorunlu Komut: ${up}`,
        passed: ok,
        detail: ok ? `${up} komutu kullanıldı.` : `Bu görevde ${up} komutunu kullanmanız gerekiyor.`,
      });
    }
  }

  // Required ANY-of instructions
  if (spec.requireAnyInstructions) {
    for (const group of spec.requireAnyInstructions) {
      const ups = group.map((g) => g.toUpperCase());
      const matched = ups.filter((u) => usedInst.has(u));
      const ok = matched.length > 0;
      checks.push({
        id: `any_inst_${ups.join('_')}`,
        label: `Zorunlu Komut (${ups.join(' veya ')})`,
        passed: ok,
        detail: ok
          ? `${matched.join(', ')} komutu kullanıldı.`
          : `Bu görevde ${ups.join(' veya ')} komutlarından en az biri kullanılmalıdır.`,
      });
    }
  }

  // Forbidden instructions
  if (spec.forbidInstructions) {
    const violations = spec.forbidInstructions
      .map((f) => f.toUpperCase())
      .filter((u) => usedInst.has(u));
    const ok = violations.length === 0;
    checks.push({
      id: 'forbid_inst',
      label: 'Yasaklı Komut Kontrolü',
      passed: ok,
      detail: ok
        ? 'Yasaklı komut kullanılmadı.'
        : `Yasaklı komut kullanıldı: ${violations.join(', ')}. Kısıta uygun atlama komutları kullanın.`,
    });
  }

  // Required registers
  if (spec.requireRegisters) {
    const usedRegs = new Set(meta.registersUsed);
    for (const r of spec.requireRegisters) {
      const up = r.toUpperCase();
      const ok = usedRegs.has(up);
      checks.push({
        id: `reg_use_${up}`,
        label: `Zorunlu Register: ${up}`,
        passed: ok,
        detail: ok ? `${up} registerı kullanıldı.` : `Bu görevde ${up} registerını kullanmanız gerekiyor.`,
      });
    }
  }

  return {
    passed: checks.every((c) => c.passed),
    checks,
    compiled,
    execution: exec,
  };
}
