import { useEffect, useRef } from 'react';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentLess, insertTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers, type DecorationSet } from '@codemirror/view';
import { codeClasses } from './highlight';

const setMark = StateEffect.define<{ line: number; kind: 'error' | 'step' } | null>();
const marks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    for (const e of tr.effects)
      if (e.is(setMark)) {
        if (!e.value || e.value.line > tr.state.doc.lines) return Decoration.none;
        return Decoration.set([Decoration.line({ class: `cm-${e.value.kind}` }).range(tr.state.doc.line(e.value.line).from)]);
      }
    return tr.docChanged ? Decoration.none : value;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Same as `hang` in Code.tsx: what wraps starts further in than the line itself. */
const indent = Decoration.mark({ class: 'indent' });
const hanging = (state: EditorState) => Decoration.set(Array.from({ length: state.doc.lines }, (_, i) => {
  const { from, text } = state.doc.line(i + 1);
  const spaces = text.length - text.trimStart().length;
  const line = Decoration.line({ attributes: { style: `--in: ${Math.min(spaces, 20) + 2}ch` } }).range(from);
  return spaces ? [line, indent.range(from, from + spaces)] : [line];
}).flat());
const hangs = StateField.define<DecorationSet>({
  create: hanging,
  update: (value, tr) => (tr.docChanged ? hanging(tr.state) : value),
  provide: (f) => EditorView.decorations.from(f),
});

export default function Editor({ value, onChange, onRun, label, mark, locked }: {
  value: string;
  onChange: (text: string) => void;
  onRun: () => void;
  label: string;
  mark?: { line: number; kind: 'error' | 'step' } | null;
  locked?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const lock = useRef(new Compartment());
  const calls = useRef({ onChange, onRun });
  calls.current = { onChange, onRun };

  useEffect(() => {
    let leave = false; // Esc, then Tab, moves on to the next control
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(), history(), drawSelection(), indentOnInput(), bracketMatching(), closeBrackets(), highlightActiveLine(),
          indentUnit.of('    '), EditorState.tabSize.of(4), python(), syntaxHighlighting(codeClasses), marks, hangs, EditorView.lineWrapping,
          lock.current.of(EditorState.readOnly.of(false)),
          keymap.of([
            { key: 'Mod-Enter', run: () => (calls.current.onRun(), true) },
            { key: 'Escape', run: () => ((leave = true), false) },
            { key: 'Tab', run: (v) => (leave ? ((leave = false), false) : v.state.selection.main.empty ? v.dispatch(v.state.replaceSelection('    ')) === undefined : insertTab(v)), shift: (v) => (leave ? ((leave = false), false) : indentLess(v)) },
            ...closeBracketsKeymap, ...historyKeymap, ...defaultKeymap,
          ]),
          EditorView.contentAttributes.of({ 'aria-label': label, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) calls.current.onChange(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
    // The editor owns its text after this. Changes from outside come through the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label]);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);
  useEffect(() => {
    view.current?.dispatch({ effects: lock.current.reconfigure(EditorState.readOnly.of(Boolean(locked))) });
  }, [locked]);
  const line = mark?.line;
  const kind = mark?.kind;
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.dispatch({ effects: setMark.of(line && kind ? { line, kind } : null) });
    if (kind === 'step' && line && line <= v.state.doc.lines) v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(line).from) });
  }, [line, kind, value]);

  return <div className="editor" ref={host} />;
}
