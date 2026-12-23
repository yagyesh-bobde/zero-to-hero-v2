import type { CSSProperties } from 'react';
import {
  Bell, Clock, Code2, CreditCard, Database, FileCode2, Globe, ListOrdered, Lock, Mail, Monitor, Server, Shield, Smartphone, UserRound, Cog, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Block, IconName } from '../types';
import { Code, CodeCard, cleanCode } from './Code';
import { Rich } from './rich';

const ICONS: Record<IconName, LucideIcon> = {
  browser: Monitor, phone: Smartphone, server: Server, db: Database, queue: ListOrdered, worker: Cog, redis: Zap, mail: Mail,
  user: UserRound, file: FileCode2, lock: Lock, clock: Clock, globe: Globe, bell: Bell, card: CreditCard, shield: Shield, code: Code2,
};

export function Blocks({ blocks, scene = 0 }: { blocks: Block[]; scene?: number }) {
  return <div className="blocks">{blocks.map((b, i) => <BlockView key={`${i}-${b.t}`} block={b} scene={scene} />)}</div>;
}

function BlockView({ block: b, scene }: { block: Block; scene: number }) {
  switch (b.t) {
    case 'flow': return <Flow block={b} scene={scene} />;
    case 'table':
      return (
        <figure className="dt">
          <figcaption>{b.name}</figcaption>
          <div className="dt-scroll" tabIndex={0} role="group" aria-label={`Table: ${b.name}`}>
            <table>
              <thead><tr>{b.cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {b.rows.map((r, i) => (
                  <tr key={i} className={r.tone ? `row-${r.tone}` : ''}>
                    {r.cells.map((c, j) => <td key={j}>{c}{j === 0 && r.tone === 'drop' && <span className="sr"> (left out)</span>}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!b.rows.length && <p className="small dt-more">No rows.</p>}
        </figure>
      );
    case 'timeline': return <Timeline block={b} />;
    case 'code':
      return <CodeCard title={b.file} lang={b.lang}><Code code={b.text} lang={b.lang} on={b.on} plain={cleanCode(b.text).split('\n').length < 3} /></CodeCard>;
    case 'out':
      return (
        <div className={`term ${b.tone ? `is-${b.tone}` : ''}`}>
          <span className="term-title">{b.title ?? 'Printed'}</span>
          <pre tabIndex={0}>{cleanCode(b.text)}</pre>
        </div>
      );
    case 'vars':
      return (
        <div className="vars">
          {b.title && <span className="mini-title">{b.title}</span>}
          <dl>{b.items.map((v) => <div key={v.name} className={v.tone ? `is-${v.tone}` : ''}><dt>{v.name}</dt><dd key={v.value}>{v.value}</dd></div>)}</dl>
        </div>
      );
    case 'stack':
      return (
        <div className="stack-block">
          <span className="mini-title">{b.name}</span>
          <ul>{b.items.map((x, i) => <li key={`${x.text}-${i}`} className={x.tone ? `is-${x.tone}` : ''}><Rich text={x.text} /></li>)}{!b.items.length && <li className="none">{b.empty ?? 'Empty'}</li>}</ul>
        </div>
      );
    case 'screen':
      return (
        <div className={`screen kind-${b.kind ?? 'list'}`} role="img" aria-label={`Screen: ${b.title}. ${b.kind === 'loading' ? 'Loading' : b.lines.join('. ')}`}>
          <b>{b.title}</b>
          {b.kind === 'loading' ? <><i /><i /><i /></> : b.lines.map((l, i) => <span key={`${i}${l}`}>{l}</span>)}
        </div>
      );
    case 'note': return <p className={`note ${b.tone ? `is-${b.tone}` : ''}`}><Rich text={b.text} /></p>;
    case 'compare':
      return (
        <div className={`compare n${b.sides.length}`}>
          {b.sides.map((s) => (
            <section key={s.title} className={s.tone ? `is-${s.tone}` : ''}>
              <h3>{s.title}</h3>
              <Blocks blocks={s.blocks} scene={scene} />
            </section>
          ))}
        </div>
      );
    case 'row': return <div className={`row-block n${b.blocks.length}`}>{b.blocks.map((x, i) => <BlockView key={i} block={x} scene={scene} />)}</div>;
  }
}

function Flow({ block: { nodes, move }, scene }: { block: Extract<Block, { t: 'flow' }>; scene: number }) {
  const low = move ? Math.min(move.from, move.to) : -1;
  const high = move ? Math.max(move.from, move.to) : -1;
  const back = Boolean(move && move.to < move.from);
  return (
    <div className="flow-wrap">
      <ol className={`flow n${nodes.length}`}>
        {nodes.map((n, i) => {
          const Icon = ICONS[n.icon ?? 'server'];
          const live = move && i >= low && i < high;
          const middle = move && i === Math.floor((low + high - 1) / 2);
          const lit = move && (i === move.to || i === move.from);
          return (
            <li key={i}>
              <div className={`node ${n.tone ? `is-${n.tone}` : ''} ${lit ? 'lit' : ''}`}>
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <b>{n.name}</b>
                {n.note && <small key={n.note}><Rich text={n.note} /></small>}
              </div>
              {i < nodes.length - 1 && (
                <div className={`wire ${live ? 'live' : ''} ${back ? 'back' : ''} ${live && move.tone ? `is-${move.tone}` : ''}`}>
                  {live && <i key={`${scene}`} style={{ '--hop': back ? high - 1 - i : i - low } as CSSProperties} aria-hidden="true" />}
                  {middle && <span className="move-label" key={`l${scene}`}>{move.label}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Timeline({ block: b }: { block: Extract<Block, { t: 'timeline' }> }) {
  return (
    <div className="timeline" style={{ '--lanes': b.lanes.length } as CSSProperties}>
      <div className="tl-head">{b.lanes.map((l) => <b key={l}>{l}</b>)}{b.shared && <b className="tl-shared">{b.shared}</b>}</div>
      <ol>
        {b.rows.map((r, i) => (
          <li key={i} className={r.tone ? `is-${r.tone}` : ''}>
            <span className="tl-cell" style={{ gridColumn: r.lane + 1 }}><span className="sr">{b.lanes[r.lane]}: </span><Rich text={r.text} /></span>
            {b.shared && <span className="tl-value" style={{ gridColumn: b.lanes.length + 1 }}>{r.value}</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
