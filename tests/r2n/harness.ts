import { JSDOM, VirtualConsole } from 'jsdom';
import { sandboxHtml } from '../../src/r2n/engine/sandbox';
import type { Command, Reply, Send } from '../../src/r2n/engine/protocol';
import type { Env } from '../../src/r2n/engine/run';

/** jsdom has no MessageChannel, which React uses to schedule work. */
function beforeParse(window: Window) {
  class Channel {
    port1: { onmessage: (() => void) | null } = { onmessage: null };
    port2 = { postMessage: () => void window.setTimeout(() => this.port1.onmessage?.(), 0) };
  }
  Object.assign(window, { MessageChannel: Channel, structuredClone });
}

type Handle = { handle: (command: Command) => Promise<Reply> };
const open = new Map<Env, Promise<Send>>();

/** Runs the exact page the browser puts in the iframe, inside jsdom. */
export function sandbox(env: Env): Promise<Send> {
  if (!open.has(env)) {
    open.set(
      env,
      (async () => {
        const dom = new JSDOM(await sandboxHtml(env), { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: new VirtualConsole(), beforeParse });
        const { handle } = (dom.window as unknown as { __r2n: Handle }).__r2n;
        return (command: Command) => handle(command);
      })(),
    );
  }
  return open.get(env)!;
}
