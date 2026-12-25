import {
  REP_PREFIXES,
  isInstruction,
  isReg16,
  isReg8,
  isRegister,
  isReservedKeyword,
} from './keywords';
import type {
  Diagnostic,
  Operand,
  OperandSize,
  RepPrefix,
  SourceLine,
  Token,
} from './types';

export interface ParsedDataDecl {
  name: string | null;
  elementSize: 1 | 2 | 4 | 8 | 10;
  bytes: number[];
  count: number;
  isString: boolean;
  hasDollarTerminator: boolean;
  line: number;
}

export interface ParsedInstruction {
  mnemonic: string;
  repPrefix?: RepPrefix;
  rawOperandGroups: Token[][];
  operands: Operand[];
  line: number;
  macroDefLine?: number;
  macroName?: string;
  raw: string;
}

export interface ParsedLabel {
  name: string;
  key: string;
  instructionIndex: number;
  line: number;
  macroName?: string;
  macroDefLine?: number;
}

export interface ParsedProc {
  name: string;
  key: string;
  startIndex: number;
  endIndex: number;
  startLine: number;
  endLine: number;
}

export interface ParseResult {
  hasModelSmall: boolean;
  hasStack: boolean;
  stackSize: number;
  hasDataSegment: boolean;
  hasCodeSegment: boolean;
  hasFullSegment: boolean;
  hasAssume: boolean;
  segmentsDefined: string[];
  dataSegmentAliases: string[];
  directivesUsed: string[];
  entryLabel: string | null;
  dataDecls: ParsedDataDecl[];
  instructions: ParsedInstruction[];
  labels: ParsedLabel[];
  procedures: ParsedProc[];
  diagnostics: Diagnostic[];
}

type SegmentKind = 'NONE' | 'DATA' | 'CODE' | 'STACK';

function dataDirSize(word: string): 1 | 2 | 4 | 8 | 10 | null {
  switch (word.toUpperCase()) {
    case 'DB':
      return 1;
    case 'DW':
      return 2;
    case 'DD':
      return 4;
    case 'DQ':
      return 8;
    case 'DT':
      return 10;
    default:
      return null;
  }
}

function parseSignedNumberAt(
  tokens: Token[],
  index: number,
): { value: number; nextIndex: number } | null {
  if (index >= tokens.length) return null;
  let sign = 1;
  let idx = index;
  if (tokens[idx].type === 'MINUS') {
    sign = -1;
    idx++;
  } else if (tokens[idx].type === 'PLUS') {
    idx++;
  }
  if (idx < tokens.length && tokens[idx].type === 'NUMBER') {
    return {
      value: sign * (tokens[idx].numericValue ?? 0),
      nextIndex: idx + 1,
    };
  }
  return null;
}

function pushDataItemValue(
  bytes: number[],
  val: number,
  elementSize: 1 | 2 | 4 | 8 | 10,
): void {
  let rem = Math.trunc(val);
  for (let b = 0; b < elementSize; b++) {
    bytes.push(rem & 0xff);
    rem = Math.floor(rem / 256);
  }
}

