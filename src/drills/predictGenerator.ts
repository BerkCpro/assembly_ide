import { assemble, Emulator8086 } from '../engine';
import type { FlagsState } from '../engine';

export type PredictTargetKey = 'AL' | 'AX' | 'CF' | 'ZF' | 'SF';

export interface PredictQuestion {
  id: string;
  category: string;
  moduleLabel: string;
  title: string;
  code: string;
  askTargets: PredictTargetKey[];
  expected: Record<PredictTargetKey, number>;
  explanation: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function runGroundTruth(code: string): {
  AL: number;
  AX: number;
  flags: FlagsState;
  lastReason: string;
} {
  const compiled = assemble(code);
  if (!compiled.ok) {
    throw new Error(`Predict generator produced invalid ASM: ${compiled.diagnostics[0]?.message}`);
  }
  const cpu = new Emulator8086(compiled);
  const state = cpu.run();
  return {
    AL: cpu.getReg('AL'),
    AX: cpu.getReg('AX'),
    flags: state.flags,
    lastReason: state.lastFlagReason ?? '',
  };
}

export const PREDICT_CATEGORIES = [
  'Tümü (Karışık)',
  '8/16-bit Register Senkronu',
  'Bayraklar: CF / ZF / OF (Modül 5)',
  'CBW İşaret Genişletme (Modül 6)',
  'CMP & CF/ZF (İşaretsiz)',
  'CMP & SF (İşaretli)',
  'SHR Tek/Çift (CF)',
  'NEG & İkiye Tümleyen',
  'ADD / SUB Aritmetik',
  '8-bit / 16-bit MUL',
  'DIV Bölüm ve Kalan',
] as const;

export function generatePredictQuestion(categoryFilter = 'Tümü (Karışık)'): PredictQuestion {
  const id = `pred-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const generators: Array<{ cat: string; build: () => Omit<PredictQuestion, 'id' | 'expected'> }> = [
    {
      cat: '8/16-bit Register Senkronu',
      build: () => {
        const hi = randInt(1, 9);
        const lo1 = randInt(10, 40);
        const lo2 = randInt(1, 15);
        const code = `mov ah, ${hi}\nmov al, ${lo1}\nadd al, ${lo2}`;
        const finalAl = (lo1 + lo2) & 0xff;
        const finalAx = (hi << 8) | finalAl;
        return {
          category: '8/16-bit Register Senkronu',
          moduleLabel: 'Modül 1',
          title: 'AH ve AL değişince AX ne olur?',
          code,
          askTargets: ['AL', 'AX'],
          explanation: `AH = ${hi}, AL = ${lo1} + ${lo2} = ${finalAl}. AX = (AH × 256) + AL = ${hi * 256} + ${finalAl} = ${finalAx} (${finalAx.toString(16).toUpperCase().padStart(4, '0')}h).`,
        };
      },
    },
    {
      cat: 'Bayraklar: CF / ZF / OF (Modül 5)',
      build: () => {
        const isZeroWrap = randInt(0, 1) === 1;
        if (isZeroWrap) {
          const a = randInt(200, 250);
          const b = 256 - a;
          const code = `mov al, ${a}\nadd al, ${b}`;
          return {
            category: 'Bayraklar: CF / ZF / OF (Modül 5)',
            moduleLabel: 'Modül 5',
            title: '8-bit toplam 256 olunca AL, CF ve ZF ne olur?',
            code,
            askTargets: ['AL', 'CF', 'ZF'],
            explanation: `${a} + ${b} = 256 = 1 0000 0000b. 8-bit AL = 0 olur; taşan 9. bit CF=1 yapar ve sonuç sıfır olduğu için ZF=1 yanar.`,
          };
        }
        const a = randInt(120, 127);
        const b = randInt(10, 30);
        const code = `mov al, ${a}\nadd al, ${b}`;
        return {
          category: 'Bayraklar: CF / ZF / OF (Modül 5)',
          moduleLabel: 'Modül 5',
          title: 'İki pozitif sayı 127 sınırını aşınca SF ve CF ne olur?',
          code,
          askTargets: ['AL', 'CF', 'SF'],
          explanation: `${a} + ${b} = ${a + b} (> 127, işaretli taşma OF=1). En sol bit 1 olduğu için SF=1, işaretsiz taşma olmadığı için CF=0.`,
        };
      },
    },
    {
      cat: 'CBW İşaret Genişletme (Modül 6)',
      build: () => {
        const n = randInt(4, 48);
        const low = (256 - n) & 0xff;
        const ax = 0xff00 | low;
        const code = `mov al, -${n}\ncbw`;
        return {
          category: 'CBW İşaret Genişletme (Modül 6)',
          moduleLabel: 'Modül 6',
          title: 'Negatif AL üzerinde CBW sonrası AL ve AX ne olur?',
          code,
          askTargets: ['AL', 'AX'],
          explanation: `AL = -${n} (${low.toString(16).toUpperCase().padStart(2, '0')}h) negatif olduğu için bit 7 = 1. CBW tüm AH bitlerini 1 yapar (AH = FFh), yani AX = ${ax.toString(16).toUpperCase()}h (${ax}).`,
        };
      },
    },
    {
      cat: 'CMP & CF/ZF (İşaretsiz)',
      build: () => {
        const a = randInt(2, 20);
        const mode = randInt(0, 2); // 0: less, 1: equal, 2: greater
        const b = mode === 0 ? a + randInt(1, 10) : mode === 1 ? a : Math.max(1, a - randInt(1, a - 1));
        const code = `mov al, ${a}\nmov bl, ${b}\ncmp al, bl`;
        return {
          category: 'CMP & CF/ZF (İşaretsiz)',
          moduleLabel: 'Modül 10',
          title: 'CMP sonrası AL, CF ve ZF ne olur?',
          code,
          askTargets: ['AL', 'CF', 'ZF'],
          explanation: `CMP dest değerini (AL=${a}) DEĞİŞTİRMEZ! ${a} - ${b}: ${
            a < b
              ? 'borç oluşur -> CF=1, ZF=0 (JC atlar).'
              : a === b
                ? 'fark sıfırdır -> CF=0, ZF=1 (JZ atlar).'
                : 'borç yok ve eşit değil -> CF=0, ZF=0 (JNC & JNZ).'
          }`,
        };
      },
    },
    {
      cat: 'CMP & SF (İşaretli)',
      build: () => {
        const val = randInt(-12, 12);
        const code = `mov al, ${val}\ncmp al, 0`;
        return {
          category: 'CMP & SF (İşaretli)',
          moduleLabel: 'Modül 10',
          title: 'İşaretli sayıda CMP AL, 0 -> SF ve ZF ne olur?',
          code,
          askTargets: ['ZF', 'SF'],
          explanation:
            val === 0
              ? 'Değer 0 olduğu için ZF=1, SF=0 (JZ atlar).'
              : val < 0
                ? `${val} negatif olduğu için bit 7 = 1 -> SF=1, ZF=0 (JS atlar).`
                : `${val} pozitif olduğu için bit 7 = 0 -> SF=0, ZF=0 (JNS atlar).`,
        };
      },
    },
    {
      cat: 'SHR Tek/Çift (CF)',
      build: () => {
        const n = randInt(3, 30);
        const code = `mov al, ${n}\nshr al, 1`;
        return {
          category: 'SHR Tek/Çift (CF)',
          moduleLabel: 'Modül 13',
          title: 'SHR AL, 1 sonrası AL ve CF ne olur?',
          code,
          askTargets: ['AL', 'CF'],
          explanation: `${n} sayısının en düşük biti ${n & 1} (${n % 2 === 0 ? 'çift -> CF=0' : 'tek -> CF=1'}). 1 bit sağa kayınca AL = ⌊${n}/2⌋ = ${n >> 1}.`,
        };
      },
    },
    {
      cat: 'NEG & İkiye Tümleyen',
      build: () => {
        const n = randInt(1, 15);
        const code = `mov al, -${n}\nneg al`;
        return {
          category: 'NEG & İkiye Tümleyen',
          moduleLabel: 'Modül 6',
          title: 'NEG AL ile negatif sayının işareti terslenince?',
          code,
          askTargets: ['AL', 'CF', 'SF'],
          explanation: `NEG (-${n}) = +${n}. İşaret pozitif olduğu için SF=0; orijinal sayı sıfırdan farklı olduğu için 8086'da NEG her zaman CF=1 yapar.`,
        };
      },
    },
    {
      cat: 'ADD / SUB Aritmetik',
      build: () => {
        const a = randInt(10, 30);
        const b = randInt(2, 9);
        const c = randInt(1, 5);
        const code = `mov al, ${a}\nsub al, ${b}\nadd al, ${c}\ninc al`;
        return {
          category: 'ADD / SUB Aritmetik',
          moduleLabel: 'Modül 6',
          title: 'Ardışık aritmetik komutlar sonrası AL ne olur?',
          code,
          askTargets: ['AL', 'ZF'],
          explanation: `AL = ${a} - ${b} + ${c} + 1 = ${a - b + c + 1}.`,
        };
      },
    },
    {
      cat: '8-bit / 16-bit MUL',
      build: () => {
        const n = randInt(3, 8);
        const isCube = randInt(0, 1) === 1;
        const code = isCube
          ? `mov al, ${n}\nmov bl, al\nmul bl\nmov bh, 0\nmul bx`
          : `mov al, ${n}\nmov bl, ${n + 2}\nmul bl`;
        return {
          category: '8-bit / 16-bit MUL',
          moduleLabel: 'Modül 6 / 13',
          title: isCube ? '16-bit MUL ile küp hesabı -> AX ne olur?' : '8-bit MUL sonrası AX ne olur?',
          code,
          askTargets: ['AX', 'AL'],
          explanation: isCube
            ? `İlk MUL: AX = ${n}×${n} = ${n * n}. İkinci 16-bit MUL BX: AX = ${n * n}×${n} = ${n * n * n} (AL = alt 8 bit = ${(n * n * n) & 0xff}).`
            : `8-bit MUL: AX = ${n} × ${n + 2} = ${n * (n + 2)} (AL = ${(n * (n + 2)) & 0xff}).`,
        };
      },
    },
    {
      cat: 'DIV Bölüm ve Kalan',
      build: () => {
        const n = randInt(12, 89);
        const code = `mov al, ${n}\nmov ah, 0\nmov bl, 10\ndiv bl`;
        const tens = Math.floor(n / 10);
        const ones = n % 10;
        const ax = (ones << 8) | tens;
        return {
          category: 'DIV Bölüm ve Kalan',
          moduleLabel: 'Modül 6 / 13',
          title: '10\'a bölme (DIV BL) sonrası AL ve AX ne olur?',
          code,
          askTargets: ['AL', 'AX'],
          explanation: `DIV BL -> Bölüm (onlar) AL = ${tens}, Kalan (birler) AH = ${ones}. Dolayısıyla AX = (AH × 256) + AL = ${ones * 256} + ${tens} = ${ax}.`,
        };
      },
    },
  ];

  const pool =
    categoryFilter === 'Tümü (Karışık)'
      ? generators
      : generators.filter((g) => g.cat === categoryFilter);
  const picked = pool[randInt(0, pool.length - 1)] ?? generators[0];
  const draft = picked.build();
  const truth = runGroundTruth(draft.code);

  return {
    id,
    ...draft,
    expected: {
      AL: truth.AL,
      AX: truth.AX,
      CF: truth.flags.CF,
      ZF: truth.flags.ZF,
      SF: truth.flags.SF,
    },
  };
}
