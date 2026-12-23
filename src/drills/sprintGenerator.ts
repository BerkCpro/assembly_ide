import type { ExerciseValidationSpec } from '../engine/validator';

export type SprintDifficulty = 'Başlangıç' | 'Orta' | 'Sınav Seviyesi';

export interface SprintChallenge {
  id: string;
  topic: string;
  moduleNumber: number;
  moduleTag: string;
  difficulty: SprintDifficulty;
  usesBadge: string;
  title: string;
  taskGoal: string;
  givenData: string;
  stepChecklist: string[];
  expectedSummary: string;
  hints: [string, string, string];
  starterCode: string;
  solutionCode: string;
  validation: ExerciseValidationSpec;
}

export interface SprintTopicMeta {
  id: string;
  label: string;
  moduleNumber: number | null;
  tag: string;
  kind: 'concept' | 'code';
  shortGuide: string;
  syntaxSnippet: string;
}

export const SPRINT_TOPIC_METAS: SprintTopicMeta[] = [
  {
    id: 'Modül 0 — Sayı Sistemleri ve İşaretli Sayılar',
    label: 'Modül 0 — Sayı Sistemleri ve İşaretli Sayılar',
    moduleNumber: 0,
    tag: 'ÖN HAZIRLIK',
    kind: 'concept',
    shortGuide:
      'Binary ↔ Hex (4-bit gruplama), Decimal dönüşümü, `DB` (0–255) vs `DW` (0–65535) ve 8-bit Two\'s Complement negatif gösterimi.',
    syntaxSnippet: '54H = 0101 0100 b = 84  |  255 -> DB, 256+ -> DW  |  -1 -> FFH',
  },
  {
    id: 'Modül 1 — 8086 Mimarisi, Segment:Offset, Little-Endian',
    label: 'Modül 1 — 8086 Mimarisi, Segment:Offset, Little-Endian',
    moduleNumber: 1,
    tag: 'ÖN HAZIRLIK',
    kind: 'concept',
    shortGuide:
      '`AX` (`AH`/`AL`) senkronizasyonu, 20-bit fiziksel adres hesabı ve Little-Endian ters byte yerleşimi.',
    syntaxSnippet: 'Fiziksel = Seg × 10H + Off  |  DW 3550H -> [adres]: 50H, [adres+1]: 35H',
  },
  {
    id: 'Modül 2 — İlk Komutlar: MOV, XCHG ve Yasak Kurallar',
    label: 'Modül 2 — İlk Komutlar: MOV, XCHG ve Yasak Kurallar',
    moduleNumber: 2,
    tag: 'ÖN HAZIRLIK',
    kind: 'code',
    shortGuide:
      'Şablon yok! Sadece `MOV` ve `XCHG` ile register taşıma/takas ve 4 kesin yasak (boyut uyumu, segment registera doğrudan sabit yasağı).',
    syntaxSnippet: 'MOV hedef, kaynak  |  XCHG AL, BL  |  MOV AX, 2000H -> MOV DS, AX',
  },
  {
    id: 'Modül 3 — Direktifler I: SEGMENT, ENDS, ASSUME, END',
    label: 'Modül 3 — Direktifler I: SEGMENT, ENDS, ASSUME, END',
    moduleNumber: 3,
    tag: 'SLAYT 1',
    kind: 'code',
    shortGuide:
      'İzole segment blokları: `Name SEGMENT ... Name ENDS`, `ASSUME CS:..., DS:...`, `Start:` ve `END Start` (derleme sonu).',
    syntaxSnippet: 'DATA SEGMENT ... DATA ENDS  |  ASSUME CS:CODE, DS:DATA  |  END Start',
  },
  {
    id: 'Modül 4 — Direktifler II: DB, DW, DUP, EQU, OFFSET, PTR',
    label: 'Modül 4 — Direktifler II: DB, DW, DUP, EQU, OFFSET, PTR',
    moduleNumber: 4,
    tag: 'SLAYT 2–3',
    kind: 'code',
    shortGuide:
      '`.code` ve `INT 21h` olmadan sadece veri/direktif satırları: `DB`, `DW`, `?`, `EQU`, `DUP`, `ORG`, `EVEN`, `OFFSET` vs `LEA`, `BYTE/WORD PTR`.',
    syntaxSnippet: 'A DB 54H  |  B DW 3550H  |  C EQU 10  |  arr DB 5 DUP(0)  |  BYTE PTR [BX]',
  },
  {
    id: 'Modül 5 — Durum Bayrakları: CF, ZF, SF, OF, PF',
    label: 'Modül 5 — Durum Bayrakları: CF, ZF, SF, OF, PF',
    moduleNumber: 5,
    tag: 'KÖPRÜ',
    kind: 'code',
    shortGuide:
      'Şablonsuz 2–3 satırlık bayrak deneyleri: `CF` (carry/borç), `ZF` (sıfır), `SF` (işaret), `OF` (işaretli taşma), `PF` (çift eşlik).',
    syntaxSnippet: '255 + 1 -> CF=1, ZF=1  |  127 + 1 -> SF=1, OF=1  |  3 - 7 -> CF=1, SF=1',
  },
  {
    id: 'Modül 6 — Aritmetik Komutlar ve CMP',
    label: 'Modül 6 — Aritmetik Komutlar ve CMP',
    moduleNumber: 6,
    tag: 'SLAYT 4–5',
    kind: 'code',
    shortGuide:
      'Şablonsuz saf aritmetik: `ADD`/`ADC`, `SUB`/`SBB`, `INC`/`DEC` (`CF` etkilemez!), `MUL`, `DIV` (`AH=0`), `NEG`, `CBW`.',
    syntaxSnippet: 'ADC BL, 5  |  MUL BL -> AX  |  DIV BL -> AL/AH  |  NEG AL  |  CBW',
  },
  {
    id: 'Modül 7 — Interrupt ve İlk Tam Program (Full Segment → .model)',
    label: 'Modül 7 — Interrupt ve İlk Tam Program (Full Segment → .model)',
    moduleNumber: 7,
    tag: 'KÖPRÜ + SLAYT 6–7',
    kind: 'code',
    shortGuide:
      '`STSEG/DTSEG/CDSEG` Full Segment yapısından `.model small` şablonuna geçiş ve `MOV AH, 4Ch / INT 21h` çıkış kapısı.',
    syntaxSnippet: '.model small / .stack 100h / .data / .code / mov ax, @data / mov ds, ax',
  },
  {
    id: 'Modül 8 — ASCII ve DOS Ekran Çıktısı (INT 21h)',
    label: 'Modül 8 — ASCII ve DOS Ekran Çıktısı (INT 21h)',
    moduleNumber: 8,
    tag: 'KÖPRÜ + SLAYT 8',
    kind: 'code',
    shortGuide:
      '`+30h` ASCII dönüşümü, `AH=09h` (`$` sonlu string), `AH=02h` (tek karakter, **`AL = DL` bozulur!**) ve `13, 10` yeni satır.',
    syntaxSnippet: 'mov dx, offset msg / mov ah, 09h / int 21h  |  add dl, 30h / mov ah, 02h / int 21h',
  },
  {
    id: 'Modül 9 — Stack (PUSH/POP), PROC ve MACRO',
    label: 'Modül 9 — Stack (PUSH/POP), PROC ve MACRO',
    moduleNumber: 9,
    tag: 'KÖPRÜ + SLAYT 9–10',
    kind: 'code',
    shortGuide:
      'Önce izole `PUSH/POP`, sonra sadece `PROC` (`RET` şart!), sadece `MACRO` (`LOCAL` şart!), sonunda Slide 10 birleşik program.',
    syntaxSnippet: 'ad proc ... ret ... ad endp  |  ad macro p / local L1 ... endm',
  },
  {
    id: 'Modül 10 — Etiketler, JMP vs CALL, Jxx ve LOOP',
    label: 'Modül 10 — Etiketler, JMP vs CALL, Jxx ve LOOP',
    moduleNumber: 10,
    tag: 'SLAYT 11–12 & 18',
    kind: 'code',
    shortGuide:
      'Şablonsuz karar ve döngü: `CMP` + `JC`/`JNC`/`JZ`/`JS`, `LOOP` (`DEC CX` + `JNZ`).',
    syntaxSnippet: 'cmp al, bl / jc lbl  |  cmp al, 0 / jz zero / js neg  |  loop lp',
  },
  {
    id: 'Modül 11 — Dolaylı Adresleme, Diziler (SI/DI) ve 4 Slayt Uygulaması',
    label: 'Modül 11 — Dolaylı Adresleme, Diziler (SI/DI) ve 4 Slayt Uygulaması',
    moduleNumber: 11,
    tag: 'KÖPRÜ + SLAYT 14–17',
    kind: 'code',
    shortGuide:
      'Slide 14–17\'nin 4 dizi sorusunun rastgele varyasyonları: +1 artırma, indeks−eleman, pozitif/negatif ayırma, kare→`dw`.',
    syntaxSnippet: 'db: inc si  |  dw: add di, 2  |  numbers[si]  |  mul al -> [di]',
  },
  {
    id: 'Modül 12 — Bellek vs I/O Port ve IN / OUT',
    label: 'Modül 12 — Bellek vs I/O Port ve IN / OUT',
    moduleNumber: 12,
    tag: 'KÖPRÜ + SLAYT 20',
    kind: 'code',
    shortGuide:
      'Direct 8-bit port (`60H`/`70H`) ve `DX` üzerinden Indirect 16-bit port (`0378H`). Yalnızca `AX`/`AH`/`AL` kullanılır!',
    syntaxSnippet: 'IN AL, 60H  |  OUT 70H, AL  |  MOV DX, 0378H / IN AH, DX',
  },
  {
    id: 'Modül 13 — SHR, DIV 10 ve PDF Sınav Arenası (Ex 1–10)',
    label: 'Modül 13 — SHR, DIV 10 ve PDF Sınav Arenası (Ex 1–10)',
    moduleNumber: 13,
    tag: 'PRATİK SET + SINAV',
    kind: 'code',
    shortGuide:
      'Sınav düzeyinde rastgele varyasyonlar: `SHR AL, 1`, `NEG` mutlak değer, `SI/DI` ters kopya, 16-bit `MUL` küp, `DIV 10` (`BH` yedek), sadece `JC/JZ`.',
    syntaxSnippet: 'shr al, 1  |  neg al  |  mul bx  |  div bl -> mov bh, ah',
  },
  {
    id: 'Tümü (Karışık)',
    label: 'Tümü (Karışık)',
    moduleNumber: null,
    tag: 'KARIŞIK',
    kind: 'code',
    shortGuide: 'Modül 2–13 arasındaki tüm kodlama konularından karışık rastgele soru üretir.',
    syntaxSnippet: 'Sınav provası — tüm modüllerden karışık',
  },
];

export const SPRINT_TOPICS = SPRINT_TOPIC_METAS.map((m) => m.id);
export const DEFAULT_CODING_TOPIC = SPRINT_TOPIC_METAS[2].id; // Modül 2

export const SPRINT_DIFFICULTIES = [
  'Tümü',
  'Başlangıç',
  'Orta',
  'Sınav Seviyesi',
] as const;

