import {
  computeAddFlags,
  computeIncDecFlags,
  computeLogicFlags,
  computeNegFlags,
  computeShlFlags,
  computeShrFlags,
  computeSubFlags,
  toSigned,
} from './flags';
import type {
  CompiledProgram,
  Diagnostic,
  ExecutionState,
  FlagsState,
  Instruction,
  Operand,
  OperandSize,
  RegName,
  RegistersState,
  StackEntry,
} from './types';

export const DEFAULT_MAX_STEPS = 10_000;
const MAX_HISTORY = 500;
const DATA_SEG_VALUE = 0x0700;
const CODE_SEG_VALUE = 0x0800;
const STACK_SEG_VALUE = 0x0900;

export const DEFAULT_VIRTUAL_PORTS: Readonly<Record<number, number>> = {
  0x60: 0x1c, // Simulated keyboard scan code (Enter)
  0x64: 0x01, // Simulated keyboard status
  0x70: 0x05, // Simulated CMOS register
  0x0378: 0xaa, // Simulated parallel port data
  0x02f8: 0x41, // Simulated serial port ('A')
};

interface InternalSnapshot {
  registers: RegistersState;
  flags: FlagsState;
  memory: Uint8Array;
  ports: Record<number, number>;
  stack: StackEntry[];
  output: string;
  stepCount: number;
  halted: boolean;
  exitCode: number | null;
  error: Diagnostic | null;
  currentInstructionIndex: number;
  lastExecutedLine: number | null;
  lastMacroName?: string;
  lastFlagReason: string | null;
  changedRegisters: string[];
  changedFlags: (keyof FlagsState)[];
  changedMemoryOffsets: number[];
  changedPorts: number[];
}

export class Emulator8086 {
  public readonly program: CompiledProgram;
  private registers!: RegistersState;
  private flags!: FlagsState;
  private memory!: Uint8Array;
  private ports!: Record<number, number>;
  private stack!: StackEntry[];
  private output!: string;
  private stepCount!: number;
  private halted!: boolean;
  private exitCode!: number | null;
  private error!: Diagnostic | null;
  private ipIndex!: number;
  private lastExecutedLine!: number | null;
  private lastMacroName?: string;
  private lastFlagReason!: string | null;
  private changedRegisters!: string[];
  private changedFlags!: (keyof FlagsState)[];
  private changedMemoryOffsets!: number[];
  private changedPorts!: number[];
  private history: InternalSnapshot[] = [];

  constructor(program: CompiledProgram) {
    this.program = program;
    this.reset();
  }

  public reset(): void {
    const stackTop = this.program.metadata.stackSize || 0x100;
    this.registers = {
      AX: 0,
      BX: 0,
      CX: 0,
      DX: 0,
      SI: 0,
      DI: 0,
      BP: 0,
      SP: stackTop & 0xffff,
      DS: 0,
      ES: 0,
      SS: STACK_SEG_VALUE,
      CS: CODE_SEG_VALUE,
      IP: this.program.entryIndex,
    };
    this.flags = { CF: 0, ZF: 0, SF: 0, OF: 0, PF: 0 };
    this.memory = new Uint8Array(this.program.dataBytes);
    this.ports = { ...DEFAULT_VIRTUAL_PORTS };
    this.stack = [];
    this.output = '';
    this.stepCount = 0;
    this.halted = !this.program.ok || this.program.instructions.length === 0;
    this.exitCode = null;
    this.error = null;
    this.ipIndex = this.program.entryIndex;
    this.lastExecutedLine = null;
    this.lastMacroName = undefined;
    this.lastFlagReason = null;
    this.changedRegisters = [];
    this.changedFlags = [];
    this.changedMemoryOffsets = [];
    this.changedPorts = [];
    this.history = [];
  }

  public canStepBack(): boolean {
    return this.history.length > 0;
  }

  public stepBack(): ExecutionState {
    const prev = this.history.pop();
    if (!prev) return this.getState();
    this.registers = { ...prev.registers };
    this.flags = { ...prev.flags };
    this.memory = new Uint8Array(prev.memory);
    this.ports = { ...prev.ports };
    this.stack = prev.stack.map((s) => ({ ...s }));
    this.output = prev.output;
    this.stepCount = prev.stepCount;
    this.halted = prev.halted;
    this.exitCode = prev.exitCode;
    this.error = prev.error;
    this.ipIndex = prev.currentInstructionIndex;
    this.lastExecutedLine = prev.lastExecutedLine;
    this.lastMacroName = prev.lastMacroName;
    this.lastFlagReason = prev.lastFlagReason;
    this.changedRegisters = [...prev.changedRegisters];
    this.changedFlags = [...prev.changedFlags];
    this.changedMemoryOffsets = [...prev.changedMemoryOffsets];
    this.changedPorts = [...prev.changedPorts];
    return this.getState();
  }

