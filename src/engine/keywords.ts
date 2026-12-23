import type { Reg16, Reg8, RegName } from './types';

export const REGISTERS_8: ReadonlySet<Reg8> = new Set([
  'AL',
  'AH',
  'BL',
  'BH',
  'CL',
  'CH',
  'DL',
  'DH',
]);

export const REGISTERS_16: ReadonlySet<Reg16> = new Set([
  'AX',
  'BX',
  'CX',
  'DX',
  'SI',
  'DI',
  'BP',
  'SP',
  'DS',
  'ES',
  'SS',
  'CS',
]);

export const SEGMENT_REGISTERS: ReadonlySet<Reg16> = new Set([
  'DS',
  'ES',
  'SS',
  'CS',
]);

export const ALL_REGISTERS: ReadonlySet<string> = new Set([
  ...REGISTERS_8,
  ...REGISTERS_16,
  'IP',
]);

export const INSTRUCTIONS: ReadonlySet<string> = new Set([
  // Data movement
  'MOV',
  'LEA',
  'PUSH',
  'POP',
  'XCHG',
  // Arithmetic
  'ADD',
  'ADC',
  'SUB',
  'SBB',
  'INC',
  'DEC',
  'NEG',
  'MUL',
  'IMUL',
  'DIV',
  'IDIV',
  'CBW',
  // Bitwise / logical
  'SHR',
  'SHL',
  'AND',
  'OR',
  'XOR',
  'TEST',
  // I/O ports (Slide 21)
  'IN',
  'OUT',
  // Comparison & branching
  'CMP',
  'JMP',
  'JC',
  'JNC',
  'JZ',
  'JNZ',
  'JE',
  'JNE',
  'JS',
  'JNS',
  'JO',
  'JNO',
  'JP',
  'JNP',
  'JA',
  'JAE',
  'JB',
  'JBE',
  'JG',
  'JGE',
  'JL',
  'JLE',
  'LOOP',
  // Procedures & interrupts
  'CALL',
  'RET',
  'INT',
  'NOP',
]);

export const JUMP_INSTRUCTIONS: ReadonlySet<string> = new Set([
  'JMP',
  'JC',
  'JNC',
  'JZ',
  'JNZ',
  'JE',
  'JNE',
  'JS',
  'JNS',
  'JO',
  'JNO',
  'JP',
  'JNP',
  'JA',
  'JAE',
  'JB',
  'JBE',
  'JG',
  'JGE',
  'JL',
  'JLE',
  'LOOP',
]);

export const ASSEMBLER_KEYWORDS: ReadonlySet<string> = new Set([
  'DB',
  'DW',
  'DD',
  'DQ',
  'DT',
  'DUP',
  'ORG',
  'ALIGN',
  'EVEN',
  'SEGMENT',
  'ENDS',
  'ASSUME',
  'PARA',
  'STACK',
  'PROC',
  'ENDP',
  'MACRO',
  'ENDM',
  'LOCAL',
  'END',
  'OFFSET',
  'BYTE',
  'WORD',
  'PTR',
  'SHORT',
  'NEAR',
  'FAR',
  'EQU',
]);

export const RESERVED_KEYWORDS: ReadonlySet<string> = new Set([
  ...INSTRUCTIONS,
  ...ALL_REGISTERS,
  ...ASSEMBLER_KEYWORDS,
]);

export function isReg8(name: string): name is Reg8 {
  return REGISTERS_8.has(name.toUpperCase() as Reg8);
}

export function isReg16(name: string): name is Reg16 {
  return REGISTERS_16.has(name.toUpperCase() as Reg16);
}

export function isRegister(name: string): name is RegName {
  const upper = name.toUpperCase();
  return REGISTERS_8.has(upper as Reg8) || REGISTERS_16.has(upper as Reg16);
}

export function isSegmentRegister(name: string): boolean {
  return SEGMENT_REGISTERS.has(name.toUpperCase() as Reg16);
}

export function isReservedKeyword(name: string): boolean {
  return RESERVED_KEYWORDS.has(name.toUpperCase());
}

export function isInstruction(name: string): boolean {
  return INSTRUCTIONS.has(name.toUpperCase());
}
