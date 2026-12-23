import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086 } from '../index';

describe('Educational Turkish Diagnostics & 6 Mandatory Exam Traps', () => {
  it('Trap 1: catches 16-bit / 8-bit size mismatch (MOV AX, BL)', () => {
    const res = assemble(`
.model small
.stack 100h
.code
main proc
    mov ax, bl
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(res.ok).toBe(false);
    const err = res.diagnostics.find((d) => d.code === 'SIZE_MISMATCH');
    expect(err).toBeDefined();
    expect(err!.line).toBe(6);
    expect(err!.message).toContain('16-bit');
    expect(err!.message).toContain('8-bit');
  });

  it('Trap 2: catches missing RET at the end of a procedure', () => {
    const res = assemble(`
.model small
.stack 100h
.code
main proc
    call helper
    mov ah, 4ch
    int 21h
main endp

helper proc
    mov al, 5
helper endp
end main
`);
    expect(res.ok).toBe(false);
    const err = res.diagnostics.find((d) => d.code === 'MISSING_RET');
    expect(err).toBeDefined();
    expect(err!.message).toContain('helper');
    expect(err!.suggestion).toContain('ret');
  });

  it('Trap 3: catches duplicate label when MACRO without LOCAL is called twice', () => {
    const res = assemble(`
.model small
.stack 100h
.code
checkZero macro
    cmp al, 0
    jz isZero
    mov bl, 1
isZero:
endm
main proc
    checkZero
    checkZero
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(res.ok).toBe(false);
    const err = res.diagnostics.find((d) => d.code === 'DUPLICATE_LABEL');
    expect(err).toBeDefined();
    expect(err!.suggestion).toContain('local');
  });

  it('Trap 4: catches reserved keyword (NEG) used as a variable name', () => {
    const res = assemble(`
.model small
.stack 100h
.data
    pos db 0
    neg db 0
.code
main proc
    mov ax, @data
    mov ds, ax
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(res.ok).toBe(false);
    const err = res.diagnostics.find((d) => d.code === 'RESERVED_KEYWORD');
    expect(err).toBeDefined();
    expect(err!.line).toBe(6);
    expect(err!.suggestion).toContain('negCount');
  });

  it('Trap 5: catches missing $ terminator for INT 21h (AH=09h) string', () => {
    const res = assemble(`
.model small
.stack 100h
.data
    msg db 'Result: '
.code
main proc
    mov ax, @data
    mov ds, ax
    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(res.ok).toBe(false);
    const err = res.diagnostics.find((d) => d.code === 'MISSING_DOLLAR_TERMINATOR');
    expect(err).toBeDefined();
    expect(err!.message).toContain('$');
  });

  it('Trap 6: protects against infinite loops after 10,000 steps', () => {
    const res = assemble(`
.model small
.stack 100h
.code
main proc
again:
    inc ax
    jmp again
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(res.ok).toBe(true);
    const cpu = new Emulator8086(res);
    const state = cpu.run(10_000);
    expect(state.halted).toBe(true);
    expect(state.error).not.toBeNull();
    expect(state.error!.code).toBe('INFINITE_LOOP');
    expect(state.stepCount).toBe(10_000);
  });
});
