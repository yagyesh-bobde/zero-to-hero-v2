/** Messages between the lesson page and the sandboxed iframe. Types only. */
export type Unit = { js: string; names: string[] };
export type LoadArgs = { mode: 'check' | 'live'; support?: Unit; code: Unit; preview?: Unit };

type Target = { target: string };
export type Command =
  | { cmd: 'load'; args: LoadArgs }
  | { cmd: 'render'; args: { name: string; props: Record<string, unknown> } }
  | { cmd: 'unmount'; args: Record<string, never> }
  | { cmd: 'call'; args: { name: string; args: unknown[] } }
  | { cmd: 'eval'; args: { code: string } }
  | { cmd: 'click'; args: Target }
  | { cmd: 'type'; args: Target & { value: string } }
  | { cmd: 'enter'; args: Target }
  | { cmd: 'text'; args: { target?: string } }
  | { cmd: 'texts'; args: Target }
  | { cmd: 'count'; args: Target }
  | { cmd: 'value'; args: Target }
  | { cmd: 'attr'; args: Target & { name: string } }
  | { cmd: 'style'; args: Target & { name: string } }
  | { cmd: 'focused'; args: Record<string, never> }
  | { cmd: 'advance'; args: { ms: number } }
  | { cmd: 'sleep'; args: { ms: number } }
  | { cmd: 'timers'; args: Record<string, never> }
  | { cmd: 'logs'; args: Record<string, never> }
  | { cmd: 'warnings'; args: Record<string, never> }
  | { cmd: 'crashes'; args: Record<string, never> }
  | { cmd: 'calls'; args: { name: string } }
  | { cmd: 'theme'; args: { dark: boolean } };

export type Reply = { ok: true; value: unknown } | { ok: false; error: string };

export type SandboxEvent =
  | { type: 'ready' }
  | { type: 'log'; text: string }
  | { type: 'warning'; text: string }
  | { type: 'crash'; message: string }
  | { type: 'height'; px: number };

/** Something that can run a command: an iframe on the page, or jsdom in the tests. */
export type Send = (command: Command) => Promise<Reply>;
