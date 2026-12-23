import { useEffect, useState } from 'react';
import { Check, Circle, X } from 'lucide-react';
import type { CheckResult, HttpOut, RunError, RunResult, TableOut } from '../engine/protocol';
import { Code } from './Code';
import { Rich } from './rich';

export function DataTable({ table }: { table: Pick<TableOut, 'title' | 'cols' | 'rows'> & { more?: number } }) {
  return (
    <figure className="dt">
      <figcaption>{table.title}<span>{table.rows.length + (table.more ?? 0)} {table.rows.length + (table.more ?? 0) === 1 ? 'row' : 'rows'}</span></figcaption>
      <div className="dt-scroll" tabIndex={0} role="group" aria-label={`Table: ${table.title}`}>
        <table>
          <thead><tr>{table.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {table.more ? <p className="small dt-more">and {table.more} more</p> : null}
      {!table.rows.length && <p className="small dt-more">No rows.</p>}
    </figure>
  );
}

export function HttpCard({ http }: { http: HttpOut }) {
  const tone = http.status < 300 ? 'good' : http.status < 400 ? 'info' : 'bad';
  return (
    <figure className="http">
      <figcaption><b className={`status is-${tone}`}>{http.status}</b> {http.reason}<span>{http.title}</span></figcaption>
      <div className="http-headers">{Object.entries(http.headers).map(([k, v]) => <div key={k}><b>{k}:</b> {v}</div>)}</div>
      {http.body && <Code code={http.body} lang={/^[[{"\d]/.test(http.body) ? 'json' : 'text'} plain />}
    </figure>
  );
}

export function ErrorCard({ error }: { error: RunError }) {
  return (
    <div className="err" role="alert">
      <p><strong>{error.kind === 'Timeout' ? 'Stopped' : error.kind}{error.line ? ` on line ${error.line}` : ''}.</strong> {error.plain}</p>
      {error.traceback && (
        <details>
          <summary>Show the full traceback</summary>
          <pre tabIndex={0}>{error.traceback}</pre>
        </details>
      )}
    </div>
  );
}

export function Checks({ labels, results, stale }: { labels: string[]; results?: CheckResult[]; stale?: boolean }) {
  const list: (CheckResult | { label: string; ok: null; message: '' })[] = results?.length ? results : labels.map((label) => ({ label, ok: null, message: '' }));
  return (
    <ul className={`checks ${stale ? 'is-stale' : ''}`} aria-label="Checks">
      {list.map((c) => (
        <li key={c.label} className={c.ok === null ? '' : c.ok ? 'good' : 'bad'}>
          <span className="mark" aria-hidden="true">{c.ok === null ? <Circle size={15} /> : c.ok ? <Check size={15} strokeWidth={3} /> : <X size={15} strokeWidth={3} />}</span>
          <div>
            <span><span className="sr">{c.ok === null ? 'To do: ' : c.ok ? 'Pass: ' : 'Not yet: '}</span><Rich text={c.label} /></span>
            {c.message && <p>{c.message}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

type Tab = 'result' | 'sql' | 'out';

/** What the code gave back: tables and responses, the SQL behind them, and printed text. */
export function Output({ result }: { result: RunResult }) {
  const has: Record<Tab, boolean> = { result: result.panels.length > 0, sql: result.sql.length > 0, out: result.stdout.trim() !== '' };
  const tabs = (['result', 'out', 'sql'] as Tab[]).filter((t) => has[t]);
  const [picked, setPicked] = useState<Tab | null>(null);
  const [full, setFull] = useState(false);
  useEffect(() => setFull(false), [picked]);
  const tab = picked && has[picked] ? picked : tabs[0];
  if (!tab) return null;
  const names: Record<Tab, string> = { result: 'Result', out: 'Printed', sql: `SQL (${result.sql.length})` };
  return (
    <section className="output" aria-label="What your code gave back">
      <div className="tabs" role="tablist">
        {tabs.map((t) => <button key={t} role="tab" aria-selected={t === tab} onClick={() => setPicked(t)}>{names[t]}</button>)}
      </div>
      <div className="output-body">
        {tab === 'result' && result.panels.map((p, i) => (p.type === 'table' ? <DataTable key={i} table={p} /> : <HttpCard key={i} http={p} />))}
        {tab === 'out' && <pre className="printed" tabIndex={0}>{result.stdout.trimEnd()}</pre>}
        {tab === 'sql' && (
          <>
            {result.sql.map((q, i) => <Code key={i} code={full ? q.full : q.sql} lang="sql" plain />)}
            {result.sql.some((q) => q.full !== q.sql) && <button className="link" onClick={() => setFull(!full)}>{full ? 'Hide the long column lists' : 'Show every column'}</button>}
          </>
        )}
      </div>
    </section>
  );
}
