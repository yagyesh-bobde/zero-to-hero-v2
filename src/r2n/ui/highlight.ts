import type { Lang } from '../types';

export type Token = { text: string; kind?: 'key' | 'str' | 'num' | 'tag' | 'com' };

const words = (list: string) => new RegExp(`^(?:${list.trim().split(/\s+/).join('|')})$`);
const JS = words(
  'import from export default function return const let var if else for of in while do switch case break continue new class extends super this null undefined true false async await try catch finally throw typeof instanceof void delete type interface as',
);
const KOTLIN = words(
  'package import class object interface fun val var override private public internal protected if else when for while return null true false this super is as in by lazy companion data suspend init throw try catch open abstract const vararg constructor',
);
const SWIFT = words(
  'import class struct enum protocol extension func let var override private public internal fileprivate static if else guard switch case for while return nil true false self super is as in try catch throw throws async await init deinit weak lazy where defer final some any default do @objc @main @escaping @MainActor #if #else #endif',
);
const JAVA = words(
  'package import class interface public private protected static final void int long boolean new return if else for while null true false this super extends implements throws throw try catch',
);
const GRADLE = words('apply plugin def if else true false return new plugins id');
const RUBY = words('require platform target do end def if else unless nil true false use_frameworks! pod require_relative');
const SH = words('npx npm cd adb xcrun ./gradlew git bundle exec pod xcodebuild sudo echo grep export');
const KEYWORDS: Partial<Record<Lang, RegExp>> = { jsx: JS, js: JS, ts: JS, kotlin: KOTLIN, swift: SWIFT, java: JAVA, gradle: GRADLE, ruby: RUBY, sh: SH, json: words('true false null') };

const COMMENT: Partial<Record<Lang, string>> = { ruby: '#.*', sh: '#.*', xml: '<!--.*?-->', json: '(?!)', log: '(?!)', text: '(?!)' };

/** Small line-by-line highlighter. Good enough for lesson snippets, and instant. */
export function highlight(line: string, lang: Lang): Token[] {
  if (lang === 'text') return [{ text: line }];
  if (lang === 'log') {
    const kind = /\b(FATAL|E |Error|Exception|Caused by|crash)/i.test(line) ? 'num' : undefined;
    return [{ text: line, kind }];
  }
  const comment = COMMENT[lang] ?? '\\/\\/.*|\\/\\*.*?(?:\\*\\/|$)|^\\s*\\*.*';
  const tag = lang === 'xml' || lang === 'jsx' || lang === 'ts' ? '<\\/?[A-Za-z][\\w.:-]*|\\/?>' : '(?!)';
  const re = new RegExp(
    `(${comment})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|(${tag})|(\\b\\d[\\d_.]*\\b)|([@#]?[A-Za-z_$][\\w$]*!?|\\.\\/gradlew)`,
    'g',
  );
  const out: Token[] = [];
  let last = 0;
  for (const m of line.matchAll(re)) {
    if (m.index > last) out.push({ text: line.slice(last, m.index) });
    const [text, com, str, tg, num, word] = m;
    if (com) out.push({ text, kind: 'com' });
    else if (str) out.push({ text, kind: 'str' });
    else if (tg) out.push({ text, kind: tg === '>' || tg === '/>' ? undefined : 'tag' });
    else if (num) out.push({ text, kind: 'num' });
    else if (word) {
      const isKey = KEYWORDS[lang]?.test(text);
      const isType = !isKey && /^[@]?[A-Z]/.test(text) && lang !== 'xml' && lang !== 'sh';
      out.push({ text, kind: isKey ? 'key' : isType ? 'tag' : undefined });
    }
    last = m.index + text.length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}
