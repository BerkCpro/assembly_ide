import { JUMP_INSTRUCTIONS, isSegmentRegister } from './keywords';
import { lexSource } from './lexer';
import { parseLines } from './parser';
import { preprocessMacros } from './preprocessor';
import type {
  CompiledProgram,
  DataSymbol,
  Diagnostic,
  Instruction,
  Operand,
  OperandSize,
  ProcInfo,
} from './types';

function operandSizeOf(op: Operand): OperandSize | undefined {
  if (op.kind === 'register') return op.size;
  if (op.kind === 'memory') return op.size;
  if (op.kind === 'dataSeg') return 16;
  if (op.kind === 'immediate' && op.isOffset) return 16;
  return undefined;
}

function formatOperandSizeTr(size: OperandSize): string {
  return size === 8 ? '8-bit (byte)' : '16-bit (word)';
}

function getExpectedArity(mnemonic: string): { min: number; max: number } {
  switch (mnemonic) {
    case 'RET':
      return { min: 0, max: 1 };
    case 'CBW':
    case 'CWD':
    case 'NOP':
    case 'HLT':
    case 'CLC':
    case 'STC':
    case 'CMC':
    case 'CLD':
    case 'STD':
    case 'CLI':
    case 'STI':
    case 'IRET':
    case 'INTO':
    case 'PUSHF':
    case 'POPF':
    case 'LAHF':
    case 'SAHF':
    case 'PUSHA':
    case 'POPA':
    case 'MOVSB':
    case 'MOVSW':
    case 'LODSB':
    case 'LODSW':
    case 'STOSB':
    case 'STOSW':
    case 'CMPSB':
    case 'CMPSW':
    case 'SCASB':
    case 'SCASW':
    case 'XLAT':
    case 'XLATB':
      return { min: 0, max: 0 };
    case 'INC':
    case 'DEC':
    case 'NEG':
    case 'NOT':
    case 'MUL':
    case 'IMUL':
    case 'DIV':
    case 'IDIV':
    case 'PUSH':
    case 'POP':
    case 'CALL':
    case 'INT':
      return { min: 1, max: 1 };
    default:
      if (JUMP_INSTRUCTIONS.has(mnemonic)) {
        return { min: 1, max: 1 };
      }
      return { min: 2, max: 2 };
  }
}

