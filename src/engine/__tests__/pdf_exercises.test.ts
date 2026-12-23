import { describe, expect, it } from 'vitest';
import { validateExercise } from '../validator';

describe('CEN3005 Assembly-Practice-Set.pdf — All 10 Reference Exercises', () => {
  it('Exercise 1: Subtraction with a macro and a procedure (Result: 5)', () => {
    const code = `
.model small
.stack 100h
.data
    num1 db 9
    num2 db 4
    result db ?
    msg db 'Result: $'
.code
subtraction macro
    mov al, num1
    sub al, num2
    add al, 30h
    mov result, al
endm

main proc
    mov ax, @data
    mov ds, ax

    subtraction
    call displayResult

    mov ah, 4ch
    int 21h
main endp

displayResult proc
    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, result
    mov ah, 02h
    int 21h
    ret
displayResult endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Result: 5',
      requireMacros: ['subtraction'],
      requireProcs: ['displayResult'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 2: Sum of an array using PROC and LOOP (Sum: 8)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 1, 2, 3, 2
    msg db 'Sum: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    call sumArray
    call displayResult

    mov ah, 4ch
    int 21h
main endp

sumArray proc
    mov si, offset numbers
    mov cx, 4
    mov al, 0
sumLoop:
    add al, [si]
    inc si
    loop sumLoop
    ret
sumArray endp

displayResult proc
    mov bl, al
    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
displayResult endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Sum: 8',
      requireProcs: ['sumArray', 'displayResult'],
      requireInstructions: ['LOOP'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 3: Largest element stored in max using CMP and JC/JNC (Max: 7)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 3, 7, 2, 5, 6
    max db ?
    msg db 'Max: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    call findMax

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, max
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp

findMax proc
    mov si, offset numbers
    mov al, [si]
    inc si
    mov cx, 4
nextElem:
    cmp al, [si]
    jnc skipUpdate
    mov al, [si]
skipUpdate:
    inc si
    loop nextElem
    mov max, al
    ret
findMax endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Max: 7',
      expectedMemory: [{ symbol: 'max', expected: [7] }],
      requireProcs: ['findMax'],
      requireInstructions: ['CMP'],
      requireAnyInstructions: [['JC', 'JNC']],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 4: Count the even numbers with parameterized print macro & SHR (Even numbers: 3)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 4, 7, 10, 3, 8, 1
    msg db 'Even numbers: $'
.code
print macro text
    mov dx, offset text
    mov ah, 09h
    int 21h
endm

main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov cx, 6
    mov bl, 0
checkLoop:
    mov al, [si]
    shr al, 1
    jc isOdd
    inc bl
isOdd:
    inc si
    loop checkLoop

    print msg
    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Even numbers: 3',
      requireParamMacros: ['print'],
      requireInstructions: ['SHR'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 5: Positive, negative and zero counts with print macro & printDigit proc', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db -3, 5, 0, -1, 2, 0, 7
    posCount db 0
    negCount db 0
    zeroCount db 0
    msgPos db 'Positive: $'
    msgNeg db 13, 10, 'Negative: $'
    msgZero db 13, 10, 'Zero: $'
.code
print macro text
    mov dx, offset text
    mov ah, 09h
    int 21h
endm

main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov cx, 7
scanLoop:
    mov al, [si]
    cmp al, 0
    jz isZero
    js isNeg
    inc posCount
    jmp nextItem
isZero:
    inc zeroCount
    jmp nextItem
isNeg:
    inc negCount
nextItem:
    inc si
    loop scanLoop

    print msgPos
    mov dl, posCount
    call printDigit

    print msgNeg
    mov dl, negCount
    call printDigit

    print msgZero
    mov dl, zeroCount
    call printDigit

    mov ah, 4ch
    int 21h
main endp

printDigit proc
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
printDigit endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Positive: 3\nNegative: 2\nZero: 2',
      requireParamMacros: ['print'],
      requireProcs: ['printDigit'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 6: Absolute values in place (numbers = 2, 5, 7, 3, 1)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db -2, 5, -7, 3, -1
.code
main proc
    mov ax, @data
    mov ds, ax

    call absArray

    mov ah, 4ch
    int 21h
main endp

absArray proc
    mov si, offset numbers
    mov cx, 5
absLoop:
    mov al, [si]
    cmp al, 0
    jns alreadyPos
    neg al
    mov [si], al
alreadyPos:
    inc si
    loop absLoop
    ret
absArray endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectNoOutput: true,
      expectedMemory: [{ symbol: 'numbers', expected: [2, 5, 7, 3, 1], signed: true }],
      requireProcs: ['absArray'],
      requireInstructions: ['NEG'],
      requireAnyInstructions: [['JS', 'JNS']],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 7: Reverse copy with SI forward & DI backward (Reversed: 54321)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 1, 2, 3, 4, 5
    reversed db 5 dup(?)
    msg db 'Reversed: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov di, offset reversed + 4
    mov cx, 5
revLoop:
    mov al, [si]
    mov [di], al
    inc si
    dec di
    loop revLoop

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov si, offset reversed
    mov cx, 5
printLoop:
    mov dl, [si]
    call printDigit
    inc si
    loop printLoop

    mov ah, 4ch
    int 21h
main endp

printDigit proc
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
printDigit endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Reversed: 54321',
      expectedMemory: [{ symbol: 'reversed', expected: [5, 4, 3, 2, 1] }],
      requireProcs: ['printDigit'],
      requireRegisters: ['SI', 'DI'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 8: Cubes into a word array (cube = 8, 27, 125, 343)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 2, 3, 5, 7
    cube dw 4 dup(?)
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov di, offset cube
    mov cx, 4
cubeLoop:
    mov al, [si]
    call cubeOf
    mov [di], ax
    inc si
    add di, 2
    loop cubeLoop

    mov ah, 4ch
    int 21h
main endp

cubeOf proc
    mov bl, al
    mul bl
    mov bh, 0
    mul bx
    ret
cubeOf endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectNoOutput: true,
      expectedMemory: [{ symbol: 'cube', expected: [8, 27, 125, 343] }],
      requireProcs: ['cubeOf'],
      requireInstructions: ['MUL'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 9: Two-digit result with printTwoDigits & DIV (Sum: 30)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 9, 8, 7, 6
    msg db 'Sum: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov cx, 4
    mov al, 0
sumLoop:
    add al, [si]
    inc si
    loop sumLoop

    mov bl, al

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov al, bl
    call printTwoDigits

    mov ah, 4ch
    int 21h
main endp

printTwoDigits proc
    mov ah, 0
    mov bl, 10
    div bl          ; AL = tens (3), AH = ones (0)
    mov bh, ah      ; save ones digit before INT 21h clobbers AL/AH

    mov dl, al
    add dl, 30h
    mov ah, 02h
    int 21h

    mov dl, bh
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
printTwoDigits endp
end main
`;
    const report = validateExercise(code, {
      requireTemplate: true,
      expectedOutput: 'Sum: 30',
      requireProcs: ['printTwoDigits'],
      requireInstructions: ['DIV'],
    });
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);
  });

  it('Exercise 10: Count elements above a limit using startProgram/endProgram macros & only JC/JZ (Above limit: 3)', () => {
    const code = `
.model small
.stack 100h
.data
    numbers db 12, 5, 30, 7, 18, 10
    limit db 10
    msg db 'Above limit: $'
.code
startProgram macro
    mov ax, @data
    mov ds, ax
endm

endProgram macro
    mov ah, 4ch
    int 21h
endm

main proc
    startProgram

    mov si, offset numbers
    mov cx, 6
    mov bl, 0
checkLoop:
    mov al, [si]
    cmp al, limit
    jc notAbove
    jz notAbove
    inc bl
notAbove:
    inc si
    loop checkLoop

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h

    endProgram
main endp
end main
`;
    const spec = {
      requireTemplate: true,
      expectedOutput: 'Above limit: 3',
      requireMacros: ['startProgram', 'endProgram'],
      requireInstructions: ['CMP', 'JC', 'JZ'],
      forbidInstructions: ['JA', 'JAE', 'JB', 'JBE', 'JG', 'JGE', 'JL', 'JLE'],
    };

    const report = validateExercise(code, spec);
    expect(report.passed, JSON.stringify(report.checks, null, 2)).toBe(true);

    // Negative test: verify validator rejects JA in Exercise 10
    const forbiddenCode = code.replace('jc notAbove\n    jz notAbove\n    inc bl\nnotAbove:', 'ja isAbove\n    jmp notAbove\nisAbove:\n    inc bl\nnotAbove:');
    const badReport = validateExercise(forbiddenCode, spec);
    expect(badReport.passed).toBe(false);
    expect(badReport.checks.find((c) => c.id === 'forbid_inst')?.passed).toBe(false);
  });
});