function parseDataItems(
  tokens: Token[],
  startIdx: number,
  endIdx: number,
  elementSize: 1 | 2 | 4 | 8 | 10,
  lineNum: number,
  diagnostics: Diagnostic[],
): { bytes: number[]; count: number; isString: boolean; hasDollar: boolean } {
  const bytes: number[] = [];
  let count = 0;
  let isString = false;
  let hasDollar = false;

  let i = startIdx;
  while (i < endIdx) {
    const tok = tokens[i];

    // Check for `N dup(...)`
    if (
      tok.type === 'NUMBER' &&
      i + 1 < endIdx &&
      tokens[i + 1].type === 'IDENTIFIER' &&
      tokens[i + 1].value.toUpperCase() === 'DUP'
    ) {
      const repeatCount = tok.numericValue ?? 0;
      if (repeatCount < 0 || repeatCount > 2048) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: tok.col,
          title: 'Geçersiz DUP tekrar sayısı',
          message: `${lineNum}. satırda DUP tekrar sayısı (${repeatCount}) desteklenen aralık dışında (0-2048).`,
          suggestion: 'Örneğin 5 dup(?) veya 4 dup(0) şeklinde yazın.',
        });
        break;
      }

      if (i + 2 >= endIdx || tokens[i + 2].type !== 'LPAREN') {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: tokens[i + 1].col,
          title: 'DUP sonrası parantez eksik',
          message: `${lineNum}. satırda 'dup' sonrasında '(' bekleniyor.`,
          suggestion: 'Örneğin: reversed db 5 dup(?)',
        });
        break;
      }

      // Find matching ')'
      let depth = 0;
      let closeIdx = -1;
      for (let k = i + 2; k < endIdx; k++) {
        if (tokens[k].type === 'LPAREN') depth++;
        else if (tokens[k].type === 'RPAREN') {
          depth--;
          if (depth === 0) {
            closeIdx = k;
            break;
          }
        }
      }

      if (closeIdx === -1) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: tokens[i + 2].col,
          title: 'Kapatılmamış DUP parantezi',
          message: `${lineNum}. satırdaki DUP parantezi ')' ile kapatılmamış.`,
          suggestion: 'Parantezi kapatın: 5 dup(?)',
        });
        break;
      }

      const inner = parseDataItems(
        tokens,
        i + 3,
        closeIdx,
        elementSize,
        lineNum,
        diagnostics,
      );
      for (let r = 0; r < repeatCount; r++) {
        bytes.push(...inner.bytes);
        count += inner.count;
      }
      if (inner.isString) isString = true;
      if (inner.hasDollar) hasDollar = true;

      i = closeIdx + 1;
      if (i < endIdx && tokens[i].type === 'COMMA') i++;
      continue;
    }

    // Question mark `?` (uninitialized -> 0)
    if (tok.type === 'QUESTION') {
      pushDataItemValue(bytes, 0, elementSize);
      count++;
      i++;
      if (i < endIdx && tokens[i].type === 'COMMA') i++;
      continue;
    }

    // String literal
    if (tok.type === 'STRING') {
      if (tok.value.length > 0) {
        isString = true;
      }
      if (tok.value.includes('$')) {
        hasDollar = true;
      }
      if (elementSize === 1) {
        for (let c = 0; c < tok.value.length; c++) {
          bytes.push(tok.value.charCodeAt(c) & 0xff);
          count++;
        }
      } else {
        // 16-bit string char literal
        if (tok.value.length === 1) {
          pushDataItemValue(bytes, tok.value.charCodeAt(0), 2);
          count++;
        } else {
          for (let c = 0; c < tok.value.length; c++) {
            pushDataItemValue(bytes, tok.value.charCodeAt(c), 2);
            count++;
          }
        }
      }
      i++;
      if (i < endIdx && tokens[i].type === 'COMMA') i++;
      continue;
    }

    // Signed or unsigned number
    const numParsed = parseSignedNumberAt(tokens, i);
    if (numParsed) {
      if (elementSize === 1 && (numParsed.value < -128 || numParsed.value > 255)) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: lineNum,
          col: tok.col,
          title: `DB (8-bit) sınırı aşıldı: ${numParsed.value}`,
          message: `8-bit DB yalnızca -128..255 arası değer tutabilir (${numParsed.value} tek byte'a sığmaz!).`,
          suggestion: 'Daha büyük sayılar için `dw` (16-bit: -32768..65535) kullanın.',
        });
      } else if (elementSize === 2 && (numParsed.value < -32768 || numParsed.value > 65535)) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: lineNum,
          col: tok.col,
          title: `DW (16-bit) sınırı aşıldı: ${numParsed.value}`,
          message: `16-bit DW yalnızca -32768..65535 arası değer tutabilir (${numParsed.value} bir word'e sığmaz!).`,
          suggestion: '32-bit değerler için `dd` kullanın veya değeri 16-bit aralığında tutun.',
        });
      }
      pushDataItemValue(bytes, numParsed.value, elementSize);
      count++;
      i = numParsed.nextIndex;
      if (i < endIdx && tokens[i].type === 'COMMA') i++;
      continue;
    }

    diagnostics.push({
      code: 'SYNTAX_ERROR',
      severity: 'error',
      line: lineNum,
      col: tok.col,
      title: 'Geçersiz veri tanımı değeri',
      message: `${lineNum}. satırdaki '${tok.value}' bir veri değeri olarak çözümlenemedi.`,
      suggestion: "Sayı (ör. 5, -3, 30h), metin ('Result: $'), '?' veya 'N dup(?)' kullanın.",
    });
    break;
  }

  return { bytes, count, isString, hasDollar };
}

function splitOperandTokenGroups(tokens: Token[], startIdx: number): Token[][] {
  if (startIdx >= tokens.length) return [];
  const groups: Token[][] = [];
  let current: Token[] = [];
  for (let i = startIdx; i < tokens.length; i++) {
    if (tokens[i].type === 'COMMA') {
      groups.push(current);
      current = [];
    } else {
      current.push(tokens[i]);
    }
  }
  groups.push(current);
  return groups;
}

