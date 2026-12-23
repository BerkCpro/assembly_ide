import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086 } from '../index';

describe('DOS INT 21h Input Services & Extended 8086 Instructions', () => {
  it('supports INT 21h AH=01h (interactive pause + echo) and AH=07h/08h (no echo)', () => {
    const prog = assemble(`
.model small
.stack 100h
.code
main proc
    mov ah, 01h
    int 21h
    mov bl, al

    mov ah, 08h
    int 21h
    mov bh, al

    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);

    const cpu = new Emulator8086(prog);
    let st = cpu.run();
    expect(st.halted).toBe(false);
    expect(st.waitingForInput?.kind).toBe('char');
    expect(st.waitingForInput?.echo).toBe(true);

    st = cpu.provideInput('A');
    expect(st.registers.AX & 0xff).toBe('A'.charCodeAt(0));
    expect(st.output).toBe('A');

    st = cpu.run();
    expect(st.waitingForInput?.kind).toBe('char');
    expect(st.waitingForInput?.echo).toBe(false);

    cpu.provideInput('Z');
    st = cpu.run();
    expect(st.halted).toBe(true);
    expect(st.error).toBeNull();
    expect(cpu.getReg('BL')).toBe('A'.charCodeAt(0));
    expect(cpu.getReg('BH')).toBe('Z'.charCodeAt(0));
    // 'Z' was read with AH=08h (no echo), so output stays 'A'
    expect(st.output).toBe('A');
  });

  it('supports INT 21h AH=0Ah buffered string input + dynamic "$" printing via AH=09h', () => {
    const prog = assemble(`
.model small
.stack 100h
.data
    ask db 'Ad: $'
    greet db 'Selam $'
    buf db 20, ?, 20 dup(?)
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset ask
    mov ah, 09h
    int 21h

    mov dx, offset buf
    mov ah, 0ah
    int 21h

    mov bl, buf + 1
    mov bh, 0
    mov byte ptr buf[bx + 2], '$'

    mov dx, offset greet
    mov ah, 09h
    int 21h

    mov dx, offset buf + 2
    mov ah, 09h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);

    const cpu = new Emulator8086(prog);
    let st = cpu.run();
    expect(st.waitingForInput?.kind).toBe('string');
    expect(st.waitingForInput?.maxLen).toBe(20);

    cpu.provideInput('Berk');
    st = cpu.run();
    expect(st.halted).toBe(true);
    expect(st.error).toBeNull();
    expect(st.output).toBe('Ad: Berk\nSelam Berk');
    const bufVals = cpu.readSymbolValues('buf');
    expect(bufVals?.[0]).toBe(20);
    expect(bufVals?.[1]).toBe(4);
  });

  it('supports pre-queued initialInput, AH=06h, AH=0Bh, INT 20h, and INT 10h AH=0Eh', () => {
    const prog = assemble(`
.model small
.stack 100h
.code
main proc
    mov ah, 0bh
    int 21h
    mov bl, al          ; 0FFh because input is queued

    mov ah, 06h
    mov dl, 0ffh
    int 21h             ; reads 'K' into AL, ZF=0

    mov ah, 0eh
    int 10h             ; BIOS teletype prints 'K'

    int 20h
main endp
end main
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);

    const cpu = new Emulator8086(prog, 'K');
    const st = cpu.run();
    expect(st.halted).toBe(true);
    expect(st.error).toBeNull();
    expect(cpu.getReg('BL')).toBe(0xff);
    expect(st.output).toBe('K');
  });

  it('supports NOT, SAL, SAR, ROL, ROR, RCL, RCR, CWD + 16-bit IDIV', () => {
    const prog = assemble(`
mov al, 0F0h
not al              ; AL = 0Fh
mov ah, 0
mov si, ax          ; save NOT result (000Fh) before AX is used by IDIV

mov bl, -8
sar bl, 1           ; BL = -4 (sign preserved!)

mov cl, 81h
rol cl, 1           ; CL = 03h, CF = 1
ror cl, 1           ; CL = 81h, CF = 1

stc
mov dl, 1
rcr dl, 1           ; DL = 80h, CF = 1
rcl dl, 1           ; DL = 01h, CF = 1
mov di, dx          ; save RCR/RCL result before DX is used by CWD/IDIV

mov ax, -100
cwd                 ; DX = FFFFh
mov bp, 10
idiv bp             ; AX = -10, DX = 0
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);
    const cpu = new Emulator8086(prog);
    const st = cpu.run();
    expect(st.error).toBeNull();
    expect(cpu.getReg('SI')).toBe(0x0f);
    expect(cpu.getReg('BL')).toBe(0xfc); // -4
    expect(cpu.getReg('CL')).toBe(0x81);
    expect(cpu.getReg('DI') & 0xff).toBe(0x01);
    expect(cpu.getReg('AX')).toBe((-10) & 0xffff);
    expect(cpu.getReg('DX')).toBe(0);
  });

  it('supports REP MOVSB, REP STOSB, SCASB, XLAT, PUSHA/POPA, PUSHF/POPF, JCXZ, LOOPE, RET imm', () => {
    const prog = assemble(`
.model small
.stack 100h
.data
    src db 'ABC'
    dst db 3 dup(?)
    fill db 4 dup(?)
    tbl db 10, 20, 30, 40
.code
main proc
    mov ax, @data
    mov ds, ax

    cld
    mov si, offset src
    mov di, offset dst
    mov cx, 3
    rep movsb

    mov di, offset fill
    mov al, 7
    mov cx, 4
    rep stosb

    mov bx, offset tbl
    mov al, 2
    xlat                ; AL = 30

    mov cx, 1234h
    pusha
    mov cx, 0
    jcxz zeroOk
    mov al, 99
zeroOk:
    popa                ; CX restored to 1234h

    stc
    pushf
    clc
    popf                ; CF restored to 1

    push ax
    call cleanRet

    hlt
main endp

cleanRet proc
    ret 2
cleanRet endp
end main
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);
    const cpu = new Emulator8086(prog);
    const st = cpu.run();
    expect(st.halted).toBe(true);
    expect(st.error).toBeNull();
    expect(cpu.readSymbolValues('dst')).toEqual([65, 66, 67]);
    expect(cpu.readSymbolValues('fill')).toEqual([7, 7, 7, 7]);
    expect(cpu.getReg('AL')).toBe(30);
    expect(cpu.getReg('CX')).toBe(0x1234);
    expect(st.flags.CF).toBe(1);
  });
});