  private pushHistory(): void {
    if (this.history.length >= MAX_HISTORY) {
      this.history.shift();
    }
    this.history.push({
      registers: { ...this.registers },
      flags: { ...this.flags },
      memory: new Uint8Array(this.memory),
      ports: { ...this.ports },
      stack: this.stack.map((s) => ({ ...s })),
      output: this.output,
      stepCount: this.stepCount,
      halted: this.halted,
      exitCode: this.exitCode,
      error: this.error,
      currentInstructionIndex: this.ipIndex,
      lastExecutedLine: this.lastExecutedLine,
      lastMacroName: this.lastMacroName,
      lastFlagReason: this.lastFlagReason,
      changedRegisters: [...this.changedRegisters],
      changedFlags: [...this.changedFlags],
      changedMemoryOffsets: [...this.changedMemoryOffsets],
      changedPorts: [...this.changedPorts],
    });
  }

  public getState(): ExecutionState {
    const currInst = this.program.instructions[this.ipIndex];
    return {
      registers: { ...this.registers },
      flags: { ...this.flags },
      memory: new Uint8Array(this.memory),
      ports: { ...this.ports },
      stack: this.stack.map((s) => ({ ...s })),
      output: this.output,
      stepCount: this.stepCount,
      halted: this.halted,
      exitCode: this.exitCode,
      error: this.error,
      currentInstructionIndex: this.ipIndex,
      currentLine: this.halted ? null : (currInst?.line ?? null),
      lastExecutedLine: this.lastExecutedLine,
      lastMacroName: this.lastMacroName,
      lastFlagReason: this.lastFlagReason,
      changedRegisters: [...this.changedRegisters],
      changedFlags: [...this.changedFlags],
      changedMemoryOffsets: [...this.changedMemoryOffsets],
      changedPorts: [...this.changedPorts],
    };
  }

  /** Helper for reading 8-bit or 16-bit register with live synchronization */
  public getReg(reg: RegName): number {
    switch (reg) {
      case 'AL':
        return this.registers.AX & 0xff;
      case 'AH':
        return (this.registers.AX >> 8) & 0xff;
      case 'BL':
        return this.registers.BX & 0xff;
      case 'BH':
        return (this.registers.BX >> 8) & 0xff;
      case 'CL':
        return this.registers.CX & 0xff;
      case 'CH':
        return (this.registers.CX >> 8) & 0xff;
      case 'DL':
        return this.registers.DX & 0xff;
      case 'DH':
        return (this.registers.DX >> 8) & 0xff;
      default:
        return this.registers[reg] & 0xffff;
    }
  }

  private setReg(reg: RegName, value: number, changed: Set<string>): void {
    switch (reg) {
      case 'AL':
        this.registers.AX = (this.registers.AX & 0xff00) | (value & 0xff);
        changed.add('AL');
        changed.add('AX');
        break;
      case 'AH':
        this.registers.AX = (this.registers.AX & 0x00ff) | ((value & 0xff) << 8);
        changed.add('AH');
        changed.add('AX');
        break;
      case 'BL':
        this.registers.BX = (this.registers.BX & 0xff00) | (value & 0xff);
        changed.add('BL');
        changed.add('BX');
        break;
      case 'BH':
        this.registers.BX = (this.registers.BX & 0x00ff) | ((value & 0xff) << 8);
        changed.add('BH');
        changed.add('BX');
        break;
      case 'CL':
        this.registers.CX = (this.registers.CX & 0xff00) | (value & 0xff);
        changed.add('CL');
        changed.add('CX');
        break;
      case 'CH':
        this.registers.CX = (this.registers.CX & 0x00ff) | ((value & 0xff) << 8);
        changed.add('CH');
        changed.add('CX');
        break;
      case 'DL':
        this.registers.DX = (this.registers.DX & 0xff00) | (value & 0xff);
        changed.add('DL');
        changed.add('DX');
        break;
      case 'DH':
        this.registers.DX = (this.registers.DX & 0x00ff) | ((value & 0xff) << 8);
        changed.add('DH');
        changed.add('DX');
        break;
      case 'AX':
        this.registers.AX = value & 0xffff;
        changed.add('AX');
        changed.add('AH');
        changed.add('AL');
        break;
      case 'BX':
        this.registers.BX = value & 0xffff;
        changed.add('BX');
        changed.add('BH');
        changed.add('BL');
        break;
      case 'CX':
        this.registers.CX = value & 0xffff;
        changed.add('CX');
        changed.add('CH');
        changed.add('CL');
        break;
      case 'DX':
        this.registers.DX = value & 0xffff;
        changed.add('DX');
        changed.add('DH');
        changed.add('DL');
        break;
      default:
        this.registers[reg] = value & 0xffff;
        changed.add(reg);
        break;
    }
  }

  private effectiveAddress(op: Extract<Operand, { kind: 'memory' }>): number {
    let addr = op.baseOffset + op.displacement;
    if (op.baseReg) addr += this.registers[op.baseReg];
    if (op.indexReg) addr += this.registers[op.indexReg];
    return addr & 0xffff;
  }

  private readMem(addr: number, size: OperandSize, line: number): number | null {
    const byteCount = size === 8 ? 1 : 2;
    if (addr < 0 || addr + byteCount > this.memory.length) {
      this.failRuntime({
        code: 'MEMORY_OUT_OF_BOUNDS',
        severity: 'error',
        line,
        title: 'Bellek sınırı aşıldı',
        message: `DS:${addr.toString(16).toUpperCase()}h adresinden okuma yapılmaya çalışıldı, ancak geçerli veri segmenti sınırları dışında.`,
        suggestion:
          'SI/DI/BX indeks registerının başlangıç offsetini ve döngü sayacını (CX) kontrol edin.',
      });
      return null;
    }
    if (size === 8) {
      return this.memory[addr];
    }
    return this.memory[addr] | (this.memory[addr + 1] << 8);
  }

