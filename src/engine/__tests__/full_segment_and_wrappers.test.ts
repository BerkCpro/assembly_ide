import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086, validateExercise } from '../index';

describe('Full Segment Definition, DD/DQ/DT, and Isolated Fragment Wrappers', () => {
  it('executes Slide 6 Full Segment Definition (STSEG, DTSEG, CDSEG, MAIN PROC FAR, ASSUME)', () => {
    const code = `
STSEG SEGMENT PARA STACK
    DB 64 DUP(?)
STSEG ENDS

DTSEG SEGMENT
    DATA1 DB 52H
    DATA2 DB 29H
    SUM DB ?
DTSEG ENDS

CDSEG SEGMENT
MAIN PROC FAR
    ASSUME CS:CDSEG, DS:DTSEG, SS:STSEG
    MOV AX, DTSEG
    MOV DS, AX
    MOV AL, DATA1
    MOV BL, DATA2
    ADD AL, BL
    MOV SUM, AL
    MOV AH, 4CH
    INT 21H
MAIN ENDP
CDSEG ENDS
END MAIN
`;
    const compiled = assemble(code);
    expect(compiled.ok, JSON.stringify(compiled.diagnostics)).toBe(true);
    expect(compiled.metadata.hasFullSegment).toBe(true);
    expect(compiled.metadata.hasAssume).toBe(true);

    const cpu = new Emulator8086(compiled);
    const state = cpu.run();
    expect(state.error).toBeNull();
    expect(cpu.readSymbolValues('SUM')).toEqual([0x7b]); // 52h + 29h = 7Bh (123)
  });

  it('parses standalone data-only fragments with DB, DW (little-endian), DD, DQ, DT', () => {
    const code = `
    A DB 54H
    B DW 3550H
    C DD 12345678H
    D DQ 10
    E DT 20
`;
    const compiled = assemble(code);
    expect(compiled.ok, JSON.stringify(compiled.diagnostics)).toBe(true);
    expect(compiled.instructions).toHaveLength(0);

    const bSym = compiled.dataSymbolMap.get('b')!;
    expect(bSym.elementSize).toBe(2);
    expect(bSym.initialBytes).toEqual([0x50, 0x35]); // Little-Endian!

    const cSym = compiled.dataSymbolMap.get('c')!;
    expect(cSym.elementSize).toBe(4);
    expect(cSym.initialBytes).toEqual([0x78, 0x56, 0x34, 0x12]);

    expect(compiled.dataSymbolMap.get('d')!.elementSize).toBe(8);
    expect(compiled.dataSymbolMap.get('e')!.elementSize).toBe(10);
  });

  it('validates isolated PROC and MACRO fragments transparently via testWrapper', () => {
    const procFragment = `
printDigit proc
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
printDigit endp
`;
    const procReport = validateExercise(procFragment, {
      testWrapper: {
        prefix: '.model small\n.stack 100h\n.code\nmain proc\nmov dl, 7\ncall printDigit\nmov ah, 4ch\nint 21h\nmain endp',
        suffix: 'end main',
      },
      expectedOutput: '7',
      requireProcs: ['printDigit'],
    });
    expect(procReport.passed, JSON.stringify(procReport.checks)).toBe(true);

    const macroFragment = `
absReg macro r
    local skip
    cmp r, 0
    jns skip
    neg r
skip:
endm
`;
    const macroReport = validateExercise(macroFragment, {
      testWrapper: {
        prefix: '.model small\n.stack 100h\n.data\nr1 db ?\nr2 db ?\n.code',
        suffix: 'main proc\nmov ax, @data\nmov ds, ax\nmov al, -6\nabsReg al\nmov r1, al\nmov bl, -3\nabsReg bl\nmov r2, bl\nmov ah, 4ch\nint 21h\nmain endp\nend main',
      },
      expectedMemory: [
        { symbol: 'r1', expected: [6] },
        { symbol: 'r2', expected: [3] },
      ],
      requireParamMacros: ['absReg'],
    });
    expect(macroReport.passed, JSON.stringify(macroReport.checks)).toBe(true);
  });
});
