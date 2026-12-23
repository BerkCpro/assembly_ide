import type { CurriculumModule } from './types';

export const MODULES_4_TO_6: CurriculumModule[] = [
  // =========================================================================
  // MODÜL 4 — [SLAYT 2–3] DİREKTİFLER II: VERİ TANIMLAMA VE BELLEK DİREKTİFLERİ
  // =========================================================================
  {
    id: 'mod-4',
    number: 4,
    tag: 'SLAYT 2–3',
    title: 'Direktifler II: Veri Tanımlama ve Bellek Direktifleri',
    subtitle: 'DB, DW, DD/DQ/DT, ?, EQU, DUP, ORG, ALIGN/EVEN, Byte/Word PTR, OFFSET vs LEA, Near/Far, .model',
    estimatedMinutes: 35,
    sections: [
      {
        heading: '1. Veri Tanımlama: DB, DW, DD, DQ, DT ve ?',
        why: 'C\'deki `char`, `short`, `int`, `long` gibi RAM\'de ne kadar yer ayrılacağını assembler\'a bu direktiflerle söyleriz. `?` işareti ise "yer ayır ama ilk değeri önemli değil (0)" demektir.',
        syntax: {
          pattern: 'isim  DB|DW|DD|DQ|DT  değer_1, değer_2, ...  (boş için: ?)',
          breakdown: [
            '`DB` (Define Byte): **1 byte** (8-bit). Örn: `A DB 54H`.',
            '`DW` (Define Word): **2 byte** (16-bit, Little-Endian). Örn: `B DW 3550H`.',
            '`DD` (4B / 32-bit), `DQ` (8B / 64-bit), `DT` (10B / 80-bit).',
            '`?`: Başlangıç değeri atanmamış boş hücre ayırır (`SUM DB ?`).',
          ],
        },
        slideExamples: [
          {
            title: 'Bellek Kutusu Şeması: A DB 54H ve B DW 3550H',
            lines: [
              'A DB 54H     ->  [0000H]: 54H          (1 hücre)',
              'B DW 3550H   ->  [0001H]: 50H          (alt byte)',
              '                 [0002H]: 35H          (üst byte — Little-Endian!)',
              'C DD 12345678H -> [0003H..0006H]: 78H, 56H, 34H, 12H',
            ],
            runnableCode: `A DB 54H
B DW 3550H
C DD 12345678H`,
          },
        ],
        beforeAfter: [
          { item: 'A DB 54H', before: '0 byte', after: '1 byte (54H)', note: 'RAM\'de 1 kutu' },
          { item: 'B DW 3550H', before: '0 byte', after: '2 byte (50H, 35H)', note: 'Little-Endian sırayla 2 kutu' },
          { item: 'SUM DB ?', before: '0 byte', after: '1 byte (00H)', note: 'Sonradan yazmak için ayrıldı' },
        ],
        examTrap: 'Word (`DW`) tanımlanan değişkeni 8-bit `AL` ile okumak veya byte (`DB`) değişkeni `AX` ile okumak **boyut uyuşmazlığı** hatası verir!',
      },
      {
        heading: '2. Sabit ve Tekrarlı Dizi: EQU ve DUP',
        why: 'Sayısal sabitleri tekrar tekrar yazmamak için `EQU` (C\'deki `#define` gibi, RAM\'de yer kaplamaz!), aynı değerle 100 kutu açmak için `DUP` kullanılır.',
        syntax: {
          pattern: 'SABIT EQU değer   |   dizi DB adet DUP(değer)',
          breakdown: [
            '`C EQU 10H` — Derleyici kodda `C` gördüğü her yere `10H` yazar; **RAM\'de byte harcamaz**.',
            '`ARR DB 05H DUP(0)` — 5 adet sıfırlanmış byte ayırır (`[0, 0, 0, 0, 0]`).',
            '`CUBE DW 4 DUP(?)` — 4 adet boş word (toplam `4 × 2 = 8 byte`) ayırır.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt Örnekleri: EQU ve DUP',
            lines: [
              'C EQU 10H          -> RAM\'de 0 byte! Sadece sembolik sabit.',
              'ARR DB 5 DUP(0)    -> [00, 00, 00, 00, 00]  (5 byte)',
              'CUBE DW 4 DUP(?)   -> [0000, 0000, 0000, 0000] (8 byte)',
            ],
            runnableCode: `LIMIT EQU 10H
ARR DB 5 DUP(0)
CUBE DW 4 DUP(?)`,
          },
        ],
        beforeAfter: [
          { item: 'LIMIT EQU 10H', before: 'Bellek ayırmaz', after: 'Kod içinde 10H olur', note: 'Değişken değil, sabittir' },
          { item: 'CUBE DW 4 DUP(?)', before: '0 byte', after: '8 byte', note: '4 eleman × 2 byte (word)' },
        ],
        examTrap: '`EQU` ile tanımlanan sabit bir değişken değildir; `MOV LIMIT, AL` gibi bir satır geçersizdir ve `LIMIT` RAM panelinde görünmez.',
      },
      {
        heading: '3. Konumlandırma, Hizalama ve PTR: ORG, ALIGN/EVEN, OFFSET vs LEA',
        why: 'Verinin belirli bir adresten başlamasını istersek `ORG`, çift adrese hizalanmasını istersek `EVEN`/`ALIGN`, boyutunu açıkça belirtmek istersek `BYTE PTR`/`WORD PTR` kullanırız.',
        syntax: {
          pattern: 'ORG 1000H  |  EVEN  |  ALIGN 2  |  BYTE PTR [BX]  |  MOV BX, OFFSET A  |  LEA BX, A',
          breakdown: [
            '`ORG 1000H` — Assembler\'ın konum sayacını `1000H` adresine taşır.',
            '`EVEN` / `ALIGN 2` — Bir sonraki veriyi çift adrese (word erişiminde hızlı olsun diye) hizalar.',
            '`BYTE PTR` / `WORD PTR` — Adresin gösterdiği yerde 1 byte mı 2 byte mı işlem yapılacağını netleştirir (`INC BYTE PTR [SI]`, `MUL WORD PTR [BX]`).',
            '**`OFFSET` vs `LEA`:** İkisi de değişkenin **içeriğini değil, adresini (offset)** alır (`MOV BX, OFFSET A` = `LEA BX, A`). `OFFSET` derleme anında çalışır; `LEA` karmaşık `[BX+SI]` adreslerini çalışma anında hesaplayabilir.',
          ],
        },
        slideExamples: [
          {
            title: 'İçerik mi, Adres mi? (MOV vs OFFSET vs LEA)',
            lines: [
              'A DB 54H   (@ offset 0002H)',
              'MOV AL, A          -> AL = 54H    (A\'nın İÇERİĞİ)',
              'MOV BX, OFFSET A   -> BX = 0002H  (A\'nın ADRESİ)',
              'LEA BX, A          -> BX = 0002H  (A\'nın ADRESİ)',
            ],
            runnableCode: `A DB 54H
MOV AL, A
MOV BX, OFFSET A
LEA CX, A`,
          },
        ],
        beforeAfter: [
          { item: 'MOV AL, A', before: 'A=54H @ 0000H', after: 'AL = 54H', note: 'Değerin kendisi okunur' },
          { item: 'MOV BX, OFFSET A', before: 'A=54H @ 0000H', after: 'BX = 0000H', note: 'Başlangıç adresi alınır' },
        ],
        examTrap: '`MOV DX, msg` yanlışken `MOV DX, OFFSET msg` doğrudur! Adres isterken `OFFSET` veya `LEA` unutulursa derleyici boyut uyuşmazlığı verir.',
      },
      {
        heading: '4. Near/Far ve Bellek Modelleri (.MODEL Small / Medium / Large)',
        why: 'Slide 3\'teki `.MODEL` kısayolu, uzun `SEGMENT/ENDS` satırları yerine tek satırda bellek planını belirler. (Slide 2\'deki `PROC/ENDP` ve `MACRO/ENDM` direktiflerini **Modül 9**\'da tam olarak işleyeceğiz.)',
        syntax: {
          pattern: '.MODEL small | medium | compact | large | huge',
          breakdown: [
            '`.MODEL small` — Kod 1 segment (≤64KB) + Veri 1 segment (≤64KB). **Dersimizin standardı.**',
            '`.MODEL medium` — Kod birden fazla segment, Veri 1 segment.',
            '`.MODEL compact` — Kod 1 segment, Veri birden fazla segment.',
            '`.MODEL large` — Hem Kod hem Veri birden fazla segment.',
            '`NEAR` — Aynı segment içi atlama/çağrı (sadece `IP` değişir). `FAR` — Farklı segmentler arası (`CS:IP` değişir).',
          ],
        },
        slideExamples: [
          {
            title: 'Near vs Far Özeti',
            lines: [
              'NEAR  -> Aynı CS segmentinde (16-bit IP değişir)',
              'FAR   -> Farklı CS segmentine (32-bit CS:IP değişir)',
              '.model small -> Tek Code + Tek Data segmenti (en yaygın!)',
            ],
          },
        ],
        beforeAfter: [
          { item: '.model small', before: 'Uzun STSEG/DTSEG/CDSEG', after: '.stack 100h / .data / .code', note: 'Kısa ve sınav dostu şablon' },
        ],
        examTrap: 'Sınavda aksi söylenmedikçe `.model small` kullanılır (`medium` = çok kod / tek veri; `large` = çok kod / çok veri).',
      },
    ],
    examples: [
      {
        id: 'm4-ex1',
        title: 'DB / DW / DD / DQ / DT Boyutları',
        description: 'Kod olmadan sadece veri tanımlama satırları.',
        focusPoint: 'Bellek panelinde `B` (`3550H`) kutusunun Little-Endian bytes sırasını incele.',
        code: `A DB 54H
B DW 3550H
C DD 12345678H
D DQ 10
E DT 20`,
      },
      {
        id: 'm4-ex2',
        title: 'EQU ve DUP Örneği',
        description: '5 sıfırlı byte dizisi ve 4 boş word dizisi.',
        focusPoint: '`LIMIT` sabit olduğu için RAM listesinde görünmez.',
        code: `LIMIT EQU 10H
ARR DB 5 DUP(0)
CUBE DW 4 DUP(?)`,
      },
      {
        id: 'm4-ex3',
        title: 'OFFSET vs LEA',
        description: 'Değişkenin içeriği (`AL`) ile adresi (`BX`, `CX`) farkı.',
        focusPoint: 'AL = 54H (84), BX ve CX ise 0000H (adres).',
        code: `A DB 54H
MOV AL, A
MOV BX, OFFSET A
LEA CX, A`,
      },
    ],
    missions: [
      {
        id: 'm4-mis1',
        title: 'Sadece DB, DW ve ? Tanımları',
        difficulty: 'Kolay',
        usesBadge: 'DB / DW / ?',
        taskGoal: 'Kod yazmadan SADECE veri satırlarıyla 3 değişken tanımla (`.code` veya `int 21h` YOK!).',
        givenData: 'İstenen değişkenler: `A` (byte, `54H`), `B` (word, `3550H`), `SUM` (boş byte `?`).',
        stepChecklist: [
          '`A DB 54H` tanımla.',
          '`B DW 3550H` tanımla.',
          '`SUM DB ?` tanımla.',
        ],
        expectedSummary: 'RAM: `A=84`, `B=13648 (3550H)`, `SUM=0`',
        starterCode: `; Sadece DB, DW ve ? veri satirlarini yaz\n`,
        hints: [
          '`A DB 54H` yaz.',
          '`B DW 3550H` yaz.',
          '`SUM DB ?` yaz.',
        ],
        solutionCode: `A DB 54H\nB DW 3550H\nSUM DB ?`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['DB', 'DW'],
          requireSymbols: [
            { name: 'A', elementSize: 1 },
            { name: 'B', elementSize: 2 },
            { name: 'SUM', elementSize: 1 },
          ],
          expectedMemory: [
            { symbol: 'A', expected: [0x54] },
            { symbol: 'B', expected: [0x3550] },
          ],
        },
      },
      {
        id: 'm4-mis2',
        title: 'EQU Sabiti + DUP Dizisi',
        difficulty: 'Kolay',
        usesBadge: 'EQU + DUP',
        taskGoal: 'Bir `EQU` sabiti ve `DUP` kullanan 5 elemanlı byte dizisi + 4 elemanlı word dizisi tanımla.',
        givenData: 'Sabit: `BOYUT EQU 5`, diziler: `SIFIRLAR` (5 adet `0`), `KUPLER` (4 adet `?`, word).',
        stepChecklist: [
          '`BOYUT EQU 5` sabitini yaz.',
          '`SIFIRLAR DB 5 DUP(0)` (veya `BOYUT DUP(0)`) yaz.',
          '`KUPLER DW 4 DUP(?)` yaz.',
        ],
        expectedSummary: 'RAM: `SIFIRLAR` (5×0), `KUPLER` (4×0, word)',
        starterCode: `; EQU ve DUP satirlarini yaz\n`,
        hints: [
          '`BOYUT EQU 5`',
          '`SIFIRLAR DB BOYUT DUP(0)`',
          '`KUPLER DW 4 DUP(?)`',
        ],
        solutionCode: `BOYUT EQU 5\nSIFIRLAR DB BOYUT DUP(0)\nKUPLER DW 4 DUP(?)`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['EQU', 'DUP', 'DB', 'DW'],
          requireSymbols: [
            { name: 'SIFIRLAR', elementSize: 1, minCount: 5 },
            { name: 'KUPLER', elementSize: 2, minCount: 4 },
          ],
        },
      },
      {
        id: 'm4-mis3',
        title: 'ORG, EVEN ve OFFSET/LEA Kullanımı',
        difficulty: 'Orta',
        usesBadge: 'ORG + OFFSET/LEA',
        taskGoal: 'Veri konumlama (`ORG 10H`, `EVEN`) ile bir byte değişken tanımlayıp adresini `BX`\'e `OFFSET`, `CX`\'e `LEA` ile al.',
        givenData: 'Değişken: `VAL DB 9` (`ORG 10H` ve `EVEN` sonrasında).',
        stepChecklist: [
          '`ORG 10H` ve `EVEN` satırlarını yaz.',
          '`VAL DB 9` tanımla.',
          '`MOV BX, OFFSET VAL` ve `LEA CX, VAL` yaz.',
        ],
        expectedSummary: '`BX` ve `CX` aynı adresi gösterir (`OFFSET` ve `LEA` birlikte)',
        starterCode: `; ORG, EVEN, VAL DB 9 ve OFFSET/LEA satirlarini yaz\n`,
        hints: [
          '`ORG 10H` ardından `EVEN` ve `VAL DB 9`.',
          '`MOV BX, OFFSET VAL`',
          '`LEA CX, VAL`',
        ],
        solutionCode: `ORG 10H\nEVEN\nVAL DB 9\nMOV BX, OFFSET VAL\nLEA CX, VAL`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['ORG', 'EVEN', 'OFFSET'],
          requireInstructions: ['LEA'],
          expectedRegisters: [
            { reg: 'BX', expected: 0 },
            { reg: 'CX', expected: 0 },
          ],
        },
      },
      {
        id: 'm4-mis4',
        title: 'BYTE PTR vs WORD PTR Boyut Belirtme',
        difficulty: 'Orta',
        usesBadge: 'PTR',
        taskGoal: 'Sabit sayı yazarken `BYTE PTR` ve `WORD PTR` kullanarak adresin boyutunu açıkça belirt.',
        givenData: 'Hazır: `B1 DB 0` ve `W1 DW 0` (arka plan sarmalayıcısında tanımlı).',
        stepChecklist: [
          '`BX` içine `OFFSET B1` koy, `MOV BYTE PTR [BX], 7` yaz.',
          '`DX` içine `OFFSET W1` koy, `MOV WORD PTR [DX]` yerine `BX` kullan: `MOV BX, OFFSET W1` ve `MOV WORD PTR [BX], 300`.',
        ],
        expectedSummary: 'RAM: `B1 = 7`, `W1 = 300`',
        starterCode: `; BX ve BYTE PTR / WORD PTR kullanarak B1=7, W1=300 yap\n`,
        hints: [
          '`mov bx, offset B1` ve `mov byte ptr [bx], 7`.',
          '`mov bx, offset W1` ve `mov word ptr [bx], 300`.',
          '8086 bellek adreslemesinde `DX` değil `BX`/`SI`/`DI` kullanılır!',
        ],
        solutionCode: `mov bx, offset B1\nmov byte ptr [bx], 7\nmov bx, offset W1\nmov word ptr [bx], 300`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.data\nB1 db 0\nW1 dw 0\n.code\nmain proc\nmov ax, @data\nmov ds, ax',
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          requireDirectives: ['PTR'],
          expectedMemory: [
            { symbol: 'B1', expected: [7] },
            { symbol: 'W1', expected: [300] },
          ],
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 5 — [KÖPRÜ] DURUM BAYRAKLARINA (FLAGS) İLK GİRİŞ
  // =========================================================================
  {
    id: 'mod-5',
    number: 5,
    tag: 'KÖPRÜ',
    title: 'Durum Bayraklarına (Flags) İlk Giriş',
    subtitle: 'CF, ZF, SF, OF ve PF — aritmetik ve karşılaştırmadan önce bit düzeyinde bayrak mantığı',
    estimatedMinutes: 20,
    sections: [
      {
        heading: '1. Beş Temel Durum Bayrağı: CF, ZF, SF, OF, PF',
        why: 'İşlemci bir toplama veya çıkarma yaptığında, sonucun **sıfır mı, negatif mi, taştı mı** olduğunu hatırlamak için tek bitlik (`0`/`1`) küçük lambalar yakar. Bunlara **Flags (Bayraklar)** denir. Bir sonraki modüldeki `ADC`, `SBB`, `INC/DEC` ve `CMP` komutları tamamen bu bayraklar üzerine kuruludur.',
        syntax: {
          pattern: 'CF (Carry)  |  ZF (Zero)  |  SF (Sign)  |  OF (Overflow)  |  PF (Parity)',
          breakdown: [
            '`CF` (**Carry**): İşaretsiz taşma/elde (255 + 1) veya borç (3 − 7) varsa `1`.',
            '`ZF` (**Zero**): Sonuç tam olarak `0` olduysa `1`.',
            '`SF` (**Sign**): Sonucun en sol biti (MSB) `1` ise (negatif görünüyorsa) `1`.',
            '`OF` (**Overflow**): İşaretli taşma olduysa `1` (iki pozitif toplayıp negatif bulmak: `+127 + 1 = -128`).',
            '`PF` (**Parity**): Alt 8-bitteki `1` bitlerinin sayısı **çiftse** `1` (`00H` -> sıfır tane 1 = çift -> `PF=1`).',
          ],
        },
        slideExamples: [
          {
            title: '3 Klasik Bit Örneği (CF, ZF, SF, OF, PF)',
            lines: [
              '1) 255 + 1  =  FFH + 01H = (1)00H  ->  CF=1, ZF=1, SF=0, OF=0, PF=1',
              '2) 127 + 1  =  7FH + 01H =  80H    ->  CF=0, ZF=0, SF=1, OF=1  (-128!)',
              '3)   3 - 7  =  borç var  =  FCH    ->  CF=1, ZF=0, SF=1, OF=0  (-4)',
            ],
            note: 'Aşağıdaki "Editörde Dene" ile her satırı Adım Adım çalıştırıp bayrak rozetlerinin nasıl yandığını canlı gör!',
            runnableCode: `mov al, 255
add al, 1
mov bl, 127
add bl, 1
mov cl, 3
sub cl, 7`,
          },
        ],
        beforeAfter: [
          { item: 'ADD AL, 1 (AL=255)', before: 'AL=FFH, CF=0, ZF=0', after: 'AL=00H, CF=1, ZF=1, PF=1', note: 'Unsigned taşma + sonuç 0' },
          { item: 'ADD BL, 1 (BL=127)', before: 'BL=7FH, OF=0, SF=0', after: 'BL=80H, OF=1, SF=1', note: 'Signed taşma (+127+1 = -128)' },
          { item: 'SUB CL, 7 (CL=3)', before: 'CL=03H, CF=0', after: 'CL=FCH, CF=1, SF=1', note: 'Borç oluştu -> CF=1' },
        ],
        examTrap: '`CF` **işaretsiz (unsigned)** taşma/borcu, `OF` ise **işaretli (signed)** taşmayı gösterir! Örneğin `127 + 1` işleminde `CF=0` ama `OF=1` olur.',
      },
    ],
    examples: [
      {
        id: 'm5-ex1',
        title: 'CF=1 ve ZF=1 (255 + 1)',
        description: '8-bit unsigned taşma ve sıfır bayrağı.',
        focusPoint: 'CF=1, ZF=1, PF=1 aynı anda yanar.',
        code: `mov al, 255
add al, 1`,
      },
      {
        id: 'm5-ex2',
        title: 'OF=1 ve SF=1 (127 + 1)',
        description: '8-bit signed taşma (pozitif + pozitif = negatif).',
        focusPoint: 'CF=0 kalır ama OF=1 ve SF=1 yanar.',
        code: `mov al, 127
add al, 1`,
      },
      {
        id: 'm5-ex3',
        title: 'Borç Oluşumu (3 - 7)',
        description: 'Küçük sayıdan büyük sayı çıkarınca CF=1 ve SF=1 olur.',
        focusPoint: 'İlerideki CMP komutunun temeli budur!',
        code: `mov al, 3
sub al, 7`,
      },
    ],
    missions: [
      {
        id: 'm5-mis1',
        title: 'CF=1 ve ZF=1 Bayraklarını Yak',
        difficulty: 'Kolay',
        usesBadge: 'Flags (CF + ZF)',
        taskGoal: 'Şablonsuz 2 satırlık bir `ADD` işlemiyle aynı anda hem `CF=1` hem `ZF=1` bayrağını yak.',
        givenData: 'Başlangıç: boş (şablonsuz 8-bit `AL` kullan).',
        stepChecklist: [
          '`AL` içine en büyük 8-bit işaretsiz sayıyı (`255` veya `0FFH`) yükle.',
          '`ADD AL, 1` yaparak 8-bit taşma ve sıfır sonucu üret.',
        ],
        expectedSummary: '`AL = 0`, `CF = 1`, `ZF = 1`',
        starterCode: `; 2 satirla CF=1 ve ZF=1 yak\n`,
        hints: [
          '`mov al, 255` yaz.',
          '`add al, 1` yaz.',
          'Adım adım çalıştırıp bayrak barını izle.',
        ],
        solutionCode: `mov al, 255\nadd al, 1`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'AL', expected: 0 }],
          expectedFlags: { CF: 1, ZF: 1 },
        },
      },
      {
        id: 'm5-mis2',
        title: 'İşaretli Taşma (OF=1, SF=1)',
        difficulty: 'Kolay',
        usesBadge: 'Flags (OF + SF)',
        taskGoal: '8-bit işaretli toplama taşması üreterek `OF=1`, `SF=1` ve `CF=0` sonucunu elde et.',
        givenData: '8-bit en büyük pozitif signed sayı: `+127` (`7FH`).',
        stepChecklist: [
          '`AL` içine `127` yükle.',
          '`ADD AL, 1` çalıştır.',
        ],
        expectedSummary: '`OF = 1`, `SF = 1`, `CF = 0`',
        starterCode: `; 8-bit signed tasma (OF=1, SF=1) uret\n`,
        hints: [
          '`mov al, 127`',
          '`add al, 1`',
          'Signed değer `-128` (`80H`) olur.',
        ],
        solutionCode: `mov al, 127\nadd al, 1`,
        validation: {
          forbidTemplate: true,
          expectedFlags: { OF: 1, SF: 1, CF: 0 },
        },
      },
      {
        id: 'm5-mis3',
        title: 'Çıkarmada Borç (CF=1, SF=1)',
        difficulty: 'Kolay',
        usesBadge: 'SUB + CF',
        taskGoal: 'Küçük sayıdan büyük sayı çıkararak `CF=1` ve `SF=1` bayraklarını yak.',
        givenData: 'Şablonsuz: `AL = 4`, çıkarılacak değer: `9`.',
        stepChecklist: [
          '`mov al, 4` yaz.',
          '`sub al, 9` yaz.',
        ],
        expectedSummary: '`CF = 1`, `SF = 1`, `ZF = 0`',
        starterCode: `mov al, 4\n`,
        hints: [
          '`sub al, 9` satırını ekle.',
          '4 − 9 = −5 (`0FBH`), borç var -> `CF=1`.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `mov al, 4\nsub al, 9`,
        validation: {
          forbidTemplate: true,
          expectedFlags: { CF: 1, SF: 1, ZF: 0 },
        },
      },
    ],
  },

  // =========================================================================
  // MODÜL 6 — [SLAYT 4–5] ARİTMETİK KOMUTLAR VE CMP
  // =========================================================================
  {
    id: 'mod-6',
    number: 6,
    tag: 'SLAYT 4–5',
    title: 'Aritmetik Komutlar ve CMP',
    subtitle: 'ADD/ADC, SUB/SBB, INC/DEC (CF korunur!), MUL/IMUL, DIV/IDIV, NEG, CBW ve CMP',
    estimatedMinutes: 35,
    sections: [
      {
        heading: '1. ADD / ADC, SUB / SBB ve INC / DEC',
        why: 'Temel toplama/çıkarma komutlarıdır. `ADC` ve `SBB` önceki işlemden gelen elde/borç (`CF`) bitini de hesaba katar; `INC`/`DEC` ise `+1`/`−1` için hızlı komuttur.',
        syntax: {
          pattern: 'ADD/ADC dst, src  |  SUB/SBB dst, src  |  INC/DEC dst',
          breakdown: [
            '`ADD AL, 20H` -> `AL <- AL + 20H`. `ADC AX, BX` -> `AX <- AX + BX + CF`.',
            '`SUB AL, 05H` -> `AL <- AL - 05H`. `SBB AX, BX` -> `AX <- AX - BX - CF`.',
            '`INC dst` -> `dst <- dst + 1`. `DEC dst` -> `dst <- dst - 1`.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt 4 Stili: İşlem Akışı ve INC\'in CF Koruması',
            lines: [
              'ADD AL, 20H    ; AL <- AL + 20H',
              'ADC BL, 02H    ; BL <- BL + 02H + CF  (önceki eldeyi ekler!)',
              'INC CX         ; CX <- CX + 1         (CF DEĞİŞMEZ!)',
              'DEC CX         ; CX <- CX - 1         (CF DEĞİŞMEZ!)',
            ],
            runnableCode: `mov al, 255
add al, 1
mov bl, 0
adc bl, 2
inc cl
dec cl`,
          },
        ],
        beforeAfter: [
          { item: 'BL (ADC BL, 2; CF=1)', before: 'BL=0, CF=1', after: 'BL=3, CF=0', note: '0 + 2 + CF(1) = 3' },
          { item: 'CF (INC/DEC sonrası)', before: 'CF=1', after: 'CF=1 (AYNI)', note: 'INC/DEC asla CF\'yi bozmaz!' },
        ],
        examTrap: 'Klasik teori sorusu: **`INC` ve `DEC` komutları `CF` bayrağını ETKİLEMEZ**, diğer bayrakları (`ZF`, `SF`, `OF`, `PF`) günceller!',
      },
      {
        heading: '2. MUL / IMUL ve DIV / IDIV',
        why: 'İşaretsiz sayılar için `MUL`/`DIV`, işaretli (negatif olabilen) sayılar için `IMUL`/`IDIV` kullanılır. Sabit sayı (`MUL 5`) asla doğrudan verilemez!',
        syntax: {
          pattern: 'MUL/IMUL op  |  DIV/IDIV op   (op = register veya değişken, sabit YOK)',
          breakdown: [
            '**8-bit `MUL op8`:** `AX <- AL × op8` (sonuç 16-bit `AX` içinde).',
            '**16-bit `MUL op16`:** `DX:AX <- AX × op16` (`7×7×7 = 343` için 2. çarpma `BX` ile yapılır!).',
            '**8-bit `DIV op8`:** `AX / op8` -> **Bölüm = `AL`**, **Kalan = `AH`** (önce `MOV AH, 0` şart!).',
            '**16-bit `DIV op16`:** `DX:AX / op16` -> **Bölüm = `AX`**, **Kalan = `DX`** (önce `MOV DX, 0` şart!).',
          ],
        },
        slideExamples: [
          {
            title: '7³ = 343 (8-bit + 16-bit MUL) ve 30 / 10 (DIV)',
            lines: [
              '7 × 7   -> AL=7, BL=7 -> MUL BL  -> AX = 49 (0031H)',
              '49 × 7  -> BH=0 (BX=7)-> MUL BX  -> AX = 343 (0157H), DX = 0',
              '30 / 10 -> AX=001EH, BL=10 -> DIV BL -> AL = 3 (bölüm), AH = 0 (kalan)',
            ],
            runnableCode: `mov al, 7
mov bl, al
mul bl
mov bh, 0
mul bx`,
          },
        ],
        beforeAfter: [
          { item: 'MUL BX (AX=49, BX=7)', before: 'AX=49, DX=?', after: 'AX=343, DX=0', note: '255 üstü için 16-bit MUL' },
          { item: 'DIV BL (AX=37, BL=10)', before: 'AH=0, AL=37', after: 'AL=3 (bölüm), AH=7 (kalan)', note: 'Her zaman AH=0 ile başla' },
        ],
        examTrap: '`DIV BL` öncesinde `AH` temizlenmezse (`MOV AH, 0`), eski çöp bitler yüzünden yanlış sonuç veya **DIV overflow** hatası alırsın! Ayrıca `MUL 10` derleme hatasıdır.',
      },
      {
        heading: '3. NEG ve CBW (Slayt Bit Açılımları)',
        why: '`NEG` bir sayının işaretini tersler (ikiye tümleyen). `CBW` ise işaretli 8-bit `AL` sayısını işaretli 16-bit `AX`\'e genişletir (ör. `IDIV` öncesi şarttır!).',
        syntax: {
          pattern: 'NEG op   |   CBW   (AL işaret bitini AH\'ye kopyalar)',
          breakdown: [
            '`NEG op`: `op <- 0 - op` (tüm bitleri tersle + 1 ekle).',
            '`CBW`: `AL` pozitifse (`bit 7 = 0`) `AH <- 00H`; negatifse (`bit 7 = 1`) `AH <- FFH`.',
          ],
        },
        slideExamples: [
          {
            title: 'Slayt Birebir Açılımı: NEG 46H -> BAH',
            lines: [
              'AL = 46H  =  0100 0110 b',
              '1\'e tümle -> 1011 1001 b',
              '+1 ekle   -> 1011 1010 b  =  0BAH',
            ],
            note: 'NEG sonrası orijinal değer sıfırdan farklıysa `CF=1` olur.',
            runnableCode: `mov al, 46h
neg al`,
          },
          {
            title: 'Slayt Birebir Açılımı: CBW (46H ve 96H)',
            lines: [
              'AL = 46H (0100 0110 b, bit 7 = 0)  --CBW-->  AX = 0046H',
              'AL = 96H (1001 0110 b, bit 7 = 1)  --CBW-->  AX = FF96H',
            ],
            runnableCode: `mov al, 46h
cbw
mov bx, ax
mov al, 96h
cbw`,
          },
        ],
        beforeAfter: [
          { item: 'AL (NEG 46H)', before: '46H', after: 'BAH (CF=1, SF=1)', note: 'İkiye tümleyen alındı' },
          { item: 'AX (CBW, AL=96H)', before: '0096H', after: 'FF96H', note: 'Negatif işaret AH\'ye yayıldı' },
        ],
        examTrap: '`NEG` bir 8086 komut adıdır! `.data` içinde `neg db 0` yazmak derleme hatasıdır (`negCount` veya `negCnt` kullan).',
      },
      {
        heading: '4. CMP (Compare — Karşılaştırma)',
        why: 'C/Python\'daki `if (a < b)` kontrolünün ilk adımıdır. `CMP dest, source` arka planda `dest - source` çıkarır ama **`dest` değerini DEĞİŞTİRMEZ**; yalnızca bayrakları (`CF`, `ZF`, `SF`) günceller.',
        syntax: {
          pattern: 'CMP dest, source   (dest değerini bozmadan flagleri günceller)',
          breakdown: [
            '`dest > source` (unsigned): `CF = 0`, `ZF = 0`.',
            '`dest = source`: `CF = 0`, `ZF = 1`.',
            '`dest < source` (unsigned): `CF = 1`, `ZF = 0`.',
            'İşaretli `CMP AL, 0`: `SF = 1` negatif, `SF = 0` sıfır veya pozitif.',
          ],
        },
        slideExamples: [
          {
            title: 'CMP dest, source Bayrak Tablosu',
            lines: [
              'AL = 3,  CMP AL, 7  ->  3 - 7 (borç!)   ->  CF=1, ZF=0  (AL hala 3!)',
              'AL = 3,  CMP AL, 3  ->  3 - 3 = 0       ->  CF=0, ZF=1  (AL hala 3!)',
              'AL = 3,  CMP AL, 1  ->  3 - 1 (borç yok)->  CF=0, ZF=0  (AL hala 3!)',
            ],
            runnableCode: `mov al, 3
cmp al, 7
cmp al, 3
cmp al, 1`,
          },
        ],
        beforeAfter: [
          { item: 'AL (CMP AL, 7 sonrası)', before: '3', after: '3 (DEĞİŞMEDİ!)', note: 'Sadece CF=1, ZF=0, SF=1 güncellendi' },
        ],
        examTrap: '`SUB` ile `CMP` farkı: İkisi de aynı bayrakları üretir ama `SUB` sonucu `dest` üzerine yazar, `CMP` ise `dest` değerini **korur**!',
      },
    ],
    examples: [
      {
        id: 'm6-ex1',
        title: 'NEG 46H -> BAH',
        description: 'Slayttaki bit açılımını canlı doğrula.',
        focusPoint: 'Hex görünümünde AL = BAH olur.',
        code: `mov al, 46h
neg al`,
      },
      {
        id: 'm6-ex2',
        title: 'CBW (46H -> 0046H, 96H -> FF96H)',
        description: 'Pozitif ve negatif byte işaret genişletme.',
        focusPoint: 'BX = 0046H, AX = FF96H olur.',
        code: `mov al, 46h
cbw
mov bx, ax
mov al, 96h
cbw`,
      },
      {
        id: 'm6-ex3',
        title: 'IMUL ve IDIV (İşaretli)',
        description: '-6 × 4 = -24 ve CBW ile -19 / 5 = -3 kalan -4.',
        focusPoint: 'Signed görünümde kontrol et.',
        code: `mov al, -6
mov bl, 4
imul bl
mov cx, ax
mov al, -19
cbw
mov bl, 5
idiv bl`,
      },
    ],
    missions: [
      {
        id: 'm6-mis1',
        title: 'ADC ile Elde Eklemeli Toplama',
        difficulty: 'Kolay',
        usesBadge: 'ADD + ADC',
        taskGoal: 'Önce `CF=1` oluştur, sonra `ADC` ile `BL` içine `5 + 2 + CF` topla.',
        givenData: 'Şablonsuz: `AL = 255`, `BL = 5`',
        stepChecklist: [
          '`mov al, 255` ve `add al, 1` ile `CF=1` yap.',
          '`mov bl, 5` yaz.',
          '`adc bl, 2` ile `BL = 8` elde et.',
        ],
        expectedSummary: '`AL = 0`, `BL = 8`',
        starterCode: `mov al, 255\nadd al, 1\nmov bl, 5\n`,
        hints: [
          'Tek satır ekle: `adc bl, 2`.',
          '5 + 2 + CF(1) = 8 olur.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `mov al, 255\nadd al, 1\nmov bl, 5\nadc bl, 2`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 0 },
            { reg: 'BL', expected: 8 },
          ],
          requireInstructions: ['ADC'],
        },
      },
      {
        id: 'm6-mis2',
        title: '8-bit + 16-bit MUL ile Küp (7³ = 343)',
        difficulty: 'Orta',
        usesBadge: 'MUL',
        taskGoal: 'Şablonsuz olarak `7 × 7 × 7 = 343` hesabını `AX` içinde üret.',
        givenData: 'Başlangıç: `AL = 7`',
        stepChecklist: [
          '`mov bl, al` ve `mul bl` (`AX = 49`).',
          '`mov bh, 0` (`BX = 0007H`).',
          '`mul bx` (`AX = 343`).',
        ],
        expectedSummary: '`AX = 343`, `DX = 0`',
        starterCode: `mov al, 7\n`,
        hints: [
          '`mov bl, al` ve `mul bl` yaz.',
          '`mov bh, 0` eklemeyi unutma.',
          '`mul bx` ile 16-bit çarp.',
        ],
        solutionCode: `mov al, 7\nmov bl, al\nmul bl\nmov bh, 0\nmul bx`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected: 343 },
            { reg: 'DX', expected: 0 },
          ],
          requireInstructions: ['MUL'],
        },
      },
      {
        id: 'm6-mis3',
        title: 'DIV 10 ile Bölüm ve Kalan',
        difficulty: 'Kolay',
        usesBadge: 'DIV',
        taskGoal: '`37` sayısını `10`\'a bölüp bölümü `AL`, kalanı `AH` içinde elde et.',
        givenData: 'Şablonsuz: bölünecek sayı `37`, bölen `10`.',
        stepChecklist: [
          '`mov al, 37` ve `mov ah, 0` yaz.',
          '`mov bl, 10` yaz.',
          '`div bl` çalıştır.',
        ],
        expectedSummary: '`AL = 3` (onlar), `AH = 7` (birler)',
        starterCode: `; 37 / 10 islemini DIV ile yap\n`,
        hints: [
          '`mov al, 37` ve `mov ah, 0`.',
          '`mov bl, 10`.',
          '`div bl`.',
        ],
        solutionCode: `mov al, 37\nmov ah, 0\nmov bl, 10\ndiv bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 3 },
            { reg: 'AH', expected: 7 },
          ],
          requireInstructions: ['DIV'],
        },
      },
      {
        id: 'm6-mis4',
        title: 'NEG ve CBW Uygulaması',
        difficulty: 'Kolay',
        usesBadge: 'NEG + CBW',
        taskGoal: '`46H` sayısının `NEG` değerini `BL`\'ye, `96H` sayısının `CBW` sonucunu `AX`\'e al.',
        givenData: 'Slayt değerleri: `46H` ve `96H`.',
        stepChecklist: [
          '`mov al, 46h`, `neg al`, `mov bl, al` (`BL = 0BAH`).',
          '`mov al, 96h`, `cbw` (`AX = 0FF96H`).',
        ],
        expectedSummary: '`BL = BAH (186)`, `AX = FF96H (65430)`',
        starterCode: `; NEG 46h -> BL, CBW 96h -> AX\n`,
        hints: [
          '`mov al, 46h`, `neg al`, `mov bl, al`.',
          '`mov al, 96h`, `cbw`.',
          'Doğrula butonuna bas.',
        ],
        solutionCode: `mov al, 46h\nneg al\nmov bl, al\nmov al, 96h\ncbw`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'BL', expected: 0xba },
            { reg: 'AX', expected: 0xff96 },
          ],
          requireInstructions: ['NEG', 'CBW'],
        },
      },
      {
        id: 'm6-mis5',
        title: 'CMP ile AL Değişmeden CF=1 Üret',
        difficulty: 'Kolay',
        usesBadge: 'CMP',
        taskGoal: '`AL = 5` değerini BOZMADAN `12` ile karşılaştırıp `CF=1, ZF=0` üret.',
        givenData: 'Şablonsuz: `AL = 5`.',
        stepChecklist: [
          '`mov al, 5` yaz.',
          '`cmp al, 12` çalıştır (`SUB` kullanma!).',
        ],
        expectedSummary: '`AL = 5` (korunur!), `CF = 1`, `ZF = 0`',
        starterCode: `mov al, 5\n`,
        hints: [
          '`cmp al, 12` ekle.',
          '`5 < 12` olduğu için borç oluşur (`CF=1`).',
          'AL hala `5` kalır.',
        ],
        solutionCode: `mov al, 5\ncmp al, 12`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'AL', expected: 5 }],
          expectedFlags: { CF: 1, ZF: 0 },
          requireInstructions: ['CMP'],
        },
      },
    ],
  },
];