  private writeMem(
    addr: number,
    value: number,
    size: OperandSize,
    line: number,
    changedMem: number[],
  ): boolean {
    const byteCount = size === 8 ? 1 : 2;
    if (addr < 0 || addr + byteCount > this.memory.length) {
      this.failRuntime({
        code: 'MEMORY_OUT_OF_BOUNDS',
        severity: 'error',
        line,
        title: 'Bellek sınırı aşıldı',
        message: `DS:${addr.toString(16).toUpperCase()}h adresine yazma yapılmaya çalışıldı, ancak geçerli veri segmenti sınırları dışında.`,
        suggestion: 'SI/DI/BX indeksini ve dizinin boyutunu kontrol edin.',
      });
      return false;
    }
    if (size === 8) {
      this.memory[addr] = value & 0xff;
      changedMem.push(addr);
    } else {
      const u16 = value & 0xffff;
      this.memory[addr] = u16 & 0xff;
      this.memory[addr + 1] = (u16 >> 8) & 0xff;
      changedMem.push(addr, addr + 1);
    }
    return true;
  }

  private resolveOpSize(opA: Operand, opB?: Operand): OperandSize {
    if (opA.kind === 'register') return opA.size;
    if (opA.kind === 'memory' && opA.size) return opA.size;
    if (opB) {
      if (opB.kind === 'register') return opB.size;
      if (opB.kind === 'memory' && opB.size) return opB.size;
    }
    return 8;
  }

  private readOperand(op: Operand, size: OperandSize, line: number): number | null {
    if (op.kind === 'register') return this.getReg(op.reg);
    if (op.kind === 'immediate') return size === 8 ? op.value & 0xff : op.value & 0xffff;
    if (op.kind === 'dataSeg') return DATA_SEG_VALUE;
    if (op.kind === 'memory') {
      const addr = this.effectiveAddress(op);
      return this.readMem(addr, size, line);
    }
    return 0;
  }

  private writeOperand(
    op: Operand,
    value: number,
    size: OperandSize,
    line: number,
    changedRegs: Set<string>,
    changedMem: number[],
  ): boolean {
    if (op.kind === 'register') {
      this.setReg(op.reg, value, changedRegs);
      return true;
    }
    if (op.kind === 'memory') {
      const addr = this.effectiveAddress(op);
      return this.writeMem(addr, value, size, line, changedMem);
    }
    return false;
  }

  private applyFlags(next: FlagsState, reason: string, changedFlags: (keyof FlagsState)[]): void {
    (['CF', 'ZF', 'SF', 'OF'] as (keyof FlagsState)[]).forEach((k) => {
      if (this.flags[k] !== next[k]) {
        changedFlags.push(k);
      }
    });
    this.flags = { ...next };
    this.lastFlagReason = reason;
  }

  private failRuntime(diag: Diagnostic): void {
    this.error = diag;
    this.halted = true;
  }

  private handleInt21h(inst: Instruction, changedRegs: Set<string>): void {
    const ah = this.getReg('AH');

    if (ah === 0x09) {
      // Print $-terminated string at DS:DX
      const dx = this.getReg('DX');
      if (dx >= this.memory.length) {
        this.failRuntime({
          code: 'MEMORY_OUT_OF_BOUNDS',
          severity: 'error',
          line: inst.line,
          title: 'INT 21h (09h) geçersiz string adresi',
          message: `DX (${dx.toString(16).toUpperCase()}h) geçerli veri segmenti sınırları dışında.`,
          suggestion: 'INT 21h çağrısından önce `mov dx, offset mesaj` ile geçerli string adresini yükleyin.',
        });
        return;
      }

      // Check if DX points to a known string symbol missing '$'
      const exactSym = this.program.dataSymbols.find((s) => s.offset === dx);
      if (exactSym && !exactSym.hasDollarTerminator) {
        this.failRuntime({
          code: 'MISSING_DOLLAR_TERMINATOR',
          severity: 'error',
          line: inst.line,
          title: `String sonunda '$' karakteri eksik ('${exactSym.name}')`,
          message: `INT 21h (AH=09h) servisi '${exactSym.name}' metnini '$' karakterine kadar basar, ancak metin '$' ile bitmiyor!`,
          suggestion: `.data bölümünde '${exactSym.name}' sonuna '$' ekleyin (ör. ${exactSym.name} db 'Result: $').`,
        });
        return;
      }

      let chars = '';
      let foundDollar = false;
      const maxScan = Math.min(this.memory.length, dx + 512);
      for (let addr = dx; addr < maxScan; addr++) {
        const byte = this.memory[addr];
        if (byte === 0x24) {
          // '$'
          foundDollar = true;
          break;
        }
        if (byte === 0x00) {
          break;
        }
        chars += String.fromCharCode(byte);
      }

      if (!foundDollar) {
        this.failRuntime({
          code: 'MISSING_DOLLAR_TERMINATOR',
          severity: 'error',
          line: inst.line,
          title: `INT 21h (09h) için '$' sonlandırıcısı bulunamadı`,
          message: `DX=${dx.toString(16).toUpperCase()}h adresinden itibaren '$' karakteri bulunamadı.`,
          suggestion: "Ekrana yazdıracağınız her metnin sonuna '$' karakteri ekleyin.",
        });
        return;
      }

      this.output += chars;
      return;
    }

    if (ah === 0x02) {
      // Print single ASCII char in DL
      // CRITICAL REAL DOS BEHAVIOR: INT 21h / AH=02h sets AL = DL!
      const dl = this.getReg('DL');
      this.output += String.fromCharCode(dl);
      this.setReg('AL', dl, changedRegs);
      return;
    }

    if (ah === 0x4c) {
      this.halted = true;
      this.exitCode = this.getReg('AL');
      return;
    }

    this.failRuntime({
      code: 'UNSUPPORTED_INT',
      severity: 'error',
      line: inst.line,
      title: `Desteklenmeyen INT 21h servisi: AH=${ah.toString(16).toUpperCase().padStart(2, '0')}h`,
      message: `Bu platformda CEN3005 müfredatındaki DOS servisleri desteklenir: AH=09h (string yazdır), AH=02h (karakter yazdır), AH=4Ch (çıkış).`,
      suggestion: 'INT 21h öncesi AH registerına 09h, 02h veya 4Ch yüklediğinizden emin olun.',
    });
  }

