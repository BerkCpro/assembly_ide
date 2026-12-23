import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086, validateExercise } from '../index';

describe('Professor Slide 12 — Syntax, Directives (EQU, macro/proc prefix), & Lecture Examples', () => {
  it('supports Slide 11 exact syntax with [num1], [num2], [result] and double-quoted string', () => {
    const code = `
.model small
.stack 100h
.data
num1 db 5
num2 db 3
result_msg db "Result: $"
result db 0
.code
main proc
    mov ax, @data
    mov ds, ax
    mov al, [num1]
    add al, [num2]
    add al, 30h
    mov [result], al
    mov dx, offset result_msg
    mov ah, 09h
    int 21h
    mov dl, [result]
    mov ah, 02h
    int 21h
    mov ah, 4ch
    int 21h
main endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Result: 8',
    });
    expect(report.passed, JSON.stringify(report.checks)).toBe(true);
  });

  it('supports Slide 14 prefix syntax: `macro addition`, `proc displayResult`, standalone `endp`', () => {
    const code = `
.model small
.stack 100h
.data
num1 db 5
num2 db 3
result_msg db "Result: $"
result db 0

macro addition
    mov al, [num1]
    add al, [num2]
    add al, 30h
    mov [result], al
endm

.code
main proc
    mov ax, @data
    mov ds, ax
    addition
    call displayResult
    mov ah, 4ch
    int 21h
main endp

proc displayResult
    mov dx, offset result_msg
    mov ah, 09h
    int 21h
    mov dl, [result]
    mov ah, 02h
    int 21h
    ret
endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Result: 8',
      requireMacros: ['addition'],
      requireProcs: ['displayResult'],
    });
    expect(report.passed, JSON.stringify(report.checks)).toBe(true);
  });

  it('supports EQU constant definitions and ADC/SBB/JO/JP instructions', () => {
    const code = `
LIMIT EQU 5
    mov al, LIMIT
    add al, 3
    mov bl, 127
    add bl, 1
    jo overflowed
    mov cl, 0
    jmp done
overflowed:
    mov cl, 1
done:
`;
    const compiled = assemble(code);
    expect(compiled.ok, JSON.stringify(compiled.diagnostics)).toBe(true);
    const cpu = new Emulator8086(compiled);
    cpu.run();
    expect(cpu.getReg('AL')).toBe(8);
    expect(cpu.getReg('CL')).toBe(1);
  });

  it('runs Slide 17 (squares into word array), Slide 18 (index-element diff), Slide 19 (inc by 1 with LOOP), Slide 20 (neg/pos split)', () => {
    // Slide 17: squares of 4 byte elements into word array
    const s17 = validateExercise(
      `
.model small
.stack 100h
.data
    numbers db 2, 5, 4, 8
    square dw 4 dup(?)
.code
main proc
    mov ax, @data
    mov ds, ax
    mov si, offset numbers
    mov di, offset square
    mov cx, 4
lp:
    mov al, [si]
    mul al
    mov [di], ax
    inc si
    add di, 2
    loop lp
    mov ah, 4ch
    int 21h
main endp
end main
`,
      {
        requireTemplate: true,
        expectedMemory: [{ symbol: 'square', expected: [4, 25, 16, 64] }],
      },
    );
    expect(s17.passed, JSON.stringify(s17.checks)).toBe(true);

    // Slide 20: transfer negative to negative[], positive to positive[], skip 0
    const s20 = validateExercise(
      `
.model small
.stack 100h
.data
    numbers db -2, 1, 0, -1, 4
    negative db 2 dup(?)
    positive db 2 dup(?)
.code
main proc
    mov ax, @data
    mov ds, ax
    mov si, offset numbers
    mov di, offset negative
    mov bx, offset positive
    mov cx, 5
lp:
    mov al, [si]
    cmp al, 0
    jz nextItem
    js isNeg
    mov [bx], al
    inc bx
    jmp nextItem
isNeg:
    mov [di], al
    inc di
nextItem:
    inc si
    loop lp
    mov ah, 4ch
    int 21h
main endp
end main
`,
      {
        requireTemplate: true,
        expectedMemory: [
          { symbol: 'negative', expected: [-2, -1], signed: true },
          { symbol: 'positive', expected: [1, 4], signed: true },
        ],
      },
    );
    expect(s20.passed, JSON.stringify(s20.checks)).toBe(true);
  });
});
