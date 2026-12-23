/**
 * Helpers for checking Kotlin, Swift, XML, Gradle and plist text. We read the text, we never run it.
 * Be generous: accept any spacing, order and quotes that would really work.
 */

/** Removes comments, so a check never passes because of a comment. */
export function noComments(text: string, lang: 'c' | 'xml' | 'hash' = 'c'): string {
  if (lang === 'xml') return text.replace(/<!--[\s\S]*?-->/g, '');
  if (lang === 'hash') return text.replace(/(^|\s)#.*$/gm, '$1');
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/.*$/gm, '$1');
}

/** One space at most, none around symbols, double quotes only. "a = 'b'" and "a=\"b\"" become equal. */
export const squash = (text: string) =>
  text
    .trim()
    .replace(/'/g, '"')
    .replace(/\s+/g, ' ')
    .replace(/ ?([^\w\s"$@#.]) ?/g, '$1');

/** The text between the braces that follow `start`, or null. blockOf(code, /fun onStop\(\)/) */
export function blockOf(text: string, start: RegExp): string | null {
  const m = new RegExp(start.source, start.flags.replace('g', '')).exec(text);
  if (!m) return null;
  const open = text.indexOf('{', m.index + m[0].length - (m[0].endsWith('{') ? 1 : 0));
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i);
  }
  return null;
}

/** True when every bracket and quote has a partner. */
export function balanced(text: string): boolean {
  const stack: string[] = [];
  const close: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  for (const char of text.replace(/"(?:[^"\\\n]|\\.)*"/g, '')) {
    if ('([{'.includes(char)) stack.push(char);
    else if (close[char] && stack.pop() !== close[char]) return false;
  }
  return stack.length === 0;
}

export type XmlNode = { tag: string; attrs: Record<string, string>; children: XmlNode[]; text: string };
export type XmlResult = { ok: true; root: XmlNode } | { ok: false; message: string };

/** A small strict XML reader with messages a beginner can use. Works for manifests and plists. */
export function parseXml(source: string): XmlResult {
  const text = noComments(source, 'xml').replace(/<\?[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[^>]*>/gi, '');
  const top: XmlNode = { tag: '', attrs: {}, children: [], text: '' };
  const stack = [top];
  let at = 0;
  while (at < text.length) {
    const open = text.indexOf('<', at);
    const here = stack.at(-1)!;
    const between = text.slice(at, open < 0 ? undefined : open);
    here.text += between;
    if (between.includes('>')) return { ok: false, message: 'There is a `>` without a `<` before it.' };
    if (open < 0) break;
    const m = /^<(\/?)([\w.:-]+)((?:\s+[\w.:-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/.exec(text.slice(open));
    if (!m) {
      const name = /^<\/?([\w.:-]*)/.exec(text.slice(open))?.[1];
      return { ok: false, message: `The \`<${name ?? ''}\` tag isn’t complete. Check its quotes, its \`=\` signs and the closing \`>\`.` };
    }
    const [whole, closing, tag, attrs, self] = m;
    if (closing) {
      if (here.tag !== tag) return { ok: false, message: here.tag ? `\`</${tag}>\` closes the wrong tag. \`<${here.tag}>\` is still open.` : `\`</${tag}>\` closes a tag that was never opened.` };
      stack.pop();
    } else {
      const node: XmlNode = { tag, attrs: {}, children: [], text: '' };
      for (const a of attrs.matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        if (a[1] in node.attrs) return { ok: false, message: `\`<${tag}>\` has \`${a[1]}\` two times.` };
        node.attrs[a[1]] = a[2] ?? a[3];
      }
      here.children.push(node);
      if (!self) stack.push(node);
    }
    at = open + whole.length;
  }
  if (stack.length > 1) return { ok: false, message: `\`<${stack.at(-1)!.tag}>\` is never closed.` };
  if (top.children.length !== 1) return { ok: false, message: 'There must be one outer tag around everything.' };
  return { ok: true, root: top.children[0] };
}

/** Every node with this tag, at any depth. */
export const findAll = (node: XmlNode, tag: string): XmlNode[] => [
  ...(node.tag === tag ? [node] : []),
  ...node.children.flatMap((child) => findAll(child, tag)),
];

export type PlistValue = string | number | boolean | PlistValue[] | { [key: string]: PlistValue };
/** Turns a plist node into plain JS. Give it the inner `<dict>`, or the whole `<plist>`. */
export function plistValue(node: XmlNode): PlistValue {
  switch (node.tag) {
    case 'plist':
      return node.children[0] ? plistValue(node.children[0]) : {};
    case 'dict': {
      const out: Record<string, PlistValue> = {};
      node.children.forEach((child, i) => {
        const value = node.children[i + 1];
        if (child.tag === 'key' && value && value.tag !== 'key') out[child.text.trim()] = plistValue(value);
      });
      return out;
    }
    case 'array':
      return node.children.map(plistValue);
    case 'true':
      return true;
    case 'false':
      return false;
    case 'integer':
    case 'real':
      return Number(node.text);
    default:
      return node.text.trim();
  }
}