export function parseOperandTokens(
  group: Token[],
  lineNum: number,
  diagnostics: Diagnostic[],
): Operand | null {
  if (group.length === 0) {
    diagnostics.push({
      code: 'SYNTAX_ERROR',
      severity: 'error',
      line: lineNum,
      title: 'Eksik operand',
      message: `${lineNum}. satırda virgül sonrası operand boş bırakılmış.`,
      suggestion: 'Komutun beklediği kaynağı/hedefi yazın.',
    });
    return null;
  }

  const display = group.map((t) => t.value).join(' ');

  // 1. @data
  if (group.length === 1 && group[0].type === 'AT_DATA') {
    return { kind: 'dataSeg' };
  }

  // 2. Single register
  if (group.length === 1 && group[0].type === 'IDENTIFIER' && isRegister(group[0].value)) {
    const reg = group[0].value.toUpperCase();
    return {
      kind: 'register',
      reg: reg as any,
      size: isReg8(reg) ? 8 : 16,
    };
  }

  // 3. Single-character string as immediate ('0', 'A', '$', etc.)
  if (group.length === 1 && group[0].type === 'STRING') {
    if (group[0].value.length === 1) {
      return {
        kind: 'immediate',
        value: group[0].value.charCodeAt(0),
      };
    }
    diagnostics.push({
      code: 'INVALID_OPERAND',
      severity: 'error',
      line: lineNum,
      col: group[0].col,
      title: 'Çok karakterli metin doğrudan operand olamaz',
      message: `'${group[0].value}' komuta doğrudan verilemez.`,
      suggestion: "Metni .data bölümünde tanımlayıp 'mov dx, offset mesaj' ile kullanın.",
    });
    return null;
  }

  // 4. Pure signed/unsigned immediate number (e.g., 5, -1, 30h)
  const pureNum = parseSignedNumberAt(group, 0);
  if (pureNum && pureNum.nextIndex === group.length) {
    return {
      kind: 'immediate',
      value: pureNum.value,
    };
  }

  // 5. `offset var` or `offset var + 4` or `offset var - 2`
  if (group[0].type === 'IDENTIFIER' && group[0].value.toUpperCase() === 'OFFSET') {
    if (group.length < 2 || group[1].type !== 'IDENTIFIER') {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: lineNum,
        col: group[0].col,
        title: 'OFFSET sonrası değişken adı eksik',
        message: `${lineNum}. satırda 'offset' sonrasında bir değişken adı bekleniyor.`,
        suggestion: 'Örneğin: mov dx, offset msg veya mov di, offset reversed + 4',
      });
      return null;
    }
    const symName = group[1].value;
    let disp = 0;
    let idx = 2;
    while (idx < group.length) {
      const signTok = group[idx];
      if (signTok.type !== 'PLUS' && signTok.type !== 'MINUS') {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: signTok.col,
          title: 'OFFSET ifadesinde sözdizimi hatası',
          message: `offset ${symName} sonrasında '+' veya '-' beklenirken '${signTok.value}' bulundu.`,
          suggestion: 'Örneğin: mov di, offset reversed + 4',
        });
        return null;
      }
      const numTok = group[idx + 1];
      if (!numTok || numTok.type !== 'NUMBER') {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: signTok.col,
          title: 'OFFSET kaydırma sayısı eksik',
          message: `'${signTok.value}' sonrasında sabit bir sayı bekleniyor.`,
          suggestion: 'Örneğin: offset reversed + 4',
        });
        return null;
      }
      disp += signTok.type === 'PLUS' ? (numTok.numericValue ?? 0) : -(numTok.numericValue ?? 0);
      idx += 2;
    }

    return {
      kind: 'immediate',
      value: disp, // Assembler adds symbol.offset
      isOffset: true,
      symbolName: symName,
    };
  }

  // 6. Optional size prefix: `byte ptr ...` or `word ptr ...`
  let explicitSize: OperandSize | undefined;
  let idx = 0;
  if (
    group.length >= 3 &&
    group[0].type === 'IDENTIFIER' &&
    (group[0].value.toUpperCase() === 'BYTE' || group[0].value.toUpperCase() === 'WORD') &&
    group[1].type === 'IDENTIFIER' &&
    group[1].value.toUpperCase() === 'PTR'
  ) {
    explicitSize = group[0].value.toUpperCase() === 'BYTE' ? 8 : 16;
    idx = 2;
  }

  // Optional `SHORT` prefix on jumps: `jmp short done`
  if (
    explicitSize === undefined &&
    group.length === 2 &&
    group[0].type === 'IDENTIFIER' &&
    group[0].value.toUpperCase() === 'SHORT' &&
    group[1].type === 'IDENTIFIER'
  ) {
    return {
      kind: 'label',
      name: group[1].value,
      key: group[1].value.toLowerCase(),
    };
  }

  // 7. Memory expressions: `[SI]`, `[DI]`, `[BX+SI+2]`, `numbers[SI]`, `cube[DI]`, `byte ptr [SI]`, `num1`, `numbers+2`
  const rest = group.slice(idx);
  const hasBrackets = rest.some((t) => t.type === 'LBRACKET' || t.type === 'RBRACKET');

  if (hasBrackets || explicitSize !== undefined) {
    let symbolName: string | undefined;
    let baseReg: 'BX' | 'BP' | undefined;
    let indexReg: 'SI' | 'DI' | undefined;
    let displacement = 0;

    let cursor = 0;
    // Optional leading symbol before '[': `numbers[si]`
    if (
      cursor < rest.length &&
      rest[cursor].type === 'IDENTIFIER' &&
      !isRegister(rest[cursor].value)
    ) {
      symbolName = rest[cursor].value;
      cursor++;
    }

    // If explicitSize on bare symbol: `byte ptr num1`
    if (!hasBrackets && symbolName && cursor === rest.length) {
      return {
        kind: 'memory',
        size: explicitSize,
        symbolName,
        baseOffset: 0,
        displacement: 0,
        display,
      };
    }

    // Optional displacement before '[' e.g. `numbers + 2` (without brackets)
    if (!hasBrackets && symbolName) {
      while (cursor < rest.length) {
        const s = rest[cursor];
        const n = rest[cursor + 1];
        if ((s.type === 'PLUS' || s.type === 'MINUS') && n?.type === 'NUMBER') {
          displacement += s.type === 'PLUS' ? (n.numericValue ?? 0) : -(n.numericValue ?? 0);
          cursor += 2;
        } else {
          break;
        }
      }
      if (cursor === rest.length) {
        return {
          kind: 'memory',
          size: explicitSize,
          symbolName,
          baseOffset: 0,
          displacement,
          display,
        };
      }
    }

    // Expect '[' ... ']'
    if (cursor >= rest.length || rest[cursor].type !== 'LBRACKET') {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: lineNum,
        col: rest[cursor]?.col ?? group[0].col,
        title: 'Geçersiz bellek adresi ifadesi',
        message: `'${display}' geçerli bir 8086 bellek adresi değil.`,
        suggestion: 'Örneğin: [si], [di], [bx], numbers[si], byte ptr [si] kullanın.',
      });
      return null;
    }

    const rBracketIdx = rest.findIndex((t, pos) => pos > cursor && t.type === 'RBRACKET');
    if (rBracketIdx === -1) {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: lineNum,
        col: rest[cursor].col,
        title: 'Kapatılmamış köşeli parantez',
        message: `${lineNum}. satırda '[' parantezi ']' ile kapatılmamış.`,
        suggestion: 'Köşeli parantezi kapatın (örneğin [si]).',
      });
      return null;
    }

    const inside = rest.slice(cursor + 1, rBracketIdx);
    if (inside.length === 0) {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: lineNum,
        col: rest[cursor].col,
        title: 'Boş bellek adresi',
        message: `${lineNum}. satırda '[]' içi boş bırakılmış.`,
        suggestion: 'İçine SI, DI, BX veya bir değişken adı yazın.',
      });
      return null;
    }

    // Parse terms inside brackets separated by + or -
    let termSign = 1;
    let k = 0;
    while (k < inside.length) {
      const t = inside[k];
      if (t.type === 'PLUS') {
        termSign = 1;
        k++;
        continue;
      }
      if (t.type === 'MINUS') {
        termSign = -1;
        k++;
        continue;
      }
      if (t.type === 'NUMBER') {
        displacement += termSign * (t.numericValue ?? 0);
        termSign = 1;
        k++;
        continue;
      }
      if (t.type === 'IDENTIFIER') {
        const up = t.value.toUpperCase();
        if (up === 'BX' || up === 'BP') {
          if (termSign < 0 || baseReg) {
            diagnostics.push({
              code: 'INVALID_OPERAND',
              severity: 'error',
              line: lineNum,
              col: t.col,
              title: 'Geçersiz taban register kombinasyonu',
              message: `8086 bellek adresinde '${up}' bu şekilde kullanılamaz.`,
              suggestion: 'Geçerli adresleme: [bx], [si], [di], [bx+si], [bx+di].',
            });
            return null;
          }
          baseReg = up;
        } else if (up === 'SI' || up === 'DI') {
          if (termSign < 0 || indexReg) {
            diagnostics.push({
              code: 'INVALID_OPERAND',
              severity: 'error',
              line: lineNum,
              col: t.col,
              title: 'Geçersiz indeks register kombinasyonu',
              message: `8086 bellek adresinde '${up}' bu şekilde kullanılamaz.`,
              suggestion: 'Geçerli adresleme: [si], [di], [bx+si], [bx+di].',
            });
            return null;
          }
          indexReg = up;
        } else if (isRegister(up)) {
          diagnostics.push({
            code: 'INVALID_OPERAND',
            severity: 'error',
            line: lineNum,
            col: t.col,
            title: 'Bu register bellek adresi olarak kullanılamaz',
            message: `8086 mimarisinde [${up}] geçersizdir; bellek adreslemesinde yalnızca BX, BP, SI ve DI kullanılabilir.`,
            suggestion: `Adresi SI, DI veya BX registerına taşıyıp [si], [di] veya [bx] şeklinde erişin.`,
          });
          return null;
        } else {
          // Variable name inside brackets: `[numbers + si]`
          if (symbolName) {
            diagnostics.push({
              code: 'SYNTAX_ERROR',
              severity: 'error',
              line: lineNum,
              col: t.col,
              title: 'Birden fazla sembol adı',
              message: `Bellek ifadesinde birden fazla değişken kullanılamaz: '${display}'.`,
              suggestion: 'Tek bir dizi/değişken adı kullanın (örneğin numbers[si]).',
            });
            return null;
          }
          symbolName = t.value;
        }
        termSign = 1;
        k++;
        continue;
      }

      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: lineNum,
        col: t.col,
        title: 'Geçersiz bellek ifadesi',
        message: `Bellek adresi içindeki '${t.value}' geçersiz.`,
        suggestion: 'Örneğin: [si], [di], [bx+2], numbers[si].',
      });
      return null;
    }

    // Optional trailing + N / - N after ']' e.g. `[si] + 1`
    let after = rBracketIdx + 1;
    while (after < rest.length) {
      const s = rest[after];
      const n = rest[after + 1];
      if ((s.type === 'PLUS' || s.type === 'MINUS') && n?.type === 'NUMBER') {
        displacement += s.type === 'PLUS' ? (n.numericValue ?? 0) : -(n.numericValue ?? 0);
        after += 2;
      } else {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: s.col,
          title: 'Bellek ifadesi sonunda beklenmeyen token',
          message: `'${display}' ifadesindeki '${s.value}' çözümlenemedi.`,
          suggestion: 'Bellek ifadesini [si], [di+2] veya numbers[si] şeklinde yazın.',
        });
        return null;
      }
    }

    return {
      kind: 'memory',
      size: explicitSize,
      symbolName,
      baseOffset: 0,
      baseReg,
      indexReg,
      displacement,
      display,
    };
  }

  // 8. `var + N` or `var - N` (direct memory with displacement)
  if (
    group.length >= 3 &&
    group[0].type === 'IDENTIFIER' &&
    !isRegister(group[0].value) &&
    (group[1].type === 'PLUS' || group[1].type === 'MINUS')
  ) {
    const symbolName = group[0].value;
    let disp = 0;
    let c = 1;
    while (c < group.length) {
      const s = group[c];
      const n = group[c + 1];
      if ((s.type === 'PLUS' || s.type === 'MINUS') && n?.type === 'NUMBER') {
        disp += s.type === 'PLUS' ? (n.numericValue ?? 0) : -(n.numericValue ?? 0);
        c += 2;
      } else {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: s.col,
          title: 'Geçersiz adres ifadesi',
          message: `'${display}' ifadesi çözümlenemedi.`,
          suggestion: 'Örneğin: numbers + 2 veya offset reversed + 4',
        });
        return null;
      }
    }
    return {
      kind: 'memory',
      symbolName,
      baseOffset: 0,
      displacement: disp,
      display,
    };
  }

  // 9. Single identifier -> could be a label (for jumps/CALL) OR a direct variable (for MOV/ADD/etc.)
  // Mark as `label` here; the assembler resolves whether it's a data variable or code label!
  if (group.length === 1 && group[0].type === 'IDENTIFIER') {
    return {
      kind: 'label',
      name: group[0].value,
      key: group[0].value.toLowerCase(),
    };
  }

  diagnostics.push({
    code: 'SYNTAX_ERROR',
    severity: 'error',
    line: lineNum,
    col: group[0].col,
    title: 'Tanınmayan operand',
    message: `${lineNum}. satırdaki '${display}' geçerli bir 8086 operandı değil.`,
    suggestion: 'Register (AL, AX, SI...), sayı (5, 30h), değişken adı veya [SI] gibi bellek ifadesi kullanın.',
  });
  return null;
}

