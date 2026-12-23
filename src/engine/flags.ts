import type { FlagsState, OperandSize } from './types';

export function maskForSize(size: OperandSize): number {
  return size === 8 ? 0xff : 0xffff;
}

export function signBitForSize(size: OperandSize): number {
  return size === 8 ? 0x80 : 0x8000;
}

export function toSigned(value: number, size: OperandSize): number {
  const mask = maskForSize(size);
  const v = value & mask;
  const signBit = signBitForSize(size);
  return (v & signBit) !== 0 ? v - (mask + 1) : v;
}

export function toUnsigned(value: number, size: OperandSize): number {
  return value & maskForSize(size);
}

export function computeParity(value: number): 0 | 1 {
  let low = value & 0xff;
  let ones = 0;
  for (let i = 0; i < 8; i++) {
    ones += low & 1;
    low >>= 1;
  }
  return ones % 2 === 0 ? 1 : 0;
}

export interface FlagUpdateResult {
  result: number;
  flags: FlagsState;
  reason: string;
}

export function computeAddFlags(
  aRaw: number,
  bRaw: number,
  size: OperandSize,
  mnemonic = 'ADD',
  carryIn = 0,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;
  const b = bRaw & mask;
  const full = a + b + carryIn;
  const result = full & mask;

  const CF: 0 | 1 = full > mask ? 1 : 0;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 = ((~(a ^ (b + carryIn)) & (a ^ result)) & signBit) !== 0 ? 1 : 0;
  const PF: 0 | 1 = computeParity(result);

  const reason =
    CF === 1
      ? `${mnemonic} ${a}, ${b} -> ${size}-bit taşma (elde) oluştu: CF=1, ZF=${ZF}, SF=${SF}`
      : ZF === 1
        ? `${mnemonic} ${a}, ${b} -> Sonuç 0 oldu: ZF=1, CF=0, SF=0`
        : `${mnemonic} ${a}, ${b} = ${result} -> CF=0, ZF=0, SF=${SF}`;

  return { result, flags: { CF, ZF, SF, OF, PF }, reason };
}

export function computeSubFlags(
  aRaw: number,
  bRaw: number,
  size: OperandSize,
  mnemonic: 'SUB' | 'SBB' | 'CMP' = 'SUB',
  borrowIn = 0,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;
  const b = bRaw & mask;
  const subtrahend = b + borrowIn;
  const result = (a - subtrahend) & mask;

  const CF: 0 | 1 = a < subtrahend ? 1 : 0;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 = (((a ^ subtrahend) & (a ^ result)) & signBit) !== 0 ? 1 : 0;
  const PF: 0 | 1 = computeParity(result);

  const signedA = toSigned(a, size);
  let reason: string;

  if (mnemonic === 'CMP') {
    if (b === 0) {
      if (ZF === 1) {
        reason = `CMP ${signedA}, 0 -> Değer sıfır: ZF=1, SF=0, CF=0`;
      } else if (SF === 1) {
        reason = `CMP ${signedA}, 0 -> İşaretli değer negatif (bit ${size - 1}=1): SF=1, ZF=0`;
      } else {
        reason = `CMP ${signedA}, 0 -> İşaretli değer pozitif: SF=0, ZF=0`;
      }
    } else if (ZF === 1) {
      reason = `CMP ${a}, ${b} -> İki değer eşit (${a} == ${b}): ZF=1, CF=0`;
    } else if (CF === 1) {
      reason = `CMP ${a}, ${b} -> ${a} - ${b} borç oluşturdu (${a} < ${b}): CF=1, ZF=0`;
    } else {
      reason = `CMP ${a}, ${b} -> Borç yok ve eşit değil (${a} > ${b}): CF=0, ZF=0`;
    }
  } else {
    if (ZF === 1) {
      reason = `${mnemonic} ${a}, ${b} -> Sonuç 0 oldu: ZF=1, CF=0, SF=0`;
    } else if (CF === 1) {
      reason = `${mnemonic} ${a}, ${b} -> Borç oluştu (${a} < ${subtrahend}): CF=1, SF=${SF}`;
    } else {
      reason = `${mnemonic} ${a}, ${b} = ${result} -> CF=0, ZF=0, SF=${SF}`;
    }
  }

  return { result, flags: { CF, ZF, SF, OF, PF }, reason };
}

