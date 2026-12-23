import type { Diagnostic, SourceLine, Token } from './types';

export interface LexResult {
  lines: SourceLine[];
  diagnostics: Diagnostic[];
}

function parseNumberLiteral(raw: string): number | null {
  const lower = raw.toLowerCase();

  // 0x... style hex
  if (lower.startsWith('0x') && lower.length > 2) {
    const hexPart = lower.slice(2);
    if (/^[0-9a-f]+$/.test(hexPart)) {
      return parseInt(hexPart, 16);
    }
    return null;
  }

  // MASM hex suffix: 30h, 0Fh, 100h, 4Ch
  if (lower.endsWith('h') && lower.length > 1) {
    const hexPart = lower.slice(0, -1);
    if (/^[0-9][0-9a-f]*$/.test(hexPart)) {
      return parseInt(hexPart, 16);
    }
    return null;
  }

  // Binary suffix: 1010b
  if (lower.endsWith('b') && lower.length > 1) {
    const binPart = lower.slice(0, -1);
    if (/^[01]+$/.test(binPart)) {
      return parseInt(binPart, 2);
    }
    return null;
  }

  // Optional decimal suffix: 10d
  if (lower.endsWith('d') && lower.length > 1) {
    const decPart = lower.slice(0, -1);
    if (/^[0-9]+$/.test(decPart)) {
      return parseInt(decPart, 10);
    }
    return null;
  }

  if (/^[0-9]+$/.test(lower)) {
    return parseInt(lower, 10);
  }

  return null;
}

export function lexSource(source: string): LexResult {
  const rawLines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: SourceLine[] = [];
  const diagnostics: Diagnostic[] = [];

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const raw = rawLines[lineIdx];
    const lineNum = lineIdx + 1;
    const tokens: Token[] = [];
    let i = 0;

    while (i < raw.length) {
      const ch = raw[i];

      // Whitespace
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }

      // Comment
      if (ch === ';') {
        break;
      }

      const startCol = i + 1;

      // String literal ('...' or "...")
      if (ch === "'" || ch === '"') {
        const quote = ch;
        let j = i + 1;
        let strVal = '';
        let closed = false;
        while (j < raw.length) {
          if (raw[j] === quote) {
            // MASM escaped quote '' inside '...'
            if (j + 1 < raw.length && raw[j + 1] === quote) {
              strVal += quote;
              j += 2;
              continue;
            }
            closed = true;
            j++;
            break;
          }
          strVal += raw[j];
          j++;
        }
        if (!closed) {
          diagnostics.push({
            code: 'LEX_ERROR',
            severity: 'error',
            line: lineNum,
            col: startCol,
            title: 'Kapatılmamış metin (string)',
            message: `${lineNum}. satırdaki metin tırnağı (${quote}) kapatılmamış.`,
            suggestion: `Metnin sonuna kapanış ${quote} işaretini ekleyin (örneğin 'Result: $').`,
          });
          break;
        }
        tokens.push({
          type: 'STRING',
          value: strVal,
          line: lineNum,
          col: startCol,
          length: j - i,
        });
        i = j;
        continue;
      }

      // Single-character punctuation
      if (ch === ':') {
        tokens.push({ type: 'COLON', value: ':', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: 'COMMA', value: ',', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === '+') {
        tokens.push({ type: 'PLUS', value: '+', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === '-') {
        tokens.push({ type: 'MINUS', value: '-', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === '[') {
        tokens.push({ type: 'LBRACKET', value: '[', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === ']') {
        tokens.push({ type: 'RBRACKET', value: ']', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === '(') {
        tokens.push({ type: 'LPAREN', value: '(', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: 'RPAREN', value: ')', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }
      if (ch === '?') {
        tokens.push({ type: 'QUESTION', value: '?', line: lineNum, col: startCol, length: 1 });
        i++;
        continue;
      }

      // @data
      if (ch === '@') {
        let j = i + 1;
        while (j < raw.length && /[A-Za-z0-9_]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        if (word.toLowerCase() === '@data') {
          tokens.push({
            type: 'AT_DATA',
            value: word,
            line: lineNum,
            col: startCol,
            length: word.length,
          });
        } else {
          diagnostics.push({
            code: 'LEX_ERROR',
            severity: 'error',
            line: lineNum,
            col: startCol,
            title: 'Bilinmeyen özel sembol',
            message: `${lineNum}. satırdaki '${word}' sembolü tanınmıyor.`,
            suggestion: 'Veri segmenti adresi için @data kullanın.',
          });
        }
        i = j;
        continue;
      }

      // Directive (.model, .stack, .data, .code)
      if (ch === '.') {
        let j = i + 1;
        while (j < raw.length && /[A-Za-z0-9_]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        if (word.length === 1) {
          diagnostics.push({
            code: 'LEX_ERROR',
            severity: 'error',
            line: lineNum,
            col: startCol,
            title: 'Geçersiz nokta kullanımı',
            message: `${lineNum}. satırda tek başına '.' karakteri bulundu.`,
            suggestion: '.model, .stack, .data veya .code direktiflerinden birini yazın.',
          });
        } else {
          tokens.push({
            type: 'DIRECTIVE',
            value: word,
            line: lineNum,
            col: startCol,
            length: word.length,
          });
        }
        i = j;
        continue;
      }

      // Number (starts with 0-9)
      if (/[0-9]/.test(ch)) {
        let j = i + 1;
        while (j < raw.length && /[0-9A-Fa-fXxHhBbDd]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        const parsed = parseNumberLiteral(word);
        if (parsed === null) {
          diagnostics.push({
            code: 'LEX_ERROR',
            severity: 'error',
            line: lineNum,
            col: startCol,
            title: 'Geçersiz sayı sabiti',
            message: `${lineNum}. satırdaki '${word}' geçerli bir sayı değil.`,
            suggestion:
              'Onaltılık (hex) sayılar için sonuna h ekleyin ve harfle başlıyorsa başına 0 koyun (örn. 30h, 0Fh, 4Ch).',
          });
        } else {
          tokens.push({
            type: 'NUMBER',
            value: word,
            numericValue: parsed,
            line: lineNum,
            col: startCol,
            length: word.length,
          });
        }
        i = j;
        continue;
      }

      // Identifier (starts with letter or _)
      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < raw.length && /[A-Za-z0-9_]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        tokens.push({
          type: 'IDENTIFIER',
          value: word,
          line: lineNum,
          col: startCol,
          length: word.length,
        });
        i = j;
        continue;
      }

      // Unexpected character
      diagnostics.push({
        code: 'LEX_ERROR',
        severity: 'error',
        line: lineNum,
        col: startCol,
        title: 'Beklenmeyen karakter',
        message: `${lineNum}. satırda tanınmayan '${ch}' karakteri bulundu.`,
        suggestion: 'Bu karakteri kaldırın veya bir yorumun parçasıysa başına ";" ekleyin.',
      });
      i++;
    }

    if (tokens.length > 0) {
      lines.push({
        line: lineNum,
        tokens,
        raw,
      });
    }
  }

  return { lines, diagnostics };
}