export function getTopicMeta(topicId: string): SprintTopicMeta {
  return SPRINT_TOPIC_METAS.find((m) => m.id === topicId) ?? SPRINT_TOPIC_METAS[2];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function toHex(val: number, pad = 2): string {
  return val.toString(16).toUpperCase().padStart(pad, '0');
}

interface SprintTemplate {
  topic: string;
  moduleNumber: number;
  moduleTag: string;
  difficulty: SprintDifficulty;
  build: () => Omit<SprintChallenge, 'id' | 'topic' | 'moduleNumber' | 'moduleTag' | 'difficulty'>;
}

const MOD2 = SPRINT_TOPIC_METAS[2];
const MOD3 = SPRINT_TOPIC_METAS[3];
const MOD4 = SPRINT_TOPIC_METAS[4];
const MOD5 = SPRINT_TOPIC_METAS[5];
const MOD6 = SPRINT_TOPIC_METAS[6];
const MOD7 = SPRINT_TOPIC_METAS[7];
const MOD8 = SPRINT_TOPIC_METAS[8];
const MOD9 = SPRINT_TOPIC_METAS[9];
const MOD10 = SPRINT_TOPIC_METAS[10];
const MOD11 = SPRINT_TOPIC_METAS[11];
const MOD12 = SPRINT_TOPIC_METAS[12];
const MOD13 = SPRINT_TOPIC_METAS[13];

const TEMPLATES: SprintTemplate[] = [
  // =========================================================================
  // MODÜL 2 — İlk Komutlar: MOV, XCHG ve Yasak Kurallar (Şablonsuz)
  // =========================================================================
  {
    topic: MOD2.id,
    moduleNumber: 2,
    moduleTag: MOD2.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const hi = randInt(0x11, 0x7f);
      const lo = randInt(0x10, 0x99);
      const axVal = (hi << 8) | lo;
      const hiHex = toHex(hi);
      const loHex = toHex(lo);
      const axHex = toHex(axVal, 4);
      return {
        usesBadge: 'MOV · AH/AL → AX',
        title: `MOV ile AX = ${axHex}H Oluştur ve BL'ye Kopyala`,
        taskGoal: 'Şablonsuz sadece `MOV` kullanarak `AH` ve `AL` üzerinden `AX` oluştur, sonra `AL` değerini `BL` içine kopyala.',
        givenData: `Üst byte: \`${hiHex}H\`, Alt byte: \`${loHex}H\``,
        stepChecklist: [
          `\`MOV AH, ${hiHex}H\` ile üst byte'ı yükle.`,
          `\`MOV AL, ${loHex}H\` ile alt byte'ı yükle.`,
          '`MOV BL, AL` ile alt byte\'ı `BL` içine kopyala.',
        ],
        expectedSummary: `\`AX = ${axHex}H\`, \`BL = ${loHex}H\``,
        hints: [
          `\`mov ah, ${hiHex}h\``,
          `\`mov al, ${loHex}h\``,
          '`mov bl, al` (kaynak `AL` silinmez!).',
        ],
        starterCode: `; Sadece MOV komutlari (sablon yok)\n`,
        solutionCode: `mov ah, ${hiHex}h\nmov al, ${loHex}h\nmov bl, al`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected: axVal },
            { reg: 'BL', expected: lo },
          ],
          requireInstructions: ['MOV'],
          requireRegisters: ['AH', 'AL', 'BL'],
        },
      };
    },
  },
  {
    topic: MOD2.id,
    moduleNumber: 2,
    moduleTag: MOD2.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(10, 60);
      const b = randInt(61, 120);
      return {
        usesBadge: 'MOV + XCHG',
        title: `XCHG ile İki Register Takası (${a} ↔ ${b})`,
        taskGoal: 'Üçüncü bir register kullanmadan `AL` ve `BL` değerlerini `XCHG` ile değiştir.',
        givenData: `Başlangıçta yüklenecek: \`AL = ${a}\`, \`BL = ${b}\``,
        stepChecklist: [
          `\`MOV AL, ${a}\` ve \`MOV BL, ${b}\` yaz.`,
          '`XCHG AL, BL` komutuyla iki registerı takas et.',
        ],
        expectedSummary: `\`AL = ${b}\`, \`BL = ${a}\``,
        hints: [
          `\`mov al, ${a}\` ve \`mov bl, ${b}\`.`,
          '`xchg al, bl`',
          'Şablon yazmana gerek yok.',
        ],
        starterCode: `mov al, ${a}\nmov bl, ${b}\n; XCHG ile yer degistir\n`,
        solutionCode: `mov al, ${a}\nmov bl, ${b}\nxchg al, bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: b },
            { reg: 'BL', expected: a },
          ],
          requireInstructions: ['XCHG'],
        },
      };
    },
  },
  {
    topic: MOD2.id,
    moduleNumber: 2,
    moduleTag: MOD2.tag,
    difficulty: 'Orta',
    build: () => {
      const seg = randInt(0x10, 0x40) * 0x100;
      const segHex = toHex(seg, 4);
      return {
        usesBadge: 'Yasak Kural Düzeltme',
        title: `Segment Register Yükleme Yasağını Düzelt (DS = ${segHex}H)`,
        taskGoal: 'Hatalı `MOV DS, ...` satırını 8086 kuralına uygun olarak `AX` aracılığıyla düzelt.',
        givenData: `Hedef değer: \`DS = ${segHex}H\` (Hatalı kod: \`mov ds, ${segHex}h\`)`,
        stepChecklist: [
          `Önce \`MOV AX, ${segHex}H\` ile genel amaçlı registera yükle.`,
          'Sonra `MOV DS, AX` ile segment registerına aktar.',
        ],
        expectedSummary: `\`AX = ${segHex}H\`, \`DS = ${segHex}H\``,
        hints: [
          '`DS` doğrudan sabit alamaz.',
          `\`mov ax, ${segHex}h\` yaz.`,
          '`mov ds, ax` yaz.',
        ],
        starterCode: `; Hatali satiri duzelt\nmov ds, ${segHex}h\n`,
        solutionCode: `mov ax, ${segHex}h\nmov ds, ax`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected: seg },
            { reg: 'DS', expected: seg },
          ],
          requireInstructions: ['MOV'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 3 — Direktifler I: SEGMENT, ENDS, ASSUME, END (İzole Segmentler)
  // =========================================================================
  {
    topic: MOD3.id,
    moduleNumber: 3,
    moduleTag: MOD3.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const val = randInt(5, 95);
      const varName = pick(['SAYI', 'DEGER', 'NUM1']);
      const segName = pick(['DATA', 'DTSEG', 'VERI']);
      return {
        usesBadge: 'SEGMENT / ENDS',
        title: `Sadece ${segName} SEGMENT Bloğu Yaz`,
        taskGoal: `Kod yazmadan SADECE bir \`${segName}\` veri segmenti tanımla ve içine byte değişken koy.`,
        givenData: `Segment adı: \`${segName}\`, değişken: \`${varName} DB ${val}\``,
        stepChecklist: [
          `\`${segName} SEGMENT\` ile bloğu başlat.`,
          `İçine \`${varName} DB ${val}\` satırını yaz.`,
          `\`${segName} ENDS\` ile bloğu kapat.`,
        ],
        expectedSummary: `RAM: \`${varName} = ${val}\` (\`.code\` yok)`,
        hints: [
          `İlk satır: \`${segName} SEGMENT\`.`,
          `İçeri: \`${varName} DB ${val}\`.`,
          `Son satır: \`${segName} ENDS\`.`,
        ],
        starterCode: `; Sadece ${segName} SEGMENT ... ${segName} ENDS blogunu yaz\n`,
        solutionCode: `${segName} SEGMENT\n    ${varName} DB ${val}\n${segName} ENDS`,
        validation: {
          requireDirectives: ['SEGMENT', 'ENDS', 'DB'],
          requireSymbols: [{ name: varName, elementSize: 1 }],
          expectedMemory: [{ symbol: varName, expected: [val] }],
        },
      };
    },
  },
  {
    topic: MOD3.id,
    moduleNumber: 3,
    moduleTag: MOD3.tag,
    difficulty: 'Orta',
    build: () => {
      const val = randInt(3, 50);
      return {
        usesBadge: 'ASSUME + END',
        title: `CODE SEGMENT + ASSUME + Start: / END Start`,
        taskGoal: 'Slayt 1 tarzında `CODE` segmenti yaz, `ASSUME` ekle ve `VAL` değerini `AL` içine oku.',
        givenData: `Arka planda \`DATA SEGMENT\` içinde \`VAL DB ${val}\` hazır tanımlıdır.`,
        stepChecklist: [
          '`CODE SEGMENT` ve `ASSUME CS:CODE, DS:DATA` satırlarını yaz.',
          '`Start:` etiketinden sonra `MOV AX, DATA`, `MOV DS, AX`, `MOV AL, VAL` yaz.',
          '`CODE ENDS` ve `END Start` ile bitir.',
        ],
        expectedSummary: `\`AL = ${val}\`, \`SEGMENT / ENDS / ASSUME / END\` mevcut`,
        hints: [
          '`ASSUME CS:CODE, DS:DATA` satırını unutma.',
          '`Start:` altında `MOV AX, DATA` / `MOV DS, AX` / `MOV AL, VAL`.',
          '`CODE ENDS` sonrasında `END Start` ekle.',
        ],
        starterCode: `CODE SEGMENT\n    ; ASSUME, Start:, DS yukleme ve MOV AL, VAL\n\nCODE ENDS\n`,
        solutionCode: `CODE SEGMENT\n    ASSUME CS:CODE, DS:DATA\nStart:\n    MOV AX, DATA\n    MOV DS, AX\n    MOV AL, VAL\nCODE ENDS\nEND Start`,
        validation: {
          testWrapper: {
            prefix: `DATA SEGMENT\n    VAL DB ${val}\nDATA ENDS`,
            suffix: '',
          },
          requireFullSegment: true,
          requireDirectives: ['SEGMENT', 'ENDS', 'ASSUME', 'END'],
          expectedRegisters: [{ reg: 'AL', expected: val }],
        },
      };
    },
  },
  {
    topic: MOD3.id,
    moduleNumber: 3,
    moduleTag: MOD3.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const v = randInt(10, 99);
      const segName = pick(['MYDATA', 'INFO', 'DSEG']);
      return {
        usesBadge: 'Bug Fix · ENDS',
        title: `Eksik ${segName} ENDS Hatasını Düzelt`,
        taskGoal: `Açılmış ama kapatılmamış \`${segName} SEGMENT\` bloğunu kapat.`,
        givenData: `Hatalı kod: \`${segName} SEGMENT\` içinde \`X DB ${v}\` var.`,
        stepChecklist: [
          `Segment açılış adını kontrol et (\`${segName}\`).`,
          `En sona \`${segName} ENDS\` satırını ekle.`,
        ],
        expectedSummary: `Hatasız derleme ve RAM'de \`X = ${v}\``,
        hints: [
          'Her `SEGMENT` aynı isimle `ENDS` ister.',
          `Son satıra \`${segName} ENDS\` yaz.`,
          'Doğrula butonuna bas.',
        ],
        starterCode: `${segName} SEGMENT\n    X DB ${v}\n`,
        solutionCode: `${segName} SEGMENT\n    X DB ${v}\n${segName} ENDS`,
        validation: {
          requireDirectives: ['SEGMENT', 'ENDS'],
          expectedMemory: [{ symbol: 'X', expected: [v] }],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 4 — Direktifler II: DB, DW, DUP, EQU, OFFSET, PTR (İzole Veri)
  // =========================================================================
  {
    topic: MOD4.id,
    moduleNumber: 4,
    moduleTag: MOD4.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const bVal = randInt(0x15, 0x7a);
      const wVal = randInt(0x1234, 0x5588);
      const bHex = toHex(bVal, 2);
      const wHex = toHex(wVal, 4);
      return {
        usesBadge: 'DB / DW / ?',
        title: `Sadece DB (${bHex}H), DW (${wHex}H) ve ? Tanımları`,
        taskGoal: 'Kod yazmadan SADECE veri satırlarıyla 3 değişken tanımla (`.code` veya `INT 21h` YOK).',
        givenData: `Değişkenler: \`A\` (byte, \`${bHex}H\`), \`B\` (word, \`${wHex}H\`), \`SUM\` (boş byte \`?\`)`,
        stepChecklist: [
          `\`A DB ${bHex}H\` satırını yaz.`,
          `\`B DW ${wHex}H\` satırını yaz.`,
          '`SUM DB ?` satırını yaz.',
        ],
        expectedSummary: `RAM: \`A=${bVal}\`, \`B=${wVal} (${wHex}H)\`, \`SUM=0\``,
        hints: [
          `\`A DB ${bHex}H\``,
          `\`B DW ${wHex}H\``,
          '`SUM DB ?`',
        ],
        starterCode: `; Sadece DB, DW ve ? satirlarini yaz\n`,
        solutionCode: `A DB ${bHex}H\nB DW ${wHex}H\nSUM DB ?`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['DB', 'DW'],
          requireSymbols: [
            { name: 'A', elementSize: 1 },
            { name: 'B', elementSize: 2 },
            { name: 'SUM', elementSize: 1 },
          ],
          expectedMemory: [
            { symbol: 'A', expected: [bVal] },
            { symbol: 'B', expected: [wVal] },
          ],
        },
      };
    },
  },
  {
    topic: MOD4.id,
    moduleNumber: 4,
    moduleTag: MOD4.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const sz = randInt(3, 6);
      const wSz = randInt(2, 5);
      return {
        usesBadge: 'EQU + DUP',
        title: `EQU (${sz}) ve DUP Dizisi Tanımı`,
        taskGoal: 'Bir `EQU` sabiti ve `DUP` kullanarak 1 byte dizisi ile 1 word dizisi tanımla.',
        givenData: `\`BOYUT EQU ${sz}\`, \`SIFIRLAR\` (\`BOYUT\` adet \`0\`, byte), \`KUPLER\` (\`${wSz}\` adet \`?\`, word)`,
        stepChecklist: [
          `\`BOYUT EQU ${sz}\` sabitini yaz.`,
          '`SIFIRLAR DB BOYUT DUP(0)` (veya sayısal) yaz.',
          `\`KUPLER DW ${wSz} DUP(?)\` yaz.`,
        ],
        expectedSummary: `RAM: \`SIFIRLAR\` (${sz}×0), \`KUPLER\` (${wSz}×0 word)`,
        hints: [
          `\`BOYUT EQU ${sz}\``,
          '`SIFIRLAR DB BOYUT DUP(0)`',
          `\`KUPLER DW ${wSz} DUP(?)\``,
        ],
        starterCode: `; EQU ve DUP satirlarini yaz\n`,
        solutionCode: `BOYUT EQU ${sz}\nSIFIRLAR DB BOYUT DUP(0)\nKUPLER DW ${wSz} DUP(?)`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['EQU', 'DUP', 'DB', 'DW'],
          requireSymbols: [
            { name: 'SIFIRLAR', elementSize: 1, minCount: sz },
            { name: 'KUPLER', elementSize: 2, minCount: wSz },
          ],
        },
      };
    },
  },
  {
    topic: MOD4.id,
    moduleNumber: 4,
    moduleTag: MOD4.tag,
    difficulty: 'Orta',
    build: () => {
      const val = randInt(4, 25);
      return {
        usesBadge: 'ORG + EVEN + OFFSET/LEA',
        title: 'ORG, EVEN ve OFFSET / LEA ile Adres Alma',
        taskGoal: 'Veriyi konumlayıp aynı değişkenin adresini hem `OFFSET` (`BX`) hem `LEA` (`CX`) ile yükle.',
        givenData: `Değişken: \`VAL DB ${val}\` (\`ORG 10H\` ve \`EVEN\` sonrası)`,
        stepChecklist: [
          '`ORG 10H` ve `EVEN` satırlarını yaz.',
          `\`VAL DB ${val}\` tanımla.`,
          '`MOV BX, OFFSET VAL` ve `LEA CX, VAL` yaz.',
        ],
        expectedSummary: '`BX = 0`, `CX = 0` (`OFFSET` ve `LEA` birlikte)',
        hints: [
          `\`ORG 10H\`, \`EVEN\`, \`VAL DB ${val}\`.`,
          '`MOV BX, OFFSET VAL`',
          '`LEA CX, VAL`',
        ],
        starterCode: `; ORG, EVEN, VAL DB ${val} ve OFFSET/LEA yaz\n`,
        solutionCode: `ORG 10H\nEVEN\nVAL DB ${val}\nMOV BX, OFFSET VAL\nLEA CX, VAL`,
        validation: {
          forbidTemplate: true,
          requireDirectives: ['ORG', 'EVEN', 'OFFSET'],
          requireInstructions: ['LEA'],
          expectedRegisters: [
            { reg: 'BX', expected: 0 },
            { reg: 'CX', expected: 0 },
          ],
        },
      };
    },
  },
  {
    topic: MOD4.id,
    moduleNumber: 4,
    moduleTag: MOD4.tag,
    difficulty: 'Orta',
    build: () => {
      const bVal = randInt(3, 19);
      const wVal = randInt(260, 650);
      return {
        usesBadge: 'BYTE / WORD PTR',
        title: `BYTE PTR (${bVal}) ve WORD PTR (${wVal}) Yazımı`,
        taskGoal: 'Sabit sayı yazarken `PTR` kullanarak bellek hücresinin boyutunu açıkça belirt.',
        givenData: 'Arka planda hazır: `B1 DB 0` (byte) ve `W1 DW 0` (word).',
        stepChecklist: [
          `\`MOV BX, OFFSET B1\` ardından \`MOV BYTE PTR [BX], ${bVal}\` yaz.`,
          `\`MOV BX, OFFSET W1\` ardından \`MOV WORD PTR [BX], ${wVal}\` yaz.`,
        ],
        expectedSummary: `RAM: \`B1 = ${bVal}\`, \`W1 = ${wVal}\``,
        hints: [
          `\`mov bx, offset B1\` ve \`mov byte ptr [bx], ${bVal}\`.`,
          `\`mov bx, offset W1\` ve \`mov word ptr [bx], ${wVal}\`.`,
          '8086 bellek adreslemesinde `BX`, `SI` veya `DI` kullanılır.',
        ],
        starterCode: `; PTR ile B1=${bVal} ve W1=${wVal} yaz\n`,
        solutionCode: `mov bx, offset B1\nmov byte ptr [bx], ${bVal}\nmov bx, offset W1\nmov word ptr [bx], ${wVal}`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.data\nB1 db 0\nW1 dw 0\n.code\nmain proc\nmov ax, @data\nmov ds, ax',
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          requireDirectives: ['PTR'],
          expectedMemory: [
            { symbol: 'B1', expected: [bVal] },
            { symbol: 'W1', expected: [wVal] },
          ],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 5 — Durum Bayrakları: CF, ZF, SF, OF, PF (Şablonsuz)
  // =========================================================================
  {
    topic: MOD5.id,
    moduleNumber: 5,
    moduleTag: MOD5.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(200, 250);
      const b = 256 - a;
      return {
        usesBadge: 'CF=1 · ZF=1',
        title: `8-bit Toplamada CF=1 ve ZF=1 Üret (${a} + ${b})`,
        taskGoal: '8-bit `AL` taşmasıyla sonucun `00H` olmasını sağlayıp `CF=1` ve `ZF=1` bayraklarını yak.',
        givenData: `Kullanılacak sayılar: \`${a}\` ve \`${b}\` (\`${a} + ${b} = 256 -> 00H\`)`,
        stepChecklist: [
          `\`MOV AL, ${a}\` yaz.`,
          `\`ADD AL, ${b}\` ile 256'ya tamamla.`,
        ],
        expectedSummary: '`AL = 0`, `CF = 1`, `ZF = 1`',
        hints: [
          `\`mov al, ${a}\``,
          `\`add al, ${b}\``,
          '8-bit sonuç `0` olur ve elde biti `CF=1` yanar.',
        ],
        starterCode: `; ${a} + ${b} ile CF=1 ve ZF=1 uret\n`,
        solutionCode: `mov al, ${a}\nadd al, ${b}`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'AL', expected: 0 }],
          expectedFlags: { CF: 1, ZF: 1 },
          requireInstructions: ['ADD'],
        },
      };
    },
  },
  {
    topic: MOD5.id,
    moduleNumber: 5,
    moduleTag: MOD5.tag,
    difficulty: 'Orta',
    build: () => {
      const isOverflow = randInt(0, 1) === 1;
      if (isOverflow) {
        const a = randInt(120, 127);
        const b = randInt(10, 30);
        const res = (a + b) & 0xff;
        return {
          usesBadge: 'OF=1 · SF=1',
          title: `İşaretli Taşma Üret: ${a} + ${b} (SF=1, OF=1)`,
          taskGoal: 'İki pozitif işaretli byte sayıyı toplayıp 127 sınırını aşarak `SF=1` ve `OF=1` bayraklarını yak.',
          givenData: `Sayılar: \`${a}\` ve \`${b}\` (\`+127\` sınırı aşılıyor!)`,
          stepChecklist: [
            `\`MOV AL, ${a}\` yaz.`,
            `\`ADD AL, ${b}\` yaz.`,
          ],
          expectedSummary: `\`AL = ${res} (işaretli negatif)\`, \`SF = 1\`, \`OF = 1\``,
          hints: [
            `\`mov al, ${a}\``,
            `\`add al, ${b}\``,
            'İki pozitifin toplamı negatif göründüğü için `OF=1` olur.',
          ],
          starterCode: `; Isaretli tasma ile SF=1, OF=1 uret\n`,
          solutionCode: `mov al, ${a}\nadd al, ${b}`,
          validation: {
            forbidTemplate: true,
            expectedFlags: { SF: 1, OF: 1 },
            requireInstructions: ['ADD'],
          },
        };
      }
      const a = randInt(2, 6);
      const b = randInt(a + 2, 12);
      return {
        usesBadge: 'CF=1 · SF=1 (Borç)',
        title: `Çıkarmada Borç Üret: ${a} − ${b} (CF=1, SF=1)`,
        taskGoal: 'Küçük sayıdan büyük sayıyı çıkararak borç (`CF=1`) ve negatif işaret (`SF=1`) bayraklarını gözlemle.',
        givenData: `Sayılar: \`AL = ${a}\`, çıkarılacak \`${b}\``,
        stepChecklist: [
          `\`MOV AL, ${a}\` yaz.`,
          `\`SUB AL, ${b}\` ile çıkar.`,
        ],
        expectedSummary: '`CF = 1` (borç var), `SF = 1` (negatif)',
        hints: [
          `\`mov al, ${a}\``,
          `\`sub al, ${b}\``,
          'Flag barında `CF=1` ve `SF=1` rozetlerini gör.',
        ],
        starterCode: `; ${a} - ${b} ile CF=1, SF=1 uret\n`,
        solutionCode: `mov al, ${a}\nsub al, ${b}`,
        validation: {
          forbidTemplate: true,
          expectedFlags: { CF: 1, SF: 1 },
          requireInstructions: ['SUB'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 6 — Aritmetik Komutlar ve CMP (Şablonsuz)
  // =========================================================================
  {
    topic: MOD6.id,
    moduleNumber: 6,
    moduleTag: MOD6.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(10, 25);
      const b = randInt(2, 7);
      const c = randInt(1, 8);
      const ans = a - b + c + 1;
      return {
        usesBadge: 'ADD / SUB / INC / DEC',
        title: `Register Aritmetiği: (${a} − ${b}) + ${c} + 1`,
        taskGoal: 'Şablon olmadan sadece temel aritmetik komutlarıyla sonucu `AL` içine hesapla.',
        givenData: `Başlangıç değerleri: \`AL = ${a}\`, \`BL = ${b}\`, eklenecek \`${c}\``,
        stepChecklist: [
          `\`MOV AL, ${a}\` ve \`MOV BL, ${b}\` yükle.`,
          `\`SUB AL, BL\` ve \`ADD AL, ${c}\` uygula.`,
          '`INC AL` ile 1 artır, `DEC BL` ile `BL`\'yi 1 azalt.',
        ],
        expectedSummary: `\`AL = ${ans}\`, \`BL = ${b - 1}\``,
        hints: [
          `\`mov al, ${a}\`, \`mov bl, ${b}\`, \`sub al, bl\`.`,
          `\`add al, ${c}\`.`,
          '`inc al` ve `dec bl` ekle.',
        ],
        starterCode: `mov al, ${a}\nmov bl, ${b}\n; SUB, ADD, INC, DEC uygula\n`,
        solutionCode: `mov al, ${a}\nmov bl, ${b}\nsub al, bl\nadd al, ${c}\ninc al\ndec bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: ans },
            { reg: 'BL', expected: b - 1 },
          ],
          requireInstructions: ['SUB', 'ADD', 'INC', 'DEC'],
        },
      };
    },
  },
  {
    topic: MOD6.id,
    moduleNumber: 6,
    moduleTag: MOD6.tag,
    difficulty: 'Orta',
    build: () => {
      const k = randInt(3, 15);
      return {
        usesBadge: 'ADC (CF ile Toplama)',
        title: `ADC ile Eldeli Toplama (CF=1 + ${k})`,
        taskGoal: 'Önce `250 + 10` ile `CF=1` üret, sonra `BL = 0` üzerine `ADC BL, ' + k + '` ile eldeyi de ekle.',
        givenData: `İlk toplama: \`250 + 10\` (\`CF = 1\`), eklenecek: \`${k}\``,
        stepChecklist: [
          '`MOV AL, 250` ve `ADD AL, 10` ile `CF=1` oluştur.',
          '`MOV BL, 0` başlat.',
          `\`ADC BL, ${k}\` ile \`BL = 0 + ${k} + CF = ${k + 1}\` hesapla.`,
        ],
        expectedSummary: `\`BL = ${k + 1}\` (\`CF=1\` dahil edildi)`,
        hints: [
          '`mov al, 250` / `add al, 10` (`CF=1` olur).',
          '`mov bl, 0`',
          `\`adc bl, ${k}\``,
        ],
        starterCode: `; CF=1 uret ve ADC ile BL'ye ${k} + CF ekle\n`,
        solutionCode: `mov al, 250\nadd al, 10\nmov bl, 0\nadc bl, ${k}`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'BL', expected: k + 1 }],
          requireInstructions: ['ADD', 'ADC'],
        },
      };
    },
  },
  {
    topic: MOD6.id,
    moduleNumber: 6,
    moduleTag: MOD6.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const isMul = randInt(0, 1) === 1;
      if (isMul) {
        const a = randInt(4, 15);
        const b = randInt(3, 12);
        return {
          usesBadge: '8-bit MUL',
          title: `8-bit MUL (AL × BL → AX): ${a} × ${b}`,
          taskGoal: 'İki 8-bit sayıyı `MUL BL` ile çarpıp 16-bit sonucu `AX` içinde elde et.',
          givenData: `\`AL = ${a}\`, \`BL = ${b}\``,
          stepChecklist: [
            `\`MOV AL, ${a}\` ve \`MOV BL, ${b}\` yaz.`,
            '`MUL BL` çalıştır (doğrudan sabit çarpılmaz!).',
          ],
          expectedSummary: `\`AX = ${a * b}\``,
          hints: [
            `\`mov al, ${a}\` ve \`mov bl, ${b}\`.`,
            '`mul bl` yaz.',
            'Sonuç otomatik `AX` içindedir.',
          ],
          starterCode: `; 8-bit MUL ile AX = ${a * b}\n`,
          solutionCode: `mov al, ${a}\nmov bl, ${b}\nmul bl`,
          validation: {
            forbidTemplate: true,
            expectedRegisters: [{ reg: 'AX', expected: a * b }],
            requireInstructions: ['MUL'],
          },
        };
      }
      const dividend = randInt(25, 95);
      const divisor = randInt(4, 9);
      const q = Math.floor(dividend / divisor);
      const r = dividend % divisor;
      return {
        usesBadge: '8-bit DIV',
        title: `8-bit DIV: ${dividend} ÷ ${divisor} (AL bölüm, AH kalan)`,
        taskGoal: 'Bölme öncesi `AH=0` temizleyerek `DIV BL` ile bölüm ve kalanı bul.',
        givenData: `Bölünen: \`${dividend}\`, Bölen: \`${divisor}\``,
        stepChecklist: [
          `\`MOV AL, ${dividend}\` ve **\`MOV AH, 0\`** yaz.`,
          `\`MOV BL, ${divisor}\` ve \`DIV BL\` çalıştır.`,
        ],
        expectedSummary: `\`AL = ${q}\` (bölüm), \`AH = ${r}\` (kalan)`,
        hints: [
          '`DIV` öncesinde `mov ah, 0` yazmayı unutma!',
          `\`mov bl, ${divisor}\`.`,
          '`div bl` çalıştır.',
        ],
        starterCode: `; ${dividend} / ${divisor} bolme (AH=0 unutma!)\n`,
        solutionCode: `mov al, ${dividend}\nmov ah, 0\nmov bl, ${divisor}\ndiv bl`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: q },
            { reg: 'AH', expected: r },
          ],
          requireInstructions: ['DIV'],
        },
      };
    },
  },
  {
    topic: MOD6.id,
    moduleNumber: 6,
    moduleTag: MOD6.tag,
    difficulty: 'Orta',
    build: () => {
      const n = randInt(5, 40);
      return {
        usesBadge: 'NEG (İkiye Tümleme)',
        title: `NEG ile İşaret Tersleme (-${n} → +${n})`,
        taskGoal: `Negatif \`-${n}\` değerini \`NEG AL\` ile pozitif \`+${n}\` hâline getir.`,
        givenData: `Başlangıç: \`AL = -${n}\``,
        stepChecklist: [
          `\`MOV AL, -${n}\` yaz.`,
          '`NEG AL` ile işareti tersle.',
        ],
        expectedSummary: `\`AL = ${n}\`, \`SF = 0\`, \`CF = 1\``,
        hints: [
          `\`mov al, -${n}\``,
          '`neg al`',
          'Sıfırdan farklı sayıda `NEG` her zaman `CF=1` yapar.',
        ],
        starterCode: `mov al, -${n}\n; NEG ile pozitife cevir\n`,
        solutionCode: `mov al, -${n}\nneg al`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'AL', expected: n }],
          expectedFlags: { SF: 0, CF: 1 },
          requireInstructions: ['NEG'],
        },
      };
    },
  },
  {
    topic: MOD6.id,
    moduleNumber: 6,
    moduleTag: MOD6.tag,
    difficulty: 'Orta',
    build: () => {
      const n = randInt(5, 50);
      const lowByte = (256 - n) & 0xff;
      const expectedAx = 0xff00 | lowByte;
      return {
        usesBadge: 'CBW (Sign Extend)',
        title: `CBW ile İşaret Genişletme (-${n} → FF${toHex(lowByte)}H)`,
        taskGoal: '8-bit negatif `AL` değerini `CBW` ile 16-bit `AX` içine işaret genişleterek taşı.',
        givenData: `Başlangıç: \`AL = -${n}\` (\`${toHex(lowByte)}H\`)`,
        stepChecklist: [
          `\`MOV AL, -${n}\` yaz.`,
          '`CBW` çalıştır (negatif olduğu için `AH = FFH` olur!).',
        ],
        expectedSummary: `\`AH = FFH\`, \`AX = FF${toHex(lowByte)}H\``,
        hints: [
          `\`mov al, -${n}\``,
          '`cbw` (operandsız yazılır).',
          'Bit 7 = `1` olduğu için `AH` tümüyle `1` (`FFH`) dolar.',
        ],
        starterCode: `mov al, -${n}\n; CBW ile AX'e isaret genislet\n`,
        solutionCode: `mov al, -${n}\ncbw`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AH', expected: 0xff },
            { reg: 'AX', expected: expectedAx },
          ],
          requireInstructions: ['CBW'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 7 — Interrupt & İlk Tam Program (Full Segment → .model small)
  // =========================================================================
  {
    topic: MOD7.id,
    moduleNumber: 7,
    moduleTag: MOD7.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const d1 = randInt(0x12, 0x4f);
      const d2 = randInt(0x10, 0x35);
      const sum = d1 + d2;
      const h1 = toHex(d1);
      const h2 = toHex(d2);
      const hSum = toHex(sum);
      return {
        usesBadge: 'Slide 6 · Full Segment',
        title: `Full Segment Toplama (${h1}H + ${h2}H = ${hSum}H)`,
        taskGoal: 'Slide 6 `STSEG/DTSEG/CDSEG` şablonunda `DS` kurulumunu ve toplama işlemini tamamla.',
        givenData: `\`DATA1 DB ${h1}H\`, \`DATA2 DB ${h2}H\`, \`SUM DB ?\``,
        stepChecklist: [
          '`MOV AX, DTSEG` ve `MOV DS, AX` yaz.',
          '`DATA1 + DATA2` toplamını `AL`/`BL` ile hesapla.',
          'Sonucu `SUM` değişkenine yaz.',
        ],
        expectedSummary: `RAM: \`SUM = ${sum} (${hSum}H)\``,
        hints: [
          '`MOV AX, DTSEG` / `MOV DS, AX`.',
          '`MOV AL, DATA1` / `MOV BL, DATA2` / `ADD AL, BL`.',
          '`MOV SUM, AL`.',
        ],
        starterCode: `STSEG SEGMENT PARA STACK\n    DB 64 DUP(?)\nSTSEG ENDS\n\nDTSEG SEGMENT\n    DATA1 DB ${h1}H\n    DATA2 DB ${h2}H\n    SUM DB ?\nDTSEG ENDS\n\nCDSEG SEGMENT\nMAIN PROC FAR\n    ASSUME CS:CDSEG, DS:DTSEG, SS:STSEG\n    ; DS kurulumu ve DATA1 + DATA2 -> SUM\n\n    MOV AH, 4CH\n    INT 21H\nMAIN ENDP\nCDSEG ENDS\nEND MAIN`,
        solutionCode: `STSEG SEGMENT PARA STACK\n    DB 64 DUP(?)\nSTSEG ENDS\n\nDTSEG SEGMENT\n    DATA1 DB ${h1}H\n    DATA2 DB ${h2}H\n    SUM DB ?\nDTSEG ENDS\n\nCDSEG SEGMENT\nMAIN PROC FAR\n    ASSUME CS:CDSEG, DS:DTSEG, SS:STSEG\n    MOV AX, DTSEG\n    MOV DS, AX\n    MOV AL, DATA1\n    MOV BL, DATA2\n    ADD AL, BL\n    MOV SUM, AL\n    MOV AH, 4CH\n    INT 21H\nMAIN ENDP\nCDSEG ENDS\nEND MAIN`,
        validation: {
          requireFullSegment: true,
          expectedMemory: [{ symbol: 'SUM', expected: [sum] }],
          requireInstructions: ['ADD'],
        },
      };
    },
  },
  {
    topic: MOD7.id,
    moduleNumber: 7,
    moduleTag: MOD7.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(5, 25);
      const b = randInt(2, 15);
      const isAdd = randInt(0, 1) === 1;
      const ans = isAdd ? a + b : a + 10 - b;
      const v1 = isAdd ? a : a + 10;
      const op = isAdd ? 'ADD' : 'SUB';
      return {
        usesBadge: 'Slide 7 · .model small',
        title: `Sıfırdan .model small (${v1} ${isAdd ? '+' : '−'} ${b}, Ekransız)`,
        taskGoal: '`.model small` tam şablonunu kurup sonucu `total` içine yaz (ekran çıktısı yok).',
        givenData: `\`a db ${v1}\`, \`b db ${b}\`, \`total db ?\``,
        stepChecklist: [
          '`main proc` başında `mov ax, @data` ve `mov ds, ax` yaz.',
          `\`${op}\` ile sonucu hesaplayıp \`total\` içine kaydet.`,
          '`mov ah, 4ch` ve `int 21h` ile programı kapat.',
        ],
        expectedSummary: `RAM: \`total = ${ans}\` (ekran çıktısı yok)`,
        hints: [
          '`mov ax, @data` / `mov ds, ax`.',
          `\`mov al, a\` / \`${op.toLowerCase()} al, b\` / \`mov total, al\`.`,
          '`mov ah, 4ch` / `int 21h`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    a db ${v1}\n    b db ${b}\n    total db ?\n.code\nmain proc\n    ; Tam programi tamamla\n\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    a db ${v1}\n    b db ${b}\n    total db ?\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov al, a\n    ${op.toLowerCase()} al, b\n    mov total, al\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectNoOutput: true,
          expectedMemory: [{ symbol: 'total', expected: [ans] }],
          requireInstructions: [op],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 8 — ASCII ve DOS Ekran Çıktısı (INT 21h)
  // =========================================================================
  {
    topic: MOD8.id,
    moduleNumber: 8,
    moduleTag: MOD8.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const msgText = pick(['Merhaba DOS!', 'CEN3005 Hazir!', '8086 Calisiyor!']);
      return {
        usesBadge: 'İzole · AH=09h',
        title: `İzole Parça: Mesaj Yazdır (3 Satır)`,
        taskGoal: 'Sadece 3 satırla `.data` içinde hazır bulunan `msg` metnini ekrana bas.',
        givenData: `Arka planda hazır: \`msg db '${msgText}$'\` ve \`DS\` kuruludur.`,
        stepChecklist: [
          '`MOV DX, OFFSET msg` yaz.',
          '`MOV AH, 09H` yaz.',
          '`INT 21H` çağır.',
        ],
        expectedSummary: `Ekran: \`${msgText}\``,
        hints: [
          '`mov dx, offset msg`',
          '`mov ah, 09h`',
          '`int 21h`',
        ],
        starterCode: `; Sadece 3 satirla msg yazdir\n`,
        solutionCode: `mov dx, offset msg\nmov ah, 09h\nint 21h`,
        validation: {
          testWrapper: {
            prefix: `.model small\n.stack 100h\n.data\nmsg db '${msgText}$'\n.code\nmain proc\nmov ax, @data\nmov ds, ax`,
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          expectedOutput: msgText,
        },
      };
    },
  },
  {
    topic: MOD8.id,
    moduleNumber: 8,
    moduleTag: MOD8.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const d = randInt(1, 9);
      return {
        usesBadge: 'İzole · AH=02h (+30h)',
        title: `İzole Parça: Tek Rakam Yazdır (${d})`,
        taskGoal: `Sayısal \`val\` (${d}) değerini ASCII'ye çevirip (\`+30h\`) ekrana bas.`,
        givenData: `Arka planda hazır: \`val db ${d}\` ve \`DS\` kuruludur.`,
        stepChecklist: [
          '`MOV DL, val` yaz.',
          '`ADD DL, 30H` ile ASCII karakterine çevir.',
          '`MOV AH, 02H` ve `INT 21H` çağır.',
        ],
        expectedSummary: `Ekran: \`${d}\``,
        hints: [
          '`mov dl, val`',
          '`add dl, 30h`',
          '`mov ah, 02h` / `int 21h`',
        ],
        starterCode: `; Sadece 4 satirla val (${d}) rakamini yazdir\n`,
        solutionCode: `mov dl, val\nadd dl, 30h\nmov ah, 02h\nint 21h`,
        validation: {
          testWrapper: {
            prefix: `.model small\n.stack 100h\n.data\nval db ${d}\n.code\nmain proc\nmov ax, @data\nmov ds, ax`,
            suffix: 'mov ah, 4ch\nint 21h\nmain endp\nend main',
          },
          expectedOutput: String(d),
        },
      };
    },
  },
  {
    topic: MOD8.id,
    moduleNumber: 8,
    moduleTag: MOD8.tag,
    difficulty: 'Orta',
    build: () => {
      const a = randInt(1, 4);
      const b = randInt(1, 5);
      const sum = a + b;
      const label = pick(['Result', 'Sum', 'Ans']);
      return {
        usesBadge: 'Slide 8 · Tam Program',
        title: `Slide 8 Tarzı: "${label}: ${sum}" Yazdır`,
        taskGoal: 'İki rakamı topla, `+30h` ile ASCII\'ye çevir, mesaj ve sonucu ekrana yazdır.',
        givenData: `\`a db ${a}\`, \`b db ${b}\`, \`msg db '${label}: $'\``,
        stepChecklist: [
          'Toplamı `BL` içine al (`mov bl, a` + `add bl, b`).',
          '`AH=09h` ile `msg` yazdır.',
          '`DL = BL`, `add dl, 30h`, `AH=02h` ile rakamı yazdır.',
        ],
        expectedSummary: `Ekran: \`${label}: ${sum}\``,
        hints: [
          'Toplamı `AL` değil **`BL`** içinde tut (`02h` sonrası `AL` bozulur!).',
          '`mov dx, offset msg` / `mov ah, 09h` / `int 21h`.',
          '`mov dl, bl` / `add dl, 30h` / `mov ah, 02h` / `int 21h`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    a db ${a}\n    b db ${b}\n    msg db '${label}: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; "${label}: ${sum}" yazdir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    a db ${a}\n    b db ${b}\n    msg db '${label}: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    mov bl, a\n    add bl, b\n\n    mov dx, offset msg\n    mov ah, 09h\n    int 21h\n\n    mov dl, bl\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `${label}: ${sum}`,
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 9 — Stack (PUSH/POP), PROC ve MACRO (İzole Parça -> Birleşik)
  // =========================================================================
  {
    topic: MOD9.id,
    moduleNumber: 9,
    moduleTag: MOD9.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(0x1111, 0x3333);
      const b = randInt(0x4444, 0x6666);
      const ha = toHex(a, 4);
      const hb = toHex(b, 4);
      return {
        usesBadge: 'PUSH / POP (LIFO)',
        title: `Stack ile AX (${ha}H) ve CX (${hb}H) Değerlerini Koru`,
        taskGoal: 'Değerleri `PUSH` ile Stack\'e sakla, geçici olarak bozup `POP` ile LIFO sırasıyla geri al.',
        givenData: `\`AX = ${ha}H\`, \`CX = ${hb}H\``,
        stepChecklist: [
          `\`PUSH AX\` sonra \`PUSH CX\` yap.`,
          'Araya `MOV AX, 9999H` koyarak `AX`\'i boz.',
          'Ters sırayla **`POP CX`** ve **`POP AX`** ile geri yükle.',
        ],
        expectedSummary: `\`AX = ${ha}H\`, \`CX = ${hb}H\``,
        hints: [
          '`push ax` / `push cx`.',
          '`mov ax, 9999h`.',
          'Son giren ilk çıkar: önce `pop cx`, sonra `pop ax`!',
        ],
        starterCode: `mov ax, ${ha}h\nmov cx, ${hb}h\n; PUSH, boz, POP (LIFO)\n`,
        solutionCode: `mov ax, ${ha}h\nmov cx, ${hb}h\npush ax\npush cx\nmov ax, 9999h\npop cx\npop ax`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected: a },
            { reg: 'CX', expected: b },
          ],
          requireInstructions: ['PUSH', 'POP'],
        },
      };
    },
  },
  {
    topic: MOD9.id,
    moduleNumber: 9,
    moduleTag: MOD9.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const isPrint = randInt(0, 1) === 1;
      if (isPrint) {
        const d = randInt(1, 9);
        return {
          usesBadge: 'İzole PROC',
          title: `Sadece PROC Bloğu Yaz (printDigit -> ${d})`,
          taskGoal: 'Sadece `printDigit` prosedürünü yaz (arka plan testi onu `DL = ' + d + '` ile çağırır).',
          givenData: `Girdi: \`DL = ${d}\` (sayısal rakam)`,
          stepChecklist: [
            '`printDigit proc` ile başlat.',
            '`add dl, 30h`, `mov ah, 02h`, `int 21h` yaz.',
            'Mutlaka `ret` ve `printDigit endp` ekle.',
          ],
          expectedSummary: `Ekran: \`${d}\``,
          hints: [
            '`printDigit proc`',
            '`add dl, 30h` / `mov ah, 02h` / `int 21h` / `ret`',
            '`printDigit endp`',
          ],
          starterCode: `; Sadece printDigit proc ... printDigit endp yaz\n`,
          solutionCode: `printDigit proc\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    ret\nprintDigit endp`,
          validation: {
            testWrapper: {
              prefix: `.model small\n.stack 100h\n.code\nmain proc\nmov dl, ${d}\ncall printDigit\nmov ah, 4ch\nint 21h\nmain endp`,
              suffix: 'end main',
            },
            expectedOutput: String(d),
            requireProcs: ['printDigit'],
          },
        };
      }
      const n = randInt(4, 15);
      return {
        usesBadge: 'İzole PROC · Değer Döndüren',
        title: `Sadece PROC Bloğu Yaz: squareOf (${n}² = ${n * n})`,
        taskGoal: '`AL` içindeki sayının karesini `AX` içinde döndüren `squareOf` prosedürünü yaz.',
        givenData: `Test programı \`AL = ${n}\` ile çağırıp sonucu \`res\` içine yazar.`,
        stepChecklist: [
          '`squareOf proc` ile başlat.',
          '`mul al` çalıştır (sonuç `AX`).',
          '`ret` ve `squareOf endp` ile kapat.',
        ],
        expectedSummary: `RAM: \`res = ${n * n}\``,
        hints: [
          '`squareOf proc`',
          '`mul al` ve `ret`',
          '`squareOf endp`',
        ],
        starterCode: `; Sadece squareOf proc ... squareOf endp yaz\n`,
        solutionCode: `squareOf proc\n    mul al\n    ret\nsquareOf endp`,
        validation: {
          testWrapper: {
            prefix: `.model small\n.stack 100h\n.data\nres dw ?\n.code\nmain proc\nmov ax, @data\nmov ds, ax\nmov al, ${n}\ncall squareOf\nmov res, ax\nmov ah, 4ch\nint 21h\nmain endp`,
            suffix: 'end main',
          },
          expectedMemory: [{ symbol: 'res', expected: [n * n] }],
          requireProcs: ['squareOf'],
          requireInstructions: ['MUL'],
        },
      };
    },
  },
  {
    topic: MOD9.id,
    moduleNumber: 9,
    moduleTag: MOD9.tag,
    difficulty: 'Orta',
    build: () => {
      const a = randInt(2, 12);
      const b = randInt(2, 12);
      return {
        usesBadge: 'İzole MACRO + LOCAL',
        title: `Sadece MACRO Yaz (LOCAL Etiketli): absReg`,
        taskGoal: 'Verilen register negatifse `NEG` ile pozitif yapan `absReg macro r` makrosunu `LOCAL` etiketle yaz.',
        givenData: `Test programı makroyu 2 kez çağırır: \`AL = -${a}\` (\`r1\`), \`BL = -${b}\` (\`r2\`).`,
        stepChecklist: [
          '`absReg macro r` ve ilk satıra `local done` yaz.',
          '`cmp r, 0`, `jns done`, `neg r`, `done:` yaz.',
          '`endm` ile kapat (`ret` YAZMA!).',
        ],
        expectedSummary: `RAM: \`r1 = ${a}\`, \`r2 = ${b}\``,
        hints: [
          'İlk satıra `local done` koy (yoksa 2. çağrıda Duplicate label!).',
          '`cmp r, 0` / `jns done` / `neg r` / `done:`.',
          'Son satır: `endm`.',
        ],
        starterCode: `; Sadece absReg macro r ... endm yaz\n`,
        solutionCode: `absReg macro r\n    local done\n    cmp r, 0\n    jns done\n    neg r\ndone:\nendm`,
        validation: {
          testWrapper: {
            prefix: '.model small\n.stack 100h\n.data\nr1 db ?\nr2 db ?\n.code',
            suffix: `main proc\nmov ax, @data\nmov ds, ax\nmov al, -${a}\nabsReg al\nmov r1, al\nmov bl, -${b}\nabsReg bl\nmov r2, bl\nmov ah, 4ch\nint 21h\nmain endp\nend main`,
          },
          expectedMemory: [
            { symbol: 'r1', expected: [a] },
            { symbol: 'r2', expected: [b] },
          ],
          requireParamMacros: ['absReg'],
        },
      };
    },
  },
  {
    topic: MOD9.id,
    moduleNumber: 9,
    moduleTag: MOD9.tag,
    difficulty: 'Orta',
    build: () => {
      const a = randInt(2, 5);
      const b = randInt(1, 4);
      const sum = a + b;
      return {
        usesBadge: 'Slide 10 · MACRO + PROC',
        title: `Birleşik: addition MACRO + displayResult PROC (${a}+${b})`,
        taskGoal: 'Toplamayı `addition` makrosuyla, yazdırmayı `displayResult` prosedürüyle yap.',
        givenData: `\`num1 db ${a}\`, \`num2 db ${b}\`, \`result db ?\`, \`result_msg db "Result: $"\``,
        stepChecklist: [
          '`addition` makrosunda `num1 + num2 + 30h -> result` yap.',
          '`displayResult` prosedüründe `09h` ve `02h` ile yazdır (`ret` ekle!).',
          '`main` içinde `addition` ve `call displayResult` çağır.',
        ],
        expectedSummary: `Ekran: \`Result: ${sum}\``,
        hints: [
          '`addition macro` -> `mov al, num1`, `add al, num2`, `add al, 30h`, `mov result, al`, `endm`.',
          '`displayResult proc` -> `09h` + `02h` + `ret` + `displayResult endp`.',
          '`main` içinde `addition` ve `call displayResult`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    num1 db ${a}\n    num2 db ${b}\n    result db ?\n    result_msg db "Result: $"\n.code\n; addition macro buraya\n\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; addition ve call displayResult\n\n    mov ah, 4ch\n    int 21h\nmain endp\n\n; displayResult proc buraya\n\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    num1 db ${a}\n    num2 db ${b}\n    result db ?\n    result_msg db "Result: $"\n.code\naddition macro\n    mov al, num1\n    add al, num2\n    add al, 30h\n    mov result, al\nendm\n\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    addition\n    call displayResult\n\n    mov ah, 4ch\n    int 21h\nmain endp\n\ndisplayResult proc\n    mov dx, offset result_msg\n    mov ah, 09h\n    int 21h\n\n    mov dl, result\n    mov ah, 02h\n    int 21h\n    ret\ndisplayResult endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Result: ${sum}`,
          requireMacros: ['addition'],
          requireProcs: ['displayResult'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 10 — Etiketler, JMP vs CALL, Jxx ve LOOP (Şablonsuz)
  // =========================================================================
  {
    topic: MOD10.id,
    moduleNumber: 10,
    moduleTag: MOD10.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const a = randInt(2, 25);
      let b = randInt(2, 25);
      if (b === a) b++;
      const wantMax = randInt(0, 1) === 1;
      const target = wantMax ? Math.max(a, b) : Math.min(a, b);
      return {
        usesBadge: 'CMP + JC / JNC',
        title: `Şablonsuz CMP: AL (${a}) ve BL (${b}) → ${wantMax ? 'Büyüğü' : 'Küçüğü'} CL'ye`,
        taskGoal: `Sadece \`CMP\`, \`JC/JNC\` ve \`JMP\` ile ${wantMax ? 'büyük' : 'küçük'} değeri \`CL\` içine al.`,
        givenData: `\`AL = ${a}\`, \`BL = ${b}\``,
        stepChecklist: [
          '`CMP AL, BL` çalıştır.',
          wantMax ? 'Borç yoksa (`JNC useAl`) `AL` büyüktür.' : 'Borç varsa (`JC useAl`) `AL` küçüktür.',
          'Atlamazsa `MOV CL, BL` + `JMP done`; `useAl:` altında `MOV CL, AL`.',
        ],
        expectedSummary: `\`CL = ${target}\``,
        hints: [
          '`cmp al, bl`',
          wantMax ? '`jnc useAl`' : '`jc useAl`',
          '`mov cl, bl` / `jmp done` / `useAl:` / `mov cl, al` / `done:`.',
        ],
        starterCode: `mov al, ${a}\nmov bl, ${b}\n; CMP + JC/JNC ile ${wantMax ? 'buyugu' : 'kucugu'} CL'ye yaz\n`,
        solutionCode: `mov al, ${a}\nmov bl, ${b}\ncmp al, bl\n${wantMax ? 'jnc' : 'jc'} useAl\nmov cl, bl\njmp done\nuseAl:\nmov cl, al\ndone:`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'CL', expected: target }],
          requireInstructions: ['CMP'],
          requireAnyInstructions: [['JC', 'JNC']],
        },
      };
    },
  },
  {
    topic: MOD10.id,
    moduleNumber: 10,
    moduleTag: MOD10.tag,
    difficulty: 'Orta',
    build: () => {
      const val = pick([-9, -4, 0, 3, 8]);
      const expectedCl = val < 0 ? 2 : val === 0 ? 0 : 1;
      return {
        usesBadge: 'CMP + JZ / JS',
        title: `İşaretli Sınıflandırma (AL = ${val})`,
        taskGoal: '`AL` değerini `0` ile karşılaştır: sıfırsa `CL=0`, pozitifse `CL=1`, negatifse `CL=2` yap.',
        givenData: `\`AL = ${val}\``,
        stepChecklist: [
          '`CMP AL, 0` çalıştır.',
          '`JZ` ile sıfır durumuna, `JS` ile negatif duruma atla.',
          'İkisi de atlamazsa `CL = 1` yap.',
        ],
        expectedSummary: `\`CL = ${expectedCl}\` (0=sıfır, 1=pozitif, 2=negatif)`,
        hints: [
          '`cmp al, 0` / `jz zLbl` / `js nLbl`.',
          '`mov cl, 1` / `jmp done`.',
          '`zLbl:` → `mov cl, 0`, `nLbl:` → `mov cl, 2`.',
        ],
        starterCode: `mov al, ${val}\n; CMP AL, 0 ile CL = 0 / 1 / 2\n`,
        solutionCode: `mov al, ${val}\ncmp al, 0\njz zLbl\njs nLbl\nmov cl, 1\njmp done\nzLbl:\nmov cl, 0\njmp done\nnLbl:\nmov cl, 2\ndone:`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [{ reg: 'CL', expected: expectedCl }],
          requireInstructions: ['CMP', 'JZ', 'JS'],
        },
      };
    },
  },
  {
    topic: MOD10.id,
    moduleNumber: 10,
    moduleTag: MOD10.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const n = randInt(4, 9);
      const expected = (n * (n + 1)) / 2;
      return {
        usesBadge: 'CX + LOOP',
        title: `Şablonsuz LOOP: 1'den ${n}'e Toplam`,
        taskGoal: `\`LOOP\` komutuyla \`1 + 2 + ... + ${n}\` toplamını \`AX\` içine biriktir.`,
        givenData: `\`CX = ${n}\`, \`AX = 0\``,
        stepChecklist: [
          '`lp:` etiketini koy.',
          'İçine `ADD AX, CX` yaz.',
          '`LOOP lp` ile `CX` sıfırlanana kadar dön.',
        ],
        expectedSummary: `\`AX = ${expected}\`, \`CX = 0\``,
        hints: [
          `\`mov cx, ${n}\` ve \`mov ax, 0\`.`,
          '`lp:` altında `add ax, cx`.',
          '`loop lp` yaz.',
        ],
        starterCode: `mov cx, ${n}\nmov ax, 0\n; LOOP ile 1..${n} topla\n`,
        solutionCode: `mov cx, ${n}\nmov ax, 0\nlp:\n    add ax, cx\n    loop lp`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AX', expected },
            { reg: 'CX', expected: 0 },
          ],
          requireInstructions: ['LOOP'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 11 — Dolaylı Adresleme, Diziler (SI/DI) ve 4 Slayt Uygulaması
  // =========================================================================
  {
    topic: MOD11.id,
    moduleNumber: 11,
    moduleTag: MOD11.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const arr = Array.from({ length: 4 }, () => randInt(1, 15));
      const incArr = arr.map((x) => x + 1);
      return {
        usesBadge: 'Slide 16 · LOOP + INC',
        title: 'Slide 16: Her Elemanı LOOP ile 1 Artır',
        taskGoal: '`numbers` dizisindeki 4 elemanın her birini yerinde `1` artır.',
        givenData: `\`numbers db ${arr.join(', ')}\``,
        stepChecklist: [
          '`SI = OFFSET numbers`, `CX = 4` başlat.',
          'Döngüde `INC BYTE PTR [SI]` (veya `AL` üzerinden +1) uygula.',
          '`INC SI` ve `LOOP lp` ile tamamla.',
        ],
        expectedSummary: `RAM: \`numbers = [${incArr.join(', ')}]\``,
        hints: [
          '`mov si, offset numbers` / `mov cx, 4`.',
          '`inc byte ptr [si]`.',
          '`inc si` / `loop lp`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Her elemani LOOP ile 1 artir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 4\nlp:\n    inc byte ptr [si]\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'numbers', expected: incArr }],
          requireInstructions: ['LOOP'],
        },
      };
    },
  },
  {
    topic: MOD11.id,
    moduleNumber: 11,
    moduleTag: MOD11.tag,
    difficulty: 'Orta',
    build: () => {
      const arr = Array.from({ length: 4 }, () => randInt(2, 9));
      const diff = arr.map((x, i) => i - x);
      return {
        usesBadge: 'Slide 15 · İndeks − Eleman',
        title: 'Slide 15: İndeks − Eleman Farkı Dizisi',
        taskGoal: 'Her elemanı kendi indeksinden çıkar (`i - numbers[i]`) ve `difference` dizisine yaz.',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`difference db 4 dup(?)\``,
        stepChecklist: [
          '`SI = 0`, `CX = 4` başlat.',
          'Her turda `MOV AX, SI` ve `SUB AL, numbers[SI]`.',
          '`MOV difference[SI], AL`, `INC SI`, `LOOP lp`.',
        ],
        expectedSummary: `RAM: \`difference = [${diff.join(', ')}]\``,
        hints: [
          '`mov si, 0` / `mov cx, 4`.',
          '`mov ax, si` / `sub al, numbers[si]` / `mov difference[si], al`.',
          '`inc si` / `loop lp`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    difference db 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; difference[i] = i - numbers[i]\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    difference db 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, 0\n    mov cx, 4\nlp:\n    mov ax, si\n    sub al, numbers[si]\n    mov difference[si], al\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'difference', expected: diff, signed: true }],
          requireInstructions: ['SUB', 'LOOP'],
        },
      };
    },
  },
  {
    topic: MOD11.id,
    moduleNumber: 11,
    moduleTag: MOD11.tag,
    difficulty: 'Sınav Seviyesi',
    build: () => {
      const n1 = -randInt(2, 8);
      const p1 = randInt(1, 9);
      const n2 = -randInt(1, 6);
      const p2 = randInt(2, 8);
      const arr = [n1, p1, 0, n2, p2];
      return {
        usesBadge: 'Slide 17 · Ayırma',
        title: 'Slide 17: Negatif ve Pozitif Elemanları Ayır',
        taskGoal: 'Negatifleri `negative`, pozitifleri `positive` dizisine kopyala; `0` değerini atla.',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`negative db 2 dup(?)\`, \`positive db 2 dup(?)\``,
        stepChecklist: [
          '3 pointer: `SI = offset numbers`, `DI = offset negative`, `BX = offset positive`, `CX = 5`.',
          '`cmp al, 0`, `jz nextItem`, `js isNeg`.',
          'Pozitifse `[BX]` (`inc bx`), negatifse `[DI]` (`inc di`) içine yaz.',
        ],
        expectedSummary: `RAM: \`negative = [${n1}, ${n2}]\` | \`positive = [${p1}, ${p2}]\``,
        hints: [
          '`mov si, offset numbers`, `mov di, offset negative`, `mov bx, offset positive`, `mov cx, 5`.',
          '`jz nextItem`, `js isNeg`, pozitifse `mov [bx], al / inc bx / jmp nextItem`.',
          '`isNeg:` -> `mov [di], al / inc di`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    negative db 2 dup(?)\n    positive db 2 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Negatif ve pozitifleri ayir (0 atla)\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    negative db 2 dup(?)\n    positive db 2 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset negative\n    mov bx, offset positive\n    mov cx, 5\nlp:\n    mov al, [si]\n    cmp al, 0\n    jz nextItem\n    js isNeg\n    mov [bx], al\n    inc bx\n    jmp nextItem\nisNeg:\n    mov [di], al\n    inc di\nnextItem:\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [
            { symbol: 'negative', expected: [n1, n2], signed: true },
            { symbol: 'positive', expected: [p1, p2], signed: true },
          ],
          requireInstructions: ['CMP', 'JZ', 'JS'],
        },
      };
    },
  },
  {
    topic: MOD11.id,
    moduleNumber: 11,
    moduleTag: MOD11.tag,
    difficulty: 'Orta',
    build: () => {
      const arr = Array.from({ length: 4 }, () => randInt(2, 12));
      const squares = arr.map((x) => x * x);
      return {
        usesBadge: 'Slide 14 · MUL + dw',
        title: 'Slide 14: Byte Dizisi Karelerini Word Diziye Yaz',
        taskGoal: '4 elemanlı byte dizisindeki her elemanın karesini `square` (word) dizisine kaydet.',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`square dw 4 dup(?)\``,
        stepChecklist: [
          '`SI = offset numbers`, `DI = offset square`, `CX = 4`.',
          '`mov al, [si]`, `mul al`, `mov [di], ax`.',
          '`inc si`, **`add di, 2`** (word = 2 byte!), `loop lp`.',
        ],
        expectedSummary: `RAM: \`square = [${squares.join(', ')}]\``,
        hints: [
          '`mov si, offset numbers` / `mov di, offset square` / `mov cx, 4`.',
          '`mov al, [si]` / `mul al` / `mov [di], ax`.',
          '`inc si` / `add di, 2` / `loop lp`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    square dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Her elemanin karesini square (dw) dizisine yaz\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    square dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset square\n    mov cx, 4\nlp:\n    mov al, [si]\n    mul al\n    mov [di], ax\n    inc si\n    add di, 2\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedMemory: [{ symbol: 'square', expected: squares }],
          requireInstructions: ['MUL', 'LOOP'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 12 — Bellek vs I/O Port ve IN / OUT (Şablonsuz)
  // =========================================================================
  {
    topic: MOD12.id,
    moduleNumber: 12,
    moduleTag: MOD12.tag,
    difficulty: 'Başlangıç',
    build: () => {
      return {
        usesBadge: 'Direct + Indirect IN/OUT',
        title: 'Direct (60H → 70H) ve Indirect (DX=0378H → AH)',
        taskGoal: '8-bit `60H` portundan okuyup `70H` portuna yaz, ardından `DX = 0378H` üzerinden `AH` içine oku.',
        givenData: 'Sanal portlar: `60H = 1CH`, `0378H = AAH`.',
        stepChecklist: [
          '`IN AL, 60H` ve `OUT 70H, AL` yaz.',
          '`MOV DX, 0378H` ve `IN AH, DX` yaz.',
        ],
        expectedSummary: '`AL = 1CH`, `AH = AAH`, `Port 70H = 1CH`',
        hints: [
          '`in al, 60h` ve `out 70h, al`.',
          '`mov dx, 0378h`.',
          '`in ah, dx`.',
        ],
        starterCode: `; Direct (60h->70h) ve Indirect (DX=0378h->AH) IN/OUT\n`,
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
      };
    },
  },
  {
    topic: MOD12.id,
    moduleNumber: 12,
    moduleTag: MOD12.tag,
    difficulty: 'Başlangıç',
    build: () => {
      const targetReg = pick(['BL', 'CL']);
      return {
        usesBadge: 'AX/AH/AL Kuralı',
        title: `Hatalı "IN ${targetReg}, 60H" Satırını Düzelt`,
        taskGoal: `\`IN\` yalnızca \`AX/AH/AL\` kullanabilir. Portu \`AL\` içine okuyup \`${targetReg}\` registerına aktar.`,
        givenData: `Hatalı kod: \`in ${targetReg.toLowerCase()}, 60h\` (Sanal port \`60H = 1CH\`).`,
        stepChecklist: [
          '`IN AL, 60H` ile portu oku.',
          `\`MOV ${targetReg}, AL\` ile hedef registera taşı.`,
        ],
        expectedSummary: `\`AL = 1CH\`, \`${targetReg} = 1CH\``,
        hints: [
          '`IN` hedefi `BL`/`CL` olamaz.',
          '`in al, 60h` yaz.',
          `\`mov ${targetReg.toLowerCase()}, al\` yaz.`,
        ],
        starterCode: `in ${targetReg.toLowerCase()}, 60h\n`,
        solutionCode: `in al, 60h\nmov ${targetReg.toLowerCase()}, al`,
        validation: {
          forbidTemplate: true,
          expectedRegisters: [
            { reg: 'AL', expected: 0x1c },
            { reg: targetReg as 'BL' | 'CL', expected: 0x1c },
          ],
          requireInstructions: ['IN'],
        },
      };
    },
  },

  // =========================================================================
  // MODÜL 13 — SHR, DIV 10 ve PDF Sınav Arenası (Ex 1–10 Varyasyonları)
  // =========================================================================
  {
    topic: MOD13.id,
    moduleNumber: 13,
    moduleTag: MOD13.tag,
    difficulty: 'Sınav Seviyesi',
    build: () => {
      const arr = Array.from({ length: 6 }, () => randInt(1, 15));
      const evenCount = arr.filter((x) => x % 2 === 0).length;
      return {
        usesBadge: 'Ex 4 Tarzı · SHR AL, 1',
        title: `Çift Sayıları Say (SHR AL, 1 → Even: ${evenCount})`,
        taskGoal: '`DIV 2` yerine `SHR AL, 1` kullanarak dizideki çift sayıları say ve ekrana yazdır.',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`msg db 'Even: $'\``,
        stepChecklist: [
          '`SI = offset numbers`, `CX = 6`, `BL = 0` başlat.',
          'Her elemanda `mov al, [si]`, `shr al, 1`, `jc isOdd`, `inc bl`.',
          '`Even: ` ve `BL + 30h` yazdır.',
        ],
        expectedSummary: `Ekran: \`Even: ${evenCount}\``,
        hints: [
          '`shr al, 1` -> çift ise `CF = 0`, tek ise `CF = 1`.',
          '`jc isOdd` ile tek sayıları atla.',
          'Döngü bitince `09h` + `BL + 30h` (`02h`).',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    msg db 'Even: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; SHR AL, 1 ile cift sayilari say ve yazdir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    msg db 'Even: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 6\n    mov bl, 0\nlp:\n    mov al, [si]\n    shr al, 1\n    jc isOdd\n    inc bl\nisOdd:\n    inc si\n    loop lp\n\n    mov dx, offset msg\n    mov ah, 09h\n    int 21h\n    mov dl, bl\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Even: ${evenCount}`,
          requireInstructions: ['SHR'],
        },
      };
    },
  },
  {
    topic: MOD13.id,
    moduleNumber: 13,
    moduleTag: MOD13.tag,
    difficulty: 'Orta',
    build: () => {
      const arr = [-randInt(2, 9), randInt(1, 8), -randInt(1, 9), randInt(2, 7), -randInt(1, 6)];
      const absArr = arr.map((x) => Math.abs(x));
      return {
        usesBadge: 'Ex 6 Tarzı · NEG + RAM',
        title: 'Yerinde Mutlak Değer (In-Place ABS)',
        taskGoal: 'Dizideki her negatif sayıyı `NEG` ile pozitife çevirip aynı diziye geri yaz (ekran çıktısı yok).',
        givenData: `\`numbers db ${arr.join(', ')}\``,
        stepChecklist: [
          '`SI = offset numbers`, `CX = 5` başlat.',
          '`mov al, [si]`, `cmp al, 0`, `jns skip`.',
          '`neg al` ve **`mov [si], al`** ile belleğe geri yaz.',
        ],
        expectedSummary: `RAM: \`numbers = [${absArr.join(', ')}]\``,
        hints: [
          '`cmp al, 0` / `jns skip`.',
          '`neg al` ve mutlaka `mov [si], al`.',
          '`inc si` / `loop lp`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Negatifleri NEG ile yerinde pozitife cevir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 5\nlp:\n    mov al, [si]\n    cmp al, 0\n    jns skip\n    neg al\n    mov [si], al\nskip:\n    inc si\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectNoOutput: true,
          expectedMemory: [{ symbol: 'numbers', expected: absArr, signed: true }],
          requireInstructions: ['NEG'],
          requireAnyInstructions: [['JS', 'JNS']],
        },
      };
    },
  },
  {
    topic: MOD13.id,
    moduleNumber: 13,
    moduleTag: MOD13.tag,
    difficulty: 'Orta',
    build: () => {
      const arr = Array.from({ length: 5 }, () => randInt(1, 9));
      const rev = [...arr].reverse();
      return {
        usesBadge: 'Ex 7 Tarzı · SI / DI',
        title: `Ters Kopyalama (SI İleri, DI Geri → ${rev.join('')})`,
        taskGoal: '`numbers` dizisini `reversed` dizisine ters kopyala ve ekrana yazdır.',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`reversed db 5 dup(?)\`, \`msg db 'Reversed: $'\``,
        stepChecklist: [
          '`SI = offset numbers`, `DI = offset reversed + 4`, `CX = 5`.',
          'Kopyalama döngüsünde `inc si`, **`dec di`**, `loop revLoop`.',
          '`Reversed: ` ardından 5 rakamı `+30h` ile yazdır.',
        ],
        expectedSummary: `Ekran: \`Reversed: ${rev.join('')}\` | RAM: \`[${rev.join(', ')}]\``,
        hints: [
          '`mov di, offset reversed + 4` ile sona konumlan.',
          '`mov al, [si]` / `mov [di], al` / `inc si` / `dec di`.',
          'Yazdırma için `si = offset reversed`, `cx = 5`, `+30h`, `02h`.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    reversed db 5 dup(?)\n    msg db 'Reversed: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; SI ileri, DI geri kopyala ve yazdir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    reversed db 5 dup(?)\n    msg db 'Reversed: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset reversed + 4\n    mov cx, 5\nrevLoop:\n    mov al, [si]\n    mov [di], al\n    inc si\n    dec di\n    loop revLoop\n\n    mov dx, offset msg\n    mov ah, 09h\n    int 21h\n    mov si, offset reversed\n    mov cx, 5\nprintLoop:\n    mov dl, [si]\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    inc si\n    loop printLoop\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Reversed: ${rev.join('')}`,
          expectedMemory: [{ symbol: 'reversed', expected: rev }],
          requireRegisters: ['SI', 'DI'],
        },
      };
    },
  },
  {
    topic: MOD13.id,
    moduleNumber: 13,
    moduleTag: MOD13.tag,
    difficulty: 'Sınav Seviyesi',
    build: () => {
      const arr = Array.from({ length: 4 }, () => randInt(2, 9));
      const cubes = arr.map((x) => x * x * x);
      return {
        usesBadge: 'Ex 8 Tarzı · 16-bit MUL',
        title: 'Word Diziye Küp Hesabı (16-bit MUL BX)',
        taskGoal: 'Her elemanın küpünü hesaplayıp word (`dw`) boyutundaki `cube` dizisine kaydet (ekran çıktısı yok).',
        givenData: `\`numbers db ${arr.join(', ')}\`, \`cube dw 4 dup(?)\``,
        stepChecklist: [
          'İlk çarpma 8-bit: `mov bl, al`, `mul bl` (`AX = n²`).',
          'İkinci çarpma **16-bit**: `mov bh, 0`, `mul bx` (`AX = n³`).',
          '`mov [di], ax`, `inc si`, **`add di, 2`**, `loop lp`.',
        ],
        expectedSummary: `RAM: \`cube = [${cubes.join(', ')}]\``,
        hints: [
          '`mov bl, al` / `mul bl` / `mov bh, 0` / `mul bx`.',
          '`cube` word dizi olduğu için `add di, 2` şart!',
          '`mul bx` öncesinde `mov bh, 0` yazmayı unutma.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    cube dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; 16-bit MUL ile cube (dw) dizisini doldur\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    cube dw 4 dup(?)\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov di, offset cube\n    mov cx, 4\nlp:\n    mov al, [si]\n    mov bl, al\n    mul bl\n    mov bh, 0\n    mul bx\n    mov [di], ax\n    inc si\n    add di, 2\n    loop lp\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectNoOutput: true,
          expectedMemory: [{ symbol: 'cube', expected: cubes }],
          requireInstructions: ['MUL'],
        },
      };
    },
  },
  {
    topic: MOD13.id,
    moduleNumber: 13,
    moduleTag: MOD13.tag,
    difficulty: 'Sınav Seviyesi',
    build: () => {
      const modeDiv = randInt(0, 1) === 1;
      if (modeDiv) {
        const arr = [randInt(5, 9), randInt(5, 9), randInt(5, 9), randInt(5, 9)];
        const sum = arr.reduce((a, b) => a + b, 0);
        return {
          usesBadge: 'Ex 9 Tarzı · DIV 10',
          title: `İki Basamaklı Toplam Yazdır (Sum: ${sum})`,
          taskGoal: '4 elemanı topla ve `DIV 10` ile iki basamaklı toplamı (`BH` yedeğini unutma!) ekrana yazdır.',
          givenData: `\`numbers db ${arr.join(', ')}\`, \`msg db 'Sum: $'\``,
          stepChecklist: [
            'Toplamı `BL` içine al, `AH=09h` ile `msg` yazdır.',
            '`mov al, bl`, `mov ah, 0`, `mov bl, 10`, `div bl`, **`mov bh, ah`**.',
            'Önce `AL + 30h`, sonra `BH + 30h` yazdır.',
          ],
          expectedSummary: `Ekran: \`Sum: ${sum}\``,
          hints: [
            '`div bl` sonrası hemen `mov bh, ah` ile birler basamağını kurtar.',
            'İlk `INT 21h / 02h` hem `AH` hem `AL` değerini ezer!',
            'İkinci basamakta `mov dl, bh`, `add dl, 30h`, `02h`.',
          ],
          starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    msg db 'Sum: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Topla ve DIV 10 ile 2 basamakli yazdir\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
          solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    msg db 'Sum: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 4\n    mov al, 0\nlp:\n    add al, [si]\n    inc si\n    loop lp\n    mov bl, al\n\n    mov dx, offset msg\n    mov ah, 09h\n    int 21h\n\n    mov al, bl\n    mov ah, 0\n    mov bl, 10\n    div bl\n    mov bh, ah\n\n    mov dl, al\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    mov dl, bh\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
          validation: {
            requireTemplate: true,
            expectedOutput: `Sum: ${sum}`,
            requireInstructions: ['DIV'],
          },
        };
      }
      const limit = randInt(9, 14);
      const arr = [limit + 3, limit - 4, limit, limit + 8, limit - 2, limit + 1];
      const count = arr.filter((x) => x > limit).length;
      return {
        usesBadge: 'Ex 10 Tarzı · Sadece JC/JZ',
        title: `Limit Üstü Say (Yalnızca JC & JZ → Above: ${count})`,
        taskGoal: `\`JA/JG/JB/JL\` **KULLANMADAN**, sadece \`JC\` ve \`JZ\` ile \`limit\` (\`${limit}\`) üstü elemanları say.`,
        givenData: `\`numbers db ${arr.join(', ')}\`, \`limit db ${limit}\`, \`msg db 'Above: $'\``,
        stepChecklist: [
          '`cmp al, limit`, `jc notAbove`, `jz notAbove`, `inc bl`.',
          'Döngü bitince `Above: ` ve `BL + 30h` yazdır.',
        ],
        expectedSummary: `Ekran: \`Above: ${count}\``,
        hints: [
          '`jc` (küçük) ve `jz` (eşit) atlamazsa sayı kesin büyüktür!',
          '`JA`, `JG`, `JB`, `JL` kullanma.',
          'Sonucu `BL + 30h` ile bas.',
        ],
        starterCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    limit db ${limit}\n    msg db 'Above: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n\n    ; Yalnizca JC ve JZ ile limit ustunu say\n\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        solutionCode: `.model small\n.stack 100h\n.data\n    numbers db ${arr.join(', ')}\n    limit db ${limit}\n    msg db 'Above: $'\n.code\nmain proc\n    mov ax, @data\n    mov ds, ax\n    mov si, offset numbers\n    mov cx, 6\n    mov bl, 0\nlp:\n    mov al, [si]\n    cmp al, limit\n    jc notAbove\n    jz notAbove\n    inc bl\nnotAbove:\n    inc si\n    loop lp\n\n    mov dx, offset msg\n    mov ah, 09h\n    int 21h\n    mov dl, bl\n    add dl, 30h\n    mov ah, 02h\n    int 21h\n    mov ah, 4ch\n    int 21h\nmain endp\nend main`,
        validation: {
          requireTemplate: true,
          expectedOutput: `Above: ${count}`,
          requireInstructions: ['CMP', 'JC', 'JZ'],
          forbidInstructions: ['JA', 'JAE', 'JB', 'JBE', 'JG', 'JGE', 'JL', 'JLE'],
        },
      };
    },
  },
];

export const SPRINT_TEMPLATE_COUNT = TEMPLATES.length;

export function generateSprintChallenge(
  topicOrIndex?: string | number,
  difficulty = 'Tümü',
): SprintChallenge {
  let tpl: SprintTemplate;
  if (typeof topicOrIndex === 'number') {
    tpl = TEMPLATES[topicOrIndex % TEMPLATES.length];
  } else {
    const topic = topicOrIndex ?? DEFAULT_CODING_TOPIC;
    let pool =
      topic === 'Tümü (Karışık)'
        ? TEMPLATES
        : TEMPLATES.filter((t) => t.topic === topic);
    if (difficulty !== 'Tümü') {
      const diffPool = pool.filter((t) => t.difficulty === difficulty);
      if (diffPool.length > 0) pool = diffPool;
    }
    tpl = pool.length > 0 ? pick(pool) : pick(TEMPLATES);
  }

  const built = tpl.build();
  return {
    id: `sprint-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    topic: tpl.topic,
    moduleNumber: tpl.moduleNumber,
    moduleTag: tpl.moduleTag,
    difficulty: tpl.difficulty,
    ...built,
  };
}
