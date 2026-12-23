import type { CurriculumModule } from './types';

export const MODULES_10_TO_12: CurriculumModule[] = [
  // =========================================================================
  // MODÜL 10 — [SLAYT 11–12 & 18] ETİKETLER, JMP vs CALL, KOŞULLU ATLAMALAR, LOOP
  // =========================================================================
  {
    id: 'mod-10',
    number: 10,
    tag: 'SLAYT 11–12 & 18',
    title: 'Etiketler, JMP vs CALL, Koşullu Atlamalar ve LOOP',
    subtitle: 'JMP vs CALL tablosu, Jxx komutları, LOOP = DEC CX + JNZ ve sadece JC/JZ ile > kontrolü',
    estimatedMinutes: 30,
    sections: [
      {
        heading: '1. Etiketler, Koşulsuz JMP ve JMP vs CALL (Slide 11)',
        why: 'Akışı farklı bir satıra yönlendirmek için satır başına etiket (`etiket:`) konur. Sınavda teorik tablo olarak en çok **`JMP vs CALL`** sorulur:',
        syntax: {
          pattern: 'JMP etiket  (tek yönlü atlama)   |   CALL procAdi  (dönüşlü çağrı)',
          breakdown: [
            '**`JMP L1`:** Sadece `IP <- L1` yapar. **Stack kullanmaz**, **`RET` gerekmez**. Koşullu ve koşulsuz türleri vardır.',
            '**`CALL L1`:** Önce dönüş adresini Stack\'e iter (`PUSH IP`), sonra `IP <- L1` atlar. 8086\'da **yalnızca koşulsuzdur**, **`RET` (`POP IP`) şarttır**.',
          ],
        },
        slideExamples: [
          {
            title: 'Akış Karşılaştırması: JMP vs CALL',
            lines: [
              'JMP  L1   ->  IP = L1            (geri dönme yok, Stack değişmez)',
              'CALL L1   ->  PUSH IP; IP = L1   (RET ile geri döner, SP -= 2)',
            ],
          },
        ],
        beforeAfter: [
          { item: 'SP (JMP sonrası)', before: '0100H', after: '0100H (AYNI)', note: 'Stack kullanılmaz' },
          { item: 'SP (CALL sonrası)', before: '0100H', after: '00FEH (-2)', note: 'Dönüş adresi kaydedildi' },
        ],
        examTrap: 'Bir etikete `JMP` ile zıplayıp sonunda `RET` çalıştırırsan Stack boş olduğu için program çöker!',
      },
      {
        heading: '2. Koşullu Atlamalar (Jxx) ve LOOP Eşdeğeri (Slide 12)',
        why: 'Koşullu atlamalar (`JC`, `JZ`, `JS`, `JO`, `JP`) bir önceki işlemin bayraklarına bakıp dallanır. **`LOOP`** ise sayaçlı `for` döngüsünün tek satırlık hâlidir.',
        syntax: {
          pattern: 'JC / JNC  |  JZ / JNZ  |  JS / JNS  |  JP / JNP  |  JO / JNO  |  LOOP L1',
          breakdown: [
            '`JC` (`CF=1`), `JNC` (`CF=0`), `JZ`/`JE` (`ZF=1`), `JNZ`/`JNE` (`ZF=0`).',
            '`JS` (`SF=1`, negatif), `JNS` (`SF=0`, ≥0), `JO` (`OF=1`), `JNO` (`OF=0`), `JP` (`PF=1`), `JNP` (`PF=0`).',
            '**`LOOP L1` eşdeğeri:** `CX <- CX - 1`, ardından **`CX != 0` ise `L1`\'e atla**.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt Eşdeğer Açılımı: LOOP L1 === DEC CX + JNZ L1',
            lines: [
              'LOOP L1   <===>   DEC CX   ; CX\'i 1 azalt (CF bozulmaz!)',
              '                  JNZ L1   ; CX != 0 ise L1\'e geri zıpla',
            ],
            note: 'Aşağıdaki örnek `1 + 2 + 3 + 4 = 10` toplamını AX içinde bulur.',
            runnableCode: `mov cx, 4
mov ax, 0
L1:
    add ax, cx
    loop L1`,
          },
        ],
        beforeAfter: [
          { item: 'CX (LOOP sonrası)', before: '4', after: '3 -> 2 -> 1 -> 0', note: 'CX=0 olduğunda döngü biter' },
          { item: 'AX (1..4 toplam)', before: '0', after: '10', note: '4 + 3 + 2 + 1 = 10' },
        ],
        examTrap: '`CX = 0` iken `LOOP` çalışırsa önce `CX = 0 - 1 = 65535 (FFFFH)` olur ve döngü 65536 kez dönerek sonsuz döngüye girmiş gibi davranır!',
      },
      {
        heading: '3. Slide 18: Sadece JC ve JZ ile > / = / < Kararı',
        why: 'Sınavda (ör. PDF Exercise 10) `JA` / `JG` komutları yasaklanabilir. Bu durumda **`>` (kesin büyük)** şartını yalnızca `JC` ve `JZ` ile elersin:',
        syntax: {
          pattern: 'CMP a, b   ->   JC kucuk   ->   JZ esit   ->   (buraya geldiyse kesin a > b!)',
          breakdown: [
            '`a < b`: `CF = 1` -> `JC` atlar.',
            '`a = b`: `ZF = 1` -> `JZ` atlar.',
            'İkisi de atlamadıysa `CF = 0` ve `ZF = 0` demektir -> kesinlikle **`a > b`**!',
          ],
        },
        slideExamples: [
          {
            title: 'JA Olmadan Kesin Büyük (AL > BL) Akışı',
            lines: [
              'CMP AL, BL',
              'JC  degil    ; AL < BL  -> elendi!',
              'JZ  degil    ; AL == BL -> elendi!',
              'INC CL       ; Buradaysa AL > BL kesindir!',
              'degil:',
            ],
            runnableCode: `mov al, 15
mov bl, 10
mov cl, 0
cmp al, bl
jc notAbove
jz notAbove
inc cl
notAbove:`,
          },
        ],
        beforeAfter: [
          { item: 'CL (AL=15, BL=10)', before: '0', after: '1', note: 'Ne CF=1 ne ZF=1 -> CL arttı' },
          { item: 'CL (AL=10, BL=10)', before: '0', after: '0', note: 'JZ atladı -> artırılmadı' },
        ],
        examTrap: 'PDF Exercise 10\'da `JA`, `JAE`, `JB`, `JBE`, `JG`, `JL` kullanımı yasaktır; sadece `JC` ve `JZ` kullan!',
      },
    ],
    examples: [
      {
        id: 'm10-ex1',
        title: 'Sadece JC ve JZ ile > Kontrolü',
        description: 'AL=15, BL=10 iken CL=1 olur.',
        focusPoint: 'JA/JG kullanılmadan karar verildi.',
        code: `mov al, 15
mov bl, 10
mov cl, 0
cmp al, bl
jc skip
jz skip
inc cl
skip:`,
      },
      {
        id: 'm10-ex2',
        title: 'LOOP ile 1..4 Toplamı',
        description: 'CX 4\'ten 0\'a inerken AX=10 birikir.',
        focusPoint: 'LOOP = DEC CX + JNZ.',
        code: `mov cx, 4
mov ax, 0
lp:
    add ax, cx
    loop lp`,
      },
    ],
    missions: [
      {
        id: 'm10-mis1',
        title: 'Parça: Sadece JC ve JZ ile Kesin Büyük',
        difficulty: 'Orta',
        usesBadge: 'CMP + JC + JZ',
        taskGoal: '`JA`/`JG` KULLANMADAN `AL > BL` ise `CL` registerını `1` yap, değilse `0` bırak.',
        givenData: 'Şablonsuz: `AL = 14`, `BL = 10`, `CL = 0`.',
        stepChecklist: [
          '`cmp al, bl` çalıştır.',
          '`jc skip` ve `jz skip` ile küçük/eşit durumunu atla.',
          'Atlamazsa `inc cl` yap, ardından `skip:` etiketi koy.',
        ],
        expectedSummary: '`CL = 1` (yasaklı `JA`/`JG` yok)',
        starterCode: `mov al, 14\nmov bl, 10\nmov cl, 0\n; CMP + JC + JZ ile CL=1 yap\n`,
        hints: [
          '`cmp al, bl`',
          '`jc skip` ve `jz skip`',
          '`inc cl` ve `skip:`',
        ],
        solutionCode: `mov al, 14\nmov bl, 10\nmov cl, 0\ncmp al, bl\njc skip\njz skip\ninc cl\nskip:`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'CL', expected: 1 }],
          requireInstructions: ['CMP', 'JC', 'JZ'],
          forbidInstructions: ['JA', 'JAE', 'JB', 'JBE', 'JG', 'JGE', 'JL', 'JLE'],
        },
      },
      {
        id: 'm10-mis2',
        title: 'Parça: JS / JNS İşaret Kontrolü',
        difficulty: 'Kolay',
        usesBadge: 'CMP 0 + JS/JNS',
        taskGoal: '`AL` negatifse `BL = 1`, değilse `BL = 0` yap.',
        givenData: 'Şablonsuz: `AL = -5`.',
        stepChecklist: [
          '`cmp al, 0` çalıştır.',
          '`JS` (veya `JNS`) ile dallanarak `BL` değerini ayarla.',
        ],
        expectedSummary: '`BL = 1`',
        starterCode: `mov al, -5\n; Negatifse BL=1, degilse BL=0\n`,
        hints: [
          '`cmp al, 0` sonrası `js negLbl`.',
          'Atlamazsa `mov bl, 0` ve `jmp done`.',
          '`negLbl:` -> `mov bl, 1`, `done:`.',
        ],
        solutionCode: `mov al, -5\ncmp al, 0\njs negLbl\nmov bl, 0\njmp done\nnegLbl:\nmov bl, 1\ndone:`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'BL', expected: 1 }],
          requireInstructions: ['CMP'],
          requireAnyInstructions: [['JS', 'JNS']],
        },
      },
      {
        id: 'm10-mis3',
        title: 'Parça: CX + LOOP ile 1..5 Toplamı',
        difficulty: 'Kolay',
        usesBadge: 'CX + LOOP',
        taskGoal: '`LOOP` kullanarak `1 + 2 + 3 + 4 + 5 = 15` toplamını `AX` içinde bul.',
        givenData: 'Şablonsuz: `CX = 5`, `AX = 0`.',
        stepChecklist: [
          '`lp:` etiketini koy.',
          '`add ax, cx` ile her adımda `CX` ekle.',
          '`loop lp` ile döngüyü kapat.',
        ],
        expectedSummary: '`AX = 15`, `CX = 0`',
        starterCode: `mov cx, 5\nmov ax, 0\n; LOOP ile topla\n`,
        hints: [
          '`lp:`',
          '`add ax, cx`',
          '`loop lp`',
        ],
        solutionCode: `mov cx, 5\nmov ax, 0\nlp:\n    add ax, cx\n    loop lp`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected: 15 },
            { reg: 'CX', expected: 0 },
          ],
          requireInstructions: ['LOOP'],
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 11 — [KÖPRÜ + SLAYT 14–17] DOLAYLI ADRESLEME, DİZİLER (SI/DI) VE 4 SLAYT UYGULAMASI
  // =========================================================================
  {
    id: 'mod-11',
    number: 11,
    tag: 'KÖPRÜ + SLAYT 14–17',
    title: 'Dolaylı Adresleme, Diziler (SI/DI) ve 4 Slayt Uygulaması',
    subtitle: '[SI], [DI], [BX], arr[SI], offset+N, db +1 vs dw +2 ve Slide 14–17\'nin 4 tam görevi',
    estimatedMinutes: 40,
    sections: [
      {
        heading: '1. Dolaylı Adresleme ve db (+1) vs dw (+2) Kuralı',
        why: 'Bir dizideki tüm elemanları tek tek yazmak yerine adresini `SI`/`DI`/`BX` içine koyup döngüyle gezeriz.',
        syntax: {
          pattern: 'MOV SI, OFFSET arr  |  [SI]  |  arr[SI]  |  OFFSET arr + 4',
          breakdown: [
            '**`db` (1 byte) dizi:** Sonraki elemana geçmek için **`INC SI`** (+1 byte).',
            '**`dw` (2 byte) dizi:** Sonraki elemana geçmek için **`ADD DI, 2`** (+2 byte!).',
            'Ters kopyalama için sondan başla: `MOV DI, OFFSET reversed + 4` ve `DEC DI`.',
          ],
        },
        slideExamples: [
          {
            title: 'İki Farklı Dizi Erişimi',
            lines: [
              'Byte dizi (DB): [0000H]=2, [0001H]=5, [0002H]=4  -> INC SI (+1)',
              'Word dizi (DW): [0000H..0001H]=4, [0002H..0003H]=25 -> ADD DI, 2 (+2)',
            ],
          },
        ],
        beforeAfter: [
          { item: 'SI (db dizi)', before: '0000H ([0])', after: '0001H ([1])', note: 'INC SI (+1 byte)' },
          { item: 'DI (dw dizi)', before: '0004H ([0])', after: '0006H ([1])', note: 'ADD DI, 2 (+2 byte)' },
        ],
        examTrap: 'Word (`dw`) dizisine yazarken `INC DI` yaparsan 1 byte kayar ve dizinin tüm elemanları bozulur! Her zaman **`ADD DI, 2`** kullan.',
      },
      {
        heading: '2. Dört Slayt Uygulaması İz Özeti (Slayt 14–17)',
        why: 'Hocanın slaytlarındaki 4 dizi sorusu sınavda birebir veya küçük sayı değişiklikleriyle çıkar:',
        syntax: {
          pattern: 'Slayt 16 (+1)  |  Slayt 15 (i - arr[i])  |  Slayt 17 (neg/pos ayır)  |  Slayt 14 (kare -> dw)',
          breakdown: [
            '**Slayt 16:** `INC BYTE PTR [SI]`, `INC SI`, `LOOP`.',
            '**Slayt 15:** `MOV SI, 0`, `MOV AX, SI` (`AL = i`), `SUB AL, numbers[SI]`.',
            '**Slayt 17:** 3 işaretçi (`SI`, `DI`, `BX`) + `CMP AL, 0` + `JZ` (atla) + `JS` (`negative`\'e yaz).',
            '**Slayt 14:** `MOV AL, [SI]`, `MUL AL` (`AX = kare`), `MOV [DI], AX`, `INC SI`, `ADD DI, 2`.',
          ],
        },
        slideExamples: [
          {
            title: 'İz Özeti: Slayt 16 (numbers db 2, 5, 4, 6 -> +1)',
            lines: [
              'Tur 1 (SI=0, CX=4): [0]: 2 -> 3',
              'Tur 2 (SI=1, CX=3): [1]: 5 -> 6',
              'Tur 3 (SI=2, CX=2): [2]: 4 -> 5',
              'Tur 4 (SI=3, CX=1): [3]: 6 -> 7  -> CX=0, bitti!',
            ],
          },
        ],
        beforeAfter: [
          { item: 'numbers (Slayt 16)', before: '[2, 5, 4, 6]', after: '[3, 6, 5, 7]', note: 'Yerinde +1' },
          { item: 'difference (Slayt 15)', before: '[0, 0, 0, 0]', after: '[-2, -4, -2, -5]', note: 'i - numbers[i]' },
          { item: 'square (Slayt 14)', before: '[0, 0, 0, 0]', after: '[4, 25, 16, 64]', note: 'dw dizisine yazıldı' },
        ],
        examTrap: 'Slayt 17\'de `0` değerini ne `negative` ne `positive` dizisine yazmalısın; `JZ` ile doğrudan `INC SI` / `LOOP` satırına atla!',
      },
    ],
    examples: [
      {
        id: 'm11-ex1',
        title: 'Slayt 16: Her Elemanı +1 Artır',
        description: '`numbers = [2, 5, 4, 6]` -> `[3, 6, 5, 7]`.',
        focusPoint: 'RAM panelinde kutuların sırayla arttığını izle.',
        code: `.model small
.stack 100h
.data
    numbers db 2, 5, 4, 6
.code
main proc
    mov ax, @data
    mov ds, ax
    mov si, offset numbers
    mov cx, 4
lp:
    inc byte ptr [si]
    inc si
    loop lp
    mov ah, 4ch
    int 21h
main endp
end main`,
      },
    ],
    missions: [
      {
        id: 'm11-mis1',
        title: 'Slayt 16 — LOOP ile Her Elemanı 1 Artır',
        difficulty: 'Kolay',
        usesBadge: 'Slide 16 · LOOP + INC',
        taskGoal: '`numbers` dizisindeki her elemanı tekrarlı kod yazmadan `LOOP` ile yerinde `1` artır.',
        givenData: '`numbers db 2, 5, 4, 6` (4 elemanlı byte dizisi).',
        stepChecklist: [
          '`SI = OFFSET numbers`, `CX = 4` başlat.',
          'Döngüde `INC BYTE PTR [SI]` (veya `AL` üzerinden +1 yaz).',
          '`INC SI` ve `LOOP lp` ile 4 elemanı güncelle.',
        ],
        expectedSummary: 'RAM: `numbers = [3, 6, 5, 7]`',
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 6\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Her elemani LOOP ile 1 artir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        hints: [
          '`mov si, offset numbers` ve `mov cx, 4`.',
          '`inc byte ptr [si]`.',
          '`inc si` ve `loop lp`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 6\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 4\nlp:\n    inc byte ptr [si]\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'numbers', expected: [3, 6, 5, 7] }],
          requireInstructions: ['LOOP'],
        },
      },
      {
        id: 'm11-mis2',
        title: 'Slayt 15 — İndeks - Eleman Farkı',
        difficulty: 'Orta',
        usesBadge: 'Slide 15 · SUB + Index',
        taskGoal: '`numbers` dizisindeki her elemanı kendi indeks değerinden çıkarıp `difference` dizisine kaydet.',
        givenData: '`numbers db 2, 5, 4, 8`, `difference db 4 dup(?)`.',
        stepChecklist: [
          '`SI = 0`, `CX = 4` başlat (böylece `SI` = indeks `0,1,2,3`).',
          'Her adımda `MOV AX, SI` (`AL = i`), `SUB AL, numbers[SI]`.',
          '`MOV difference[SI], AL`, `INC SI`, `LOOP lp`.',
        ],
        expectedSummary: 'RAM: `difference = [-2, -4, -2, -5]`',
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 8\n    difference db 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; difference[i] = i - numbers[i]\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        hints: [
          '`mov si, 0` ve `mov cx, 4`.',
          '`mov ax, si`, `sub al, numbers[si]`, `mov difference[si], al`.',
          '`inc si` ve `loop lp`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 8\n    difference db 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, 0\n    mov cx, 4\nlp:\n    mov ax, si\n    sub al, numbers[si]\n    mov difference[si], al\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'difference', expected: [-2, -4, -2, -5], signed: true }],
          requireInstructions: ['SUB', 'LOOP'],
        },
      },
      {
        id: 'm11-mis3',
        title: 'Slayt 17 — Negatif ve Pozitifleri Ayır',
        difficulty: 'Sınav Seviyesi',
        usesBadge: 'Slide 17 · CMP + JZ/JS',
        taskGoal: 'Negatif elemanları `negative`, pozitif elemanları `positive` dizisine aktar; `0` için işlem yapma.',
        givenData: '`numbers db -2, 1, 0, -1, 4`, `negative db 2 dup(?)`, `positive db 2 dup(?)`.',
        stepChecklist: [
          '3 pointer başlat: `SI = offset numbers`, `DI = offset negative`, `BX = offset positive`, `CX = 5`.',
          '`mov al, [si]`, `cmp al, 0`, `jz nextItem`, `js isNeg`.',
          'Pozitifse `[bx]`\'e yaz ve `inc bx`; negatifse `[di]`\'ye yaz ve `inc di`.',
          'Her turda `inc si` ve `loop lp`.',
        ],
        expectedSummary: 'RAM: `negative = [-2, -1]` | `positive = [1, 4]`',
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db -2, 1, 0, -1, 4\n    negative db 2 dup(?)\n    positive db 2 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Negatifleri negative, pozitifleri positive dizisine ayir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        hints: [
          '`mov si, offset numbers`, `mov di, offset negative`, `mov bx, offset positive`, `mov cx, 5`.',
          '`jz nextItem`, `js isNeg`, pozitifse `mov [bx], al / inc bx / jmp nextItem`.',
          '`isNeg:` -> `mov [di], al / inc di`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db -2, 1, 0, -1, 4\n    negative db 2 dup(?)\n    positive db 2 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset negative\n    mov bx, offset positive\n    mov cx, 5\nlp:\n    mov al, [si]\n    cmp al, 0\n    jz nextItem\n    js isNeg\n    mov [bx], al\n    inc bx\n    jmp nextItem\nisNeg:\n    mov [di], al\n    inc di\nnextItem:\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [
            { symbol: 'negative', expected: [-2, -1], signed: true },
            { symbol: 'positive', expected: [1, 4], signed: true },
          ],
          requireInstructions: ['CMP', 'JZ', 'JS'],
        },
      },
      {
        id: 'm11-mis4',
        title: 'Slayt 14 — Byte Dizisi Karelerini Word Diziye Yaz',
        difficulty: 'Orta',
        usesBadge: 'Slide 14 · MUL + dw',
        taskGoal: '4 elemanlı byte dizisindeki her sayının karesini `square` (word) dizisine kaydet.',
        givenData: '`numbers db 2, 5, 4, 8`, `square dw 4 dup(?)`.',
        stepChecklist: [
          '`SI = offset numbers`, `DI = offset square`, `CX = 4`.',
          'Döngüde `mov al, [si]`, `mul al` (`AX = kare`), `mov [di], ax`.',
          '`inc si`, **`add di, 2`** (word = 2 byte!), `loop lp`.',
        ],
        expectedSummary: 'RAM: `square = [4, 25, 16, 64]`',
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 8\n    square dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Her elemanin karesini square (dw) dizisine yaz\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        hints: [
          '`mov si, offset numbers`, `mov di, offset square`, `mov cx, 4`.',
          '`mov al, [si]`, `mul al`, `mov [di], ax`.',
          '`inc si`, `add di, 2`, `loop lp`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db 2, 5, 4, 8\n    square dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset square\n    mov cx, 4\nlp:\n    mov al, [si]\n    mul al\n    mov [di], ax\n    inc si\n    add di, 2\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'square', expected: [4, 25, 16, 64] }],
          requireInstructions: ['MUL', 'LOOP'],
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 12 — [KÖPRÜ + SLAYT 20] BELLEK vs I/O PORT VE IN / OUT
  // =========================================================================
  {
    id: 'mod-12',
    number: 12,
    tag: 'KÖPRÜ + SLAYT 20',
    title: 'Bellek vs I/O Port ve IN / OUT Komutları',
    subtitle: 'Direct 8-bit port vs DX ile Indirect 16-bit port ve yalnızca AX/AH/AL kuralı',
    estimatedMinutes: 15,
    sections: [
      {
        heading: '1. RAM vs I/O Port ve IN / OUT (Slayt 20)',
        why: 'Klavye, ekran kartı veya sensör gibi donanımlar RAM\'den ayrı bir **I/O Port uzayında** durur. Onlardan veri okumak için `IN`, veri göndermek için `OUT` kullanılır.',
        syntax: {
          pattern: 'Direct (8-bit): IN AL, 60H / OUT 70H, AH   |   Indirect (16-bit): IN AH, DX / OUT DX, AX',
          breakdown: [
            'Veri taşıyan register **yalnızca `AX`, `AH` veya `AL`** olabilir (`IN BL, 60H` YASAKTIR!).',
            '**Direct (00H..FFH):** 8-bit port numarası doğrudan yazılır.',
            '**Indirect (0000H..FFFFH):** 16-bit port adresi önce **`DX`** registerına yüklenir.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 20 Birebir Örnekleri',
            lines: [
              'IN  AL, 60H      ; AL <- sanal klavye portu (1CH)',
              'OUT 70H, AH      ; Port 70H <- AH',
              'MOV DX, 0378H    ; 16-bit port adresi DX içinde',
              'IN  AH, DX       ; AH <- Port 0378H (AAH)',
              'OUT DX, AX       ; Port 0378H..0379H <- AX',
            ],
            runnableCode: `in al, 60h
mov ah, 55h
out 70h, ah
mov dx, 0378h
in ah, dx
out dx, ax`,
          },
        ],
        beforeAfter: [
          { item: 'AL (IN AL, 60H)', before: '00H', after: '1CH (28)', note: 'Sanal port 60H okundu' },
          { item: 'Port 70H (OUT 70H, AH)', before: '05H', after: '55H', note: 'Sanal port tablosu güncellendi' },
        ],
        examTrap: '1) `IN BL, 60H` HATALIDIR — yalnızca `AL`/`AH`/`AX` kullanılabilir! 2) `IN AL, 0378H` HATALIDIR — 16-bit port adresi mutlaka `DX` üzerinden verilir!',
      },
    ],
    examples: [
      {
        id: 'm12-ex1',
        title: 'Direct 8-bit ve Indirect 16-bit IN/OUT',
        description: 'Sanal port tablosundaki değerlerin canlı değişimini izle.',
        focusPoint: '60H=1CH okunur, 70H=55H yazılır.',
        code: `in al, 60h
mov ah, 55h
out 70h, ah
mov dx, 0378h
in al, dx
out dx, ax`,
      },
    ],
    missions: [
      {
        id: 'm12-mis1',
        title: 'Direct ve Indirect Port Okuma/Yazma',
        difficulty: 'Kolay',
        usesBadge: 'IN + OUT (DX)',
        taskGoal: '8-bit `60H` portunu okuyup `70H` portuna yaz, ardından `DX = 0378H` üzerinden `AH` içine oku.',
        givenData: 'Sanal portlar: `60H = 1CH`, `0378H = AAH`.',
        stepChecklist: [
          '`in al, 60h` ve `out 70h, al` yaz.',
          '`mov dx, 0378h` ve `in ah, dx` yaz.',
        ],
        expectedSummary: '`AL = 1CH`, `AH = AAH`, `Port 70H = 1CH`',
        starterCode: `; Direct (60h->70h) ve Indirect (DX=0378h->AH) IN/OUT\n`,
        hints: [
          '`in al, 60h` ve `out 70h, al`.',
          '`mov dx, 0378h`.',
          '`in ah, dx`.',
        ],
        solutionCode: `in al, 60h\nout 70h, al\nmov dx, 0378h\nin ah, dx`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 0x1c },
            { reg: 'AH', expected: 0xaa },
          ],
          expectedPorts: [{ port: 0x70, value: 0x1c }],
          requireInstructions: ['IN', 'OUT'],
        },
      },
      {
        id: 'm12-mis2',
        title: 'Hatalı Register Hatasını Düzelt',
        difficulty: 'Kolay',
        usesBadge: 'AX/AH/AL Kuralı',
        taskGoal: 'Hatalı `in bl, 60h` satırını 8086 kurallarına uygun hâle getirip okunan değeri `BL`\'ye taşı.',
        givenData: 'Hatalı kod: `in bl, 60h`',
        stepChecklist: [
          '`60H` portunu `AL` içine oku.',
          '`MOV BL, AL` ile `BL` içine aktar.',
        ],
        expectedSummary: '`AL = 1CH (28)`, `BL = 1CH (28)`',
        starterCode: `in bl, 60h\n`,
        hints: [
          '`IN` hedefi yalnızca `AL`/`AH`/`AX` olabilir.',
          '`in al, 60h` ve `mov bl, al` yaz.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `in al, 60h\nmov bl, al`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 0x1c },
            { reg: 'BL', expected: 0x1c },
          ],
          requireInstructions: ['IN'],
        },
      },
    ],
  },
];