export function computeIncDecFlags(
  aRaw: number,
  delta: 1 | -1,
  size: OperandSize,
  prevCF: 0 | 1,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;
  const result = (a + delta) & mask;
  const mnemonic = delta === 1 ? 'INC' : 'DEC';

  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 =
    delta === 1
      ? a === (signBit - 1)
        ? 1
        : 0
      : a === signBit
        ? 1
        : 0;

  const reason = `${mnemonic} (${a} -> ${result}) -> ZF=${ZF}, SF=${SF} (CF=${prevCF} korunur)`;
  return { result, flags: { CF: prevCF, ZF, SF, OF, PF: computeParity(result) }, reason };
}

export function computeNegFlags(aRaw: number, size: OperandSize): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;
  const result = (-a) & mask;

  const CF: 0 | 1 = a !== 0 ? 1 : 0;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 = a === signBit ? 1 : 0;

  const signedBefore = toSigned(a, size);
  const signedAfter = toSigned(result, size);
  const reason = `NEG (${signedBefore} -> ${signedAfter}) -> İkiye tümleyen alındı: CF=${CF}, ZF=${ZF}, SF=${SF}`;
  return { result, flags: { CF, ZF, SF, OF, PF: computeParity(result) }, reason };
}

export function computeLogicFlags(
  resultRaw: number,
  size: OperandSize,
  mnemonic: string,
  aRaw: number,
  bRaw: number,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const result = resultRaw & mask;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const reason = `${mnemonic} ${aRaw & mask}, ${bRaw & mask} -> Sonuç=${result}: ZF=${ZF}, SF=${SF}, CF=0, OF=0`;
  return { result, flags: { CF: 0, ZF, SF, OF: 0, PF: computeParity(result) }, reason };
}

export function computeShrFlags(
  aRaw: number,
  count: number,
  size: OperandSize,
  prevFlags: FlagsState,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;

  if (count === 0) {
    return {
      result: a,
      flags: { ...prevFlags },
      reason: `SHR count=0 -> Flagler değişmedi`,
    };
  }

  let val = a;
  let lastBitOut: 0 | 1 = 0;
  for (let i = 0; i < count; i++) {
    lastBitOut = (val & 1) as 0 | 1;
    val = val >>> 1;
  }
  const result = val & mask;
  const CF: 0 | 1 = lastBitOut;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 = count === 1 ? ((a & signBit) !== 0 ? 1 : 0) : prevFlags.OF;

  const parityNote =
    count === 1
      ? CF === 0
        ? 'En düşük bit 0 idi (çift sayı)'
        : 'En düşük bit 1 idi (tek sayı)'
      : `Son çıkan bit ${CF}`;
  const reason = `SHR ${a}, ${count} (sonuç=${result}) -> ${parityNote}: CF=${CF}, ZF=${ZF}`;

  return { result, flags: { CF, ZF, SF, OF }, reason };
}

export function computeShlFlags(
  aRaw: number,
  count: number,
  size: OperandSize,
  prevFlags: FlagsState,
): FlagUpdateResult {
  const mask = maskForSize(size);
  const signBit = signBitForSize(size);
  const a = aRaw & mask;

  if (count === 0) {
    return {
      result: a,
      flags: { ...prevFlags },
      reason: `SHL count=0 -> Flagler değişmedi`,
    };
  }

  let val = a;
  let lastBitOut: 0 | 1 = 0;
  for (let i = 0; i < count; i++) {
    lastBitOut = ((val & signBit) !== 0 ? 1 : 0) as 0 | 1;
    val = (val << 1) & mask;
  }
  const result = val & mask;
  const CF: 0 | 1 = lastBitOut;
  const ZF: 0 | 1 = result === 0 ? 1 : 0;
  const SF: 0 | 1 = (result & signBit) !== 0 ? 1 : 0;
  const msbAfter = (result & signBit) !== 0 ? 1 : 0;
  const OF: 0 | 1 = count === 1 ? ((msbAfter ^ CF) as 0 | 1) : prevFlags.OF;

  const reason = `SHL ${a}, ${count} (sonuç=${result}) -> Taşan MSB=${CF}: CF=${CF}, ZF=${ZF}, SF=${SF}`;
  return { result, flags: { CF, ZF, SF, OF }, reason };
}
