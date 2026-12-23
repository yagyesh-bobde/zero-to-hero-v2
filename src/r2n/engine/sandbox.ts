import type { Command, Reply, SandboxEvent, Send } from './protocol';
import type { Env } from './run';

const TIMEOUT_MS = 6000;

const scripts: Record<Env, () => Promise<{ default: string }>> = {
  web: () => import('virtual:r2n-sandbox/web'),
  rn: () => import('virtual:r2n-sandbox/rn'),
};

const CSS = `
:root{--bg:#fff;--fg:#18181b;--soft:#71717a;--line:#e4e4e7;--fill:#f4f4f5;--btn:#18181b;--on-btn:#fafafa;--good:#15803d;--bad:#b91c1c;color-scheme:light}
:root[data-theme=dark]{--bg:#111113;--fg:#f4f4f5;--soft:#a1a1aa;--line:#2e2e33;--fill:#1f1f23;--btn:#f4f4f5;--on-btn:#18181b;--good:#4ade80;--bad:#f87171;color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--fg)}
`;
const CSS_WEB = `${CSS}
body{font:15px/1.5 Geist,Inter,system-ui,sans-serif}
#app{padding:16px;overflow-wrap:anywhere}
h1,h2,h3,p,ul,ol{margin:0 0 10px}h1{font-size:20px}h2{font-size:17px}h3{font-size:15px}
ul,ol{padding-left:20px}
button{font:inherit;font-weight:500;color:var(--on-btn);background:var(--btn);border:0;border-radius:8px;padding:8px 14px;margin:0 6px 6px 0;cursor:pointer}
button:disabled{opacity:.45;cursor:default}
input,select,textarea{font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0 6px 6px 0;max-width:100%}
input[type=checkbox],input[type=radio]{margin:0 8px 0 0;accent-color:var(--btn);width:16px;height:16px;vertical-align:-2px}
:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}
.card{border:1px solid var(--line);border-radius:10px;padding:12px;margin:0 0 10px}
.soft{color:var(--soft)}.good{color:var(--good)}.bad{color:var(--bad)}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
`;
const CSS_RN = `${CSS}
:root[data-theme=dark]{--bg:#fff;--fg:#18181b;color-scheme:light}
html,body{height:100%}
body{font:15px/1.4 system-ui,sans-serif;overflow:hidden}
#app{height:100%;display:flex;flex-direction:column}
`;

export async function sandboxHtml(env: Env): Promise<string> {
  const { default: script } = await scripts[env]();
  const css = env === 'rn' ? CSS_RN : CSS_WEB;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview</title><style>${css}</style></head><body><script>${script.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
}

/**
 * One sandboxed iframe. It has no access to the page or its storage.
 * If it stops answering, it is thrown away and built again.
 */
export class Sandbox {
  private frame: HTMLIFrameElement | null = null;
  private ready: Promise<void> | null = null;
  private waiting = new Map<number, (reply: Reply) => void>();
  private nextId = 1;
  private closed = false;

  constructor(
    private readonly parent: HTMLElement,
    private readonly env: Env,
    private readonly title: string,
    private readonly onEvent: (event: SandboxEvent) => void = () => undefined,
  ) {
    window.addEventListener('message', this.receive);
  }

  private receive = (event: MessageEvent) => {
    if (!this.frame || event.source !== this.frame.contentWindow) return;
    const data = (event.data as { r2n?: { id?: number; reply?: Reply; event?: SandboxEvent } } | null)?.r2n;
    if (!data) return;
    if (data.event) {
      if (data.event.type === 'ready') this.onReady?.();
      this.onEvent(data.event);
    } else if (data.id && data.reply) {
      this.waiting.get(data.id)?.(data.reply);
      this.waiting.delete(data.id);
    }
  };
  private onReady: (() => void) | null = null;

  private boot(): Promise<void> {
    this.ready ??= (async () => {
      const html = await sandboxHtml(this.env);
      if (this.closed) return;
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.title = this.title;
      const loaded = new Promise<void>((resolve) => (this.onReady = resolve));
      frame.srcdoc = html;
      this.frame = frame;
      this.parent.replaceChildren(frame);
      await loaded;
    })();
    return this.ready;
  }

  send: Send = async (command: Command) => {
    await this.boot();
    const target = this.frame?.contentWindow;
    if (this.closed || !target) return { ok: false, error: 'R2N_CLOSED' };
    const id = this.nextId++;
    return new Promise<Reply>((resolve) => {
      const timer = window.setTimeout(() => {
        this.waiting.delete(id);
        this.restart();
        resolve({ ok: false, error: 'R2N_TIMEOUT' });
      }, TIMEOUT_MS);
      this.waiting.set(id, (reply) => {
        window.clearTimeout(timer);
        resolve(reply);
      });
      target.postMessage({ r2nCommand: { id, command } }, '*');
    });
  };

  private restart() {
    this.waiting.forEach((resolve) => resolve({ ok: false, error: 'R2N_TIMEOUT' }));
    this.waiting.clear();
    this.frame?.remove();
    this.frame = null;
    this.ready = null;
  }

  close() {
    this.closed = true;
    window.removeEventListener('message', this.receive);
    this.waiting.forEach((resolve) => resolve({ ok: false, error: 'R2N_CLOSED' }));
    this.waiting.clear();
    this.frame?.remove();
    this.frame = null;
  }
}
