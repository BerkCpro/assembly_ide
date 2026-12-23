export interface ConceptDrillQuestion {
  id: string;
  moduleNumber: 0 | 1;
  moduleTag: string;
  topic: string;
  usesBadge: string;
  title: string;
  taskGoal: string;
  givenData: string;
  stepChecklist: string[];
  expectedSummary: string;
  inputType: 'text' | 'choice';
  choices?: string[];
  acceptedAnswers: string[];
  hint: string;
  explanation: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function toHex(val: number, pad: number): string {
  return val.toString(16).toUpperCase().padStart(pad, '0');
}

function toBin8(val: number): string {
  return (val & 0xff).toString(2).padStart(8, '0');
}

function formatBin8Spaced(val: number): string {
  const b = toBin8(val);
  return `${b.slice(0, 4)} ${b.slice(4)}`;
}

function normalizeAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function checkConceptAnswer(question: ConceptDrillQuestion, userInput: string): boolean {
  const raw = normalizeAnswer(userInput);
  if (!raw) return false;
  const compact = raw.replace(/\s+/g, '');
  return question.acceptedAnswers.some((ans) => {
    const norm = normalizeAnswer(ans);
    return raw === norm || compact === norm.replace(/\s+/g, '');
  });
}

const MOD0_TOPIC = 'Modül 0 — Sayı Sistemleri ve İşaretli Sayılar';
const MOD1_TOPIC = 'Modül 1 — 8086 Mimarisi, Segment:Offset, Little-Endian';

const CONCEPT_TEMPLATES: Array<() => Omit<ConceptDrillQuestion, 'id'>> = [
  // ── Modül 0 (4 templates) ─────────────────────────────────────────────────
  () => {
    const val = randInt(0x12, 0xf9);
    const hex = toHex(val, 2);
    const bin = toBin8(val);
    const hiNibble = bin.slice(0, 4);
    const loNibble = bin.slice(4);
    const hiHex = toHex((val >> 4) & 0xf, 1);
    const loHex = toHex(val & 0xf, 1);
    return {
      moduleNumber: 0,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD0_TOPIC,
      usesBadge: 'Hex → Binary',
      title: `Hex → Binary Dönüşümü (${hex}H)`,
      taskGoal: `Verilen 8-bit hexadecimal sayıyı 4-bit gruplama kullanarak binary (ikili) biçime çevir.`,
      givenData: `Hex sayı: \`${hex}H\``,
      stepChecklist: [
        `Sol basamağı (\`${hiHex}\`) 4 bit olarak yaz.`,
        `Sağ basamağı (\`${loHex}\`) 4 bit olarak yaz.`,
        'İki 4-bit grubu birleştir (boşluklu veya boşluksuz yazabilirsin).',
      ],
      expectedSummary: `8-bit binary değer (örn. \`0101 0100\`)`,
      inputType: 'text',
      acceptedAnswers: [bin, `${hiNibble} ${loNibble}`, `${bin}b`, `${hiNibble} ${loNibble}b`],
      hint: `\`${hiHex}\` = \`${hiNibble}\` ve \`${loHex}\` = \`${loNibble}\`.`,
      explanation: `Her hex basamak tam 4 bitte yazılır: \`${hiHex}\` → \`${hiNibble}\`, \`${loHex}\` → \`${loNibble}\`. Birleştirince \`${hex}H = ${hiNibble} ${loNibble} b\`.`,
    };
  },
  () => {
    const val = randInt(0x11, 0x7f);
    const hex = toHex(val, 2);
    const hi = (val >> 4) & 0xf;
    const lo = val & 0xf;
    return {
      moduleNumber: 0,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD0_TOPIC,
      usesBadge: 'Hex → Decimal',
      title: `Hex → Decimal Dönüşümü (${hex}H)`,
      taskGoal: `Verilen hexadecimal sayıyı onluk (decimal) sisteme çevir.`,
      givenData: `Hex sayı: \`${hex}H\` (üst basamak \`${toHex(hi, 1)} = ${hi}\`, alt basamak \`${toHex(lo, 1)} = ${lo}\`)`,
      stepChecklist: [
        `Üst basamağı 16 ile çarp: \`${hi} × 16 = ${hi * 16}\`.`,
        `Alt basamağı (\`${lo}\`) sonuca ekle.`,
        'Sadece onluk tam sayı yaz.',
      ],
      expectedSummary: `Onluk (decimal) tam sayı`,
      inputType: 'text',
      acceptedAnswers: [String(val)],
      hint: `\`${hi} × 16 + ${lo}\` işlemini hesapla.`,
      explanation: `\`${hex}H = (${hi} × 16) + ${lo} = ${hi * 16} + ${lo} = ${val}\`.`,
    };
  },
  () => {
    const isWord = randInt(0, 1) === 1;
    const num = isWord ? randInt(256, 999) : randInt(12, 255);
    const correct = isWord ? 'DW (2 Byte)' : 'DB (1 Byte)';
    return {
      moduleNumber: 0,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD0_TOPIC,
      usesBadge: 'Boyut Seçimi',
      title: `${num} Sayısı İçin En Küçük Uygun Direktif`,
      taskGoal: `İşaretsiz \`${num}\` sayısını bellekte saklamak için taşma olmadan en küçük uygun veri boyutunu seç.`,
      givenData: `Sayı: \`${num}\` (\`DB\`: 0–255 arası, \`DW\`: 0–65535 arası)`,
      stepChecklist: [
        `\`${num} <= 255\` koşulunu kontrol et.`,
        'Sığıyorsa `DB (1 Byte)`, sığmıyorsa `DW (2 Byte)` seç.',
      ],
      expectedSummary: `Doğru boyut seçeneği (\`DB\` veya \`DW\`)`,
      inputType: 'choice',
      choices: ['DB (1 Byte)', 'DW (2 Byte)'],
      acceptedAnswers: [correct],
      hint: `1 byte (8 bit) en fazla \`2^8 − 1 = 255\` tutabilir.`,
      explanation: isWord
        ? `\`${num} > 255\` olduğu için tek byte'a (\`DB\`) sığmaz! En az \`DW (2 Byte)\` (16-bit) gerekir.`
        : `\`${num} <= 255\` olduğu için tek byte (\`DB (1 Byte)\`) yeterlidir.`,
    };
  },
  () => {
    const mag = randInt(1, 15);
    const twos = (256 - mag) & 0xff;
    const hex = toHex(twos, 2);
    const magBin = toBin8(mag);
    const ones = (~mag) & 0xff;
    return {
      moduleNumber: 0,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD0_TOPIC,
      usesBadge: "Two's Complement",
      title: `8-bit Two's Complement: -${mag} Kaç Hex'tir?`,
      taskGoal: `İşaretli \`-${mag}\` sayısının 8-bit bellekte (Two's Complement) hangi hexadecimal değer olarak tutulduğunu bul.`,
      givenData: `Sayı: \`-${mag}\` (\`+${mag} = ${formatBin8Spaced(mag)} b\`)`,
      stepChecklist: [
        `\`+${mag}\` bitlerini tersle (1'e tümle): \`${formatBin8Spaced(ones)} b\`.`,
        'Sonuca `+1` ekle (2\'ye tümle).',
        '8-bit sonucu Hex olarak yaz (örn. `FFH`).',
      ],
      expectedSummary: `2 basamaklı hex değer (\`XXH\`)`,
      inputType: 'text',
      acceptedAnswers: [`${hex}H`, hex, `0x${hex}`],
      hint: `Hızlı yol: \`256 - ${mag} = ${twos}\` değerini hex'e çevir.`,
      explanation: `\`+${mag} = ${magBin.slice(0, 4)} ${magBin.slice(4)}\` → 1'e tümle: \`${formatBin8Spaced(ones)}\` → +1: \`${formatBin8Spaced(twos)} b = ${hex}H\`.`,
    };
  },

  // ── Modül 1 (4 templates) ─────────────────────────────────────────────────
  () => {
    const ah = randInt(0x10, 0x9f);
    const al = randInt(0x05, 0xfe);
    const ahHex = toHex(ah, 2);
    const alHex = toHex(al, 2);
    const axHex = `${ahHex}${alHex}`;
    return {
      moduleNumber: 1,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD1_TOPIC,
      usesBadge: 'AH/AL → AX',
      title: `AH=${ahHex}H ve AL=${alHex}H İken AX Kaçtır?`,
      taskGoal: `Üst byte (\`AH\`) ve alt byte (\`AL\`) verildiğinde 16-bit \`AX\` registerının birleşik hex değerini yaz.`,
      givenData: `\`AH = ${ahHex}H\`, \`AL = ${alHex}H\``,
      stepChecklist: [
        'Üst byte\'ı (`AH`) sola yaz.',
        'Alt byte\'ı (`AL`) hemen sağına ekle.',
        '4 basamaklı hex sonucu yaz (sonunda `H` olabilir).',
      ],
      expectedSummary: `\`AX\` 16-bit hex değeri (örn. \`1234H\`)`,
      inputType: 'text',
      acceptedAnswers: [`${axHex}H`, axHex, `0x${axHex}`],
      hint: `\`AX = AH (üst 2 hane) + AL (alt 2 hane)\`.`,
      explanation: `\`AX\` iki 8-bit parçanın birleşimidir: \`AH = ${ahHex}H\`, \`AL = ${alHex}H\` → \`AX = ${axHex}H\`.`,
    };
  },
  () => {
    const ah = randInt(0x12, 0x98);
    const al = randInt(0x10, 0xfe);
    const ahHex = toHex(ah, 2);
    const alHex = toHex(al, 2);
    const axHex = `${ahHex}${alHex}`;
    const askHigh = randInt(0, 1) === 1;
    const targetReg = askHigh ? 'AH' : 'AL';
    const targetHex = askHigh ? ahHex : alHex;
    const targetDec = askHigh ? ah : al;
    return {
      moduleNumber: 1,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD1_TOPIC,
      usesBadge: 'AX → AH/AL',
      title: `AX=${axHex}H İken ${targetReg} Kaçtır?`,
      taskGoal: `16-bit \`AX\` registerının değerinden \`${targetReg}\` parçasını oku.`,
      givenData: `\`AX = ${axHex}H\``,
      stepChecklist: [
        `\`AX\` değerini iki 2-haneli byte'a böl: \`${ahHex}H\` (üst) ve \`${alHex}H\` (alt).`,
        askHigh ? 'Üst byte olan `AH` değerini yaz.' : 'Alt byte olan `AL` değerini yaz.',
      ],
      expectedSummary: `\`${targetReg}\` değeri (hex veya dec)`,
      inputType: 'text',
      acceptedAnswers: [`${targetHex}H`, targetHex, `0x${targetHex}`, String(targetDec)],
      hint: askHigh ? 'İlk 2 hex hane `AH` içindedir.' : 'Son 2 hex hane `AL` içindedir.',
      explanation: `\`AX = ${axHex}H\` olduğunda \`AH = ${ahHex}H (${ah})\` ve \`AL = ${alHex}H (${al})\`.`,
    };
  },
  () => {
    const seg = randInt(0x10, 0x50) * 0x100; // 1000h..5000h step 0100h
    const off = randInt(0x0010, 0x03f0);
    const phys = seg * 0x10 + off;
    const segHex = toHex(seg, 4);
    const offHex = toHex(off, 4);
    const physHex = toHex(phys, 5);
    return {
      moduleNumber: 1,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD1_TOPIC,
      usesBadge: 'Segment:Offset',
      title: `Fiziksel Adres Hesabı (${segHex}:${offHex})`,
      taskGoal: `8086 formülüyle \`${segHex}:${offHex}\` mantıksal adresinin 20-bit fiziksel adresini hex olarak hesapla.`,
      givenData: `Segment = \`${segHex}H\`, Offset = \`${offHex}H\``,
      stepChecklist: [
        `Segmenti 10H ile çarp (sağa bir \`0\` ekle): \`${segHex}0H\`.`,
        `Üzerine Offset (\`${offHex}H\`) değerini ekle.`,
        '5 basamaklı fiziksel adresi hex yaz.',
      ],
      expectedSummary: `20-bit hex adres (örn. \`20150H\`)`,
      inputType: 'text',
      acceptedAnswers: [`${physHex}H`, physHex, `0x${physHex}`],
      hint: `\`${segHex}0H + ${offHex}H\` toplamını hesapla.`,
      explanation: `Fiziksel Adres = \`${segHex}H × 10H + ${offHex}H = ${segHex}0H + ${offHex}H = ${physHex}H\`.`,
    };
  },
  () => {
    const hi = randInt(0x11, 0x89);
    const lo = randInt(0x12, 0xef);
    const hiHex = toHex(hi, 2);
    const loHex = toHex(lo, 2);
    const wordHex = `${hiHex}${loHex}`;
    const askLowerAddr = randInt(0, 1) === 1;
    const targetHex = askLowerAddr ? loHex : hiHex;
    const otherHex = askLowerAddr ? hiHex : loHex;
    return {
      moduleNumber: 1,
      moduleTag: 'ÖN HAZIRLIK',
      topic: MOD1_TOPIC,
      usesBadge: 'Little-Endian',
      title: `Little-Endian: B DW ${wordHex}H (${askLowerAddr ? '[adres]' : '[adres+1]'})`,
      taskGoal: `16-bit \`${wordHex}H\` değeri belleğe Little-Endian sırasıyla yazıldığında ${askLowerAddr ? '**alt adreste** (`[adres]`)' : '**üst adreste** (`[adres+1]`)'} hangi byte bulunur?`,
      givenData: `\`B DW ${wordHex}H\` (üst byte: \`${hiHex}H\`, alt byte: \`${loHex}H\`)`,
      stepChecklist: [
        'Little-Endian kuralını hatırla: **küçük/alt byte → alt adres**.',
        `\`[adres]\` = \`${loHex}H\`, \`[adres+1]\` = \`${hiHex}H\`.`,
        'İstenen adresteki byte\'ı seç.',
      ],
      expectedSummary: askLowerAddr ? 'Alt adresteki byte' : 'Üst adresteki byte',
      inputType: 'choice',
      choices: [`${loHex}H`, `${hiHex}H`],
      acceptedAnswers: [`${targetHex}H`, targetHex],
      hint: `Little-Endian'da sayının sağdaki (\`${loHex}H\`) byte'ı ilk hücreye (\`[adres]\`) yerleşir.`,
      explanation: `\`${wordHex}H\` belleğe ters yazılır: \`[adres] = ${loHex}H\`, \`[adres+1] = ${hiHex}H\`. Dolayısıyla cevap \`${targetHex}H\` (\`${otherHex}H\` diğer hücrededir).`,
    };
  },
];

export const CONCEPT_TEMPLATE_COUNT = CONCEPT_TEMPLATES.length;

export function generateConceptDrill(
  moduleNumber: 0 | 1,
  templateIndex?: number,
): ConceptDrillQuestion {
  const start = moduleNumber === 0 ? 0 : 4;
  const offset = templateIndex !== undefined ? templateIndex % 4 : randInt(0, 3);
  const built = CONCEPT_TEMPLATES[start + offset]();
  return {
    id: `concept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...built,
  };
}
