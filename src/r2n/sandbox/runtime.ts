/**
 * Runs inside the sandboxed iframe. The lesson page sends commands (load, render, click, ...) and
 * gets plain values back. Nothing here is imported by the page itself.
 */
import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Command, LoadArgs, Reply, SandboxEvent } from '../engine/protocol';

type Dict = Record<string, unknown>;
export type EnvModules = (tools: { inCheck: () => boolean; act: (run: () => void) => void }) => {
  modules: Dict;
  globals: Dict;
  reset: () => void;
};

const real = {
  setTimeout: window.setTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  clearTimeout: window.clearTimeout.bind(window),
  clearInterval: window.clearInterval.bind(window),
  now: () => performance.now(),
};

/* ---------- loop guard ---------- */
const LIMIT_MS = 1000;
let ticks = 0;
let since = real.now();
const heartbeat = () => {
  ticks = 0;
  since = real.now();
};
real.setInterval(heartbeat, 100);
/** Called at the start of every loop turn and function in learner code. */
function tick() {
  ticks += 1;
  if (ticks > 2000 && ticks % 256 === 0 && real.now() - since > LIMIT_MS) {
    throw new Error('R2N_LOOP');
  }
}

/* ---------- fake clock, used while checking ---------- */
type Timer = { id: number; at: number; every: number | null; fn: () => void };
function createClock() {
  let now = Date.UTC(2026, 0, 1, 9);
  let next = 1;
  let timers: Timer[] = [];
  const add = (fn: unknown, ms: unknown, every: boolean, args: unknown[]) => {
    const wait = Math.max(0, Number(ms) || 0);
    const id = next++;
    timers.push({
      id,
      at: now + wait,
      every: every ? Math.max(1, wait) : null,
      fn: () => (typeof fn === 'function' ? (fn as (...a: unknown[]) => void)(...args) : undefined),
    });
    return id;
  };
  const clear = (id: unknown) => {
    timers = timers.filter((timer) => timer.id !== id);
  };
  return {
    now: () => now,
    pending: () => timers.length,
    globals: {
      setTimeout: (fn: unknown, ms?: unknown, ...args: unknown[]) => add(fn, ms, false, args),
      setInterval: (fn: unknown, ms?: unknown, ...args: unknown[]) => add(fn, ms, true, args),
      clearTimeout: clear,
      clearInterval: clear,
      requestAnimationFrame: (fn: (t: number) => void) => add(() => fn(now), 16, false, []),
      cancelAnimationFrame: clear,
    } as Dict,
    async advance(ms: number, flush: (run: () => void) => Promise<void>) {
      const end = now + ms;
      for (let guard = 0; guard < 5000; guard += 1) {
        const due = timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!due) break;
        now = Math.max(now, due.at);
        if (due.every === null) clear(due.id);
        else due.at = now + due.every;
        await flush(due.fn);
      }
      now = end;
      await flush(() => undefined);
    },
  };
}

/** Real timers for the live preview, tracked so a new run can stop the old ones. */
function createLiveTimers() {
  const live = new Set<number>();
  const frames = new Set<number>();
  return {
    stop() {
      live.forEach((id) => real.clearTimeout(id));
      frames.forEach((id) => cancelAnimationFrame(id));
    },
    globals: {
      setTimeout: (fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        const id = real.setTimeout(fn, ms, ...args);
        live.add(id);
        return id;
      },
      setInterval: (fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        const id = real.setInterval(fn, ms, ...args);
        live.add(id);
        return id;
      },
      clearTimeout: (id?: number) => real.clearTimeout(id),
      clearInterval: (id?: number) => real.clearInterval(id),
      requestAnimationFrame: (fn: FrameRequestCallback) => {
        const id = requestAnimationFrame(fn);
        frames.add(id);
        return id;
      },
      cancelAnimationFrame: (id: number) => cancelAnimationFrame(id),
    } as Dict,
  };
}

function fakeDate(now: () => number) {
  return class extends Date {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(now());
      else super(...(args as [string]));
    }
    static now() {
      return now();
    }
  };
}

/* ---------- values crossing back to the page ---------- */
function plain(value: unknown, depth = 0): unknown {
  if (value === undefined || value === null) return value;
  if (typeof value === 'function') return '[function]';
  if (typeof value === 'symbol') return String(value);
  if (typeof value !== 'object') return value;
  if (depth > 6) return '[deep]';
  if (value instanceof Error) return { error: value.message };
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Map) return plain([...value.entries()], depth + 1);
  if (value instanceof Set) return plain([...value], depth + 1);
  if (isEvent(value)) return '[event]';
  if (value instanceof Element) return `<${value.tagName.toLowerCase()}>`;
  if (Array.isArray(value)) return value.map((item) => plain(item, depth + 1));
  if ((value as Dict).$$typeof) return '[element]';
  if (value instanceof Promise) return '[promise]';
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v, depth + 1)]));
}