export function assemble(source: string): CompiledProgram {
  const diagnostics: Diagnostic[] = [];

  // Stage 1: Lex
  const lexed = lexSource(source);
  diagnostics.push(...lexed.diagnostics);

  // Stage 2: Preprocess macros
  const preprocessed = preprocessMacros(lexed.lines);
  diagnostics.push(...preprocessed.diagnostics);

  // Stage 3: Parse
  const parsed = parseLines(preprocessed.lines);
  diagnostics.push(...parsed.diagnostics);

  // Stage 4: Build .data segment & symbol table
  const dataSymbols: DataSymbol[] = [];
  const dataSymbolMap = new Map<string, DataSymbol>();
  const rawDataBytes: number[] = [];

  for (const decl of parsed.dataDecls) {
    const offset = rawDataBytes.length;
    rawDataBytes.push(...decl.bytes);

    if (decl.name) {
      const key = decl.name.toLowerCase();
      if (dataSymbolMap.has(key)) {
        diagnostics.push({
          code: 'DUPLICATE_SYMBOL',
          severity: 'error',
          line: decl.line,
          title: `Tekrarlanan değişken adı: '${decl.name}'`,
          message: `'${decl.name}' değişkeni .data bölümünde birden fazla kez tanımlanmış.`,
          suggestion: 'Her değişkene benzersiz bir isim verin.',
        });
      } else {
        const sym: DataSymbol = {
          name: decl.name,
          key,
          offset,
          elementSize: decl.elementSize,
          count: decl.count,
          byteLength: decl.bytes.length,
          isString: decl.isString,
          hasDollarTerminator: decl.hasDollarTerminator,
          initialBytes: [...decl.bytes],
          line: decl.line,
        };
        dataSymbols.push(sym);
        dataSymbolMap.set(key, sym);
      }
    } else if (dataSymbols.length > 0) {
      // Anonymous continuation `db` line appends to previous symbol
      const prev = dataSymbols[dataSymbols.length - 1];
      prev.byteLength += decl.bytes.length;
      prev.count += decl.count;
      prev.initialBytes.push(...decl.bytes);
      if (decl.isString) prev.isString = true;
      if (decl.hasDollarTerminator) prev.hasDollarTerminator = true;
    }
  }

  // Build label map & detect duplicate labels (including macro labels missing LOCAL!)
  const labelMap = new Map<string, number>();
  const labelFirstSeen = new Map<string, { line: number; macroName?: string }>();
  const labelsDefined: string[] = [];

  for (const lbl of parsed.labels) {
    if (labelMap.has(lbl.key)) {
      const prev = labelFirstSeen.get(lbl.key)!;
      const isMacroLabel = Boolean(lbl.macroName || prev.macroName);
      diagnostics.push({
        code: 'DUPLICATE_LABEL',
        severity: 'error',
        line: lbl.line,
        title: `Tekrarlanan etiket (Duplicate label): '${lbl.name}'`,
        message: isMacroLabel
          ? `'${lbl.name}' etiketi '${lbl.macroName ?? prev.macroName}' makrosu içinde tanımlı ve makro birden fazla kez çağrıldığı için etiket çakıştı!`
          : `'${lbl.name}' etiketi daha önce ${prev.line}. satırda tanımlanmış.`,
        suggestion: isMacroLabel
          ? `Makro tanımının hemen ilk satırına 'local ${lbl.name}' ekleyin. Böylece her makro çağrısında benzersiz etiket üretilir.`
          : `Etiketlerden birine farklı bir ad verin (örneğin '${lbl.name}2:').`,
      });
    } else {
      labelMap.set(lbl.key, lbl.instructionIndex);
      labelFirstSeen.set(lbl.key, { line: lbl.line, macroName: lbl.macroName });
      labelsDefined.push(lbl.name);
    }
  }

  // Stage 5: Resolve operands & semantic validation
  const instructions: Instruction[] = [];
  const instructionsUsed = new Set<string>();
  const registersUsed = new Set<string>();
  let hasDataSetup = false;
  let hasDosExit = false;

  // Track simple static flow for DX -> string symbol (to catch missing '$' early!)
  let lastLoadedDxSymbol: DataSymbol | null = null;
  let lastLoadedAhImm: number | null = null;

  for (let idx = 0; idx < parsed.instructions.length; idx++) {
    const pInst = parsed.instructions[idx];
    const mn = pInst.mnemonic;
    instructionsUsed.add(mn);

    // Check operand arity
    const arity = getExpectedArity(mn);
    if (pInst.operands.length < arity.min || pInst.operands.length > arity.max) {
      diagnostics.push({
        code: 'INVALID_OPERAND',
        severity: 'error',
        line: pInst.line,
        title: `Yanlış operand sayısı (${mn})`,
        message: `${mn} komutu ${arity.min === arity.max ? arity.min : `${arity.min}-${arity.max}`} operand bekler, ancak ${pInst.operands.length} operand verildi.`,
        suggestion: `${mn} komutunun yazımını kontrol edin.`,
      });
      continue;
    }

    const isJumpOrCall = JUMP_INSTRUCTIONS.has(mn) || mn === 'CALL';
    const resolvedOps: Operand[] = [];
    let opValid = true;

    for (let opIdx = 0; opIdx < pInst.operands.length; opIdx++) {
      const op = pInst.operands[opIdx];

      if (op.kind === 'register') {
        registersUsed.add(op.reg);
        resolvedOps.push(op);
        continue;
      }

      if (op.kind === 'dataSeg') {
        resolvedOps.push(op);
        continue;
      }

      if (op.kind === 'immediate') {
        if (op.isOffset && op.symbolName) {
          const sym = dataSymbolMap.get(op.symbolName.toLowerCase());
          if (!sym) {
            diagnostics.push({
              code: 'UNDEFINED_SYMBOL',
              severity: 'error',
              line: pInst.line,
              title: `Tanımlanmamış değişken: '${op.symbolName}'`,
              message: `'offset ${op.symbolName}' ifadesindeki '${op.symbolName}' değişkeni .data bölümünde bulunamadı.`,
              suggestion: `.data bölümünde '${op.symbolName} db ...' tanımının olduğundan ve yazımının doğru olduğundan emin olun.`,
            });
            opValid = false;
            break;
          }
          resolvedOps.push({
            ...op,
            value: (sym.offset + op.value) & 0xffff,
          });
        } else {
          resolvedOps.push(op);
        }
        continue;
      }

      if (op.kind === 'memory') {
        if (op.baseReg) registersUsed.add(op.baseReg);
        if (op.indexReg) registersUsed.add(op.indexReg);

        let baseOffset = op.baseOffset;
        let resolvedSize = op.size;
        if (op.symbolName) {
          const sym = dataSymbolMap.get(op.symbolName.toLowerCase());
          if (!sym) {
            diagnostics.push({
              code: 'UNDEFINED_SYMBOL',
              severity: 'error',
              line: pInst.line,
              title: `Tanımlanmamış değişken: '${op.symbolName}'`,
              message: `'${op.display}' içindeki '${op.symbolName}' değişkeni .data bölümünde tanımlı değil.`,
              suggestion: `Değişkeni .data bölümünde tanımlayın veya yazımını düzeltin.`,
            });
            opValid = false;
            break;
          }
          baseOffset = sym.offset;
          if (!resolvedSize) {
            resolvedSize = sym.elementSize === 1 ? 8 : 16;
          }
        }
        resolvedOps.push({
          ...op,
          baseOffset,
          size: resolvedSize,
        });
        continue;
      }

      if (op.kind === 'label') {
        if (isJumpOrCall) {
          if (!labelMap.has(op.key)) {
            diagnostics.push({
              code: 'UNDEFINED_SYMBOL',
              severity: 'error',
              line: pInst.line,
              title: `Tanımlanmamış etiket/prosedür: '${op.name}'`,
              message: `${mn} komutunun hedeflediği '${op.name}' etiketi veya prosedürü kodda bulunamadı.`,
              suggestion: `'${op.name}:' etiketini (veya '${op.name} proc' prosedürünü) ekleyin ya da yazım hatasını düzeltin.`,
            });
            opValid = false;
            break;
          }
          resolvedOps.push(op);
        } else {
          // Check Full Segment data alias (e.g. `MOV AX, DTSEG` or `MOV AX, DATA`)
          if (parsed.dataSegmentAliases.includes(op.key)) {
            resolvedOps.push({ kind: 'dataSeg' });
            continue;
          }
          // Direct variable reference in non-jump instruction (`mov al, num1`, `lea dx, msg`)
          const sym = dataSymbolMap.get(op.key);
          if (!sym) {
            diagnostics.push({
              code: 'UNDEFINED_SYMBOL',
              severity: 'error',
              line: pInst.line,
              title: `Tanımlanmamış değişken: '${op.name}'`,
              message: `${pInst.line}. satırdaki '${op.name}' ne bir register ne de .data bölümünde tanımlı bir değişken.`,
              suggestion: `.data bölümünde '${op.name} db ...' tanımını ekleyin veya register adını kontrol edin.`,
            });
            opValid = false;
            break;
          }
          resolvedOps.push({
            kind: 'memory',
            size: sym.elementSize === 1 ? 8 : 16,
            symbolName: sym.name,
            baseOffset: sym.offset,
            displacement: 0,
            display: sym.name,
          });
        }
      }
    }

    if (!opValid) continue;

    // Semantic validation rules per instruction
    if (mn === 'MOV') {
      const [dst, src] = resolvedOps;
      if (dst.kind === 'immediate' || dst.kind === 'dataSeg') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'Sabit sayı hedef (destination) olamaz',
          message: `MOV komutunda sol taraf (hedef) bir register veya bellek konumu olmalıdır.`,
          suggestion: 'Hedef ile kaynağın yerini kontrol edin (örneğin `mov al, 5`).',
        });
        continue;
      }
      if (dst.kind === 'memory' && src.kind === 'memory') {
        diagnostics.push({
          code: 'MEMORY_TO_MEMORY',
          severity: 'error',
          line: pInst.line,
          title: 'Bellekten belleğe doğrudan MOV yapılamaz',
          message: `8086'da '${dst.display}' ile '${src.display}' arasında tek komutta veri taşınamaz.`,
          suggestion: `Önce bir registera alın: \`mov al, ${src.display}\` ardından \`mov ${dst.display}, al\`.`,
        });
        continue;
      }
      if (dst.kind === 'register' && dst.reg === 'CS') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'CS (Code Segment) registerına MOV ile yazılamaz',
          message: `8086'da \`mov cs, ...\` geçersizdir; CS yalnızca JMP/CALL FAR, INT veya IRET ile değişir.`,
          suggestion: 'Kod akışını değiştirmek için JMP, CALL veya IRET kullanın.',
        });
        continue;
      }
      if (
        dst.kind === 'register' &&
        isSegmentRegister(dst.reg) &&
        src.kind === 'register' &&
        isSegmentRegister(src.reg)
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'Segment registerından segment registerına doğrudan MOV yapılamaz',
          message: `8086'da \`mov ${dst.reg.toLowerCase()}, ${src.reg.toLowerCase()}\` yasaktır.`,
          suggestion: `Önce AX üzerinden aktarın:\nmov ax, ${src.reg.toLowerCase()}\nmov ${dst.reg.toLowerCase()}, ax`,
        });
        continue;
      }
      if (
        dst.kind === 'register' &&
        isSegmentRegister(dst.reg) &&
        (src.kind === 'dataSeg' || src.kind === 'immediate')
      ) {
        diagnostics.push({
          code: 'DIRECT_SEGMENT_IMM',
          severity: 'error',
          line: pInst.line,
          title: 'Segment registerına doğrudan sabit/@data yüklenemez',
          message: `8086'da \`mov ${dst.reg.toLowerCase()}, @data\` doğrudan yapılamaz.`,
          suggestion: 'Önce AX üzerinden aktarın:\nmov ax, @data\nmov ds, ax',
        });
        continue;
      }
      // Track DS setup
      if (dst.kind === 'register' && dst.reg === 'DS') {
        hasDataSetup = true;
      }
      // Check size mismatch (with targeted message for 16-bit OFFSET into 8-bit register)
      const dstSize = operandSizeOf(dst);
      const srcSize = operandSizeOf(src);
      if (src.kind === 'immediate' && src.isOffset && dstSize === 8) {
        const regName = dst.kind === 'register' ? dst.reg : '8-bit hedef';
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: 'OFFSET adresi 8-bit registera yüklenemez (16-bit gerekir!)',
          message: `\`offset ${src.symbolName ?? 'var'}\` ifadesi 16-bit (word) bellek adresidir; 8-bit ${regName} içine sığmaz.`,
          suggestion:
            dst.kind === 'register' && (dst.reg === 'DL' || dst.reg === 'DH')
              ? `INT 21h (09h) için 16-bit DX kullanın: \`mov dx, offset ${src.symbolName ?? 'msg'}\``
              : `16-bit bir register (DX, SI, DI, BX veya AX) kullanın: \`mov dx, offset ${src.symbolName ?? 'var'}\``,
        });
        continue;
      }
      if (dstSize && srcSize && dstSize !== srcSize) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: 'Boyut uyuşmazlığı (8-bit / 16-bit hatası)',
          message: `MOV komutunda hedef ${formatOperandSizeTr(dstSize)}, ancak kaynak ${formatOperandSizeTr(srcSize)}.`,
          suggestion:
            'Her iki tarafın boyutunu eşitleyin (örneğin 8-bit için AL/BL ve db; 16-bit için AX/BX ve dw kullanın).',
        });
        continue;
      }
      if (
        src.kind === 'immediate' &&
        !src.isOffset &&
        dstSize === 8 &&
        (src.value < -128 || src.value > 255)
      ) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `8-bit hedefe sığmayan sabit değer: ${src.value}`,
          message: `8-bit register/byte en fazla -128..255 arası değer alabilir; ${src.value} sığmaz.`,
          suggestion: '16-bit bir register (AX, BX, CX, DX) kullanın veya değeri 8-bit aralığına indirin.',
        });
        continue;
      }
      if (
        src.kind === 'immediate' &&
        !src.isOffset &&
        dstSize === 16 &&
        (src.value < -32768 || src.value > 65535)
      ) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `16-bit hedefe sığmayan sabit değer: ${src.value}`,
          message: `16-bit register/word en fazla -32768..65535 arası değer alabilir; ${src.value} sığmaz.`,
          suggestion: 'Değerin 16-bit (0000h–FFFFh) aralığında olduğundan emin olun.',
        });
        continue;
      }
      if (dst.kind === 'memory' && !dst.size && src.kind === 'immediate') {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: 'Bellek erişim boyutu belirsiz',
          message: `'${dst.display}' adresine sabit sayı yazarken byte mı word mü yazılacağı belli değil.`,
          suggestion: `'byte ptr ${dst.display}' veya 'word ptr ${dst.display}' şeklinde boyut belirtin.`,
        });
        continue;
      }

      // Track static DX -> string and AH -> 09h/4Ch
      if (dst.kind === 'register' && dst.reg === 'DX' && src.kind === 'immediate' && src.isOffset && src.symbolName) {
        lastLoadedDxSymbol = dataSymbolMap.get(src.symbolName.toLowerCase()) ?? null;
      }
      if (dst.kind === 'register' && dst.reg === 'AH' && src.kind === 'immediate') {
        lastLoadedAhImm = src.value & 0xff;
      }
      if (dst.kind === 'register' && dst.reg === 'AX' && src.kind === 'immediate') {
        lastLoadedAhImm = (src.value >> 8) & 0xff;
      }
    } else if (mn === 'LEA') {
      const [dst, src] = resolvedOps;
      if (
        dst.kind !== 'register' ||
        dst.size !== 16 ||
        isSegmentRegister(dst.reg) ||
        src.kind !== 'memory'
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'Geçersiz LEA kullanımı',
          message: `LEA komutu ilk operand olarak 16-bit genel amaçlı register (DX, SI, DI, BX, AX; segment register OLMAZ), ikinci operand olarak bellek/değişken bekler.`,
          suggestion: 'Örneğin: lea dx, msg veya lea si, numbers',
        });
        continue;
      }
      if (dst.reg === 'DX' && src.symbolName) {
        lastLoadedDxSymbol = dataSymbolMap.get(src.symbolName.toLowerCase()) ?? null;
      }
    } else if (
      mn === 'ADD' ||
      mn === 'ADC' ||
      mn === 'SUB' ||
      mn === 'SBB' ||
      mn === 'CMP' ||
      mn === 'AND' ||
      mn === 'OR' ||
      mn === 'XOR' ||
      mn === 'TEST' ||
      mn === 'XCHG'
    ) {
      const [dst, src] = resolvedOps;
      if (dst.kind === 'immediate' || dst.kind === 'dataSeg') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `${mn} komutunda ilk operand sabit sayı olamaz`,
          message: `8086'da ${mn} komutunun ilk operandı mutlaka register veya bellek olmalıdır (ör. \`cmp 5, al\` geçersizdir!).`,
          suggestion: 'İlk operand olarak bir register (AL, AX vb.) veya değişken yazın (ör. `cmp al, 5`).',
        });
        continue;
      }
      if (mn === 'XCHG' && (src.kind === 'immediate' || src.kind === 'dataSeg')) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'XCHG sabit sayı ile kullanılamaz',
          message: `8086'da XCHG yalnızca iki register veya bir register ile bellek arasında takas yapar.`,
          suggestion: 'Sabit sayıyı önce bir registera alıp sonra takas edin (ör. `xchg al, bl`).',
        });
        continue;
      }
      if (
        (dst.kind === 'register' && isSegmentRegister(dst.reg)) ||
        (src.kind === 'register' && isSegmentRegister(src.reg))
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `${mn} segment registerı ile kullanılamaz`,
          message: `8086'da ${mn} komutu DS, ES, SS veya CS üzerinde doğrudan çalışmaz.`,
          suggestion: 'Önce genel amaçlı bir 16-bit registera (AX, BX vb.) taşıyıp işlem yapın.',
        });
        continue;
      }
      if (dst.kind === 'memory' && src.kind === 'memory') {
        diagnostics.push({
          code: 'MEMORY_TO_MEMORY',
          severity: 'error',
          line: pInst.line,
          title: `Bellekten belleğe doğrudan ${mn} yapılamaz`,
          message: `8086'da her iki operand aynı anda bellek olamaz.`,
          suggestion: 'Değerlerden birini önce AL veya AX registerına alın.',
        });
        continue;
      }
      const dstSize = operandSizeOf(dst);
      const srcSize = operandSizeOf(src);
      if (dstSize && srcSize && dstSize !== srcSize) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `Boyut uyuşmazlığı (${mn})`,
          message: `${mn} komutunda ilk operand ${formatOperandSizeTr(dstSize)}, ikinci operand ${formatOperandSizeTr(srcSize)}.`,
          suggestion: 'İki operandın da 8-bit veya ikisinin de 16-bit olmasını sağlayın.',
        });
        continue;
      }
      if (
        src.kind === 'immediate' &&
        !src.isOffset &&
        dstSize === 8 &&
        (src.value < -128 || src.value > 255)
      ) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `8-bit ${mn} işlemine sığmayan sabit değer: ${src.value}`,
          message: `8-bit operand ile sabit değer -128..255 aralığında olmalıdır (${src.value} taşar).`,
          suggestion: '16-bit register kullanın veya değeri 8-bit aralığına indirin.',
        });
        continue;
      }
      if (dst.kind === 'memory' && !dst.size && src.kind === 'immediate') {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: 'Bellek erişim boyutu belirsiz',
          message: `${mn} komutunda '${dst.display}' için byte mı word mü karşılaştırılacağı belirtilmemiş.`,
          suggestion: `'byte ptr ${dst.display}' veya 'word ptr ${dst.display}' kullanın.`,
        });
        continue;
      }
    } else if (
      mn === 'SHR' ||
      mn === 'SHL' ||
      mn === 'SAL' ||
      mn === 'SAR' ||
      mn === 'ROL' ||
      mn === 'ROR' ||
      mn === 'RCL' ||
      mn === 'RCR'
    ) {
      const [dst, count] = resolvedOps;
      if (
        (dst.kind !== 'register' && dst.kind !== 'memory') ||
        (dst.kind === 'register' && isSegmentRegister(dst.reg))
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `${mn} hedefi geçersiz`,
          message: `${mn} komutunun ilk operandı genel amaçlı bir register veya bellek olmalıdır (segment register olamaz).`,
          suggestion: 'Örneğin: shr al, 1',
        });
        continue;
      }
      if (
        !(count.kind === 'immediate' && count.value >= 0 && count.value <= 31) &&
        !(count.kind === 'register' && count.reg === 'CL')
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `Geçersiz kaydırma miktarı (${mn})`,
          message: `${mn} komutunun ikinci operandı sabit sayı (ör. 1) veya CL registerı olmalıdır.`,
          suggestion: 'Örneğin: shr al, 1 veya mov cl, 2 / shr al, cl',
        });
        continue;
      }
    } else if (mn === 'MUL' || mn === 'IMUL' || mn === 'DIV' || mn === 'IDIV') {
      const [op] = resolvedOps;
      if (op.kind === 'immediate' || (op.kind === 'register' && isSegmentRegister(op.reg))) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title:
            op.kind === 'immediate'
              ? `${mn} doğrudan sabit sayı alamaz`
              : `${mn} segment registerı alamaz`,
          message: `8086 mimarisinde ${mn} yalnızca genel amaçlı register (BL, BX vb.) veya değişken üzerinde çalışır.`,
          suggestion: 'Örneğin: `mov bl, 10` ardından `div bl`.',
        });
        continue;
      }
      if (op.kind === 'memory' && !op.size) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `${mn} bellek boyutu belirsiz`,
          message: `'${op.display}' adresinin 8-bit mi 16-bit mi olduğu belirsiz.`,
          suggestion: `byte ptr ${op.display} veya word ptr ${op.display} kullanın.`,
        });
        continue;
      }
    } else if (mn === 'IN') {
      const [dst, src] = resolvedOps;
      const validAcc =
        dst.kind === 'register' && (dst.reg === 'AL' || dst.reg === 'AH' || dst.reg === 'AX');
      const validPort =
        (src.kind === 'immediate' && src.value >= 0 && src.value <= 0xff) ||
        (src.kind === 'register' && src.reg === 'DX');
      if (!validAcc || !validPort) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'Geçersiz IN komutu operandları',
          message: `8086'da IN komutunda hedef yalnızca AL/AH/AX, port kaynağı ise 8-bit sabit (00h–FFh) veya DX olmalıdır.`,
          suggestion: 'Örnek: `in al, 60h` veya `mov dx, 0378h` ardından `in al, dx`.',
        });
        continue;
      }
    } else if (mn === 'OUT') {
      const [dst, src] = resolvedOps;
      const validPort =
        (dst.kind === 'immediate' && dst.value >= 0 && dst.value <= 0xff) ||
        (dst.kind === 'register' && dst.reg === 'DX');
      const validAcc =
        src.kind === 'register' && (src.reg === 'AL' || src.reg === 'AH' || src.reg === 'AX');
      if (!validPort || !validAcc) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'Geçersiz OUT komutu operandları',
          message: `8086'da OUT komutunda port hedefi 8-bit sabit (00h–FFh) veya DX, kaynak ise yalnızca AL/AH/AX olmalıdır.`,
          suggestion: 'Örnek: `out 70h, ah` veya `mov dx, 0378h` ardından `out dx, ax`.',
        });
        continue;
      }
    } else if (mn === 'PUSH' || mn === 'POP') {
      const [op] = resolvedOps;
      if (op.kind === 'immediate' || op.kind === 'dataSeg') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `8086'da ${mn} doğrudan sabit sayı alamaz`,
          message: `Gerçek 8086 işlemcisinde \`${mn}\` yalnızca 16-bit register veya 16-bit bellek operandı kabul eder.`,
          suggestion:
            mn === 'PUSH'
              ? 'Sabit değeri önce AX\'e alıp itin: `mov ax, 5` / `push ax`.'
              : 'POP hedefi 16-bit bir register olmalıdır (ör. `pop ax`).',
        });
        continue;
      }
      if (mn === 'POP' && op.kind === 'register' && op.reg === 'CS') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'POP CS 8086\'da geçersizdir',
          message: `CS registerına POP ile doğrudan yükleme yapılamaz.`,
          suggestion: 'Prosedür/kesme dönüşü için RET veya IRET kullanın.',
        });
        continue;
      }
      const sz = operandSizeOf(op);
      if (sz === 8) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `8086 Stack yalnızca 16-bit register/word kabul eder`,
          message: `${mn} komutu 8-bit register (AL, BL vb.) ile kullanılamaz.`,
          suggestion: '16-bit register kullanın (örneğin PUSH AX / POP AX).',
        });
        continue;
      }
    } else if (mn === 'INC' || mn === 'DEC' || mn === 'NEG' || mn === 'NOT') {
      const [op] = resolvedOps;
      if (
        (op.kind !== 'register' && op.kind !== 'memory') ||
        (op.kind === 'register' && isSegmentRegister(op.reg))
      ) {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: `Geçersiz ${mn} operandı`,
          message: `${mn} komutu yalnızca genel amaçlı register veya bellek üzerinde çalışır (segment register olamaz).`,
          suggestion: `Örneğin: ${mn.toLowerCase()} al veya ${mn.toLowerCase()} byte ptr [si]`,
        });
        continue;
      }
      if (op.kind === 'memory' && !op.size) {
        diagnostics.push({
          code: 'SIZE_MISMATCH',
          severity: 'error',
          line: pInst.line,
          title: `${mn} bellek boyutu belirsiz`,
          message: `'${op.display}' üzerinde byte mı word mü işlem yapılacağı belirsiz.`,
          suggestion: `Örneğin: ${mn.toLowerCase()} byte ptr ${op.display}`,
        });
        continue;
      }
    } else if (mn === 'INT') {
      const [op] = resolvedOps;
      if (op.kind !== 'immediate') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'INT komutu kesme numarası bekler',
          message: `INT komutu 21h gibi sabit bir kesme numarası bekler.`,
          suggestion: 'DOS servisleri için `int 21h` yazın.',
        });
        continue;
      }
      if (op.value === 0x21) {
        if (lastLoadedAhImm === 0x4c || lastLoadedAhImm === 0x00) {
          hasDosExit = true;
        }
        if (
          lastLoadedAhImm === 0x09 &&
          lastLoadedDxSymbol &&
          lastLoadedDxSymbol.isString &&
          !lastLoadedDxSymbol.hasDollarTerminator
        ) {
          diagnostics.push({
            code: 'MISSING_DOLLAR_TERMINATOR',
            severity: 'error',
            line: lastLoadedDxSymbol.line,
            title: `String sonunda '$' karakteri unutulmuş: '${lastLoadedDxSymbol.name}'`,
            message: `INT 21h (AH=09h) servisi '${lastLoadedDxSymbol.name}' metnini '$' görene kadar yazdırır, ancak bu metinde '$' yok!`,
            suggestion: `'${lastLoadedDxSymbol.name}' tanımının sonuna '$' ekleyin (örneğin: ${lastLoadedDxSymbol.name} db 'Result: $').`,
          });
        }
      } else if (op.value === 0x20) {
        hasDosExit = true;
      }
    } else if (mn === 'RET' && resolvedOps.length === 1) {
      if (resolvedOps[0].kind !== 'immediate') {
        diagnostics.push({
          code: 'INVALID_OPERAND',
          severity: 'error',
          line: pInst.line,
          title: 'RET operandı sabit sayı olmalıdır',
          message: 'RET komutu yalnızca opsiyonel sabit bir byte sayısı (ör. `ret 2`) alabilir.',
          suggestion: 'Parametresiz `ret` veya `ret 2` şeklinde yazın.',
        });
        continue;
      }
    }

    instructions.push({
      index: instructions.length,
      mnemonic: mn,
      repPrefix: pInst.repPrefix,
      operands: resolvedOps,
      line: pInst.line,
      macroDefLine: pInst.macroDefLine,
      macroName: pInst.macroName,
      raw: pInst.raw,
    });
  }

  // Determine entry index
  let entryIndex = 0;
  let entryKey = parsed.entryLabel ? parsed.entryLabel.toLowerCase() : null;
  if (entryKey && labelMap.has(entryKey)) {
    entryIndex = labelMap.get(entryKey)!;
  } else if (entryKey && !labelMap.has(entryKey)) {
    diagnostics.push({
      code: 'UNDEFINED_SYMBOL',
      severity: 'error',
      line: parsed.instructions[parsed.instructions.length - 1]?.line ?? 1,
      title: `END giriş noktası bulunamadı: '${parsed.entryLabel}'`,
      message: `'end ${parsed.entryLabel}' satırında belirtilen '${parsed.entryLabel}' prosedürü veya etiketi bulunamadı.`,
      suggestion: `'main proc' ... 'main endp' tanımlayıp en sona 'end main' yazın.`,
    });
  } else if (labelMap.has('main')) {
    entryIndex = labelMap.get('main')!;
    entryKey = 'main';
  }

  // Analyze procedures & check missing RET!
  const procInfos: ProcInfo[] = [];
  for (const proc of parsed.procedures) {
    let hasRet = false;
    let procHasDosExit = false;
    let prevAh: number | null = null;
    for (let k = proc.startIndex; k < proc.endIndex && k < instructions.length; k++) {
      const inst = instructions[k];
      if (inst.mnemonic === 'RET' || inst.mnemonic === 'IRET') hasRet = true;
      if (
        inst.mnemonic === 'MOV' &&
        inst.operands[0]?.kind === 'register' &&
        inst.operands[0].reg === 'AH' &&
        inst.operands[1]?.kind === 'immediate'
      ) {
        prevAh = inst.operands[1].value & 0xff;
      } else if (
        inst.mnemonic === 'MOV' &&
        inst.operands[0]?.kind === 'register' &&
        inst.operands[0].reg === 'AX' &&
        inst.operands[1]?.kind === 'immediate'
      ) {
        prevAh = (inst.operands[1].value >> 8) & 0xff;
      } else if (
        inst.mnemonic === 'INT' &&
        inst.operands[0]?.kind === 'immediate' &&
        inst.operands[0].value === 0x21 &&
        prevAh === 0x4c
      ) {
        procHasDosExit = true;
      }
    }

    procInfos.push({
      ...proc,
      hasRet,
      hasDosExit: procHasDosExit,
    });

    const isEntryProc = proc.key === (entryKey ?? 'main');
    if (!isEntryProc && !hasRet && !procHasDosExit) {
      diagnostics.push({
        code: 'MISSING_RET',
        severity: 'error',
        line: proc.endLine,
        title: `Prosedür sonunda RET unutulmuş: '${proc.name}'`,
        message: `'${proc.name}' prosedüründe RET komutu yok! RET olmadan işlemci prosedürden sonra gelen bellekteki komutları çalıştırmaya devam eder.`,
        suggestion: `'${proc.name} endp' satırından hemen önce 'ret' ekleyin.`,
      });
    }
  }

  if (
    instructions.length === 0 &&
    parsed.dataDecls.length === 0 &&
    !parsed.hasFullSegment &&
    diagnostics.length === 0
  ) {
    diagnostics.push({
      code: 'NO_CODE_FOUND',
      severity: 'error',
      line: 1,
      title: 'Çalıştırılabilir komut bulunamadı',
      message: 'Kaynak kodda çalıştırılacak herhangi bir 8086 komutu yok.',
      suggestion: 'En az bir komut (örneğin `mov al, 5`) veya veri/segment tanımı yazın.',
    });
  }

  // Track directives also visible in raw source (EQU, OFFSET, PTR)
  const dirSet = new Set(parsed.directivesUsed);
  if (/\bEQU\b/i.test(source)) dirSet.add('EQU');
  if (/\bOFFSET\b/i.test(source)) dirSet.add('OFFSET');
  if (/\bPTR\b/i.test(source)) dirSet.add('PTR');

  // Allocate 4096 bytes for .data segment, initialize with rawDataBytes
  const dataBytes = new Uint8Array(Math.max(4096, rawDataBytes.length + 256));
  for (let i = 0; i < rawDataBytes.length; i++) {
    dataBytes[i] = rawDataBytes[i] & 0xff;
  }

  const hasErrors = diagnostics.some((d) => d.severity === 'error');

  return {
    ok: !hasErrors,
    diagnostics,
    instructions,
    dataBytes,
    dataSymbols,
    dataSymbolMap,
    labels: labelMap,
    entryIndex,
    metadata: {
      hasModelSmall: parsed.hasModelSmall,
      hasStack: parsed.hasStack,
      stackSize: parsed.stackSize,
      hasDataSegment: parsed.hasDataSegment,
      hasCodeSegment: parsed.hasCodeSegment,
      hasFullSegment: parsed.hasFullSegment,
      hasAssume: parsed.hasAssume,
      segmentsDefined: parsed.segmentsDefined,
      directivesUsed: Array.from(dirSet),
      hasDataSetup,
      hasDosExit,
      entryLabel: parsed.entryLabel,
      macros: preprocessed.macros,
      procedures: procInfos,
      instructionsUsed: Array.from(instructionsUsed),
      registersUsed: Array.from(registersUsed),
      labelsDefined,
    },
  };
}
