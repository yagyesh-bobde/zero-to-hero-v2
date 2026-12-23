import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, House } from 'lucide-react';
import { browseLab } from '../engine/client';

interface Visit { url: string; html: string; status: number }

/** Clicks and forms inside the page are sent out as messages, because there is no real server behind it. */
const BRIDGE = `<script>
addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  e.preventDefault();
  const href = a.getAttribute('href');
  if (!href.startsWith('#')) parent.postMessage({ site: true, method: 'GET', href }, '*');
});
addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries([...new FormData(form, e.submitter)].filter(([, v]) => typeof v === 'string'));
  const post = form.method.toLowerCase() === 'post';
  parent.postMessage({ site: true, method: post ? 'POST' : 'GET', href: post ? form.getAttribute('action') || '' : '?' + new URLSearchParams(data), data }, '*');
});
<\/script>`;

/** A small browser for pages the learner's own Django code makes. */
export function Site({ start }: { start: string }) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [busy, setBusy] = useState(true);
  const [problem, setProblem] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const here = visits.at(-1);
  const url = useRef(start);
  url.current = here?.url ?? start;

  const open = useCallback(async (to: string, options: { method?: 'GET' | 'POST'; data?: Record<string, string>; fresh?: boolean } = {}) => {
    setBusy(true);
    setProblem('');
    try {
      const page = await browseLab({ url: to, ...options });
      setVisits((v) => [...(options.fresh ? [] : v), page].slice(-20));
    } catch (e) {
      setProblem(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }, []);
  useEffect(() => { void open(start, { fresh: true }); }, [open, start]);
  useEffect(() => {
    const hear = (e: MessageEvent<{ site?: boolean; method: 'GET' | 'POST'; href: string; data?: Record<string, string> }>) => {
      if (e.source !== frame.current?.contentWindow || !e.data?.site) return;
      const to = new URL(e.data.href, `http://lab${url.current}`);
      if (to.host === 'lab') void open(to.pathname + to.search, { method: e.data.method, data: e.data.method === 'POST' ? e.data.data : undefined });
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [open]);

  return (
    <section className="site" aria-label="Your site">
      <div className="site-bar">
        <button className="btn icon small-btn" aria-label="Back" disabled={busy || visits.length < 2} onClick={() => setVisits(visits.slice(0, -1))}><ArrowLeft size={16} /></button>
        <button className="btn icon small-btn" aria-label="Start page" disabled={busy} onClick={() => void open(start)}><House size={16} /></button>
        <span>{url.current}{busy ? ' …' : ''}</span>
      </div>
      {problem && <p className="err" role="alert">{problem}</p>}
      {here && <iframe ref={frame} title="Your Django site" sandbox="allow-scripts" srcDoc={here.html.replace('</body>', `${BRIDGE}</body>`)} />}
    </section>
  );
}