const show = (value: unknown): string => {
  if (typeof value === 'string') return value;
  const safe = plain(value);
  if (safe === undefined) return 'undefined';
  try {
    return JSON.stringify(safe) ?? String(safe);
  } catch {
    return String(value);
  }
};

/** React's element events lead back to the whole page, so they cross over as a name only. */
const isEvent = (value: object) => typeof (value as { preventDefault?: unknown }).preventDefault === 'function';

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const CAN_FOCUS = 'a[href],button,input,select,textarea,[tabindex],[contenteditable]';
/**
 * While checking, focus is only pretended: the events fire and `document.activeElement` follows, but the cursor
 * stays in the editor. In the preview, focus moves only when you are already in there.
 */
function installFocus(isCheck: () => boolean) {
  const proto = HTMLElement.prototype;
  const { focus, blur } = proto;
  const read = Object.getOwnPropertyDescriptor(Document.prototype, 'activeElement')?.get;
  let current: HTMLElement | null = null;
  const tell = (element: HTMLElement, quiet: string, loud: string) => {
    element.dispatchEvent(new FocusEvent(quiet));
    element.dispatchEvent(new FocusEvent(loud, { bubbles: true }));
  };
  const leave = () => {
    const old = current;
    current = null;
    if (old?.isConnected) tell(old, 'blur', 'focusout');
  };
  Object.defineProperty(document, 'activeElement', {
    configurable: true,
    get: () => (isCheck() ? (current?.isConnected ? current : document.body) : (read?.call(document) ?? null)),
  });
  proto.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (!isCheck()) {
      if (document.hasFocus()) focus.call(this, options);
      return;
    }
    if (this === current || !this.isConnected || !this.matches(CAN_FOCUS) || this.matches(':disabled')) return;
    leave();
    current = this;
    tell(this, 'focus', 'focusin');
  };
  proto.blur = function (this: HTMLElement) {
    if (!isCheck()) blur.call(this);
    else if (this === current) leave();
  };
  return () => {
    current = null;
  };
}

