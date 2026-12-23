import type { ExerciseValidationSpec } from '../engine/validator';

export interface BugHuntChallenge {
  id: string;
  moduleLabel: string;
  trapType: string;
  title: string;
  symptom: string;
  hint: string;
  buggyCode: string;
  fixedCode: string;
  validation: ExerciseValidationSpec;
}

export const BUG_HUNT_TEMPLATE_COUNT = 11;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateBugHuntChallenge(index?: number): BugHuntChallenge {
  const templates: Array<() => Omit<BugHuntChallenge, 'id'>> = [
    // 1. Missing RET in PROC
    () => {
      const d = randInt(2, 8);
      return {
        moduleLabel: 'Modül 9',
        trapType: 'Eksik RET',
        title: 'Prosedür Sonunda RET Unutulmuş!',
        symptom: '`printDigit` prosedürü çalışıp geri dönemiyor — derleyici bunu hemen yakalıyor.',
        hint: '`printDigit endp` öncesine `ret` komutunu ekle.',
        buggyCode: `.model small
.stack 100h
.data
    msg db 'Val: $'
.code
main proc
    mov ax, @data
    mov ds, ax
    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, ${d}
    call printDigit
    mov ah, 4ch
    int 21h
main endp

printDigit proc
    add dl, 30h
    mov ah, 02h
    int 21h
printDigit endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    msg db 'Val: $'
.code
main proc
    mov ax, @data
    mov ds, ax
    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, ${d}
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
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Val: ${d}`,
          requireProcs: ['printDigit'],
        },
      };
    },
    // 2. Forgot +30h ASCII conversion
    () => {
      const a = randInt(5, 9);
      const b = randInt(1, 4);
      const diff = a - b;
      return {
        moduleLabel: 'Modül 8',
        trapType: 'Eksik +30h',
        title: 'ASCII Dönüşümü (+30h) Unutulmuş!',
        symptom: `Program \`Result: ${diff}\` yerine görünmez bir kontrol karakteri basıyor.`,
        hint: 'AH=02h öncesinde `add dl, 30h` ekleyerek sayıyı ASCII rakamına çevir.',
        buggyCode: `.model small
.stack 100h
.data
    n1 db ${a}
    n2 db ${b}
    msg db 'Result: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov bl, n1
    sub bl, n2

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, bl
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    n1 db ${a}
    n2 db ${b}
    msg db 'Result: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov bl, n1
    sub bl, n2

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Result: ${diff}`,
        },
      };
    },
    // 3. Forbidden JA used instead of JC & JZ
    () => {
      const limit = randInt(8, 12);
      const arr = [limit + 4, limit - 3, limit, limit + 7, limit - 1];
      return {
        moduleLabel: 'Modül 13',
        trapType: 'Yasaklı JA Komutu',
        title: 'Exercise 10 Tuzağı: JA Yasak, Sadece JC ve JZ!',
        symptom: 'Kod doğru sayıyı basıyor ama sınav kuralı `JA`/`JG` kullanımını yasaklıyor.',
        hint: '`ja isAbove` yerine `jc notAbove` ve `jz notAbove` kullan (ikisi de atlamazsa büyüktür).',
        buggyCode: `.model small
.stack 100h
.data
    numbers db ${arr.join(', ')}
    limit db ${limit}
    msg db 'Above: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov cx, 5
    mov bl, 0
lp:
    mov al, [si]
    cmp al, limit
    ja isAbove
    jmp nextItem
isAbove:
    inc bl
nextItem:
    inc si
    loop lp

    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    numbers db ${arr.join(', ')}
    limit db ${limit}
    msg db 'Above: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset numbers
    mov cx, 5
    mov bl, 0
lp:
    mov al, [si]
    cmp al, limit
    jc nextItem
    jz nextItem
    inc bl
nextItem:
    inc si
    loop lp

    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, bl
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: 'Above: 2',
          requireInstructions: ['CMP', 'JC', 'JZ'],
          forbidInstructions: ['JA', 'JAE', 'JB', 'JBE', 'JG', 'JGE', 'JL', 'JLE'],
        },
      };
    },
    // 4. INT 21h / AH=02h clobbers AL & AH after DIV!
    () => {
      const tens = randInt(2, 7);
      const ones = randInt(3, 9); // exclude 2 so AH=02h never matches ones by chance!
      const val = tens * 10 + ones;
      return {
        moduleLabel: 'Modül 13',
        trapType: 'INT 21h (AL/AH Ezilmesi)',
        title: 'Exercise 9 Tuzağı: DIV Sonrası Kalan (AH) Eziliyor!',
        symptom: `Program \`${val}\` yerine \`${tens}2\` basıyor çünkü ilk INT 21h için \`mov ah, 02h\` yapıldığında kalan (AH) silindi!`,
        hint: '`div bl` hemen sonrasında `mov bh, ah` ile birler basamağını yedekle, ikinci basamakta `mov dl, bh` kullan.',
        buggyCode: `.model small
.stack 100h
.data
    val db ${val}
.code
main proc
    mov ax, @data
    mov ds, ax

    mov al, val
    mov ah, 0
    mov bl, 10
    div bl          ; AL = onlar, AH = birler

    mov dl, al
    add dl, 30h
    mov ah, 02h     ; AH artik 02h oldu, birler basamagi kayboldu!
    int 21h

    mov dl, ah
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    val db ${val}
.code
main proc
    mov ax, @data
    mov ds, ax

    mov al, val
    mov ah, 0
    mov bl, 10
    div bl
    mov bh, ah

    mov dl, al
    add dl, 30h
    mov ah, 02h
    int 21h

    mov dl, bh
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `${val}`,
          requireInstructions: ['DIV'],
        },
      };
    },
    // 5. 8-bit MUL overflow on cube (n>=16 -> n^2 >= 256 so AH != 0!)
    () => {
      const n = randInt(16, 20);
      const cube = n * n * n;
      return {
        moduleLabel: 'Modül 13',
        trapType: '8-bit MUL Taşması',
        title: 'Exercise 8 Tuzağı: İkinci Çarpmada 16-bit MUL Gerekir!',
        symptom: `${n}² = ${n * n} (> 255, yani AH≠0). İkinci \`mul bl\` komutu yalnızca AL ile çarparak üst baytı (AH) kaybeder ve ${cube} yerine yanlış sonuç üretir!`,
        hint: 'İkinci çarpmayı 16-bit yap: `mov bh, 0` ardından `mul bx`!',
        buggyCode: `.model small
.stack 100h
.data
    num db ${n}
    cube dw ?
.code
main proc
    mov ax, @data
    mov ds, ax

    mov al, num
    mov bl, al
    mul bl          ; AX = n^2 (> 255 oldugu icin AH != 0!)
    mul bl          ; HATA: 8-bit MUL sadece AL*BL yapar, AH kaybolur!
    mov cube, ax

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    num db ${n}
    cube dw ?
.code
main proc
    mov ax, @data
    mov ds, ax

    mov al, num
    mov bl, al
    mul bl
    mov bh, 0
    mul bx
    mov cube, ax

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'cube', expected: [cube] }],
          requireInstructions: ['MUL'],
        },
      };
    },
    // 6. Reserved keyword NEG used as variable name
    () => {
      return {
        moduleLabel: 'Modül 6 / 13',
        trapType: 'Ayrılmış Komut Adı (NEG)',
        title: 'Exercise 5 Tuzağı: NEG Değişken Adı Olamaz!',
        symptom: '`neg db 0` satırı derleyici tarafından reddediliyor çünkü NEG bir 8086 komutudur.',
        hint: '`neg` değişkeninin adını `negCount` olarak değiştir (hem .data hem .code içinde).',
        buggyCode: `.model small
.stack 100h
.data
    arr db -2, 4, -5, 1
    neg db 0
    msg db 'Neg: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset arr
    mov cx, 4
lp:
    mov al, [si]
    cmp al, 0
    jns skip
    inc neg
skip:
    inc si
    loop lp

    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, neg
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    arr db -2, 4, -5, 1
    negCount db 0
    msg db 'Neg: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov si, offset arr
    mov cx, 4
lp:
    mov al, [si]
    cmp al, 0
    jns skip
    inc negCount
skip:
    inc si
    loop lp

    mov dx, offset msg
    mov ah, 09h
    int 21h
    mov dl, negCount
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: 'Neg: 2',
        },
      };
    },
    // 7. Missing LOCAL in double-called MACRO
    () => {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      return {
        moduleLabel: 'Modül 9',
        trapType: 'MACRO Eksik LOCAL',
        title: 'Makro 2 Kez Çağrılınca Duplicate Label Hatası!',
        symptom: '`absReg` makrosu içindeki `done:` etiketi 2. çağrıda çakışıyor.',
        hint: 'Makro başlığının hemen altına `local done` satırını ekle.',
        buggyCode: `.model small
.stack 100h
.data
    r1 db ?
    r2 db ?
.code
absReg macro r
    cmp r, 0
    jns done
    neg r
done:
endm

main proc
    mov ax, @data
    mov ds, ax

    mov al, -${a}
    absReg al
    mov r1, al

    mov bl, -${b}
    absReg bl
    mov r2, bl

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    r1 db ?
    r2 db ?
.code
absReg macro r
    local done
    cmp r, 0
    jns done
    neg r
done:
endm

main proc
    mov ax, @data
    mov ds, ax

    mov al, -${a}
    absReg al
    mov r1, al

    mov bl, -${b}
    absReg bl
    mov r2, bl

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [
            { symbol: 'r1', expected: [a] },
            { symbol: 'r2', expected: [b] },
          ],
          requireParamMacros: ['absReg'],
        },
      };
    },
    // 8. Missing '$' terminator in string
    () => {
      const num = randInt(3, 9);
      return {
        moduleLabel: 'Modül 8',
        trapType: "Eksik '$' Sonlandırıcısı",
        title: "INT 21h (09h) Metninde '$' Unutulmuş!",
        symptom: 'DOS 09h servisi stringin nerede bittiğini bulamadığı için hata veriyor.',
        hint: "`msg db 'Score: '` sonuna `$` ekle -> `'Score: $'`.",
        buggyCode: `.model small
.stack 100h
.data
    msg db 'Score: '
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, ${num}
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    msg db 'Score: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov dl, ${num}
    add dl, 30h
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Score: ${num}`,
        },
      };
    },
    // 9. Size mismatch MOV AX, BL
    () => {
      const n = randInt(2, 8);
      return {
        moduleLabel: 'Modül 2',
        trapType: 'Boyut Uyuşmazlığı (16/8-bit)',
        title: '16-bit ve 8-bit Boyut Hatası!',
        symptom: '`mov ax, bl` satırı 16-bit hedefe 8-bit kaynak atamaya çalışıyor.',
        hint: '`mov al, bl` (veya `mov ah, 0` + `mov al, bl`) kullanarak 8-bit boyutları eşitle.',
        buggyCode: `.model small
.stack 100h
.data
    ans db ?
.code
main proc
    mov ax, @data
    mov ds, ax

    mov bl, ${n}
    mov ax, bl
    mov ans, al

    mov ah, 4ch
    int 21h
main endp
end main`,
        fixedCode: `.model small
.stack 100h
.data
    ans db ?
.code
main proc
    mov ax, @data
    mov ds, ax

    mov bl, ${n}
    mov al, bl
    mov ans, al

    mov ah, 4ch
    int 21h
main endp
end main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'ans', expected: [n] }],
        },
      };
    },
    // 10. Module 3: Unclosed SEGMENT missing ENDS
    () => {
      const v = randInt(12, 85);
      return {
        moduleLabel: 'Modül 3',
        trapType: 'Eksik ENDS',
        title: 'Segment Bloğu Kapatılmamış (ENDS Eksik)!',
        symptom: '`DATA SEGMENT` açılmış ancak `DATA ENDS` unutulduğu için derleyici hata veriyor.',
        hint: 'Son satıra `DATA ENDS` ekle.',
        buggyCode: `DATA SEGMENT\n    X DB ${v}\n`,
        fixedCode: `DATA SEGMENT\n    X DB ${v}\nDATA ENDS`,
        validation: {
          requireDirectives: ['SEGMENT', 'ENDS'],
          expectedMemory: [{ symbol: 'X', expected: [v] }],
        },
      };
    },
    // 11. Module 12: IN/OUT only allows AX/AH/AL
    () => {
      return {
        moduleLabel: 'Modül 12',
        trapType: 'IN/OUT Register Kuralı',
        title: 'IN Komutunda Yalnızca AX/AH/AL Kullanılabilir!',
        symptom: '`in bl, 60h` satırı reddediliyor çünkü 8086 I/O komutları yalnızca `AX/AH/AL` kabul eder.',
        hint: 'Önce `in al, 60h` ile portu oku, sonra `mov bl, al` ile `BL` içine aktar.',
        buggyCode: `in bl, 60h\n`,
        fixedCode: `in al, 60h\nmov bl, al`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 0x1c },
            { reg: 'BL', expected: 0x1c },
          ],
          requireInstructions: ['IN'],
        },
      };
    },
  ];

  const pickIdx = index !== undefined ? index % templates.length : randInt(0, templates.length - 1);
  const built = templates[pickIdx]();
  return {
    id: `bug-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    ...built,
  };
}
