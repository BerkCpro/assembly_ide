import { isReservedKeyword } from './keywords';
import type { Diagnostic, MacroInfo, SourceLine, Token } from './types';

interface MacroDef {
  name: string;
  key: string;
  params: string[]; // lowercase param keys
  rawParams: string[];
  localLabels: string[]; // lowercase local label keys
  body: SourceLine[];
  startLine: number;
  endLine: number;
  callCount: number;
}

export interface PreprocessResult {
  lines: SourceLine[];
  macros: MacroInfo[];
  diagnostics: Diagnostic[];
}

const MAX_EXPANSION_DEPTH = 64;

function parseCommaIdentifiers(
  tokens: Token[],
  startIdx: number,
  lineNum: number,
  diagnostics: Diagnostic[],
  contextLabel: string,
): string[] {
  const result: string[] = [];
  let expectIdent = true;

  for (let i = startIdx; i < tokens.length; i++) {
    const tok = tokens[i];
    if (expectIdent) {
      if (tok.type !== 'IDENTIFIER') {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: tok.col,
          title: `Geçersiz ${contextLabel} adı`,
          message: `${lineNum}. satırda ${contextLabel} adı beklenirken '${tok.value}' bulundu.`,
          suggestion: `${contextLabel} adlarını virgülle ayırarak yazın (örneğin: p1, p2).`,
        });
        return result;
      }
      result.push(tok.value);
      expectIdent = false;
    } else {
      if (tok.type !== 'COMMA') {
        diagnostics.push({
          code: 'SYNTAX_ERROR',
          severity: 'error',
          line: lineNum,
          col: tok.col,
          title: 'Virgül bekleniyor',
          message: `${lineNum}. satırda ${contextLabel} listesinde virgül (,) beklenirken '${tok.value}' bulundu.`,
          suggestion: `Her ${contextLabel} arasına virgül koyun.`,
        });
        return result;
      }
      expectIdent = true;
    }
  }

  return result;
}

function splitMacroArguments(tokens: Token[], startIdx: number): Token[][] {
  if (startIdx >= tokens.length) return [];
  const args: Token[][] = [];
  let current: Token[] = [];

  for (let i = startIdx; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.type === 'COMMA') {
      args.push(current);
      current = [];
    } else {
      current.push(tok);
    }
  }
  args.push(current);
  return args;
}