  public step(recordHistory = true): ExecutionState {
    if (this.halted) return this.getState();

    if (this.ipIndex < 0 || this.ipIndex >= this.program.instructions.length) {
      this.halted = true;
      return this.getState();
    }

    if (recordHistory) {
      this.pushHistory();
    }

    const inst = this.program.instructions[this.ipIndex];
    const changedRegs = new Set<string>();
    const changedFlags: (keyof FlagsState)[] = [];
    const changedMem: number[] = [];
    const changedPorts: number[] = [];

    this.stepCount++;
    this.lastExecutedLine = inst.line;
    this.lastMacroName = inst.macroName;
    let nextIp = this.ipIndex + 1;

    const mn = inst.mnemonic;
    const ops = inst.operands;

    switch (mn) {
      case 'NOP':
        break;

      case 'MOV': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const val = this.readOperand(ops[1], size, inst.line);
        if (val !== null) {
          this.writeOperand(ops[0], val, size, inst.line, changedRegs, changedMem);
        }
        break;
      }

      case 'LEA': {
        if (ops[0].kind === 'register' && ops[1].kind === 'memory') {
          const ea = this.effectiveAddress(ops[1]);
          this.setReg(ops[0].reg, ea, changedRegs);
        }
        break;
      }

      case 'XCHG': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const v1 = this.readOperand(ops[0], size, inst.line);
        const v2 = this.readOperand(ops[1], size, inst.line);
        if (v1 !== null && v2 !== null) {
          this.writeOperand(ops[0], v2, size, inst.line, changedRegs, changedMem);
          this.writeOperand(ops[1], v1, size, inst.line, changedRegs, changedMem);
        }
        break;
      }

      case 'PUSH': {
        const val = this.readOperand(ops[0], 16, inst.line);
        if (val !== null) {
          if (this.registers.SP < 2) {
            this.failRuntime({
              code: 'STACK_OVERFLOW',
              severity: 'error',
              line: inst.line,
              title: 'Stack taşması (Stack Overflow)',
              message: 'Stack alanı doldu (SP < 2). Muhtemelen sonsuz özyineleme veya eşleşmeyen PUSH var.',
              suggestion: 'Her PUSH komutuna karşılık bir POP ve her CALL sonunda RET olduğundan emin olun.',
            });
            break;
          }
          const newSp = (this.registers.SP - 2) & 0xffff;
          this.setReg('SP', newSp, changedRegs);
          const opName = ops[0].kind === 'register' ? ops[0].reg : ops[0].kind === 'memory' ? ops[0].display : 'IMM';
          this.stack.push({
            sp: newSp,
            value: val & 0xffff,
            label: `PUSH ${opName} (${(val & 0xffff).toString(16).toUpperCase().padStart(4, '0')}h)`,
            kind: 'push',
          });
        }
        break;
      }

      case 'POP': {
        if (this.stack.length === 0) {
          this.failRuntime({
            code: 'STACK_UNDERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'Boş Stack üzerinden POP',
            message: 'Stack boşken POP yapılmaya çalışıldı.',
            suggestion: 'POP komutundan önce eşleşen bir PUSH yapıldığından emin olun.',
          });
          break;
        }
        const entry = this.stack.pop()!;
        this.setReg('SP', (this.registers.SP + 2) & 0xffff, changedRegs);
        this.writeOperand(ops[0], entry.value, 16, inst.line, changedRegs, changedMem);
        break;
      }

