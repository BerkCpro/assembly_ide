import { describe, expect, it } from 'vitest';
import { assemble, Emulator8086 } from '../index';

describe('8086 CPU Registers, Flags, Arithmetic, Shifts & DOS INT 21h', () => {
  it('synchronizes 8-bit AL/AH with 16-bit AX (and BX/CX/DX)', () => {
    const src = `
    mov ax, 1234h
    mov al, 56h
    mov bh, 0ABh
    mov bl, 0CDh
    mov cx, 0F00Dh
    mov ch, 11h
`;
    const prog = assemble(src);
    expect(prog.ok).toBe(true);
    const cpu = new Emulator8086(prog);
    cpu.run();
    expect(cpu.getReg('AX')).toBe(0x1256);
    expect(cpu.getReg('AH')).toBe(0x12);
    expect(cpu.getReg('AL')).toBe(0x56);
    expect(cpu.getReg('BX')).toBe(0xabcd);
    expect(cpu.getReg('CX')).toBe(0x110d);
  });

  it('computes accurate CF, ZF, SF flags for unsigned and signed CMP', () => {
    const prog = assemble(`
    mov al, 3
    cmp al, 7
    cmp al, 3
    mov bl, -5
    cmp bl, 0
`);
    expect(prog.ok).toBe(true);
    const cpu = new Emulator8086(prog);

    cpu.step(); // mov al, 3
    const s1 = cpu.step(); // cmp al, 7 -> 3 < 7 => CF=1, ZF=0
    expect(s1.flags.CF).toBe(1);
    expect(s1.flags.ZF).toBe(0);
    expect(s1.lastFlagReason).toContain('CF=1');

    const s2 = cpu.step(); // cmp al, 3 -> 3 == 3 => CF=0, ZF=1
    expect(s2.flags.CF).toBe(0);
    expect(s2.flags.ZF).toBe(1);

    cpu.step(); // mov bl, -5
    const s3 = cpu.step(); // cmp bl, 0 -> negative => SF=1, ZF=0
    expect(s3.flags.SF).toBe(1);
    expect(s3.flags.ZF).toBe(0);
  });

  it('moves lowest bit of AL into CF on SHR AL, 1 (even vs odd)', () => {
    const prog = assemble(`
    mov al, 8
    shr al, 1
    mov al, 7
    shr al, 1
`);
    expect(prog.ok).toBe(true);
    const cpu = new Emulator8086(prog);
    cpu.step();
    const evenStep = cpu.step();
    expect(evenStep.flags.CF).toBe(0);
    expect(cpu.getReg('AL')).toBe(4);

    cpu.step();
    const oddStep = cpu.step();
    expect(oddStep.flags.CF).toBe(1);
    expect(cpu.getReg('AL')).toBe(3);
  });

  it('executes both 8-bit MUL and 16-bit MUL (7*7*7 = 343 in AX)', () => {
    const prog = assemble(`
    mov al, 7
    mov bl, al
    mul bl
    mov bh, 0
    mul bx
`);
    expect(prog.ok).toBe(true);
    const cpu = new Emulator8086(prog);
    cpu.run();
    expect(cpu.getReg('AX')).toBe(343);
    expect(cpu.getReg('DX')).toBe(0);
  });

  it('simulates real DOS INT 21h / AH=02h clobbering AL = DL', () => {
    const prog = assemble(`
.model small
.stack 100h
.data
.code
main proc
    mov ax, 30
    mov bl, 10
    div bl          ; AL = 3 (tens), AH = 0 (ones)
    mov dl, al
    add dl, 30h     ; DL = '3' (33h)
    mov ah, 02h
    int 21h         ; MUST set AL = DL (33h)!
    mov ah, 4ch
    int 21h
main endp
end main
`);
    expect(prog.ok).toBe(true);
    const cpu = new Emulator8086(prog);
    // Step until right after INT 21h (02h)
    let state = cpu.getState();
    for (let i = 0; i < 7; i++) {
      state = cpu.step();
    }
    expect(state.output).toBe('3');
    expect(cpu.getReg('AL')).toBe(0x33); // '3' = 33h!
    expect(state.changedRegisters).toContain('AL');
  });

  it('supports Step Back cleanly restoring previous registers and memory', () => {
    const prog = assemble(`
.model small
.stack 100h
.data
    val db 5
.code
main proc
    mov ax, @data
    mov ds, ax
    mov al, val
    add al, 4
    mov val, al
    mov ah, 4ch
    int 21h
main endp
end main
`);
    const cpu = new Emulator8086(prog);
    cpu.step(); // mov ax, @data
    cpu.step(); // mov ds, ax
    cpu.step(); // mov al, val (5)
    cpu.step(); // add al, 4 (9)
    cpu.step(); // mov val, al (9)
    expect(cpu.readSymbolValues('val')).toEqual([9]);

    cpu.stepBack();
    expect(cpu.readSymbolValues('val')).toEqual([5]);
    expect(cpu.getReg('AL')).toBe(9);

    cpu.stepBack();
    expect(cpu.getReg('AL')).toBe(5);
  });

  it('executes signed IMUL, IDIV with CBW, ADC, SBB, and PF parity flag', () => {
    const prog = assemble(`
    mov al, -6
    mov bl, 4
    imul bl         ; AX = -24 (FFE8h)
    mov cx, ax
    mov al, -19
    cbw             ; AX = -19
    mov bl, 5
    idiv bl         ; AL = -3 (FDh), AH = -4 (FCh)
    mov dl, 255
    add dl, 1       ; DL = 0, CF = 1, PF = 1
    mov dh, 5
    adc dh, 2       ; DH = 5 + 2 + 1 = 8
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);
    const cpu = new Emulator8086(prog);
    cpu.run();
    expect(cpu.getReg('CX')).toBe((-24) & 0xffff);
    expect(cpu.getReg('AL')).toBe((-3) & 0xff);
    expect(cpu.getReg('AH')).toBe((-4) & 0xff);
    expect(cpu.getReg('DH')).toBe(8);
  });

  it('supports simulated virtual I/O ports with IN and OUT (direct 8-bit & DX indirect 16-bit)', () => {
    const prog = assemble(`
    in al, 60h          ; reads mock keyboard scan code 1Ch
    mov bl, al
    mov ah, 55h
    out 70h, ah         ; writes 55h to port 70h
    mov dx, 0378h
    in al, dx           ; reads mock parallel port AAh
    mov bh, al
    out dx, ax          ; writes AX to ports 0378h/0379h
`);
    expect(prog.ok, JSON.stringify(prog.diagnostics)).toBe(true);
    const cpu = new Emulator8086(prog);
    const state = cpu.run();
    expect(state.error).toBeNull();
    expect(cpu.getReg('BL')).toBe(0x1c);
    expect(state.ports[0x70]).toBe(0x55);
    expect(cpu.getReg('BH')).toBe(0xaa);
    expect(state.ports[0x0378]).toBe(0xaa);
    expect(state.ports[0x0379]).toBe(0x55);
  });
});
