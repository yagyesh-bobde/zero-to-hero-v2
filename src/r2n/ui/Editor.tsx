import { useEffect, useRef } from 'react';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { xml } from '@codemirror/lang-xml';
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { kotlin } from '@codemirror/legacy-modes/mode/clike';
import { groovy } from '@codemirror/legacy-modes/mode/groovy';
import { ruby } from '@codemirror/legacy-modes/mode/ruby';
import { shell } from '@codemirror/legacy-modes/mode/shell';
import { swift } from '@codemirror/legacy-modes/mode/swift';
import { EditorState, type Extension } from '@codemirror/state';
import { drawSelection, EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { tags as t } from '@lezer/highlight';
import type { Lang } from '../types';

const languages: Partial<Record<Lang, () => Extension>> = {
  jsx: () => javascript({ jsx: true, typescript: true }),
  js: () => javascript({ jsx: true }),
  ts: () => javascript({ jsx: true, typescript: true }),
  xml: () => xml(),
  kotlin: () => StreamLanguage.define(kotlin),
  swift: () => StreamLanguage.define(swift),
  gradle: () => StreamLanguage.define(groovy),
  ruby: () => StreamLanguage.define(ruby),
  sh: () => StreamLanguage.define(shell),
};

const colors = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.controlKeyword, t.operatorKeyword, t.definitionKeyword, t.moduleKeyword, t.bool, t.null], class: 'tk-key' },
  { tag: [t.string, t.special(t.string), t.attributeValue], class: 'tk-str' },
  { tag: t.number, class: 'tk-num' },
  { tag: [t.tagName, t.typeName, t.className, t.angleBracket], class: 'tk-tag' },
  { tag: [t.comment, t.lineComment, t.blockComment], class: 'tk-com' },
]);

type Props = { value: string; onChange: (next: string) => void; lang: Lang; label: string };

/** Tab indents. Press Escape, then Tab, to leave the editor with the keyboard. */
export default function Editor({ value, onChange, lang, label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);
  const start = useRef(value);

  useEffect(() => {
    const made = new EditorView({
      parent: box.current!,
      state: EditorState.create({
        doc: start.current,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          highlightActiveLine(),
          highlightActiveLineGutter(),
          indentUnit.of(['kotlin', 'gradle', 'xml'].includes(lang) ? '    ' : '  '),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          languages[lang]?.() ?? [],
          syntaxHighlighting(colors),
          EditorView.contentAttributes.of({ 'aria-label': label, autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) change.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = made;
    return () => made.destroy();
  }, [lang, label]);

  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
    start.current = value;
  }, [value]);

  return <div ref={box} className="r2n-editor min-h-52 min-w-0 overflow-x-auto" />;
}
