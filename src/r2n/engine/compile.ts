import { transform } from 'sucrase';
import { parse, type Node } from 'acorn';
import { full } from 'acorn-walk';
import type { Unit } from './protocol';

export type Compiled = { ok: true; unit: Unit } | { ok: false; line: number; message: string };

type AnyNode = Node & {
  body?: AnyNode | AnyNode[];
  id?: AnyNode;
  name?: string;
  expression?: boolean;
  declarations?: { id: AnyNode }[];
  properties?: (AnyNode & { value?: AnyNode; argument?: AnyNode })[];
  elements?: (AnyNode | null)[];
  left?: AnyNode;
  argument?: AnyNode;
};

const LOOPS = new Set(['ForStatement', 'WhileStatement', 'DoWhileStatement', 'ForOfStatement', 'ForInStatement']);
const FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);

function bindings(pattern: AnyNode | null | undefined, out: string[]) {
  if (!pattern) return;
  if (pattern.type === 'Identifier') out.push(pattern.name!);
  if (pattern.type === 'ObjectPattern') pattern.properties!.forEach((p) => bindings(p.value ?? p.argument, out));
  if (pattern.type === 'ArrayPattern') pattern.elements!.forEach((el) => bindings(el, out));
  if (pattern.type === 'AssignmentPattern') bindings(pattern.left, out);
  if (pattern.type === 'RestElement') bindings(pattern.argument, out);
}

/** Adds a small check to every loop turn and function start, so endless code stops itself. */
function guard(js: string, tree: AnyNode): string {
  const edits: { at: number; text: string; order: number }[] = [];
  let order = 0;
  const put = (at: number, text: string) => edits.push({ at, text, order: order++ });
  full(tree, (raw) => {
    const node = raw as AnyNode;
    const isLoop = LOOPS.has(node.type);
    if (!isLoop && !FUNCTIONS.has(node.type)) return;
    const body = node.body as AnyNode;
    if (body.type === 'BlockStatement') put(body.start + 1, '__t();');
    else if (isLoop) {
      put(body.start, '{__t();');
      put(body.end, '}');
    } else {
      put(body.start, '(__t(),');
      put(body.end, ')');
    }
  });
  // Ends are written before starts at the same spot, and inner parts close before outer parts.
  edits.sort((a, b) => b.at - a.at || b.order - a.order);
  let out = js;
  for (const { at, text } of edits) out = out.slice(0, at) + text + out.slice(at);
  return out;
}

const cleanMessage = (message: string) =>
  message
    .replace(/^Error transforming [^:]*: /, '')
    .replace(/\s*\(\d+:\d+\)\s*$/, '')
    .trim();

/** Turns JSX and imports into plain JS the sandbox can run. Never runs anything. */
export function compile(source: string, protect = true): Compiled {
  let js: string;
  try {
    js = transform(source, { transforms: ['jsx', 'imports', 'typescript'], production: true, jsxRuntime: 'classic' }).code;
  } catch (error) {
    const { message, loc } = error as Error & { loc?: { line: number } };
    return { ok: false, line: loc?.line ?? Number(/\((\d+):\d+\)/.exec(message)?.[1] ?? 1), message: cleanMessage(message) };
  }
  js = js.replace(/^"use strict";/, '');
  let tree: AnyNode & { body: AnyNode[] };
  try {
    tree = parse(js, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }) as unknown as AnyNode & { body: AnyNode[] };
  } catch (error) {
    const { message, loc } = error as Error & { loc?: { line: number } };
    return { ok: false, line: loc?.line ?? 1, message: cleanMessage(message) };
  }
  const names: string[] = [];
  for (const node of tree.body) {
    if (node.type === 'VariableDeclaration') node.declarations!.forEach((d) => bindings(d.id, names));
    if ((node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') && node.id) names.push(node.id.name!);
  }
  const own = [...new Set(names)].filter((name) => !/^_|^exports$/.test(name));
  return { ok: true, unit: { js: protect ? guard(js, tree) : js, names: own } };
}
