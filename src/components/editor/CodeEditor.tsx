import { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { asm8086Extensions } from './asmLanguage';

interface HighlightLinesPayload {
  activeLine: number | null;
  errorLines: number[];
}

const setHighlightLinesEffect = StateEffect.define<HighlightLinesPayload>();

const highlightLinesField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setHighlightLinesEffect)) {
        const builder: { from: number; deco: Decoration }[] = [];
        const doc = tr.state.doc;
        const { activeLine, errorLines } = effect.value;

        const errSet = new Set(errorLines);
        for (const errLine of errSet) {
          if (errLine >= 1 && errLine <= doc.lines) {
            const lineObj = doc.line(errLine);
            builder.push({
              from: lineObj.from,
              deco: Decoration.line({ class: 'cm-error-line' }),
            });
          }
        }

        if (activeLine !== null && activeLine >= 1 && activeLine <= doc.lines) {
          const lineObj = doc.line(activeLine);
          builder.push({
            from: lineObj.from,
            deco: Decoration.line({ class: 'cm-active-exec-line' }),
          });
        }

        builder.sort((a, b) => a.from - b.from);
        next = Decoration.set(builder.map((b) => b.deco.range(b.from)));
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export interface CodeEditorProps {
  value: string;
  onChange: (nextCode: string) => void;
  activeLine: number | null;
  errorLines: number[];
  scrollToActiveKey?: number;
  readOnly?: boolean;
  heightClass?: string;
}

export function CodeEditor({
  value,
  onChange,
  activeLine,
  errorLines,
  scrollToActiveKey = 0,
  readOnly = false,
  heightClass = 'h-[420px]',
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const activeLineRef = useRef<number | null>(activeLine);
  activeLineRef.current = activeLine;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        ...asm8086Extensions,
        highlightLinesField,
        EditorState.readOnly.of(readOnly),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly]);

  // Sync external value changes (e.g., loading an example or solution)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Sync active execution line & error line decorations (never hijacks scroll while typing)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: setHighlightLinesEffect.of({ activeLine, errorLines }),
    });
  }, [activeLine, errorLines]);

  // Only scroll to the active execution line when the user explicitly steps/plays
  useEffect(() => {
    if (scrollToActiveKey === 0) return;
    const view = viewRef.current;
    const line = activeLineRef.current;
    if (!view || line === null || line < 1 || line > view.state.doc.lines) return;
    const lineObj = view.state.doc.line(line);
    view.dispatch({
      effects: EditorView.scrollIntoView(lineObj.from, { y: 'nearest' }),
    });
  }, [scrollToActiveKey]);

  return (
    <div
      ref={containerRef}
      className={`${heightClass} w-full overflow-hidden bg-[#0c1220]`}
    />
  );
}