export function start(createEnv: EnvModules) {
  // Some libraries expect Node's name for the global object.
  (globalThis as Dict).global ??= globalThis;
  // The page holds only what the learner draws, so `body` can be searched, pop-ups included.
  document.currentScript?.remove();
  const inbox = new Set<(event: SandboxEvent) => void>();
  const emit = (event: SandboxEvent) => inbox.forEach((send) => send(event));

  let mode: 'check' | 'live' = 'live';
  let root: Root | null = null;
  let host: HTMLElement | null = null;
  let scope: Dict = {};
  let evaluate: (code: string) => unknown = () => undefined;
  let clock = createClock();
  let live = createLiveTimers();
  let logs: string[] = [];
  let warnings: string[] = [];
  let crashes: string[] = [];
  let spies: Record<string, unknown[][]> = {};

  const resetFocus = installFocus(() => mode === 'check');

  const crash = (error: unknown) => {
    const message = messageOf(error);
    if (crashes.at(-1) === message) return;
    crashes.push(message);
    emit({ type: 'crash', message });
  };

  const act = async (run: () => unknown) => {
    if (mode === 'live') {
      await run();
      return;
    }
    await React.act(async () => {
      await run();
    });
  };

  const env = createEnv({
    inCheck: () => mode === 'check',
    act: (run) => {
      if (mode === 'check') React.act(run);
      else run();
    },
  });

  /* console */
  const learnerConsole = {
    ...console,
    log: (...args: unknown[]) => {
      const text = args.map(show).join(' ');
      if (logs.length < 500) logs.push(text);
      emit({ type: 'log', text });
    },
  };
  learnerConsole.info = learnerConsole.log;
  learnerConsole.debug = learnerConsole.log;
  const format = (args: unknown[]) => {
    const [first, ...rest] = args;
    if (typeof first !== 'string') return args.map(show).join(' ');
    let i = 0;
    const text = first.replace(/%[sdo]/g, () => show(rest[i++]));
    return [text, ...rest.slice(i).map(show)].join(' ').trim();
  };
  const report = (...args: unknown[]) => {
    const text = format(args);
    if (/not configured to support act|not wrapped in act|suspended resource finished loading/.test(text)) return;
    warnings.push(text);
    emit({ type: 'warning', text });
    if (/Maximum update depth exceeded/.test(text) && mode === 'live') {
      crash(new Error(text));
      unmount();
    }
  };
  console.error = report;
  console.warn = report;
  learnerConsole.error = report;
  learnerConsole.warn = report;

  window.addEventListener('error', (event) => {
    event.preventDefault();
    crash(event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
    crash(event.reason);
  });

  function unmount() {
    const old = root;
    root = null;
    if (old) {
      try {
        if (mode === 'check') React.act(() => old.unmount());
        else old.unmount();
      } catch (error) {
        crash(error);
      }
    }
    host?.remove();
    host = null;
  }

  function load({ mode: nextMode, support, code, preview }: LoadArgs) {
    unmount();
    live.stop();
    mode = nextMode;
    (globalThis as Dict).IS_REACT_ACT_ENVIRONMENT = mode === 'check';
    clock = createClock();
    live = createLiveTimers();
    logs = [];
    warnings = [];
    crashes = [];
    spies = {};
    env.reset();
    resetFocus();
    heartbeat();

    const extra: Dict = {};
    const require = (name: string) => {
      const found = extra[name] ?? env.modules[name];
      if (!found) throw new Error(`R2N_MODULE ${name}`);
      return found;
    };
    const shadow: Dict = {
      console: learnerConsole,
      ...(mode === 'check' ? clock.globals : live.globals),
      Date: mode === 'check' ? fakeDate(clock.now) : Date,
      ...env.globals,
      React,
      module: undefined,
    };
    const defineModule = (name: string, exports: Dict) => {
      extra[name] = { __esModule: true, ...exports };
    };
    scope = {};
    const run = (unit: LoadArgs['code'] | undefined, withGuard: boolean, more: Dict) => {
      if (!unit) return;
      const exports: Dict = {};
      const given: Dict = { ...shadow, ...scope, ...more, exports, require, __t: withGuard ? tick : () => undefined };
      // A learner may declare a name we also give them. Theirs wins.
      const names = Object.keys(given).filter((name) => !unit.names.includes(name) && name !== 'default' && /^[\w$]+$/.test(name));
      // Getters, so a check sees the newest value of a `let` that changes later.
      const back = unit.names.map((name) => `get ${name}() { return typeof ${name} === 'undefined' ? undefined : ${name}; }`);
      const fn = new Function(...names, `"use strict";\n${unit.js}\n;return {${back.join(',')}};`);
      const made = fn(...names.map((name) => given[name])) as Dict;
      Object.defineProperties(scope, Object.getOwnPropertyDescriptors(made));
      if (exports.default) scope.default = exports.default;
    };
    run(support, false, { defineModule });
    run(code, true, {});
    run(preview, false, {});
    evaluate = (source) => {
      const given: Dict = { ...shadow, ...scope };
      delete given.default;
      const names = Object.keys(given).filter((name) => /^[\w$]+$/.test(name));
      return new Function(...names, `return (${source});`)(...names.map((name) => given[name]));
    };
    return Object.keys(scope);
  }

  const revive = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(revive);
    if (value && typeof value === 'object') {
      const spy = (value as Dict).__spy;
      if (typeof spy === 'string') {
        spies[spy] ??= [];
        return (...args: unknown[]) => {
          spies[spy].push(args.map((arg) => plain(arg)));
        };
      }
      const code = (value as Dict).__code;
      if (typeof code === 'string') return evaluate(code);
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, revive(v)]));
    }
    return value;
  };

  async function render(name: string, props: Dict) {
    const Component = (scope[name] ?? (name === 'App' ? scope.default : undefined)) as React.ComponentType | undefined;
    if (typeof Component !== 'function' && typeof Component !== 'object') throw new Error(`R2N_MISSING ${name}`);
    const element = React.createElement(Component, revive(props) as object);
    if (!root) {
      host = document.createElement('div');
      host.id = 'app';
      document.body.append(host);
      root = createRoot(host, {
        onUncaughtError: crash,
        onCaughtError: (error) => emit({ type: 'warning', text: `Caught: ${messageOf(error)}` }),
      });
    }
    const target = root;
    await act(() => target.render(element));
  }

  /* ---------- finding things on screen ---------- */
  const text = (element: Element | null) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  /** Every name a person could use for it: the best one comes first. */
  const namesOf = (element: Element): string[] => {
    const names = [element.getAttribute('aria-label')];
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
      names.push(text(element.labels?.[0] ?? null), element.getAttribute('placeholder'), element.getAttribute('name'));
    } else names.push(text(element));
    return names.filter((name): name is string => !!name);
  };
  const nameOf = (element: Element) => namesOf(element)[0] ?? '';
  const page = () => document.body;
  const CONTROLS = 'button,a,input,textarea,select,[role],[tabindex],label,summary';
  function all(target: string): Element[] {
    if (target.startsWith('css:')) return [...page().querySelectorAll(target.slice(4))];
    if (/^[#.[]/.test(target) || /^[a-z]+[0-9]?$/.test(target) && page().querySelector(target)) {
      return [...page().querySelectorAll(target)];
    }
    const clean = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
    const want = clean(target);
    const controls = [...page().querySelectorAll(CONTROLS)];
    const exact = controls.filter((el) => namesOf(el).some((name) => clean(name) === want));
    if (exact.length) return exact;
    const loose = controls.filter((el) => namesOf(el).some((name) => clean(name).includes(want)));
    if (loose.length) return loose;
    return [...page().querySelectorAll('*')].filter(
      (el) => clean(text(el)) === want && ![...el.children].some((child) => clean(text(child)) === want),
    );
  }
  function one(target: string): Element {
    const found = all(target)[0];
    if (!found) throw new Error(`R2N_NOTFOUND ${target}`);
    return found;
  }

  /** A label counts as the field it belongs to. */
  function field(target: string): Element {
    const element = one(target);
    if (element instanceof HTMLLabelElement) return element.control ?? element;
    return element;
  }

  const setValue = (element: Element, value: string) => {
    const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement : element instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set?.call(element, value);
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  };

  const commands: { [K in Command['cmd']]: (args: Extract<Command, { cmd: K }>['args']) => unknown } = {
    load,
    render: ({ name, props }) => render(name, props),
    unmount: () => unmount(),
    async call({ name, args }) {
      const fn = scope[name];
      if (typeof fn !== 'function') throw new Error(`R2N_MISSING ${name}`);
      let value: unknown;
      await act(async () => {
        value = await (fn as (...a: unknown[]) => unknown)(...(revive(args) as unknown[]));
      });
      return plain(value);
    },
    async eval({ code }) {
      let value: unknown;
      await act(async () => {
        value = await evaluate(code);
      });
      return plain(value);
    },
    click: ({ target }) =>
      act(() => {
        const element = one(target);
        if (element instanceof HTMLElement) element.click();
        else element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }),
    type: ({ target, value }) =>
      act(() => {
        const element = field(target);
        if (element instanceof HTMLElement) element.focus();
        setValue(element, value);
      }),
    enter: ({ target }) =>
      act(() => {
        const element = field(target);
        element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
        if (element instanceof HTMLInputElement && element.form) element.form.requestSubmit();
      }),
    text: ({ target }) => (target ? text(one(target)) : text(page())),
    texts: ({ target }) => all(target).map(text),
    count: ({ target }) => all(target).length,
    value: ({ target }) => (field(target) as HTMLInputElement).value,
    attr: ({ target, name }) => {
      const element = name === 'disabled' || name === 'checked' ? field(target) : one(target);
      if (name === 'disabled') return element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true';
      if (name === 'checked') return (element as HTMLInputElement).checked;
      return element.getAttribute(name);
    },
    style: ({ target, name }) => getComputedStyle(one(target)).getPropertyValue(name),
    focused: () => (document.activeElement ? nameOf(document.activeElement) : ''),
    advance: ({ ms }) => clock.advance(ms, (run) => act(run)),
    sleep: ({ ms }) => act(() => new Promise<void>((resolve) => real.setTimeout(resolve, ms))),
    timers: () => clock.pending(),
    logs: () => logs,
    warnings: () => warnings,
    crashes: () => crashes,
    calls: ({ name }) => spies[name] ?? [],
    theme: ({ dark }) => {
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    },
  };

  async function handle(command: Command): Promise<Reply> {
    const before = crashes.length;
    try {
      const run = commands[command.cmd] as (args: Command['args']) => unknown;
      const value = await run(command.args);
      if (command.cmd !== 'crashes' && crashes.length > before) return { ok: false, error: crashes[before] };
      return { ok: true, value };
    } catch (error) {
      return { ok: false, error: messageOf(error) };
    }
  }

  // Direct handle for the test suite, which drives the same bundle without an iframe.
  (window as unknown as Dict).__r2n = { handle, listen: (fn: (event: SandboxEvent) => void) => inbox.add(fn) };

  if (window.parent !== window) {
    const post = (data: unknown) => window.parent.postMessage({ r2n: data }, '*');
    inbox.add((event) => post({ event }));
    window.addEventListener('message', async (event) => {
      const data = event.data as { r2nCommand?: { id: number; command: Command } };
      if (event.source !== window.parent || !data?.r2nCommand) return;
      const { id, command } = data.r2nCommand;
      post({ id, reply: await handle(command) });
    });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => emit({ type: 'height', px: document.body.scrollHeight })).observe(document.body);
    }
    post({ event: { type: 'ready' } });
  }
}