export function preprocessMacros(inputLines: SourceLine[]): PreprocessResult {
  const diagnostics: Diagnostic[] = [];
  const macroMap = new Map<string, MacroDef>();
  const remainingLines: SourceLine[] = [];

  // Pass 1: Extract all EQU constants and MACRO ... ENDM definitions
  const equMap = new Map<string, Token[]>();
  let i = 0;
  while (i < inputLines.length) {
    const line = inputLines[i];
    const toks = line.tokens;

    // Pattern: <name> EQU <tokens...> (Slide 4 directive)
    if (
      toks.length >= 3 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'EQU'
    ) {
      const constName = toks[0].value;
      if (isReservedKeyword(constName)) {
        diagnostics.push({
          code: 'RESERVED_KEYWORD',
          severity: 'error',
          line: line.line,
          col: toks[0].col,
          title: 'Ayrılmış anahtar kelime EQU sabiti olamaz',
          message: `'${constName}' bir 8086 anahtar kelimesidir; EQU sabiti adı olamaz.`,
          suggestion: `Farklı bir sabit adı kullanın (örneğin MAX_VAL EQU 10).`,
        });
      } else {
        equMap.set(constName.toLowerCase(), toks.slice(2));
      }
      i++;
      continue;
    }

    // Pattern A (MASM): <name> MACRO [p1, p2, ...]
    // Pattern B (Slide 14 / emu8086): MACRO <name> [p1, p2, ...]
    const isMasmMacro =
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[1].type === 'IDENTIFIER' &&
      toks[1].value.toUpperCase() === 'MACRO';
    const isPrefixMacro =
      toks.length >= 2 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[0].value.toUpperCase() === 'MACRO' &&
      toks[1].type === 'IDENTIFIER';

    if (isMasmMacro || isPrefixMacro) {
      const nameTok = isMasmMacro ? toks[0] : toks[1];
      const macroName = nameTok.value;
      const key = macroName.toLowerCase();

      if (isReservedKeyword(macroName)) {
        diagnostics.push({
          code: 'RESERVED_KEYWORD',
          severity: 'error',
          line: line.line,
          col: nameTok.col,
          title: 'Ayrılmış anahtar kelime makro adı olamaz',
          message: `'${macroName}' bir 8086 komut/anahtar kelimesidir ve makro adı olarak kullanılamaz.`,
          suggestion: `Makroya komut adı olmayan farklı bir isim verin (örneğin '${macroName}Macro').`,
        });
      } else if (macroMap.has(key)) {
        diagnostics.push({
          code: 'DUPLICATE_SYMBOL',
          severity: 'error',
          line: line.line,
          col: nameTok.col,
          title: 'Tekrarlanan makro tanımı',
          message: `'${macroName}' makrosu daha önce tanımlanmış.`,
          suggestion: 'Her makroya benzersiz bir ad verin.',
        });
      }

      const rawParams =
        toks.length > 2
          ? parseCommaIdentifiers(toks, 2, line.line, diagnostics, 'parametre')
          : [];
      const params = rawParams.map((p) => p.toLowerCase());
      const localLabels: string[] = [];
      const body: SourceLine[] = [];

      let foundEndm = false;
      let endLine = line.line;
      let j = i + 1;

      while (j < inputLines.length) {
        const bodyLine = inputLines[j];
        const bt = bodyLine.tokens;

        if (
          bt.length >= 1 &&
          bt[0].type === 'IDENTIFIER' &&
          bt[0].value.toUpperCase() === 'ENDM'
        ) {
          foundEndm = true;
          endLine = bodyLine.line;
          j++;
          break;
        }

        // LOCAL label1, label2 ...
        if (
          bt.length >= 2 &&
          bt[0].type === 'IDENTIFIER' &&
          bt[0].value.toUpperCase() === 'LOCAL'
        ) {
          const locals = parseCommaIdentifiers(bt, 1, bodyLine.line, diagnostics, 'LOCAL etiket');
          for (const loc of locals) {
            localLabels.push(loc.toLowerCase());
          }
          j++;
          continue;
        }

        body.push(bodyLine);
        j++;
      }

      if (!foundEndm) {
        diagnostics.push({
          code: 'UNTERMINATED_MACRO',
          severity: 'error',
          line: line.line,
          col: nameTok.col,
          title: 'Kapatılmamış MACRO bloğu',
          message: `'${macroName}' makrosu için kapanış ENDM direktifi bulunamadı.`,
          suggestion: `Makro gövdesinin sonuna 'endm' satırını ekleyin.`,
        });
      } else if (!macroMap.has(key)) {
        macroMap.set(key, {
          name: macroName,
          key,
          params,
          rawParams,
          localLabels,
          body,
          startLine: line.line,
          endLine,
          callCount: 0,
        });
      }

      i = j;
      continue;
    }

    // Stray ENDM outside MACRO
    if (
      toks.length === 1 &&
      toks[0].type === 'IDENTIFIER' &&
      toks[0].value.toUpperCase() === 'ENDM'
    ) {
      diagnostics.push({
        code: 'SYNTAX_ERROR',
        severity: 'error',
        line: line.line,
        col: toks[0].col,
        title: 'Eşleşmeyen ENDM',
        message: `${line.line}. satırda açık bir MACRO olmadan 'endm' bulundu.`,
        suggestion: 'Fazla endm satırını silin veya üstüne eksik makro başlığını ekleyin.',
      });
      i++;
      continue;
    }

    remainingLines.push(line);
    i++;
  }

  // Pass 2: Expand macro calls recursively
  let expansionId = 0;

  function expandLines(
    linesToExpand: SourceLine[],
    depth: number,
    inheritedOriginLine?: number,
    inheritedMacroName?: string,
  ): SourceLine[] {
    const out: SourceLine[] = [];

    for (const line of linesToExpand) {
      const toks = line.tokens;
      if (toks.length === 0) continue;

      // Optional leading label before macro invocation (e.g. `lbl: print msg1`)
      let cmdIdx = 0;
      let prefixLabelTokens: Token[] | null = null;
      if (toks.length >= 2 && toks[0].type === 'IDENTIFIER' && toks[1].type === 'COLON') {
        prefixLabelTokens = [toks[0], toks[1]];
        cmdIdx = 2;
      }

      if (cmdIdx < toks.length && toks[cmdIdx].type === 'IDENTIFIER') {
        const candidateKey = toks[cmdIdx].value.toLowerCase();
        // Make sure it's not a variable declaration (`x db ...`), proc (`foo proc`), or label
        const nextTok = toks[cmdIdx + 1];
        const nextUpper = nextTok?.type === 'IDENTIFIER' ? nextTok.value.toUpperCase() : '';
        const isDeclaration =
          nextUpper === 'DB' ||
          nextUpper === 'DW' ||
          nextUpper === 'PROC' ||
          nextUpper === 'ENDP';

        const macro = !isDeclaration ? macroMap.get(candidateKey) : undefined;

        if (macro) {
          if (depth >= MAX_EXPANSION_DEPTH) {
            diagnostics.push({
              code: 'MACRO_RECURSION',
              severity: 'error',
              line: inheritedOriginLine ?? line.line,
              title: 'Sonsuz makro özyinelemesi',
              message: `'${macro.name}' makrosu kendini sonsuz kez çağırıyor (maksimum derinlik: ${MAX_EXPANSION_DEPTH}).`,
              suggestion: 'Makro içindeki kendi kendine çağrıyı kaldırın.',
            });
            continue;
          }

          if (prefixLabelTokens) {
            out.push({
              line: inheritedOriginLine ?? line.line,
              macroDefLine: line.macroDefLine,
              macroName: inheritedMacroName ?? line.macroName,
              tokens: prefixLabelTokens,
              raw: `${prefixLabelTokens[0].value}:`,
            });
          }

          const args = splitMacroArguments(toks, cmdIdx + 1);
          if (args.length !== macro.params.length) {
            diagnostics.push({
              code: 'MACRO_ARG_MISMATCH',
              severity: 'error',
              line: inheritedOriginLine ?? line.line,
              col: toks[cmdIdx].col,
              title: 'Makro parametre sayısı uyuşmuyor',
              message: `'${macro.name}' makrosu ${macro.params.length} parametre bekliyor, ancak ${args.length} argüman verildi.`,
              suggestion:
                macro.params.length === 0
                  ? `'${macro.name}' makrosunu parametresiz çağırın.`
                  : `Makroyu '${macro.name} ${macro.rawParams.join(', ')}' şeklinde çağırın.`,
            });
            continue;
          }

          macro.callCount++;
          expansionId++;
          const currentExpId = expansionId;

          const paramSubst = new Map<string, Token[]>();
          for (let p = 0; p < macro.params.length; p++) {
            paramSubst.set(macro.params[p], args[p]);
          }

          const localSubst = new Map<string, string>();
          for (const loc of macro.localLabels) {
            localSubst.set(loc, `__loc_${currentExpId}_${loc}`);
          }

          const originLine = inheritedOriginLine ?? line.line;
          const expandedBody: SourceLine[] = [];

          for (const bodyLine of macro.body) {
            const newTokens: Token[] = [];
            for (const bt of bodyLine.tokens) {
              if (bt.type === 'IDENTIFIER') {
                const lower = bt.value.toLowerCase();
                if (paramSubst.has(lower)) {
                  const replacement = paramSubst.get(lower)!;
                  for (const rt of replacement) {
                    newTokens.push({ ...rt, line: originLine });
                  }
                  continue;
                }
                if (localSubst.has(lower)) {
                  newTokens.push({
                    ...bt,
                    value: localSubst.get(lower)!,
                    line: originLine,
                  });
                  continue;
                }
              }
              newTokens.push({ ...bt, line: originLine });
            }

            expandedBody.push({
              line: originLine,
              macroDefLine: bodyLine.line,
              macroName: macro.name,
              tokens: newTokens,
              raw: bodyLine.raw,
            });
          }

          const nested = expandLines(expandedBody, depth + 1, originLine, macro.name);
          out.push(...nested);
          continue;
        }
      }

      out.push(line);
    }

    return out;
  }

  const expandedLinesRaw = expandLines(remainingLines, 0);

  // Pass 3: Substitute EQU constants cleanly across remaining & expanded lines
  const expandedLines =
    equMap.size === 0
      ? expandedLinesRaw
      : expandedLinesRaw.map((line) => {
          const newTokens: Token[] = [];
          for (const tok of line.tokens) {
            if (tok.type === 'IDENTIFIER') {
              const repl = equMap.get(tok.value.toLowerCase());
              if (repl) {
                for (const rt of repl) {
                  newTokens.push({ ...rt, line: line.line });
                }
                continue;
              }
            }
            newTokens.push(tok);
          }
          return { ...line, tokens: newTokens };
        });

  const macros: MacroInfo[] = Array.from(macroMap.values()).map((m) => ({
    name: m.name,
    key: m.key,
    params: m.rawParams,
    localLabels: m.localLabels,
    startLine: m.startLine,
    endLine: m.endLine,
    callCount: m.callCount,
  }));

  return {
    lines: expandedLines,
    macros,
    diagnostics,
  };
}
