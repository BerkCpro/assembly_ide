import type { CurriculumModule } from './types';

export const MODULES_7_TO_9: CurriculumModule[] = [
  // =========================================================================
  // MODÜL 7 — [KÖPRÜ + SLAYT 6–7] INTERRUPT MANTIĞI VE İLK TAM PROGRAM
  // =========================================================================
  {
    id: 'mod-7',
    number: 7,
    tag: 'KÖPRÜ + SLAYT 6–7',
    title: 'Interrupt Mantığı ve İlk Tam Program (Full Segment → .model small)',
    subtitle: 'INT 21h servis mantığı, Slide 6 satır satır Full Segment ve Slide 7 .model small karşılığı',
    estimatedMinutes: 30,
    sections: [
      {
        heading: '1. Software Interrupt (INT 21h) ve Program Çıkışı (AH=4Ch)',
        why: 'Bir program işini bitirince işletim sistemine (DOS) "ben bittim, kontrolü geri al" demek zorundadır. Bunun için `AH` registerına servis numarasını koyup `INT 21H` (DOS\'tan hizmet iste) çağrısı yaparız.',
        syntax: {
          pattern: 'MOV AH, 4CH   |   INT 21H',
          breakdown: [
            '`MOV AH, 4CH`: DOS servis numarası = **4Ch (Programı normal sonlandır)**.',
            '`INT 21H`: 21h numaralı yazılım kesmesini tetikler ve DOS isteği yerine getirir.',
          ],
        },
        slideExamples: [
          {
            title: 'DOS\'a Dönüş Kapısı',
            lines: [
              'MOV AH, 4CH   ; AH <- servis kodu 4Ch (çıkış)',
              'INT 21H       ; DOS\'a geri dön (program sonlanır!)',
            ],
          },
        ],
        beforeAfter: [
          { item: 'Program Durumu', before: 'Çalışıyor', after: 'Güvenle Sonlandı (4Ch)', note: 'Her tam programın sonunda yer alır' },
        ],
        examTrap: '`MOV AH, 4CH` satırını yazıp `INT 21H` satırını unutursan program işletim sistemine dönmez ve durmadan alt belleği çalıştırmaya çalışır.',
      },
      {
        heading: '2. Slide 6 — Full Segment Definition (Satır Satır)',
        why: 'Hocanın Slayt 6\'da gösterdiği klasik uzun yazım biçiminde Stack, Data ve Code segmentleri tek tek `SEGMENT ... ENDS` ile yazılır.',
        syntax: {
          pattern: 'STSEG SEGMENT PARA STACK ... DTSEG SEGMENT ... CDSEG SEGMENT ... END MAIN',
          breakdown: [
            '`STSEG`: 64 byte\'lık yığın (stack) alanı.',
            '`DTSEG`: `DATA1 DB 52H`, `DATA2 DB 29H`, `SUM DB ?` değişkenleri.',
            '`CDSEG` / `MAIN PROC FAR` / `ASSUME`: Segmentleri bağlar; **`MOV AX, DTSEG` + `MOV DS, AX`** çalışma anında DS\'yi yükler.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 6 Birebir: 52H + 29H = 7BH (123)',
            lines: [
              'STSEG SEGMENT PARA STACK -> DB 64 DUP(?)',
              'DTSEG SEGMENT            -> DATA1 DB 52H, DATA2 DB 29H, SUM DB ?',
              'CDSEG SEGMENT -> MAIN PROC FAR',
              '  ASSUME CS:CDSEG, DS:DTSEG, SS:STSEG',
              '  MOV AX, DTSEG  ; AX <- veri segment adresi',
              '  MOV DS, AX     ; DS <- AX (DS doğrudan yüklenemez!)',
              '  MOV AL, DATA1  ; AL <- 52H',
              '  MOV BL, DATA2  ; BL <- 29H',
              '  ADD AL, BL     ; AL <- 7BH (123)',
              '  MOV SUM, AL    ; RAM[SUM] <- 7BH',
            ],
            runnableCode: `STSEG SEGMENT PARA STACK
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
END MAIN`,
          },
        ],
        beforeAfter: [
          { item: 'SUM (RAM)', before: '00H (?)', after: '7BH (123)', note: '52H + 29H = 7BH' },
        ],
        examTrap: '`ASSUME` tek başına `DS` registerını doldurmaz — `MOV AX, DTSEG` ve `MOV DS, AX` satırları olmazsa `DATA1` okunamaz.',
      },
      {
        heading: '3. Slide 7 — Full Segment ↔ .model small Eşleştirmesi',
        why: 'Her programda 20 satır `SEGMENT / ENDS / ASSUME` yazmak zahmetli olduğu için MASM/TASM kısa `.model small` şablonunu sunar. İkisi de aynı makine kodunu üretir!',
        syntax: {
          pattern: '.model small  |  .stack 100h  |  .data  |  .code  |  main proc ... main endp  |  end main',
          breakdown: [
            '`STSEG SEGMENT PARA STACK ...`  ↔  **`.stack 100h`**',
            '`DTSEG SEGMENT ... DTSEG ENDS`  ↔  **`.data`**',
            '`CDSEG SEGMENT ... ASSUME ...`  ↔  **`.code`**',
            '`MOV AX, DTSEG / MOV DS, AX`    ↔  **`mov ax, @data / mov ds, ax`**',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 7: Ekransız 5 + 3 = 8 (.model small)',
            lines: [
              'num1 db 5, num2 db 3, result db ?',
              'mov ax, @data  ->  mov ds, ax',
              'mov al, num1   ->  add al, num2   ->  mov result, al  (8)',
              'mov ah, 4ch    ->  int 21h',
            ],
            runnableCode: `.model small
.stack 100h
.data
    num1 db 5
    num2 db 3
    result db ?
.code
main proc
    mov ax, @data
    mov ds, ax
    mov al, num1
    add al, num2
    mov result, al
    mov ah, 4ch
    int 21h
main endp
end main`,
          },
        ],
        beforeAfter: [
          { item: 'result (RAM)', before: '00H', after: '08H (8)', note: 'Ekran çıktısı yok; RAM panelinden kontrol et' },
        ],
        examTrap: '`.model small` kullanırken `MOV DS, @data` doğrudan yazılamaz; önce `MOV AX, @data`, sonra `MOV DS, AX`.',
      },
    ],
    examples: [
      {
        id: 'm7-ex1',
        title: 'Slide 6: Full Segment (52H + 29H = 7BH)',
        description: 'Klasik 3 segmentli tam 8086 programı.',
        focusPoint: 'Bellek panelinde `SUM = 123 (7BH)` olur.',
        code: `STSEG SEGMENT PARA STACK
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
END MAIN`,
      },
      {
        id: 'm7-ex2',
        title: 'Slide 7: .model small (5 + 3 = 8, Ekransız)',
        description: 'Aynı mantığın kısa `.model small` karşılığı.',
        focusPoint: 'Bellek panelinde `result = 8` olur.',
        code: `.model small
.stack 100h
.data
    num1 db 5
    num2 db 3
    result db ?
.code
main proc
    mov ax, @data
    mov ds, ax
    mov al, num1
    add al, num2
    mov result, al
    mov ah, 4ch
    int 21h
main endp
end main`,
      },
    ],
    missions: [
      {
        id: 'm7-mis1',
        title: 'Guided: Full Segment Eksik Satırları Doldur',
        difficulty: 'Kolay',
        usesBadge: 'Slide 6 · Full Segment',
        taskGoal: 'Slide 6\'daki `STSEG/DTSEG/CDSEG` programında eksik olan `DS` yükleme ve toplama satırlarını tamamla.',
        givenData: '`DATA1 DB 52H`, `DATA2 DB 29H`, `SUM DB ?` hazır tanımlı.',
        stepChecklist: [
          '`MOV AX, DTSEG` ve `MOV DS, AX` ile `DS` registerını kur.',
          '`DATA1` ve `DATA2` değerlerini `AL`/`BL` ile topla.',
          'Toplamı `SUM` değişkenine yaz.',
        ],
        expectedSummary: 'RAM: `SUM = 123 (7BH)`',
        starterCode: `STSEG SEGMENT PARA STACK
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
    ; DS kurulumu ve DATA1 + DATA2 -> SUM

    MOV AH, 4CH
    INT 21H
MAIN ENDP
CDSEG ENDS
END MAIN`,
        hints: [
          '`MOV AX, DTSEG` ardından `MOV DS, AX`.',
          '`MOV AL, DATA1`, `MOV BL, DATA2`, `ADD AL, BL`.',
          '`MOV SUM, AL`.',
        ],
        solutionCode: `STSEG SEGMENT PARA STACK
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
END MAIN`,
        validation: {
          requireFullSegment: true,
          expectedMemory: [{ symbol: 'SUM', expected: [0x7b] }],
          requireInstructions: ['ADD'],
        },
      },
      {
        id: 'm7-mis2',
        title: 'Sıfırdan .model small Toplama (Ekransız)',
        difficulty: 'Kolay',
        usesBadge: 'Slide 7 · .model small',
        taskGoal: '`.model small` şablonuyla `a` (`6`) ve `b` (`3`) değerlerini toplayıp `total` içine yazan tam bir program yaz.',
        givenData: '`a db 6`, `b db 3`, `total db ?` (`.data` içinde tanımla).',
        stepChecklist: [
          '`.model small`, `.stack 100h`, `.data`, `.code` yapısını kur.',
          '`main proc` başında `mov ax, @data` ve `mov ds, ax` yaz.',
          '`a + b` sonucunu `total` içine kaydet.',
          '`mov ah, 4ch` ve `int 21h` ile programı kapat (`main endp` / `end main`).',
        ],
        expectedSummary: 'RAM: `total = 9` (ekran çıktısı yok)',
        starterCode: `.model small\n.stack 100h\n.data\n    a db 6\n    b db 3\n    total db ?\n.code\nmain proc\n    ; Tam programi tamamla\n\nmain endp\nend main`,
        hints: [
          '`mov ax, @data` ve `mov ds, ax`.',
          '`mov al, a`, `add al, b`, `mov total, al`.',
          '`mov ah, 4ch` ve `int 21h`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    a db 6\n    b db 3\n    total db ?\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov al, a\n    add al, b\n    mov total, al\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectNoOutput: true,
          expectedMemory: [{ symbol: 'total', expected: [9] }],
          requireInstructions: ['ADD'],
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 8 — [KÖPRÜ + SLAYT 8] ASCII TABLOSU VE EKRANA YAZDIRMA (INT 21h)
  // =========================================================================
  {
    id: 'mod-8',
    number: 8,
    tag: 'KÖPRÜ + SLAYT 8',
    title: 'ASCII Tablosu ve Ekrana Yazdırma (INT 21h)',
    subtitle: 'Rakam vs karakter (+30h), AH=02h (AL bozulma tuzağı!), \'$\' string, AH=09h, 13,10 ve Slide 8',
    estimatedMinutes: 25,
    sections: [
      {
        heading: '1. Mini ASCII Tablosu: Rakam vs Karakter (+30h)',
        why: 'Sayısal `8` ile ekranda görünen `\'8\'` karakteri aynı değildir! DOS terminaline `8` gönderirsen görünmez bir kontrol karakteri basılır; ekranda `\'8\'` görmek için **`+30H` (`+48`)** eklemelisin.',
        syntax: {
          pattern: "'0' = 30H (48)   |   '9' = 39H (57)   |   'A' = 41H (65)   |   CR,LF = 13, 10",
          breakdown: [
            '`0..9` rakamını karaktere çevir: **`ADD DL, 30H`** (veya `ADD DL, \'0\'`).',
            '`13, 10` (CR + LF): Yeni satır kontrol baytları (`msg2 db 13, 10, \'Line 2$\'`).',
          ],
        },
        slideExamples: [
          {
            title: '5 + 3 -> ASCII -> Ekranda "8"',
            lines: [
              'Sayısal toplam: 5 + 3 = 08H (8)',
              'ASCII dönüşümü: 08H + 30H = 38H (\'8\' karakteri!)',
              '0 -> 30H, 1 -> 31H, ..., 8 -> 38H, 9 -> 39H',
            ],
          },
        ],
        beforeAfter: [
          { item: 'AL (ADD AL, 30H)', before: '08H (sayı 8)', after: '38H (karakter \'8\')', note: 'Terminalde 8 görünür' },
        ],
        examTrap: '`+30H` eklemeyi unutmak sınavın en sık rastlanan ekran hatasıdır!',
      },
      {
        heading: '2. DOS Ekran Servisleri: AH=09h (String) ve AH=02h (Tek Karakter)',
        why: 'Ekrana metin veya tek karakter basmak için iki `INT 21H` servisi vardır.',
        syntax: {
          pattern: 'AH=09H (DX = offset msg, sonu \'$\')   |   AH=02H (DL = karakter)',
          breakdown: [
            '**`AH = 09H`**: `DX` adresinden **`$` (`24H`) görene kadar** ekrana basar.',
            '**`AH = 02H`**: `DL` içindeki tek ASCII karakteri basar. **KRİTİK DOS GERÇEĞİ: `AL = DL` olur (AL bozulur)!**',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 8 Birebir: "Result: 8"',
            lines: [
              'mov al, num1             ; AL <- 5',
              'add al, num2             ; AL <- 8',
              'add al, 30h              ; AL <- 38H (\'8\')',
              'mov result, al           ; result <- \'8\'',
              'mov dx, offset msg       ; DX <- msg adresi',
              'mov ah, 09h / int 21h    ; "Result: " basar',
              'mov dl, result           ; DL <- \'8\'',
              'mov ah, 02h / int 21h    ; \'8\' basar (AL=38H olur!)',
            ],
            runnableCode: `.model small
.stack 100h
.data
    num1 db 5
    num2 db 3
    result db ?
    result_msg db "Result: $"
.code
main proc
    mov ax, @data
    mov ds, ax

    mov al, num1
    add al, num2
    add al, 30h
    mov result, al

    mov dx, offset result_msg
    mov ah, 09h
    int 21h

    mov dl, result
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
          },
        ],
        beforeAfter: [
          { item: 'AL (INT 21h / 02h sonrası)', before: 'Eski hesap değeri (örn. 3)', after: 'DL\'nin kopyası (\'3\' = 33H)', note: 'AL\'yi yedeklemeden 02h çağırma!' },
          { item: 'String sonu', before: "'Result: ' (HATA)", after: "'Result: $' (DOĞRU)", note: '$ unutulursa AH=09h hata verir' },
        ],
        examTrap: '**Çift Tuzak:** (1) `AH=09h` stringinde `$` unutma. (2) `AH=02h` sonrası `AL` bozulduğu için (`AL = DL`) hesap sonucunu `BL`/`BH` içinde sakla!',
      },
    ],
    examples: [
      {
        id: 'm8-ex1',
        title: '3 Satırlık Mesaj Yazdırma (İzole Parça)',
        description: 'Şablonsuz sadece mesaj yazdırma bloğu.',
        focusPoint: 'DOS terminalinde `Hello!` görünür.',
        code: `mov dx, offset msg
mov ah, 09h
int 21h`,
        runWrapper: {
          prefix: ".model small\n.stack 100h\n.data\nmsg db 'Hello!$'\n.code\nmain proc\nmov ax, @data\nmov ds, ax",
          suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
        },
      },
      {
        id: 'm8-ex2',
        title: 'INT 21h (02h) Sonrası AL Bozulması',
        description: 'AL=9 iken DL=\'5\' basınca AL\'nin 53 (35H) olduğunu canlı gör!',
        focusPoint: 'Adım adım izlerken `int 21h` satırında AL parlar.',
        code: `mov al, 9
mov dl, '5'
mov ah, 02h
int 21h`,
        runWrapper: {
          prefix: '.model small\n.stack 100h\n.code\nmain proc',
          suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
        },
      },
    ],
    missions: [
      {
        id: 'm8-mis1',
        title: 'İzole Parça: Mesaj Yazdır (3 Satır)',
        difficulty: 'Kolay',
        usesBadge: 'AH=09h',
        taskGoal: 'Sadece 3 satırla `.data` içinde hazır bulunan `msg` metnini ekrana yazdır.',
        givenData: 'Arka planda hazır: `msg db \'Merhaba DOS!$\'` ve `DS` kuruludur.',
        stepChecklist: [
          '`DX` içine `OFFSET msg` yükle.',
          '`AH` içine `09H` yükle.',
          '`INT 21H` çağır.',
        ],
        expectedSummary: 'Ekran: `Merhaba DOS!`',
        starterCode: `; Sadece 3 satirla msg yazdir\n`,
        hints: [
          '`mov dx, offset msg`',
          '`mov ah, 09h`',
          '`int 21h`',
        ],
        solutionCode: `mov dx, offset msg\nmov ah, 09h\nint 21h`,
        validation: {
          testWrapper: {
            prefix: ".model small\n.stack 100h\n.data\nmsg db 'Merhaba DOS!$'\n.code\nmain proc\nmov ax, @data\nmov ds, ax",
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          expectedOutput: 'Merhaba DOS!',
        },
      },
      {
        id: 'm8-mis2',
        title: 'İzole Parça: Rakam Yazdır (3+ Satır)',
        difficulty: 'Kolay',
        usesBadge: 'AH=02h + 30h',
        taskGoal: '`BL` içindeki sayısal rakamı (`7`) ASCII\'ye çevirip ekrana bas.',
        givenData: 'Arka planda hazır: `BL = 7`',
        stepChecklist: [
          '`DL` içine `BL` değerini al.',
          '`DL` değerine `30H` ekle.',
          '`AH = 02H` ve `INT 21H` ile yazdır.',
        ],
        expectedSummary: 'Ekran: `7`',
        starterCode: `; BL = 7 degerini ASCII rakam olarak yazdir\n`,
        hints: [
          '`mov dl, bl`',
          '`add dl, 30h`',
          '`mov ah, 02h` ve `int 21h`.',
        ],
        solutionCode: `mov dl, bl\nadd dl, 30h\nmov ah, 02h\nint 21h`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.code\nmain proc\nmov bl, 7',
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          expectedOutput: '7',
        },
      },
      {
        id: 'm8-mis3',
        title: 'Slide 8 Tam Program: "Result: 8"',
        difficulty: 'Kolay',
        usesBadge: 'Tam Program',
        taskGoal: '`.model small` ile `num1` (5) ve `num2` (3) değerlerini topla, ASCII\'ye çevir ve `Result: 8` yazdır.',
        givenData: '`num1 db 5`, `num2 db 3`, `result db ?`, `result_msg db "Result: $"`',
        stepChecklist: [
          '`DS` segmentini kur (`mov ax, @data` / `mov ds, ax`).',
          '`num1 + num2 + 30h` değerini `result` içine yaz.',
          '`result_msg` metnini `AH=09h` ile yazdır.',
          '`result` karakterini `AH=02h` ile yazdır ve `4Ch` ile çık.',
        ],
        expectedSummary: 'Ekran: `Result: 8`',
        starterCode: `.model small\n.stack 100h\n.data\n    num1 db 5\n    num2 db 3\n    result db ?\n    result_msg db "Result: $"\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; "Result: 8" yazdir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        hints: [
          '`mov al, num1`, `add al, num2`, `add al, 30h`, `mov result, al`.',
          '`mov dx, offset result_msg`, `mov ah, 09h`, `int 21h`.',
          '`mov dl, result`, `mov ah, 02h`, `int 21h`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    num1 db 5\n    num2 db 3\n    result db ?\n    result_msg db "Result: $"\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    mov al, num1\n    add al, num2\n    add al, 30h\n    mov result, al\n\n    mov dx, offset result_msg\n    mov ah, 09h\n    int 21h\n\n    mov dl, result\n    mov ah, 02h\n    int 21h\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: 'Result: 8',
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 9 — [KÖPRÜ + SLAYT 9–10] STACK, PROSEDÜR (PROC) VE MAKRO (MACRO)
  // =========================================================================
  {
    id: 'mod-9',
    number: 9,
    tag: 'KÖPRÜ + SLAYT 9–10',
    title: 'Stack (PUSH/POP), Prosedür (PROC) ve Makro (MACRO)',
    subtitle: 'LIFO Stack/SP, PROC/RET, MACRO/LOCAL, PROC vs MACRO tablosu ve Slide 10 birleşik örneği',
    estimatedMinutes: 35,
    sections: [
      {
        heading: '1. Stack (Yığın) Mantığı: PUSH, POP ve SP',
        why: 'Stack üst üste konmuş tabaklar gibidir: **Son Giren İlk Çıkar (LIFO)**. `CALL` komutunun "işin bitince nereye döneceğini" hatırlaması için dönüş adresini Stack\'e bırakması gerekir.',
        syntax: {
          pattern: 'PUSH reg16   |   POP reg16   (sadece 16-bit!)',
          breakdown: [
            '`PUSH AX`: `SP <- SP - 2` ve `AX` stack tepesine yazılır.',
            '`POP AX`: Stack tepesindeki değer `AX`\'e okunur ve `SP <- SP + 2`.',
          ],
        },
        slideExamples: [
          {
            title: 'LIFO Akışı (PUSH AX, PUSH CX -> POP CX, POP AX)',
            lines: [
              'Başlangıç:  SP = 0100H (boş)',
              'PUSH AX   -> SP = 00FEH  [1111H]',
              'PUSH CX   -> SP = 00FCH  [2222H]  <-- en üstte!',
              'POP CX    -> SP = 00FEH  (CX = 2222H geri alındı)',
              'POP AX    -> SP = 0100H  (AX = 1111H geri alındı)',
            ],
            runnableCode: `mov ax, 1111h
mov cx, 2222h
push ax
push cx
mov ax, 9999h
mov cx, 0005h
pop cx
pop ax`,
          },
        ],
        beforeAfter: [
          { item: 'SP (1 PUSH sonrası)', before: '0100H', after: '00FEH', note: 'Stack aşağı doğru büyür (-2)' },
          { item: 'SP (1 POP sonrası)', before: '00FEH', after: '0100H', note: 'Geri yukarı çıkar (+2)' },
        ],
        examTrap: '8086 Stack\'e `PUSH AL` gibi **8-bit register atılamaz**! Yalnızca 16-bit (`AX`, `BX`, `CX`, `DX`, `SI`, `DI`) kullanılır.',
      },
      {
        heading: '2. PROC vs MACRO ve Standart Sözdizimi (Slide 9)',
        why: 'Tekrar eden kodları düzenli tutmak için iki yol vardır: **PROC** (C\'deki fonksiyon — tek kopya, `CALL/RET` ile zıplar) ve **MACRO** (kopyala-yapıştır şablonu — `CALL/RET` yok!). *(Not: Slayt 9–10 özet başlıklarında ters yazılmış `macro ad` / `proc ad` yerine standart MASM sözdizimi `ad proc` / `ad macro` kullanıyoruz; emülatörümüz ikisini de destekler.)*',
        syntax: {
          pattern: 'ad PROC ... RET ... ad ENDP     |     ad MACRO [p1]  [LOCAL lbl] ... ENDM',
          breakdown: [
            '**PROC:** `CALL ad` ile çağrılır, **Stack kullanır**, **`RET` şarttır**, bellekte **1 kopya** yer kaplar.',
            '**MACRO:** Sadece **`ad arg`** ile çağrılır (`CALL` yok), **Stack kullanmaz**, **`RET` yoktur**, her çağrıda kopyalanır.',
            '**`LOCAL` etiket:** Makro içinde etiket varsa ve 2+ kez çağrılacaksa ilk satıra `local etiket` şarttır (yoksa **Duplicate label** hatası!).',
          ],
        },
        slideExamples: [
          {
            title: 'Slide 10 Birebir: addition MACRO + displayResult PROC',
            lines: [
              'addition macro         -> num1 + num2 + 30h -> result (kopyalanır, RET yok)',
              'displayResult proc     -> msg (09h) + result (02h) + RET',
              'main içinde:  addition   /   call displayResult',
            ],
            runnableCode: `.model small
.stack 100h
.data
    num1 db 5
    num2 db 3
    result db ?
    result_msg db "Result: $"
.code
addition macro
    mov al, num1
    add al, num2
    add al, 30h
    mov result, al
endm

main proc
    mov ax, @data
    mov ds, ax

    addition
    call displayResult

    mov ah, 4ch
    int 21h
main endp

displayResult proc
    mov dx, offset result_msg
    mov ah, 09h
    int 21h

    mov dl, result
    mov ah, 02h
    int 21h
    ret
displayResult endp
end main`,
          },
        ],
        beforeAfter: [
          { item: 'Kod Boyutu', before: 'MACRO (her çağrıda kopya)', after: 'PROC (tek kopya)', note: 'Büyük işler PROC, küçük işler MACRO' },
          { item: 'Hız / Stack', before: 'PROC (CALL/RET + Stack)', after: 'MACRO (Stack yok, daha hızlı)', note: 'Pipelining\'i bozmaz' },
        ],
        examTrap: '**İki Klasik Tuzak:** (1) `PROC` sonunda `RET` unutmak. (2) 2 kez çağrılan `MACRO` içinde `LOCAL` yazmadan etiket kullanmak (**Duplicate label**)!',
      },
    ],
    examples: [
      {
        id: 'm9-ex1',
        title: 'PUSH / POP ve SP İzleme',
        description: 'Stack panelinde SP hareketini canlı gör.',
        focusPoint: 'AX=1111h ve CX=2222h değerleri korunur.',
        code: `mov ax, 1111h
mov cx, 2222h
push ax
push cx
mov ax, 9999h
pop cx
pop ax`,
      },
      {
        id: 'm9-ex2',
        title: 'LOCAL Etiketli Makro (2 Çağrı)',
        description: '`local skip` sayesinde iki çağrı çakışmaz.',
        focusPoint: 'r1 = 6, r2 = 9 olur.',
        code: `absReg macro r
    local skip
    cmp r, 0
    jns skip
    neg r
skip:
endm`,
        runWrapper: {
          prefix: '.model small\n.stack 100h\n.data\nr1 db ?\nr2 db ?\n.code',
          suffix: 'main proc\nmov ax, @data\nmov ds, ax\nmov al, -6\nabsReg al\nmov r1, al\nmov bl, -9\nabsReg bl\nmov r2, bl\nmov ah, 4ch\nint 21h\nmain endp\nend main',
        },
      },
    ],
    missions: [
      {
        id: 'm9-mis1',
        title: 'Sadece PROC Bloğu Yaz (printDigit)',
        difficulty: 'Kolay',
        usesBadge: 'İzole PROC',
        taskGoal: 'Sadece `printDigit` prosedürünü yaz (test programı onu `DL = 7` ile otomatik çağırır).',
        givenData: 'Girdi: `DL` içinde `0–9` arası rakam (`main` arka planda `DL=7` ile çağırıyor).',
        stepChecklist: [
          '`printDigit proc` ile başlat.',
          '`add dl, 30h`, `mov ah, 02h`, `int 21h` yaz.',
          'Mutlaka `ret` ve `printDigit endp` ekle.',
        ],
        expectedSummary: 'Ekran: `7`',
        starterCode: `; Sadece printDigit proc ... printDigit endp yaz\n`,
        hints: [
          '`printDigit proc`',
          '`add dl, 30h` / `mov ah, 02h` / `int 21h` / `ret`',
          '`printDigit endp`',
        ],
        solutionCode: `printDigit proc\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    ret\nprintDigit endp`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.code\nmain proc\nmov dl, 7\ncall printDigit\nmov ah, 4ch\nint 21h\nmain endp',
            suffix: 'end main',
          },
          expectedOutput: '7',
          requireProcs: ['printDigit'],
        },
      },
      {
        id: 'm9-mis2',
        title: 'Sadece MACRO Bloğu Yaz (LOCAL Etiketli)',
        difficulty: 'Orta',
        usesBadge: 'İzole MACRO + LOCAL',
        taskGoal: 'Negatif register değerini `0` yapan `clampZero` makrosunu `LOCAL` etiket kullanarak yaz.',
        givenData: 'Test programı makroyu 2 kez çağırır: `AL = -4` (`r1`), `BL = 7` (`r2`).',
        stepChecklist: [
          '`clampZero macro r` ile başlat ve ilk satıra `local ok` yaz.',
          '`cmp r, 0`, `jns ok`, `mov r, 0`, `ok:` yaz.',
          '`endm` ile kapat (`ret` YAZMA!).',
        ],
        expectedSummary: 'RAM: `r1 = 0`, `r2 = 7`',
        starterCode: `; Sadece clampZero macro r ... endm yaz\n`,
        hints: [
          'İlk satıra `local ok` koy.',
          '`cmp r, 0` / `jns ok` / `mov r, 0` / `ok:`.',
          'Son satır: `endm`.',
        ],
        solutionCode: `clampZero macro r\n    local ok\n    cmp r, 0\n    jns ok\n    mov r, 0\nok:\nendm`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.data\nr1 db ?\nr2 db ?\n.code',
            suffix: 'main proc\nmov ax, @data\nmov ds, ax\nmov al, -4\nclampZero al\nmov r1, al\nmov bl, 7\nclampZero bl\nmov r2, bl\nmov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          expectedMemory: [
            { symbol: 'r1', expected: [0] },
            { symbol: 'r2', expected: [7] },
          ],
          requireParamMacros: ['clampZero'],
        },
      },
      {
        id: 'm9-mis3',
        title: 'Slide 10 Birleşik: addition MACRO + displayResult PROC',
        difficulty: 'Orta',
        usesBadge: 'Slide 10 · MACRO + PROC',
        taskGoal: 'Toplama işlemini `addition` makrosuyla, yazdırmayı `displayResult` prosedürüyle yaparak `Result: 8` yazdır.',
        givenData: '`num1 db 5`, `num2 db 3`, `result db ?`, `result_msg db "Result: $"`',
        stepChecklist: [
          '`addition` makrosunu yaz (`num1 + num2 + 30h -> result`).',
          '`displayResult` prosedürünü yaz (`09h` + `02h` + `ret`).',
          '`main` içinde `addition` ve `call displayResult` çağır.',
        ],
        expectedSummary: 'Ekran: `Result: 8`',
        starterCode: `.model small\n.stack 100h\n.data\n    num1 db 5\n    num2 db 3\n    result db ?\n    result_msg db "Result: $"\n.code\n; addition macro\n\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; addition ve call displayResult\n\n    mov ah, 4ch\n    int 21h\nmain endp\n\n; displayResult proc\n\nend main`,
        hints: [
          '`addition macro` -> `mov al, num1`, `add al, num2`, `add al, 30h`, `mov result, al`, `endm`.',
          '`displayResult proc` -> `mov dx, offset result_msg`, `mov ah, 09h`, `int 21h`, `mov dl, result`, `mov ah, 02h`, `int 21h`, `ret`, `displayResult endp`.',
          '`main` içinde `addition` ve `call displayResult`.',
        ],
        solutionCode: `.model small\n.stack 100h\n.data\n    num1 db 5\n    num2 db 3\n    result db ?\n    result_msg db "Result: $"\n.code\naddition macro\n    mov al, num1\n    add al, num2\n    add al, 30h\n    mov result, al\nendm\n\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    addition\n    call displayResult\n\n    mov ah, 4ch\n    int 21h\nmain endp\n\ndisplayResult proc\n    mov dx, offset result_msg\n    mov ah, 09h\n    int 21h\n\n    mov dl, result\n    mov ah, 02h\n    int 21h\n    ret\ndisplayResult endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: 'Result: 8',
          requireMacros: ['addition'],
          requireProcs: ['displayResult'],
        },
      },
    ],
  },
];
