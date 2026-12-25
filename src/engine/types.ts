export type Reg8 = 'AL' | 'AH' | 'BL' | 'BH' | 'CL' | 'CH' | 'DL' | 'DH';
export type Reg16 =
  | 'AX'
  | 'BX'
  | 'CX'
  | 'DX'
  | 'SI'
  | 'DI'
  | 'BP'
  | 'SP'
  | 'DS'
  | 'ES'
  | 'SS'
  | 'CS';
export type RegName = Reg8 | Reg16;

export type OperandSize = 8 | 16;

export type TokenType =
  | 'IDENTIFIER'
  | 'DIRECTIVE'
  | 'AT_DATA'
  | 'NUMBER'
  | 'STRING'
  | 'COLON'
  | 'COMMA'
  | 'PLUS'
  | 'MINUS'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'LPAREN'
  | 'RPAREN'
  | 'QUESTION';

export interface Token {
  type: TokenType;
  value: string;
  numericValue?: number;
  line: number;
  col: number;
  length: number;
}

export interface SourceLine {
  /** Original line number in user's editor (1-based). For macro-expanded lines, the macro invocation line. */
  line: number;
  /** If expanded from a macro, the line inside the macro definition (1-based). */
  macroDefLine?: number;
  /** Name of the macro if this line came from a macro expansion. */
  macroName?: string;
  /** Tokens on this line. */
  tokens: Token[];
  /** Raw source text (for display / debugging). */
  raw: string;
}

export type DiagnosticSeverity = 'error' | 'warning';

export type DiagnosticCode =
  | 'LEX_ERROR'
  | 'SYNTAX_ERROR'
  | 'UNTERMINATED_MACRO'
  | 'MACRO_ARG_MISMATCH'
  | 'MACRO_RECURSION'
  | 'RESERVED_KEYWORD'
  | 'DUPLICATE_LABEL'
  | 'DUPLICATE_SYMBOL'
  | 'SIZE_MISMATCH'
  | 'MISSING_RET'
  | 'MISSING_DOLLAR_TERMINATOR'
  | 'UNDEFINED_SYMBOL'
  | 'INVALID_OPERAND'
  | 'MEMORY_TO_MEMORY'
  | 'DIRECT_SEGMENT_IMM'
  | 'UNTERMINATED_PROC'
  | 'INFINITE_LOOP'
  | 'DIV_BY_ZERO'
  | 'DIV_OVERFLOW'
  | 'STACK_UNDERFLOW'
  | 'STACK_OVERFLOW'
  | 'MEMORY_OUT_OF_BOUNDS'
  | 'UNSUPPORTED_INT'
  | 'NO_CODE_FOUND';

export interface Diagnostic {
  code: DiagnosticCode;
  severity: DiagnosticSeverity;
  line: number;
  col?: number;
  title: string;
  message: string;
  suggestion: string;
}

export interface DataSymbol {
  name: string;
  /** Lowercase canonical key */
  key: string;
  offset: number;
  /** 1 for db, 2 for dw, 4 for dd, 8 for dq, 10 for dt */
  elementSize: 1 | 2 | 4 | 8 | 10;
  /** Total element count */
  count: number;
  /** Total byte length */
  byteLength: number;
  /** True if defined with at least one string literal */
  isString: boolean;
  /** True if string contains '$' (0x24) */
  hasDollarTerminator: boolean;
  /** Original initial bytes */
  initialBytes: number[];
  /** Source line number */
  line: number;
}

export interface ProcInfo {
  name: string;
  key: string;
  startIndex: number;
  endIndex: number;
  startLine: number;
  endLine: number;
  hasRet: boolean;
  hasDosExit: boolean;
}

export interface MacroInfo {
  name: string;
  key: string;
  params: string[];
  localLabels: string[];
  startLine: number;
  endLine: number;
  callCount: number;
}

export type Operand =
  | {
      kind: 'register';
      reg: RegName;
      size: OperandSize;
    }
  | {
      kind: 'immediate';
      value: number;
      /** True if created from `offset var` or `offset var + disp` */
      isOffset?: boolean;
      symbolName?: string;
    }
  | {
      kind: 'dataSeg';
    }
  | {
      kind: 'label';
      name: string;
      key: string;
    }
  | {
      kind: 'memory';
      /** Explicit `byte ptr` / `word ptr`, or inferred from variable symbol */
      size?: OperandSize;
      /** Base symbol name (e.g. `num1`, `numbers`, `cube`) */
      symbolName?: string;
      /** Base symbol offset in `.data` (resolved by assembler) */
      baseOffset: number;
      /** Optional base register (`BX` or `BP`) */
      baseReg?: 'BX' | 'BP';
      /** Optional index register (`SI` or `DI`) */
      indexReg?: 'SI' | 'DI';
      /** Constant displacement (e.g. `+ 2`, `- 1`) */
      displacement: number;
      /** Raw expression string for diagnostics/UI */
      display: string;
    };

export type RepPrefix = 'REP' | 'REPE' | 'REPNE';

export interface Instruction {
  index: number;
  mnemonic: string;
  repPrefix?: RepPrefix;
  operands: Operand[];
  line: number;
  macroDefLine?: number;
  macroName?: string;
  raw: string;
}

export interface ProgramMetadata {
  hasModelSmall: boolean;
  hasStack: boolean;
  stackSize: number;
  hasDataSegment: boolean;
  hasCodeSegment: boolean;
  hasFullSegment: boolean;
  hasAssume: boolean;
  segmentsDefined: string[];
  directivesUsed: string[];
  hasDataSetup: boolean;
  hasDosExit: boolean;
  entryLabel: string | null;
  macros: MacroInfo[];
  procedures: ProcInfo[];
  instructionsUsed: string[];
  registersUsed: string[];
  labelsDefined: string[];
}

export interface CompiledProgram {
  ok: boolean;
  diagnostics: Diagnostic[];
  instructions: Instruction[];
  dataBytes: Uint8Array;
  dataSymbols: DataSymbol[];
  dataSymbolMap: Map<string, DataSymbol>;
  labels: Map<string, number>;
  entryIndex: number;
  metadata: ProgramMetadata;
}

export interface FlagsState {
  CF: 0 | 1;
  ZF: 0 | 1;
  SF: 0 | 1;
  OF: 0 | 1;
  PF?: 0 | 1;
  DF?: 0 | 1;
  IF?: 0 | 1;
}

export interface RegistersState {
  AX: number;
  BX: number;
  CX: number;
  DX: number;
  SI: number;
  DI: number;
  BP: number;
  SP: number;
  DS: number;
  ES: number;
  SS: number;
  CS: number;
  IP: number;
}

export interface StackEntry {
  sp: number;
  value: number;
  label: string;
  kind: 'call' | 'push';
}

export interface WaitingForInput {
  kind: 'char' | 'string';
  ah: number;
  echo: boolean;
  maxLen?: number;
  bufferAddr?: number;
  line: number;
}

export interface ExecutionState {
  registers: RegistersState;
  flags: FlagsState;
  memory: Uint8Array;
  ports: Record<number, number>;
  stack: StackEntry[];
  output: string;
  waitingForInput: WaitingForInput | null;
  stepCount: number;
  halted: boolean;
  exitCode: number | null;
  error: Diagnostic | null;
  currentInstructionIndex: number;
  currentLine: number | null;
  lastExecutedLine: number | null;
  lastMacroName?: string;
  lastFlagReason: string | null;
  changedRegisters: string[];
  changedFlags: (keyof FlagsState)[];
  changedMemoryOffsets: number[];
  changedPorts: number[];
}
