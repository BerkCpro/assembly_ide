import {
  computeAddFlags,
  computeIncDecFlags,
  computeLogicFlags,
  computeNegFlags,
  computeRclFlags,
  computeRcrFlags,
  computeRolFlags,
  computeRorFlags,
  computeSarFlags,
  computeShlFlags,
  computeShrFlags,
  computeSubFlags,
  packFlags16,
  toSigned,
  unpackFlags16,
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
  WaitingForInput,
} from './types';

export const DEFAULT_MAX_STEPS = 10_000;
const MAX_HISTORY = 500;
const DATA_SEG_VALUE = 0x0700;
const CODE_SEG_VALUE = 0x0800;
const STACK_SEG_VALUE = 0x0900;

export const DEFAULT_VIRTUAL_PORTS: Readonly<Record<number, number>> = {
  0x20: 0x00, // 8259 PIC Master Command (EOI: 20h)
  0x21: 0x00, // 8259 PIC Master IMR (Interrupt Mask Register)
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
  inputQueue: string;
  waitingForInput: WaitingForInput | null;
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
  private inputQueue!: string;
  private waitingForInput!: WaitingForInput | null;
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

  constructor(program: CompiledProgram, initialInput = '') {
    this.program = program;
    this.reset(initialInput);
  }

  public reset(initialInput = ''): void {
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
    this.flags = { CF: 0, ZF: 0, SF: 0, OF: 0, PF: 0, DF: 0, IF: 1 };
    this.memory = new Uint8Array(this.program.dataBytes);
    this.ports = { ...DEFAULT_VIRTUAL_PORTS };
    this.stack = [];
    this.output = '';
    this.inputQueue = initialInput;
    this.waitingForInput = null;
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

  public queueInput(text: string): void {
    this.inputQueue += text;
  }

  public provideInput(text: string): ExecutionState {
    if (!this.waitingForInput || this.halted) {
      if (text) this.inputQueue += text;
      return this.getState();
    }

    const req = this.waitingForInput;
    const changedRegs = new Set<string>();
    const changedMem: number[] = [];

    if (req.kind === 'char') {
      const ch = text.length > 0 ? text[0] : '\r';
      const code = ch.charCodeAt(0) & 0xff;
      if (text.length > 1) {
        this.inputQueue = text.slice(1) + this.inputQueue;
      }
      this.setReg('AL', code, changedRegs);
      if (req.echo) {
        this.output += code === 0x0d ? '\n' : ch;
      }
      this.lastFlagReason = `INT 21h (AH=${req.ah.toString(16).toUpperCase().padStart(2, '0')}h) -> AL = '${code === 0x0d ? 'Enter' : ch}' (${code.toString(16).toUpperCase().padStart(2, '0')}h)`;
    } else {
      const clean = text.replace(/\r?\n$/, '');
      const bufAddr = req.bufferAddr ?? 0;
      const maxLen = req.maxLen ?? 0;
      this.writeBufferedString(bufAddr, maxLen, clean, req.line, changedMem);
      this.output += `${clean}\n`;
      this.lastFlagReason = `INT 21h (0Ah) -> "${clean}" (${Math.min(clean.length, Math.max(0, maxLen - 1))} karakter) belleğe yazıldı`;
    }

    this.waitingForInput = null;
    if (!this.halted) {
      this.ipIndex = this.ipIndex + 1;
      this.registers.IP = this.ipIndex;
      if (this.ipIndex >= this.program.instructions.length) {
        this.halted = true;
      }
    }

    this.changedRegisters = Array.from(changedRegs);
    this.changedFlags = [];
    this.changedMemoryOffsets = changedMem;
    this.changedPorts = [];
    return this.getState();
  }

  private writeBufferedString(
    bufAddr: number,
    maxLen: number,
    str: string,
    line: number,
    changedMem: number[],
  ): boolean {
    const capacity = maxLen > 0 ? maxLen - 1 : 0;
    const truncated = str.slice(0, capacity);
    const neededEnd = bufAddr + 2 + truncated.length + 1;
    if (bufAddr < 0 || neededEnd > this.memory.length) {
      this.failRuntime({
        code: 'MEMORY_OUT_OF_BOUNDS',
        severity: 'error',
        line,
        title: 'INT 21h (0Ah) bellek sınırı aşıldı',
        message: `DX=${bufAddr.toString(16).toUpperCase()}h tamponu veri segmenti sınırını aşıyor.`,
        suggestion: 'Tamponu `buf db 20, ?, 20 dup(?)` şeklinde yeterli boyutta tanımlayın.',
      });
      return false;
    }

    this.memory[bufAddr + 1] = truncated.length & 0xff;
    changedMem.push(bufAddr + 1);
    for (let i = 0; i < truncated.length; i++) {
      this.memory[bufAddr + 2 + i] = truncated.charCodeAt(i) & 0xff;
      changedMem.push(bufAddr + 2 + i);
    }
    this.memory[bufAddr + 2 + truncated.length] = 0x0d; // CR
    changedMem.push(bufAddr + 2 + truncated.length);
    return true;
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
    this.inputQueue = prev.inputQueue;
    this.waitingForInput = prev.waitingForInput ? { ...prev.waitingForInput } : null;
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
      inputQueue: this.inputQueue,
      waitingForInput: this.waitingForInput ? { ...this.waitingForInput } : null,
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
      waitingForInput: this.waitingForInput ? { ...this.waitingForInput } : null,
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
    const merged: FlagsState = { ...this.flags, ...next };
    (['CF', 'ZF', 'SF', 'OF', 'PF', 'IF'] as (keyof FlagsState)[]).forEach((k) => {
      if (this.flags[k] !== merged[k]) {
        changedFlags.push(k);
      }
    });
    this.flags = merged;
    this.lastFlagReason = reason;
  }

  private failRuntime(diag: Diagnostic): void {
    this.error = diag;
    this.halted = true;
  }

  private handleInt21h(
    inst: Instruction,
    changedRegs: Set<string>,
    changedFlags: (keyof FlagsState)[],
    changedMem: number[],
  ): boolean {
    const ah = this.getReg('AH');

    if (ah === 0x00 || ah === 0x4c) {
      this.halted = true;
      this.exitCode = ah === 0x4c ? this.getReg('AL') : 0;
      return false;
    }

    if (ah === 0x01 || ah === 0x07 || ah === 0x08) {
      const echo = ah === 0x01;
      if (this.inputQueue.length > 0) {
        const ch = this.inputQueue[0];
        this.inputQueue = this.inputQueue.slice(1);
        const code = ch.charCodeAt(0) & 0xff;
        this.setReg('AL', code, changedRegs);
        if (echo) {
          this.output += code === 0x0d ? '\n' : ch;
        }
        this.lastFlagReason = `INT 21h (AH=${ah.toString(16).toUpperCase().padStart(2, '0')}h) -> AL = '${code === 0x0d ? 'Enter' : ch}' (${code.toString(16).toUpperCase().padStart(2, '0')}h)`;
        return false;
      }
      this.waitingForInput = {
        kind: 'char',
        ah,
        echo,
        line: inst.line,
      };
      return true;
    }

    if (ah === 0x02) {
      // Print single ASCII char in DL
      // CRITICAL REAL DOS BEHAVIOR: INT 21h / AH=02h sets AL = DL!
      const dl = this.getReg('DL');
      this.output += String.fromCharCode(dl);
      this.setReg('AL', dl, changedRegs);
      return false;
    }

    if (ah === 0x06) {
      // Direct Console I/O
      const dl = this.getReg('DL');
      if (dl !== 0xff) {
        this.output += String.fromCharCode(dl);
        this.setReg('AL', dl, changedRegs);
      } else if (this.inputQueue.length > 0) {
        const ch = this.inputQueue[0];
        this.inputQueue = this.inputQueue.slice(1);
        this.setReg('AL', ch.charCodeAt(0) & 0xff, changedRegs);
        this.applyFlags({ ...this.flags, ZF: 0 }, 'INT 21h (06h): Karakter okundu (ZF=0)', changedFlags);
      } else {
        this.setReg('AL', 0, changedRegs);
        this.applyFlags({ ...this.flags, ZF: 1 }, 'INT 21h (06h): Tamponda karakter yok (ZF=1)', changedFlags);
      }
      return false;
    }

    if (ah === 0x09) {
      // Print $-terminated string at DS:DX (scans live memory so dynamic 0Ah buffers work!)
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
        return false;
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
        chars += String.fromCharCode(byte);
      }

      if (!foundDollar) {
        const exactSym = this.program.dataSymbols.find((s) => s.offset === dx);
        this.failRuntime({
          code: 'MISSING_DOLLAR_TERMINATOR',
          severity: 'error',
          line: inst.line,
          title: exactSym
            ? `String sonunda '$' karakteri eksik ('${exactSym.name}')`
            : `INT 21h (09h) için '$' sonlandırıcısı bulunamadı`,
          message: exactSym
            ? `INT 21h (AH=09h) servisi '${exactSym.name}' metnini '$' karakterine kadar basar, ancak bellekte '$' bulunamadı!`
            : `DX=${dx.toString(16).toUpperCase()}h adresinden itibaren '$' karakteri bulunamadı.`,
          suggestion: "Ekrana yazdıracağınız metnin sonuna '$' karakteri ekleyin (dinamik 0Ah tamponuysa sonuna '$' yazın).",
        });
        return false;
      }

      this.output += chars;
      return false;
    }

    if (ah === 0x0a) {
      // Buffered String Input at DS:DX ([DX]=maxLen, [DX+1]=actualLen, [DX+2..]=chars+0Dh)
      const dx = this.getReg('DX');
      if (dx < 0 || dx + 2 >= this.memory.length) {
        this.failRuntime({
          code: 'MEMORY_OUT_OF_BOUNDS',
          severity: 'error',
          line: inst.line,
          title: 'INT 21h (0Ah) geçersiz tampon adresi',
          message: `DX (${dx.toString(16).toUpperCase()}h) tamponu geçerli veri segmenti dışında.`,
          suggestion: 'Örnek tampon: `buf db 20, ?, 20 dup(?)` ve `mov dx, offset buf`.',
        });
        return false;
      }

      const maxLen = this.memory[dx];
      if (maxLen === 0) {
        this.failRuntime({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: inst.line,
          title: 'INT 21h (0Ah) tampon boyutu 0',
          message: 'Tamponun ilk baytı (`[DX]`) alınabilecek maksimum uzunluğu belirtmelidir (ör. `20`).',
          suggestion: 'Tamponu `buf db 20, ?, 20 dup(?)` şeklinde tanımlayın.',
        });
        return false;
      }

      const newlineIdx = this.inputQueue.search(/\r|\n/);
      if (newlineIdx >= 0) {
        const lineStr = this.inputQueue.slice(0, newlineIdx);
        const nextPos =
          this.inputQueue[newlineIdx] === '\r' && this.inputQueue[newlineIdx + 1] === '\n'
            ? newlineIdx + 2
            : newlineIdx + 1;
        this.inputQueue = this.inputQueue.slice(nextPos);
        this.writeBufferedString(dx, maxLen, lineStr, inst.line, changedMem);
        this.output += `${lineStr}\n`;
        this.lastFlagReason = `INT 21h (0Ah) -> "${lineStr}" belleğe yazıldı`;
        return false;
      }

      this.waitingForInput = {
        kind: 'string',
        ah: 0x0a,
        echo: true,
        maxLen,
        bufferAddr: dx,
        line: inst.line,
      };
      return true;
    }

    if (ah === 0x0b) {
      // Check STDIN input status
      this.setReg('AL', this.inputQueue.length > 0 ? 0xff : 0x00, changedRegs);
      return false;
    }

    this.failRuntime({
      code: 'UNSUPPORTED_INT',
      severity: 'error',
      line: inst.line,
      title: `Desteklenmeyen INT 21h servisi: AH=${ah.toString(16).toUpperCase().padStart(2, '0')}h`,
      message: `Desteklenen DOS INT 21h servisleri: 00h/4Ch (çıkış), 01h/07h/08h (karakter al), 02h (karakter bas), 06h (doğrudan I/O), 09h (string bas), 0Ah (string al), 0Bh (girdi durumu).`,
      suggestion: 'INT 21h öncesi AH registerına desteklenen bir servis kodu yükleyin.',
    });
    return false;
  }

  private handleInt10h(inst: Instruction): void {
    const ah = this.getReg('AH');
    if (ah === 0x0e) {
      // BIOS Teletype character output in AL
      this.output += String.fromCharCode(this.getReg('AL'));
      return;
    }
    if (ah === 0x00) {
      // Set video mode / clear screen
      this.output = '';
      return;
    }
    if (ah === 0x02) {
      // Set cursor position (no-op in stream terminal)
      return;
    }
    this.failRuntime({
      code: 'UNSUPPORTED_INT',
      severity: 'error',
      line: inst.line,
      title: `Desteklenmeyen INT 10h servisi: AH=${ah.toString(16).toUpperCase().padStart(2, '0')}h`,
      message: `BIOS INT 10h için AH=0Eh (teletype karakter yazdır), AH=00h (ekran temizle) ve AH=02h desteklenir.`,
      suggestion: 'Karakter yazdırmak için `mov ah, 0eh / int 10h` veya DOS `int 21h` kullanın.',
    });
  }

  public step(recordHistory = true): ExecutionState {
    if (this.halted || this.waitingForInput) return this.getState();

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

      case 'HLT':
        this.halted = true;
        this.exitCode = 0;
        break;

      case 'CLC':
        this.applyFlags({ ...this.flags, CF: 0 }, 'CLC -> Carry bayrağı sıfırlandı (CF=0)', changedFlags);
        break;

      case 'STC':
        this.applyFlags({ ...this.flags, CF: 1 }, 'STC -> Carry bayrağı 1 yapıldı (CF=1)', changedFlags);
        break;

      case 'CMC': {
        const nextCf: 0 | 1 = this.flags.CF ? 0 : 1;
        this.applyFlags({ ...this.flags, CF: nextCf }, `CMC -> Carry terslendi (CF=${nextCf})`, changedFlags);
        break;
      }

      case 'CLD':
        this.flags = { ...this.flags, DF: 0 };
        this.lastFlagReason = 'CLD -> Direction Flag=0 (String komutları ileri gider)';
        break;

      case 'STD':
        this.flags = { ...this.flags, DF: 1 };
        this.lastFlagReason = 'STD -> Direction Flag=1 (String komutları geri gider)';
        break;

      case 'CLI':
        this.applyFlags(
          { ...this.flags, IF: 0 },
          'CLI -> Interrupt Flag=0 (Maskelenebilir donanım kesmeleri kapatıldı)',
          changedFlags,
        );
        break;

      case 'STI':
        this.applyFlags(
          { ...this.flags, IF: 1 },
          'STI -> Interrupt Flag=1 (Maskelenebilir donanım kesmeleri açıldı)',
          changedFlags,
        );
        break;

      case 'INTO':
        if (this.flags.OF === 1) {
          this.lastFlagReason = 'INTO -> OF=1 olduğu için Type 4 (Overflow) kesmesi tetiklendi!';
        } else {
          this.lastFlagReason = 'INTO -> OF=0 olduğu için kesme oluşmadı (devam edildi)';
        }
        break;

      case 'LAHF': {
        const lowFlags = packFlags16(this.flags) & 0xff;
        this.setReg('AH', lowFlags, changedRegs);
        break;
      }

      case 'SAHF': {
        const ah = this.getReg('AH');
        const next = {
          ...this.flags,
          CF: ((ah >> 0) & 1) as 0 | 1,
          PF: ((ah >> 2) & 1) as 0 | 1,
          ZF: ((ah >> 6) & 1) as 0 | 1,
          SF: ((ah >> 7) & 1) as 0 | 1,
        };
        this.applyFlags(next, 'SAHF -> Alt bayraklar AH registerından yüklendi', changedFlags);
        break;
      }

      case 'PUSHF': {
        if (this.registers.SP < 2) {
          this.failRuntime({
            code: 'STACK_OVERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'Stack taşması (PUSHF)',
            message: 'Stack alanı doldu.',
            suggestion: 'Her PUSHF için bir POPF kullanın.',
          });
          break;
        }
        const fWord = packFlags16(this.flags);
        const newSp = (this.registers.SP - 2) & 0xffff;
        this.setReg('SP', newSp, changedRegs);
        this.stack.push({
          sp: newSp,
          value: fWord,
          label: `PUSHF (${fWord.toString(16).toUpperCase().padStart(4, '0')}h)`,
          kind: 'push',
        });
        break;
      }

      case 'POPF': {
        if (this.stack.length === 0) {
          this.failRuntime({
            code: 'STACK_UNDERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'Boş Stack üzerinden POPF',
            message: 'Stack boşken POPF çalıştırıldı.',
            suggestion: 'POPF öncesinde PUSHF yapıldığından emin olun.',
          });
          break;
        }
        const entry = this.stack.pop()!;
        this.setReg('SP', (this.registers.SP + 2) & 0xffff, changedRegs);
        this.applyFlags(unpackFlags16(entry.value), 'POPF -> Bayraklar Stack\'ten geri yüklendi', changedFlags);
        break;
      }

      case 'PUSHA': {
        if (this.registers.SP < 16) {
          this.failRuntime({
            code: 'STACK_OVERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'Stack taşması (PUSHA)',
            message: 'PUSHA için Stack\'te 16 byte yer yok.',
            suggestion: '`.stack 100h` boyutunu veya eşleşen POPA çağrılarını kontrol edin.',
          });
          break;
        }
        const origSp = this.registers.SP;
        const order: Array<{ name: string; val: number }> = [
          { name: 'AX', val: this.registers.AX },
          { name: 'CX', val: this.registers.CX },
          { name: 'DX', val: this.registers.DX },
          { name: 'BX', val: this.registers.BX },
          { name: 'SP', val: origSp },
          { name: 'BP', val: this.registers.BP },
          { name: 'SI', val: this.registers.SI },
          { name: 'DI', val: this.registers.DI },
        ];
        for (const item of order) {
          const spNow = (this.registers.SP - 2) & 0xffff;
          this.setReg('SP', spNow, changedRegs);
          this.stack.push({
            sp: spNow,
            value: item.val & 0xffff,
            label: `PUSHA ${item.name}`,
            kind: 'push',
          });
        }
        break;
      }

      case 'POPA': {
        if (this.stack.length < 8) {
          this.failRuntime({
            code: 'STACK_UNDERFLOW',
            severity: 'error',
            line: inst.line,
            title: 'Yetersiz Stack (POPA)',
            message: 'POPA 8 adet 16-bit değer bekler ancak Stack\'te yeterli eleman yok.',
            suggestion: 'POPA öncesinde eşleşen bir PUSHA yapıldığından emin olun.',
          });
          break;
        }
        const regsOrder: Array<'DI' | 'SI' | 'BP' | null | 'BX' | 'DX' | 'CX' | 'AX'> = [
          'DI',
          'SI',
          'BP',
          null, // skip saved SP
          'BX',
          'DX',
          'CX',
          'AX',
        ];
        for (const r of regsOrder) {
          const entry = this.stack.pop()!;
          this.setReg('SP', (this.registers.SP + 2) & 0xffff, changedRegs);
          if (r) this.setReg(r, entry.value, changedRegs);
        }
        break;
      }

      case 'XLAT':
      case 'XLATB': {
        const addr = (this.getReg('BX') + this.getReg('AL')) & 0xffff;
        const val = this.readMem(addr, 8, inst.line);
        if (val !== null) {
          this.setReg('AL', val, changedRegs);
        }
        break;
      }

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

      case 'CWD': {
        const sign = (this.getReg('AX') & 0x8000) !== 0 ? 0xffff : 0x0000;
        this.setReg('DX', sign, changedRegs);
        break;
      }

      case 'NOT': {
        const size = this.resolveOpSize(ops[0]);
        const val = this.readOperand(ops[0], size, inst.line);
        if (val !== null) {
          const mask = size === 8 ? 0xff : 0xffff;
          this.writeOperand(ops[0], (~val) & mask, size, inst.line, changedRegs, changedMem);
        }
        break;
      }

      case 'SHR':
      case 'SHL':
      case 'SAL':
      case 'SAR':
      case 'ROL':
      case 'ROR':
      case 'RCL':
      case 'RCR': {
        const size = this.resolveOpSize(ops[0]);
        const val = this.readOperand(ops[0], size, inst.line);
        const count =
          ops[1].kind === 'register'
            ? this.getReg('CL') & 0x1f
            : ops[1].kind === 'immediate'
              ? ops[1].value
              : 1;
        if (val !== null) {
          const res =
            mn === 'SHR'
              ? computeShrFlags(val, count, size, this.flags)
              : mn === 'SHL' || mn === 'SAL'
                ? computeShlFlags(val, count, size, this.flags)
                : mn === 'SAR'
                  ? computeSarFlags(val, count, size, this.flags)
                  : mn === 'ROL'
                    ? computeRolFlags(val, count, size, this.flags)
                    : mn === 'ROR'
                      ? computeRorFlags(val, count, size, this.flags)
                      : mn === 'RCL'
                        ? computeRclFlags(val, count, size, this.flags)
                        : computeRcrFlags(val, count, size, this.flags);
          if (this.writeOperand(ops[0], res.result, size, inst.line, changedRegs, changedMem)) {
            this.applyFlags(res.flags, res.reason, changedFlags);
          }
        }
        break;
      }

      case 'MOVSB':
      case 'MOVSW':
      case 'LODSB':
      case 'LODSW':
      case 'STOSB':
      case 'STOSW':
      case 'CMPSB':
      case 'CMPSW':
      case 'SCASB':
      case 'SCASW': {
        const isWord = mn.endsWith('W');
        const opSize: OperandSize = isWord ? 16 : 8;
        const delta = this.flags.DF ? (isWord ? -2 : -1) : isWord ? 2 : 1;
        const isCompare = mn.startsWith('CMPS') || mn.startsWith('SCAS');
        let iters = 1;
        if (inst.repPrefix) {
          iters = this.getReg('CX');
        }
        const safetyCap = Math.min(iters, 4096);
        for (let stepI = 0; stepI < safetyCap; stepI++) {
          const si = this.getReg('SI');
          const di = this.getReg('DI');

          if (mn.startsWith('MOVS')) {
            const v = this.readMem(si, opSize, inst.line);
            if (v === null || !this.writeMem(di, v, opSize, inst.line, changedMem)) break;
            this.setReg('SI', (si + delta) & 0xffff, changedRegs);
            this.setReg('DI', (di + delta) & 0xffff, changedRegs);
          } else if (mn.startsWith('LODS')) {
            const v = this.readMem(si, opSize, inst.line);
            if (v === null) break;
            this.setReg(isWord ? 'AX' : 'AL', v, changedRegs);
            this.setReg('SI', (si + delta) & 0xffff, changedRegs);
          } else if (mn.startsWith('STOS')) {
            const v = this.getReg(isWord ? 'AX' : 'AL');
            if (!this.writeMem(di, v, opSize, inst.line, changedMem)) break;
            this.setReg('DI', (di + delta) & 0xffff, changedRegs);
          } else if (mn.startsWith('CMPS')) {
            const a = this.readMem(si, opSize, inst.line);
            const b = this.readMem(di, opSize, inst.line);
            if (a === null || b === null) break;
            const res = computeSubFlags(a, b, opSize, 'CMP');
            this.applyFlags(res.flags, res.reason, changedFlags);
            this.setReg('SI', (si + delta) & 0xffff, changedRegs);
            this.setReg('DI', (di + delta) & 0xffff, changedRegs);
          } else if (mn.startsWith('SCAS')) {
            const a = this.getReg(isWord ? 'AX' : 'AL');
            const b = this.readMem(di, opSize, inst.line);
            if (b === null) break;
            const res = computeSubFlags(a, b, opSize, 'CMP');
            this.applyFlags(res.flags, res.reason, changedFlags);
            this.setReg('DI', (di + delta) & 0xffff, changedRegs);
          }

          if (inst.repPrefix) {
            const nextCx = (this.getReg('CX') - 1) & 0xffff;
            this.setReg('CX', nextCx, changedRegs);
            if (nextCx === 0) break;
            if (isCompare) {
              if (inst.repPrefix === 'REPE' && this.flags.ZF === 0) break;
              if (inst.repPrefix === 'REPNE' && this.flags.ZF === 1) break;
            }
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
      case 'JPE':
      case 'JPO':
      case 'JA':
      case 'JAE':
      case 'JB':
      case 'JBE':
      case 'JNA':
      case 'JNAE':
      case 'JNB':
      case 'JNBE':
      case 'JG':
      case 'JGE':
      case 'JL':
      case 'JLE':
      case 'JNG':
      case 'JNGE':
      case 'JNL':
      case 'JNLE':
      case 'JCXZ': {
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
            case 'JNAE':
              take = CF === 1;
              break;
            case 'JNC':
            case 'JAE':
            case 'JNB':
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
            case 'JPE':
              take = PF === 1;
              break;
            case 'JNP':
            case 'JPO':
              take = PF === 0;
              break;
            case 'JA':
            case 'JNBE':
              take = CF === 0 && ZF === 0;
              break;
            case 'JBE':
            case 'JNA':
              take = CF === 1 || ZF === 1;
              break;
            case 'JG':
            case 'JNLE':
              take = ZF === 0 && SF === OF;
              break;
            case 'JGE':
            case 'JNL':
              take = SF === OF;
              break;
            case 'JL':
            case 'JNGE':
              take = SF !== OF;
              break;
            case 'JLE':
            case 'JNG':
              take = ZF === 1 || SF !== OF;
              break;
            case 'JCXZ':
              take = this.getReg('CX') === 0;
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

      case 'LOOP':
      case 'LOOPE':
      case 'LOOPZ':
      case 'LOOPNE':
      case 'LOOPNZ': {
        const targetOp = ops[0];
        const nextCx = (this.getReg('CX') - 1) & 0xffff;
        this.setReg('CX', nextCx, changedRegs);
        const condOk =
          mn === 'LOOP'
            ? true
            : mn === 'LOOPE' || mn === 'LOOPZ'
              ? this.flags.ZF === 1
              : this.flags.ZF === 0;
        if (nextCx !== 0 && condOk && targetOp.kind === 'label') {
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
        const extraPop = ops[0]?.kind === 'immediate' ? ops[0].value & 0xffff : 0;
        this.setReg('SP', (this.registers.SP + 2 + extraPop) & 0xffff, changedRegs);
        nextIp = retEntry.value;
        break;
      }

      case 'IRET': {
        if (this.stack.length === 0) {
          // Graceful halt when ISR is stepped standalone in an isolated snippet
          this.applyFlags(
            { ...this.flags, IF: 1 },
            'IRET -> ISR sonlandı (IF=1 geri yüklendi)',
            changedFlags,
          );
          this.halted = true;
          this.exitCode = 0;
          break;
        }
        if (this.stack.length >= 3 && this.stack[this.stack.length - 1].kind === 'call') {
          // Full interrupt frame: IP, CS, FLAGS
          const ipEntry = this.stack.pop()!;
          const csEntry = this.stack.pop()!;
          const flagsEntry = this.stack.pop()!;
          this.setReg('SP', (this.registers.SP + 6) & 0xffff, changedRegs);
          this.setReg('CS', csEntry.value & 0xffff, changedRegs);
          this.applyFlags(
            unpackFlags16(flagsEntry.value),
            'IRET -> POP IP, POP CS, POP FLAGS ile ana programa dönüldü',
            changedFlags,
          );
          nextIp = ipEntry.value;
        } else {
          // Simulated CALL to ISR proc: pop return IP and restore IF=1
          const retEntry = this.stack.pop()!;
          this.setReg('SP', (this.registers.SP + 2) & 0xffff, changedRegs);
          this.applyFlags(
            { ...this.flags, IF: 1 },
            'IRET -> ISR dönüşü yapıldı (IP çekildi, IF=1)',
            changedFlags,
          );
          nextIp = retEntry.value;
        }
        break;
      }

      case 'INT': {
        if (ops[0].kind === 'immediate' && ops[0].value === 0x21) {
          const paused = this.handleInt21h(inst, changedRegs, changedFlags, changedMem);
          if (paused) {
            // Stay on INT 21h until provideInput() supplies char/string!
            nextIp = this.ipIndex;
          }
        } else if (ops[0].kind === 'immediate' && ops[0].value === 0x20) {
          this.halted = true;
          this.exitCode = 0;
        } else if (ops[0].kind === 'immediate' && ops[0].value === 0x10) {
          this.handleInt10h(inst);
        } else {
          this.failRuntime({
            code: 'UNSUPPORTED_INT',
            severity: 'error',
            line: inst.line,
            title: 'Desteklenmeyen kesme (INT)',
            message: `DOS için \`int 21h\` / \`int 20h\` ve BIOS ekranı için \`int 10h\` desteklenmektedir.`,
            suggestion: 'Girdi/çıktı ve çıkış için `int 21h` kullanın.',
          });
        }
        break;
      }
    }

    if (!this.halted && !this.waitingForInput) {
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
    while (!this.halted && !this.waitingForInput) {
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
