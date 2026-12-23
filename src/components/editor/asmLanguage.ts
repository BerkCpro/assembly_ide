import { StreamLanguage, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { EditorView } from '@codemirror/view';
import { ALL_REGISTERS, ASSEMBLER_KEYWORDS, INSTRUCTIONS } from '../../engine/keywords';

export const asm8086Language = StreamLanguage.define({
  token(stream) {
    if (stream.eatSpace()) return null;

    // Comment
    if (stream.match(';')) {
      stream.skipToEnd();
      return 'comment';
    }

    // String literal '...' or "..."
    if (stream.peek() === "'" || stream.peek() === '"') {
      const quote = stream.next();
      while (!stream.eol()) {
        if (stream.next() === quote) break;
      }
      return 'string';
    }

    // Directives: .model, .stack, .data, .code
    if (stream.match(/^\.[A-Za-z_][A-Za-z0-9_]*/)) {
      return 'meta';
    }

    // @data
    if (stream.match(/^@data\b/i)) {
      return 'meta';
    }

    // Numbers: hex (30h, 0Fh), bin (1010b), dec (123)
    if (stream.match(/^[0-9][0-9A-Fa-f]*[hH]\b/) || stream.match(/^0x[0-9A-Fa-f]+\b/) || stream.match(/^[01]+[bB]\b/) || stream.match(/^[0-9]+[dD]?\b/)) {
      return 'number';
    }

    // Label definition `loopName:`
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*:/)) {
      return 'labelName';
    }

    // Identifier: instruction, register, assembler keyword, or variable
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
      const word = stream.current().toUpperCase();
      if (INSTRUCTIONS.has(word)) return 'keyword';
      if (ALL_REGISTERS.has(word)) return 'variableName.special';
      if (ASSEMBLER_KEYWORDS.has(word)) return 'meta';
      return 'variableName';
    }

    // Brackets and operators
    if (stream.match(/^[\[\]\(\)\+\-\,\?]/)) {
      return 'operator';
    }

    stream.next();
    return null;
  },
});

export const asm8086HighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: '#38bdf8', fontWeight: '600' }, // Instructions (sky)
  { tag: tags.special(tags.variableName), color: '#fbbf24', fontWeight: '600' }, // Registers (amber)
  { tag: tags.meta, color: '#c084fc', fontWeight: '600' }, // Directives & DB/DW/PROC/MACRO (purple)
  { tag: tags.labelName, color: '#2dd4bf', fontWeight: '600' }, // Labels (teal)
  { tag: tags.string, color: '#4ade80' }, // Strings (emerald)
  { tag: tags.number, color: '#fb923c' }, // Numbers (orange)
  { tag: tags.comment, color: '#64748b', fontStyle: 'italic' }, // Comments (slate)
  { tag: tags.variableName, color: '#e2e8f0' }, // Variable names
  { tag: tags.operator, color: '#94a3b8' },
]);

export const asm8086Theme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#0c1220',
      color: '#e2e8f0',
      fontSize: '13.5px',
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      height: '100%',
    },
    '.cm-scroller': {
      overflow: 'auto',
      lineHeight: '1.65',
    },
    '.cm-content': {
      caretColor: '#38bdf8',
      padding: '10px 0',
    },
    '.cm-gutters': {
      backgroundColor: '#090e1a',
      color: '#475569',
      borderRight: '1px solid #1e293b',
      minWidth: '42px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#131d33',
      color: '#94a3b8',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(51, 65, 85, 0.25)',
    },
    '.cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(56, 189, 248, 0.25) !important',
    },
    '.cm-cursor': {
      borderLeftColor: '#38bdf8',
      borderLeftWidth: '2px',
    },
  },
  { dark: true },
);

export const asm8086Extensions = [
  asm8086Language,
  syntaxHighlighting(asm8086HighlightStyle),
  asm8086Theme,
];
