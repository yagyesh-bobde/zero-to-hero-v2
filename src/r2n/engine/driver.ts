import type { Command, Send } from './protocol';
import { friendly } from './friendly';

/** Thrown by a check to say, in simple words, what is not right yet. */
export class NotYet extends Error {}

type Cmd = Command['cmd'];
type ArgsOf<K extends Cmd> = Extract<Command, { cmd: K }>['args'];

/** A prop value that records its calls. Read them with `t.calls(name)`. */
export const spy = (name: string) => ({ __spy: name });
/** A prop value written as code, evaluated next to the learner's code. */
export const code = (source: string) => ({ __code: source });

/**
 * What a check can do. Every call talks to the sandbox, so always `await` it.
 * Targets: visible label or text ("Save"), an id or class ("#total"), a tag ("li"), or "css:ul > li".
 */
export function createDriver(send: Send) {
  const run = async <K extends Cmd>(cmd: K, args: ArgsOf<K>): Promise<unknown> => {
    const reply = await send({ cmd, args } as Command);
    if (!reply.ok) throw new NotYet(friendly(reply.error));
    return reply.value;
  };
  return {
    /** Puts a component on screen. Defaults to the default export, or `App`. */
    render: async (name = 'App', props: Record<string, unknown> = {}) => void (await run('render', { name, props })),
    unmount: async () => void (await run('unmount', {})),
    /** Calls one of the learner's functions and gives back a plain copy of the result. */
    call: (name: string, ...args: unknown[]) => run('call', { name, args }),
    /** Runs an expression next to the learner's code, e.g. `t.eval('api.calls.length')`. */
    eval: (source: string) => run('eval', { code: source }),
    click: async (target: string) => void (await run('click', { target })),
    type: async (target: string, value: string) => void (await run('type', { target, value })),
    /** Presses Enter in a field (and submits its form, if it has one). */
    enter: async (target: string) => void (await run('enter', { target })),
    /** All text on screen, or the text of one target. */
    text: async (target?: string) => String(await run('text', { target })),
    texts: async (target: string) => (await run('texts', { target })) as string[],
    count: async (target: string) => (await run('count', { target })) as number,
    value: async (target: string) => String(await run('value', { target })),
    attr: (target: string, name: string) => run('attr', { target, name }),
    style: async (target: string, name: string) => String(await run('style', { target, name })),
    focused: async () => String(await run('focused', {})),
    /** Moves the fake clock forward and runs the timers that are due. */
    advance: async (ms: number) => void (await run('advance', { ms })),
    /** Really waits. Only for things the fake clock can't move, like Animated. Keep it under 400. */
    sleep: async (ms: number) => void (await run('sleep', { ms })),
    /** How many timers are still waiting. Good for checking cleanup. */
    timers: async () => (await run('timers', {})) as number,
    logs: async () => (await run('logs', {})) as string[],
    warnings: async () => (await run('warnings', {})) as string[],
    calls: async (name: string) => (await run('calls', { name })) as unknown[][],
    /** Fails the check with a message when `ok` is false. */
    expect(ok: unknown, message: string): void {
      if (!ok) throw new NotYet(message);
    },
    fail(message: string): never {
      throw new NotYet(message);
    },
  };
}

export type Driver = ReturnType<typeof createDriver>;
export type Check = { name: string; run: (t: Driver) => Promise<void> };
export type CheckResult = { name: string; ok: boolean; message?: string };