export function parseLines(lines: SourceLine[]): ParseResult {
  const diagnostics: Diagnostic[] = [];
  let hasModelSmall = false;
  let hasStack = false;
  let stackSize = 0x100;
  let hasDataSegment = false;
  let hasCodeSegment = false;
  let hasFullSegment = false;
  let hasAssume = false;
  const segmentsDefined: string[] = [];
  const dataSegmentAliases: string[] = [];
  const directivesUsed = new Set<string>();
  let entryLabel: string | null = null;

  const dataDecls: ParsedDataDecl[] = [];
  const instructions: ParsedInstruction[] = [];
  const labels: ParsedLabel[] = [];
  const procedures: ParsedProc[] = [];

  let segment: SegmentKind = 'NONE';
  let openSegmentName: string | null = null;
  let openProc: { name: string; key: string; startIndex: number; startLine: number } | null = null;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const toks = line.tokens;
    if (toks.length === 0) continue;

    // Directives: .model, .stack, .data, .code
    if (toks[0].type === 'DIRECTIVE') {
      const dir = toks[0].value.toLowerCase();
      directivesUsed.add(dir.toUpperCase());
      if (dir === '.model') {
        const modelArg = toks[1]?.type === 'IDENTIFIER' ? toks[1].value.toLowerCase() : '';
        if (
          modelArg === 'small' ||
          modelArg === 'tiny' ||
          modelArg === 'medium' ||
          modelArg === 'compact' ||
          modelArg === 'large' ||
          modelArg === 'huge'
        ) {
          if (modelArg === 'small') hasModelSmall = true;
        } else {
          diagnostics.push({
            code: 'SYNTAX_ERROR',
            severity: 'error',
            line: line.line,
            col: toks[0].col,
            title: 'Geçersiz .model direktifi',
            message: `${line.line}. satırda '.model' sonrasında bellek modeli eksik veya geçersiz.`,
            suggestion: 'Şablonun ilk satırına `.model small` yazın.',
          });
        }
        continue;
      }

      if (dir === '.stack') {
        hasStack = true;
        if (toks[1]?.type === 'NUMBER') {
          stackSize = toks[1].numericValue ?? 0x100;
        }
        continue;
      }

      if (dir === '.data') {
        hasDataSegment = true;
        segment = 'DATA';
        continue;
      }

      if (dir === '.code') {
        hasCodeSegment = true;
        segment = 'CODE';
        continue;
      }

      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: line.line,
        col: toks[0].col,
        title: 'Bilinmeyen direktif',
        message: `${line.line}. satırdaki '${toks[0].value}' direktifi desteklenmiyor.`,
        suggestion: 'Desteklenen direktifler: .model small, .stack 100h, .data, .code',
      });
      continue;
    }

    // Full Segment Definition: `<name> SEGMENT [PARA STACK ...]` (Slide 1 & Slide 6)
    if (
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'SEGMENT'
    ) {
      const segName = toks[0].value;
      const segUpper = segName.toUpperCase();
      hasFullSegment = true;
      directivesUsed.add('SEGMENT');
      segmentsDefined.push(segName);
      openSegmentName = segName;

      const headerTokensUpper = toks.slice(2).map((t) => t.value.toUpperCase());
      const isStackSeg =
        headerTokensUpper.includes('STACK') ||
        segUpper.includes('STACK') ||
        segUpper.startsWith('STSEG');

      if (isStackSeg) {
        hasStack = true;
        segment = 'STACK';
      } else if (segUpper.includes('DATA') || segUpper.startsWith('DTSEG')) {
        hasDataSegment = true;
        dataSegmentAliases.push(segName.toLowerCase());
        segment = 'DATA';
      } else if (segUpper.includes('CODE') || segUpper.startsWith('CDSEG')) {
        hasCodeSegment = true;
        segment = 'CODE';
      } else {
        // Peek ahead to detect data vs code segment
        let looksLikeData = false;
        for (let k = lineIdx + 1; k < lines.length; k++) {
          const lt = lines[k].tokens;
          if (
            lt.length >= 2 &&
            lt[1].type === 'IDENTIFIER' &&
            lt[1].value.toUpperCase() === 'ENDS'
          ) {
            break;
          }
          if (
            (lt[0]?.type === 'IDENTIFIER' && dataDirSize(lt[0].value) !== null) ||
            (lt.length >= 2 && lt[1].type === 'IDENTIFIER' && dataDirSize(lt[1].value) !== null)
          ) {
            looksLikeData = true;
            break;
          }
          if (lt[0]?.type === 'IDENTIFIER' && isInstruction(lt[0].value)) {
            break;
          }
        }
        if (looksLikeData) {
          hasDataSegment = true;
          dataSegmentAliases.push(segName.toLowerCase());
          segment = 'DATA';
        } else {
          hasCodeSegment = true;
          segment = 'CODE';
        }
      }
      continue;
    }

    // Full Segment close: `<name> ENDS`
    if (
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'ENDS'
    ) {
      directivesUsed.add('ENDS');
      openSegmentName = null;
      segment = 'NONE';
      continue;
    }

    // ASSUME CS:CODE, DS:DATA, SS:STACK (Slide 1 & Slide 6)
    if (toks[0].type === 'IDENTIFIER' && toks[0].value.toUpperCase() === 'ASSUME') {
      hasAssume = true;
      directivesUsed.add('ASSUME');
      for (let t = 1; t + 2 < toks.length; t++) {
        if (
          toks[t].type === 'IDENTIFIER' &&
          toks[t].value.toUpperCase() === 'DS' &&
          toks[t + 1].type === 'COLON' &&
          toks[t + 2].type === 'IDENTIFIER'
        ) {
          dataSegmentAliases.push(toks[t + 2].value.toLowerCase());
        }
      }
      continue;
    }

    // END [entryLabel]
    if (toks[0].type === 'IDENTIFIER' && toks[0].value.toUpperCase() === 'END') {
      directivesUsed.add('END');
      if (toks[1]?.type === 'IDENTIFIER') {
        entryLabel = toks[1].value;
      }
      // Everything after `end main` / `end start` is ignored in MASM/TASM
      break;
    }

    // Pseudo-opcodes with no runtime storage: ORG, ALIGN, EVEN (Slide 12)
    if (
      toks[0].type === 'IDENTIFIER' &&
      (toks[0].value.toUpperCase() === 'ORG' ||
        toks[0].value.toUpperCase() === 'ALIGN' ||
        toks[0].value.toUpperCase() === 'EVEN')
    ) {
      directivesUsed.add(toks[0].value.toUpperCase());
      continue;
    }

    // Inside STACK segment (Full Segment Definition: e.g. `DB 64 DUP(?)`)
    if (segment === 'STACK') {
      const sz = toks[0].type === 'IDENTIFIER' ? dataDirSize(toks[0].value) : null;
      if (sz !== null) {
        const parsedStack = parseDataItems(toks, 1, toks.length, sz, line.line, diagnostics);
        if (parsedStack.bytes.length > 0) {
          stackSize = Math.max(0x40, parsedStack.bytes.length);
        }
      }
      continue;
    }

    // Inside .data segment (or standalone DB/DW/DD/DQ/DT fragment in NONE mode)
    const firstDataSz = toks[0].type === 'IDENTIFIER' ? dataDirSize(toks[0].value) : null;
    const secondDataSz =
      toks.length >= 2 && toks[0].type === 'IDENTIFIER' && toks[1].type === 'IDENTIFIER'
        ? dataDirSize(toks[1].value)
        : null;

    if (
      segment === 'DATA' ||
      (segment === 'NONE' && (firstDataSz !== null || secondDataSz !== null))
    ) {
      let varName: string | null = null;
      let typeTokIdx = 0;

      if (firstDataSz !== null) {
        typeTokIdx = 0;
      } else if (secondDataSz !== null) {
        varName = toks[0].value;
        typeTokIdx = 1;
      } else {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: line.line,
          col: toks[0].col,
          title: '.data bölümünde geçersiz satır',
          message: `${line.line}. satırda değişken tanımı ('ad db ...' veya 'ad dw ...') bekleniyor.`,
          suggestion: "Veri tanımları için örneğin `num1 db 9` veya `cube dw 4 dup(?)` yazın; kodlar `.code` altına gelmelidir.",
        });
        continue;
      }

      if (varName && isReservedKeyword(varName)) {
        const upper = varName.toUpperCase();
        const isNegHint = upper === 'NEG';
        diagnostics.push({
          code: 'RESERVED_KEYWORD',
          severity: 'error',
          line: line.line,
          col: toks[0].col,
          title: `Ayrılmış komut/anahtar kelime değişken adı olamaz: '${varName}'`,
          message: isNegHint
            ? `'${varName}' bir 8086 aritmetik komut adıdır (işaret tersleme komutu NEG); değişken ismi olarak kullanılamaz!`
            : `'${varName}' 8086 dilinde ayrılmış bir komut, register veya direktif adıdır; değişken ismi olarak kullanılamaz.`,
          suggestion: isNegHint
            ? "Değişken adını 'negCount' veya 'negCnt' şeklinde değiştirin (PDF Exercise 5 ipucu)."
            : `Değişkene komut/register adı olmayan farklı bir isim verin (örneğin '${varName}Val').`,
        });
        continue;
      }

      const dirName = toks[typeTokIdx].value.toUpperCase();
      directivesUsed.add(dirName);
      if (toks.some((t) => t.type === 'IDENTIFIER' && t.value.toUpperCase() === 'DUP')) {
        directivesUsed.add('DUP');
      }
      const elementSize = dataDirSize(dirName) ?? 1;
      if (typeTokIdx + 1 >= toks.length) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: line.line,
          col: toks[typeTokIdx].col,
          title: 'Değişken başlangıç değeri eksik',
          message: `${line.line}. satırda '${toks[typeTokIdx].value}' sonrasında en az bir değer veya '?' olmalıdır.`,
          suggestion: `Örneğin: ${varName ?? 'val'} ${toks[typeTokIdx].value.toLowerCase()} 0`,
        });
        continue;
      }

      const parsedItems = parseDataItems(
        toks,
        typeTokIdx + 1,
        toks.length,
        elementSize,
        line.line,
        diagnostics,
      );

      dataDecls.push({
        name: varName,
        elementSize,
        bytes: parsedItems.bytes,
        count: parsedItems.count,
        isString: parsedItems.isString,
        hasDollarTerminator: parsedItems.hasDollar,
        line: line.line,
      });
      continue;
    }

    // In .code segment (or minimal snippet mode where segment === 'NONE')
    let idx = 0;

    // Pattern A (MASM): `<name> PROC [near|far]`
    // Pattern B (Slide 14): `PROC <name>`
    const isMasmProc =
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'PROC';
    const isPrefixProc =
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[0].value.toUpperCase() === 'PROC' &&
      toks[1].type === 'IDENTIFIER';

    if (isMasmProc || isPrefixProc) {
      const nameTok = isMasmProc ? toks[0] : toks[1];
      const procName = nameTok.value;
      if (isReservedKeyword(procName)) {
        diagnostics.push({
          code: 'RESERVED_KEYWORD',
          severity: 'error',
          line: line.line,
          col: nameTok.col,
          title: 'Ayrılmış kelime prosedür adı olamaz',
          message: `'${procName}' bir 8086 anahtar kelimesidir; prosedür adı olarak kullanılamaz.`,
          suggestion: 'Prosedüre farklı bir ad verin (örneğin myProc).',
        });
        continue;
      }
      if (openProc) {
        diagnostics.push({
          code: 'UNTERMINATED_PROC',
          severity: 'error',
          line: openProc.startLine,
          title: 'Kapatılmamış prosedür (ENDP eksik)',
          message: `'${openProc.name}' prosedürü kapatılmadan '${procName}' başlatılmış.`,
          suggestion: `'${openProc.name}' prosedürünün sonuna '${openProc.name} endp' ekleyin.`,
        });
      }
      openProc = {
        name: procName,
        key: procName.toLowerCase(),
        startIndex: instructions.length,
        startLine: line.line,
      };
      labels.push({
        name: procName,
        key: procName.toLowerCase(),
        instructionIndex: instructions.length,
        line: line.line,
        macroName: line.macroName,
        macroDefLine: line.macroDefLine,
      });
      continue;
    }

    // Pattern A (MASM): `<name> ENDP`
    // Pattern B (Slide 14): `ENDP` or `ENDP <name>`
    const isMasmEndp =
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'ENDP';
    const isStandaloneEndp =
      toks.length >= 1 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[0].value.toUpperCase() === 'ENDP';

    if (isMasmEndp || isStandaloneEndp) {
      const procName = isMasmEndp
        ? toks[0].value
        : toks[1]?.type === 'IDENTIFIER'
          ? toks[1].value
          : openProc?.name ?? '';
      if (!openProc) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: line.line,
          col: toks[0].col,
          title: 'Eşleşmeyen ENDP',
          message: `${line.line}. satırda açık bir PROC olmadan 'endp' bulundu.`,
          suggestion: `Üstte '${procName || 'main'} proc' tanımı olduğundan emin olun.`,
        });
      } else if (procName && openProc.key !== procName.toLowerCase()) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: line.line,
          col: toks[0].col,
          title: 'PROC / ENDP ad uyuşmazlığı',
          message: `Açık olan '${openProc.name}' prosedürü '${procName} endp' ile kapatılmaya çalışıldı.`,
          suggestion: `'${openProc.name} endp' yazın.`,
        });
        procedures.push({
          ...openProc,
          endIndex: instructions.length,
          endLine: line.line,
        });
        openProc = null;
      } else {
        procedures.push({
          ...openProc,
          endIndex: instructions.length,
          endLine: line.line,
        });
        openProc = null;
      }
      continue;
    }

    // Optional label(s) at start of line: `loop1:` or `loop1: mov al, [si]`
    while (
      idx + 1 < toks.length &&
      toks[idx].type === 'IDENTIFIER' &&
      toks[idx + 1].type === 'COLON'
    ) {
      const lblName = toks[idx].value;
      if (isReservedKeyword(lblName)) {
        diagnostics.push({
          code: 'RESERVED_KEYWORD',
          severity: 'error',
          line: line.line,
          col: toks[idx].col,
          title: 'Ayrılmış kelime etiket (label) adı olamaz',
          message: `'${lblName}' bir 8086 anahtar kelimesidir; etiket adı olarak kullanılamaz.`,
          suggestion: `Etikete farklı bir ad verin (örneğin '${lblName}Lbl:').`,
        });
      } else {
        labels.push({
          name: lblName,
          key: lblName.toLowerCase(),
          instructionIndex: instructions.length,
          line: line.line,
          macroName: line.macroName,
          macroDefLine: line.macroDefLine,
        });
      }
      idx += 2;
    }

    if (idx >= toks.length) continue;

    // Optional REP / REPE / REPZ / REPNE / REPNZ prefix for string ops
    let repPrefix: RepPrefix | undefined;
    if (
      toks[idx].type === 'IDENTIFIER' &&
      REP_PREFIXES.has(toks[idx].value.toUpperCase())
    ) {
      const pUp = toks[idx].value.toUpperCase();
      repPrefix =
        pUp === 'REP'
          ? 'REP'
          : pUp === 'REPE' || pUp === 'REPZ'
            ? 'REPE'
            : 'REPNE';
      idx++;
      if (idx >= toks.length) {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: line.line,
          col: toks[idx - 1].col,
          title: `${pUp} sonrası string komutu eksik`,
          message: `'${pUp}' önekini bir string komutu izlemelidir (MOVSB, STOSB, CMPSB, SCASB vb.).`,
          suggestion: 'Örneğin: rep movsb veya rep stosb',
        });
        continue;
      }
    }

    // Instruction mnemonic
    const mnTok = toks[idx];
    if (mnTok.type !== 'IDENTIFIER') {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: line.line,
        col: mnTok.col,
        title: 'Komut bekleniyor',
        message: `${line.line}. satırda 8086 komutu beklenirken '${mnTok.value}' bulundu.`,
        suggestion: 'Geçerli bir 8086 komutu (MOV, ADD, CMP, LOOP vb.) yazın.',
      });
      continue;
    }

    const mnemonic = mnTok.value.toUpperCase();
    if (!isInstruction(mnemonic)) {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: line.line,
        col: mnTok.col,
        title: `Bilinmeyen komut veya tanımlanmamış makro: '${mnTok.value}'`,
        message: `${line.line}. satırdaki '${mnTok.value}' geçerli bir 8086 komutu ya da tanımlı bir MACRO değil.`,
        suggestion:
          'Komutun yazımını kontrol edin. Eğer bu bir makro çağrısıysa, makronun çağrıdan önce (veya dosya başında) `MACRO ... ENDM` ile tanımlandığından emin olun.',
      });
      continue;
    }

    const rawGroups = splitOperandTokenGroups(toks, idx + 1);
    const operands: Operand[] = [];
    let operandFailed = false;
    for (const grp of rawGroups) {
      const parsedOp = parseOperandTokens(grp, line.line, diagnostics);
      if (!parsedOp) {
        operandFailed = true;
        break;
      }
      operands.push(parsedOp);
    }

    if (!operandFailed) {
      instructions.push({
        mnemonic,
        repPrefix,
        rawOperandGroups: rawGroups,
        operands,
        line: line.line,
        macroDefLine: line.macroDefLine,
        macroName: line.macroName,
        raw: line.raw.trim(),
      });
    }
  }

  if (openProc) {
    diagnostics.push({
      code: 'UNTERMINATED_PROC',
      severity: 'error',
      line: openProc.startLine,
      title: 'Kapatılmamış prosedür (ENDP eksik)',
      message: `'${openProc.name}' prosedürü için '${openProc.name} endp' satırı bulunamadı.`,
      suggestion: `Prosedürün sonuna '${openProc.name} endp' ekleyin.`,
    });
  }

  if (openSegmentName) {
    diagnostics.push({
      code: 'SYNTAX_ERROR',
      severity: 'error',
      line: lines[lines.length - 1]?.line ?? 1,
      title: `Kapatılmamış SEGMENT bloğu (ENDS eksik): '${openSegmentName}'`,
      message: `'${openSegmentName} SEGMENT' için kapanış '${openSegmentName} ENDS' satırı bulunamadı.`,
      suggestion: `Segment sonuna '${openSegmentName} ENDS' ekleyin.`,
    });
  }

  return {
    hasModelSmall,
    hasStack,
    stackSize,
    hasDataSegment,
    hasCodeSegment,
    hasFullSegment,
    hasAssume,
    segmentsDefined,
    dataSegmentAliases,
    directivesUsed: Array.from(directivesUsed),
    entryLabel,
    dataDecls,
    instructions,
    labels,
    procedures,
    diagnostics,
  };
}

export function isRegister16Operand(op: Operand): boolean {
  return op.kind === 'register' && isReg16(op.reg);
}