      case 'ADD':
      case 'ADC': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const a = this.readOperand(ops[0], size, inst.line);
        const b = this.readOperand(ops[1], size, inst.line);
        if (a !== null && b !== null) {
          const carryIn = mn === 'ADC' ? this.flags.CF : 0;
          const res = computeAddFlags(a, b, size, mn, carryIn);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'SUB':
      case 'SBB': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const a = this.readOperand(ops[0], size, inst.line);
        const b = this.readOperand(ops[1], size, inst.line);
        if (a !== null && b !== null) {
          const borrowIn = mn === 'SBB' ? this.flags.CF : 0;
          const res = computeSubFlags(a, b, size, mn, borrowIn);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'CMP': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const a = this.readOperand(ops[0], size, inst.line);
        const b = this.readOperand(ops[1], size, inst.line);
        if (a !== null && b !== null) {
          const res = computeSubFlags(a, b, size, 'CMP');
          this.applyFlags(res.flags, res.reason, changedFlags);
        }
        break;
      }

      case 'INC': {
        const size = this.resolveOpSize(ops[0]);
        const a = this.readOperand(ops[0], size, inst.line);
        if (a !== null) {
          const res = computeIncDecFlags(a, 1, size, this.flags.CF);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'DEC': {
        const size = this.resolveOpSize(ops[0]);
        const a = this.readOperand(ops[0], size, inst.line);
        if (a !== null) {
          const res = computeIncDecFlags(a, -1, size, this.flags.CF);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'NEG': {
        const size = this.resolveOpSize(ops[0]);
        const a = this.readOperand(ops[0], size, inst.line);
        if (a !== null) {
          const res = computeNegFlags(a, size);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'MUL': {
        const size = this.resolveOpSize(ops[0]);
        const factor = this.readOperand(ops[0], size, inst.line);
        if (factor !== null) {
          if (size === 8) {
            const al = this.getReg('AL');
            const prod = al * factor;
            this.setReg('AX', prod & 0xffff, changedRegs);
            const overflow: 0 | 1 = (prod & 0xff00) !== 0 ? 1 : 0;
            this.applyFlags(
              { ...this.flags, CF: overflow, OF: overflow },
              `MUL 8-bit: AL(${al}) × ${factor} = AX(${prod}) -> CF=${overflow}, OF=${overflow}`,
              changedFlags,
            );
          } else {
            const ax = this.getReg('AX');
            const prod = ax * factor;
            const low = prod & 0xffff;
            const high = Math.floor(prod / 65536) & 0xffff;
            this.setReg('AX', low, changedRegs);
            this.setReg('DX', high, changedRegs);
            const overflow: 0 | 1 = high !== 0 ? 1 : 0;
            this.applyFlags(
              { ...this.flags, CF: overflow, OF: overflow },
              `MUL 16-bit: AX(${ax}) × ${factor} = DX:AX(${prod}) -> AX=${low}, DX=${high}`,
              changedFlags,
            );
          }
        }
        break;
      }

      case 'DIV': {
        const size = this.resolveOpSize(ops[0]);
        const divisor = this.readOperand(ops[0], size, inst.line);
        if (divisor !== null) {
          if (divisor === 0) {
            this.failRuntime({
              code: 'DIV_BY_ZERO',
              severity: 'error',
              line: inst.line,
              title: 'Sıfıra bölme hatası (DIV by 0)',
              message: 'DIV komutunda bölen değeri 0 olduğu için işlem yapılamaz.',
              suggestion: 'DIV komutundan önce bölen registera sıfırdan farklı bir değer (ör. `mov bl, 10`) yükleyin.',
            });
            break;
          }
          if (size === 8) {
            const ax = this.getReg('AX');
            const q = Math.floor(ax / divisor);
            const r = ax % divisor;
            if (q > 0xff) {
              this.failRuntime({
                code: 'DIV_OVERFLOW',
                severity: 'error',
                line: inst.line,
                title: '8-bit DIV taşması (Bölüm AL içine sığmıyor)',
                message: `AX (${ax}) / ${divisor} = ${q} sonucu 8-bit AL (0–255) sınırını aşıyor.`,
                suggestion:
                  '8-bit DIV öncesinde AH registerını sıfırlamayı unutmuş olabilirsiniz: `mov ah, 0` (veya `xor ah, ah`) ekleyin!',
              });
              break;
            }
            this.setReg('AL', q, changedRegs);
            this.setReg('AH', r, changedRegs);
            this.lastFlagReason = `DIV 8-bit: AX(${ax}) / ${divisor} -> AL=${q} (bölüm), AH=${r} (kalan)`;
          } else {
            const dividend = this.getReg('DX') * 65536 + this.getReg('AX');
            const q = Math.floor(dividend / divisor);
            const r = dividend % divisor;
            if (q > 0xffff) {
              this.failRuntime({
                code: 'DIV_OVERFLOW',
                severity: 'error',
                line: inst.line,
                title: '16-bit DIV taşması (Bölüm AX içine sığmıyor)',
                message: `DX:AX (${dividend}) / ${divisor} = ${q} sonucu 16-bit AX sınırını aşıyor.`,
                suggestion: '16-bit DIV öncesinde DX registerını sıfırlamayı (`mov dx, 0`) unutmayın.',
              });
              break;
            }
            this.setReg('AX', q, changedRegs);
            this.setReg('DX', r, changedRegs);
            this.lastFlagReason = `DIV 16-bit: DX:AX(${dividend}) / ${divisor} -> AX=${q} (bölüm), DX=${r} (kalan)`;
          }
        }
        break;
      }

      case 'IMUL': {
        const size = this.resolveOpSize(ops[0]);
        const factorRaw = this.readOperand(ops[0], size, inst.line);
        if (factorRaw !== null) {
          if (size === 8) {
            const alSigned = toSigned(this.getReg('AL'), 8);
            const fSigned = toSigned(factorRaw, 8);
            const prod = alSigned * fSigned;
            this.setReg('AX', prod & 0xffff, changedRegs);
            const overflow: 0 | 1 = prod < -128 || prod > 127 ? 1 : 0;
            this.applyFlags(
              { ...this.flags, CF: overflow, OF: overflow },
              `IMUL 8-bit: AL(${alSigned}) × (${fSigned}) = AX(${prod}) -> CF=${overflow}, OF=${overflow}`,
              changedFlags,
            );
          } else {
            const axSigned = toSigned(this.getReg('AX'), 16);
            const fSigned = toSigned(factorRaw, 16);
            const prod = axSigned * fSigned;
            const low = prod & 0xffff;
            const high = Math.floor(prod / 65536) & 0xffff;
            this.setReg('AX', low, changedRegs);
            this.setReg('DX', high, changedRegs);
            const overflow: 0 | 1 = prod < -32768 || prod > 32767 ? 1 : 0;
            this.applyFlags(
              { ...this.flags, CF: overflow, OF: overflow },
              `IMUL 16-bit: AX(${axSigned}) × (${fSigned}) = DX:AX(${prod}) -> CF=${overflow}, OF=${overflow}`,
              changedFlags,
            );
          }
        }
        break;
      }

      case 'IDIV': {
        const size = this.resolveOpSize(ops[0]);
        const divisorRaw = this.readOperand(ops[0], size, inst.line);
        if (divisorRaw !== null) {
          const divisor = toSigned(divisorRaw, size);
          if (divisor === 0) {
            this.failRuntime({
              code: 'DIV_BY_ZERO',
              severity: 'error',
              line: inst.line,
              title: 'Sıfıra bölme hatası (IDIV by 0)',
              message: 'IDIV komutunda bölen değeri 0 olduğu için işlem yapılamaz.',
              suggestion: 'IDIV öncesinde bölen registera sıfırdan farklı bir değer yükleyin.',
            });
            break;
          }
          if (size === 8) {
            const dividend = toSigned(this.getReg('AX'), 16);
            const q = Math.trunc(dividend / divisor);
            const r = dividend - q * divisor;
            if (q < -128 || q > 127) {
              this.failRuntime({
                code: 'DIV_OVERFLOW',
                severity: 'error',
                line: inst.line,
                title: '8-bit IDIV taşması',
                message: `AX (${dividend}) / (${divisor}) = ${q} sonucu işaretli 8-bit AL (-128..127) sınırını aşıyor.`,
                suggestion: '8-bit IDIV öncesinde işaret genişletme için `cbw` komutunu kullanın!',
              });
              break;
            }
            this.setReg('AL', q & 0xff, changedRegs);
            this.setReg('AH', r & 0xff, changedRegs);
            this.lastFlagReason = `IDIV 8-bit: AX(${dividend}) / (${divisor}) -> AL=${q} (bölüm), AH=${r} (kalan)`;
          } else {
            const combined = this.getReg('DX') * 65536 + this.getReg('AX');
            const dividend = combined >= 0x80000000 ? combined - 0x100000000 : combined;
            const q = Math.trunc(dividend / divisor);
            const r = dividend - q * divisor;
            if (q < -32768 || q > 32767) {
              this.failRuntime({
                code: 'DIV_OVERFLOW',
                severity: 'error',
                line: inst.line,
                title: '16-bit IDIV taşması',
                message: `DX:AX (${dividend}) / (${divisor}) = ${q} sonucu işaretli 16-bit AX sınırını aşıyor.`,
                suggestion: '16-bit IDIV öncesi DX registerının işaret genişletmesini kontrol edin.',
              });
              break;
            }
            this.setReg('AX', q & 0xffff, changedRegs);
            this.setReg('DX', r & 0xffff, changedRegs);
            this.lastFlagReason = `IDIV 16-bit: DX:AX(${dividend}) / (${divisor}) -> AX=${q} (bölüm), DX=${r} (kalan)`;
          }
        }
        break;
      }

      case 'IN': {
        const dst = ops[0];
        const src = ops[1];
        if (dst.kind === 'register') {
          const port =
            src.kind === 'immediate' ? src.value & 0xff : this.getReg('DX') & 0xffff;
          const is16 = dst.size === 16;
          const lowByte = this.ports[port] ?? 0;
          if (is16) {
            const hiByte = this.ports[(port + 1) & 0xffff] ?? 0;
            const val16 = lowByte | (hiByte << 8);
            this.setReg(dst.reg, val16, changedRegs);
            this.lastFlagReason = `IN ${dst.reg}, Port ${port.toString(16).toUpperCase().padStart(port > 255 ? 4 : 2, '0')}h -> Okunan sanal değer: ${val16.toString(16).toUpperCase().padStart(4, '0')}h`;
          } else {
            this.setReg(dst.reg, lowByte, changedRegs);
            this.lastFlagReason = `IN ${dst.reg}, Port ${port.toString(16).toUpperCase().padStart(port > 255 ? 4 : 2, '0')}h -> Okunan sanal değer: ${lowByte.toString(16).toUpperCase().padStart(2, '0')}h (${lowByte})`;
          }
        }
        break;
      }

      case 'OUT': {
        const dst = ops[0];
        const src = ops[1];
        if (src.kind === 'register') {
          const port =
            dst.kind === 'immediate' ? dst.value & 0xff : this.getReg('DX') & 0xffff;
          const is16 = src.size === 16;
          if (is16) {
            const val16 = this.getReg(src.reg);
            this.ports[port] = val16 & 0xff;
            this.ports[(port + 1) & 0xffff] = (val16 >> 8) & 0xff;
            changedPorts.push(port, (port + 1) & 0xffff);
            this.lastFlagReason = `OUT Port ${port.toString(16).toUpperCase().padStart(port > 255 ? 4 : 2, '0')}h, ${src.reg} -> Yazılan değer: ${val16.toString(16).toUpperCase().padStart(4, '0')}h`;
          } else {
            const val8 = this.getReg(src.reg) & 0xff;
            this.ports[port] = val8;
            changedPorts.push(port);
            this.lastFlagReason = `OUT Port ${port.toString(16).toUpperCase().padStart(port > 255 ? 4 : 2, '0')}h, ${src.reg} -> Yazılan değer: ${val8.toString(16).toUpperCase().padStart(2, '0')}h (${val8})`;
          }
        }
        break;
      }

      case 'CBW': {
        const alSigned = toSigned(this.getReg('AL'), 8);
        this.setReg('AX', alSigned & 0xffff, changedRegs);
        break;
      }

      case 'SHR': {
        const size = this.resolveOpSize(ops[0]);
        const val = this.readOperand(ops[0], size, inst.line);
        const count =
          ops[1].kind === 'register' ? this.getReg('CL') & 0x1f : ops[1].kind === 'immediate' ? ops[1].value : 1;
        if (val !== null) {
          const res = computeShrFlags(val, count, size, this.flags);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'SHL': {
        const size = this.resolveOpSize(ops[0]);
        const val = this.readOperand(ops[0], size, inst.line);
        const count =
          ops[1].kind === 'register' ? this.getReg('CL') & 0x1f : ops[1].kind === 'immediate' ? ops[1].value : 1;
        if (val !== null) {
          const res = computeShlFlags(val, count, size, this.flags);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'AND':
      case 'OR':
      case 'XOR':
      case 'TEST': {
        const size = this.resolveOpSize(ops[0], ops[1]);
        const a = this.readOperand(ops[0], size, inst.line);
        const b = this.readOperand(ops[1], size, inst.line);
        if (a !== null && b !== null) {
          const rawRes = mn === 'OR' ? a | b : mn === 'XOR' ? a ^ b : a & b;
          const res = computeLogicFlags(rawRes, size, mn, a, b);
          if (mn === 'TEST') {
            this.applyFlags(res.flags, res.reason, changedFlags);
          } else if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'JMP':
      case 'JC':
      case 'JNC':
      case 'JZ':
      case 'JNZ':
      case 'JE':
      case 'JNE':
      case 'JS':
      case 'JNS':
      case 'JO':
      case 'JNO':
      case 'JP':
      case 'JNP':
      case 'JA':
      case 'JAE':
      case 'JB':
      case 'JBE':
      case 'JG':
      case 'JGE':
      case 'JL':
      case 'JLE': {
        const targetOp = ops[0];
        if (targetOp.kind === 'label') {
          const { CF, ZF, SF, OF, PF = 0 } = this.flags;
          let take = false;
          switch (mn) {
            case 'JMP':
              take = true;
              break;
            case 'JC':
            case 'JB':
              take = CF === 1;
              break;
            case 'JNC':
            case 'JAE':
              take = CF === 0;
              break;
            case 'JZ':
            case 'JE':
              take = ZF === 1;
              break;
            case 'JNZ':
            case 'JNE':
              take = ZF === 0;
              break;
            case 'JS':
              take = SF === 1;
              break;
            case 'JNS':
              take = SF === 0;
              break;
            case 'JO':
              take = OF === 1;
              break;
            case 'JNO':
              take = OF === 0;
              break;
            case 'JP':
              take = PF === 1;
              break;
            case 'JNP':
              take = PF === 0;
              break;
            case 'JA':
              take = CF === 0 && ZF === 0;
              break;
            case 'JBE':
              take = CF === 1 || ZF === 1;
              break;
            case 'JG':
              take = ZF === 0 && SF === OF;
              break;
            case 'JGE':
              take = SF === OF;
              break;
            case 'JL':
              take = SF !== OF;
              break;
            case 'JLE':
              take = ZF === 1 || SF !== OF;
              break;
          }
          if (take) {
            const targetIdx = this.program.labels.get(targetOp.key);
            if (targetIdx !== undefined) {
              nextIp = targetIdx;
            }
          }
        }
        break;
      }

      case 'LOOP': {
        const targetOp = ops[0];
        const nextCx = (this.getReg('CX') - 1) & 0xffff;
        this.setReg('CX', nextCx, changedRegs);
        if (nextCx !== 0 && targetOp.kind === 'label') {
          const targetIdx = this.program.labels.get(targetOp.key);
          if (targetIdx !== undefined) {
            nextIp = targetIdx;
          }
        }
        break;
      }

      case 'CALL': {
        const targetOp = ops[0];
        if (targetOp.kind === 'label') {
          if (this.registers.SP < 2) {
            this.failRuntime({
              code: 'STACK_OVERFLOW',
              severity: 'error',
              line: inst.line,
              title: 'Stack taşması (CALL)',
              message: 'Prosedür çağrısı sırasında stack doldu (muhtemelen sonsuz özyineleme).',
              suggestion: 'Prosedürün kendini sonsuz şekilde çağırmadığından emin olun.',
            });
            break;
          }
          const newSp = (this.registers.SP - 2) & 0xffff;
          this.setReg('SP', newSp, changedRegs);
          const returnLine = this.program.instructions[nextIp]?.line;
          this.stack.push({
            sp: newSp,
            value: nextIp,
            label: `CALL ${targetOp.name} (RET -> satır ${returnLine ?? 'son'})`,
            kind: 'call',
          });
          const targetIdx = this.program.labels.get(targetOp.key);
          if (targetIdx !== undefined) {
            nextIp = targetIdx;
          }
        }
        break;
      }

      case 'RET': {
        if (this.stack.length === 0) {
          this.failRuntime({
            code: 'STACK_UNDERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'RET çağrıldı ancak dönüş adresi yok',
            message: 'Stack boşken RET çalıştırıldı. Prosedür CALL ile çağrılmadan çalıştırılmış veya fazla POP yapılmış olabilir.',
            suggestion:
              'main prosedürünü `mov ah, 4ch / int 21h` ile bitirin; alt prosedürleri `main endp` sonrasına koyup `call` ile çağırın.',
          });
          break;
        }
        const retEntry = this.stack.pop()!;
        this.setReg('SP', (this.registers.SP + 2) & 0xffff, changedRegs);
        nextIp = retEntry.value;
        break;
      }

      case 'INT': {
        if (ops[0].kind === 'immediate' && ops[0].value === 0x21) {
          this.handleInt21h(inst, changedRegs);
        } else {
          this.failRuntime({
            code: 'UNSUPPORTED_INT',
            severity: 'error',
            line: inst.line,
            title: 'Desteklenmeyen kesme (INT)',
            message: `Yalnızca DOS servisleri için \`int 21h\` desteklenmektedir.`,
            suggestion: 'Ekran çıktısı ve çıkış için `int 21h` kullanın.',
          });
        }
        break;
      }
    }

    if (!this.halted) {
      this.ipIndex = nextIp;
      this.registers.IP = nextIp;
      if (this.ipIndex >= this.program.instructions.length) {
        this.halted = true;
      }
    }

    this.changedRegisters = Array.from(changedRegs);
    this.changedFlags = changedFlags;
    this.changedMemoryOffsets = changedMem;
    this.changedPorts = changedPorts;
    return this.getState();
  }

  public run(maxSteps = DEFAULT_MAX_STEPS): ExecutionState {
    while (!this.halted) {
      if (this.stepCount >= maxSteps) {
        const currLine = this.program.instructions[this.ipIndex]?.line ?? this.lastExecutedLine ?? 1;
        this.failRuntime({
          code: 'INFINITE_LOOP',
          severity: 'error',
          line: currLine,
          title: `Sonsuz döngü koruması (${maxSteps.toLocaleString('tr-TR')} adım aşıldı)`,
          message: `Program ${maxSteps.toLocaleString('tr-TR')} adımda sonlanmadığı için güvenli şekilde durduruldu.`,
          suggestion:
            'Döngü bitiş koşulunu kontrol edin: CX registerı 0 olarak başlatılmış (LOOP 65536 kez döner), INC SI unutulmuş veya yanlış bir etikete JMP atılmış olabilir.',
        });
        break;
      }
      // Don't flood history buffer during full Run
      this.step(false);
    }
    return this.getState();
  }

  /** Read a named .data variable/array from live memory */
  public readSymbolValues(symbolName: string, signed = false): number[] | null {
    const sym = this.program.dataSymbolMap.get(symbolName.toLowerCase());
    if (!sym) return null;
    const vals: number[] = [];
    for (let i = 0; i < sym.count; i++) {
      const addr = sym.offset + i * sym.elementSize;
      if (sym.elementSize === 1) {
        const raw = this.memory[addr];
        vals.push(signed ? toSigned(raw, 8) : raw);
      } else if (sym.elementSize === 2) {
        const raw = this.memory[addr] | (this.memory[addr + 1] << 8);
        vals.push(signed ? toSigned(raw, 16) : raw);
      } else {
        let raw = 0;
        for (let b = 0; b < Math.min(4, sym.elementSize); b++) {
          raw += this.memory[addr + b] * Math.pow(256, b);
        }
        vals.push(raw);
      }
    }
    return vals;
  }
}
