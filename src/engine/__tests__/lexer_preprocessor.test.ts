import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086, lexSource, preprocessMacros } from '../index';

describe('Lexer & Macro Preprocessor', () => {
  it('tokenizes hex, binary, decimal, strings, directives, and comments', () => {
    const src = `
.model small
.stack 100h
.data
    msg db 13, 10, 'Result: $' ; comment ignored
    vals db -3, 5, 0Fh, 1010b
.code
main proc
    mov ax, @data
    mov ds, ax
    mov ah, 4ch
    int 21h
main endp
end main
`;
    const lexed = lexSource(src);
    expect(lexed.diagnostics).toHaveLength(0);
    expect(lexed.lines.length).toBeGreaterThan(8);

    const assembled = assemble(src);
    expect(assembled.ok).toBe(true);
    const valsSym = assembled.dataSymbolMap.get('vals')!;
    expect(valsSym.count).toBe(4);
    expect(valsSym.initialBytes).toEqual([253, 5, 15, 10]); // -3 == 0xFD == 253
  });

  it('expands parameterized macros and isolates LOCAL labels across multiple calls', () => {
    const src = `
.model small
.stack 100h
.data
    r1 db ?
    r2 db ?
.code
absReg macro target
    local done
    cmp target, 0
    jns done
    neg target
done:
endm

main proc
    mov ax, @data
    mov ds, ax
    mov al, -7
    absReg al
    mov r1, al
    mov bl, -4
    absReg bl
    mov r2, bl
    mov ah, 4ch
    int 21h
main endp
end main
`;
    const compiled = assemble(src);
    expect(compiled.ok).toBe(true);
    const cpu = new Emulator8086(compiled);
    const state = cpu.run();
    expect(state.error).toBeNull();
    expect(cpu.readSymbolValues('r1')).toEqual([7]);
    expect(cpu.readSymbolValues('r2')).toEqual([4]);
  });

  it('reports duplicate label when a macro with a non-LOCAL label is invoked twice', () => {
    const src = `
.model small
.stack 100h
.data
.code
badMacro macro
    cmp al, 0
    jz skip
    inc al
skip:
endm

main proc
    mov ax, @data
    mov ds, ax
    badMacro
    badMacro
    mov ah, 4ch
    int 21h
main endp
end main
`;
    const compiled = assemble(src);
    expect(compiled.ok).toBe(false);
    const dupErr = compiled.diagnostics.find((d) => d.code === 'DUPLICATE_LABEL');
    expect(dupErr).toBeDefined();
    expect(dupErr!.suggestion.toLowerCase()).toContain('local');
  });

  it('detects macro argument count mismatch', () => {
    const lexed = lexSource(`
print macro msg
    mov dx, offset msg
    mov ah, 09h
    int 21h
endm
.code
main proc
    print
main endp
`);
    const pre = preprocessMacros(lexed.lines);
    expect(pre.diagnostics.some((d) => d.code === 'MACRO_ARG_MISMATCH')).toBe(true);
  });
});
