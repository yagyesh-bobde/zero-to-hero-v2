import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';
import { retryLab, useLab } from '../engine/client';

export const stageText = { idle: 'Python is not started', python: 'Getting Python', django: 'Getting Django', ready: 'Python and Django ready', failed: 'Python did not load' };

/** Small sign in the top bar. */
export function LabChip() {
  const lab = useLab();
  if (lab.stage === 'idle') return null;
  const percent = Math.round(lab.progress * 100);
  return (
    <span className={`lab-chip is-${lab.stage}`} role="status" aria-live={lab.stage === 'ready' || lab.stage === 'failed' ? 'polite' : 'off'} title={stageText[lab.stage]}>
      {lab.stage === 'ready' ? <Check size={14} /> : lab.stage === 'failed' ? <TriangleAlert size={14} /> : <LoaderCircle size={14} className="spin" />}
      <span className="lab-chip-text">{lab.stage === 'ready' ? 'Django ready' : lab.stage === 'failed' ? 'Not loaded' : <><span className="lab-chip-stage">{stageText[lab.stage]} </span>{percent}%</>}</span>
    </span>
  );
}

/** Bigger notice, where code is about to run. */
export function LabWait({ django }: { django?: boolean }) {
  const lab = useLab();
  if (lab.stage === 'ready' || (lab.stage === 'django' && !django)) return null;
  if (lab.stage === 'failed')
    return (
      <div className="lab-wait is-bad" role="alert">
        <p><strong>Python did not load.</strong> It comes from the internet the first time, so check your connection. The other steps still work.</p>
        <p className="small">{lab.message}</p>
        <button className="btn" onClick={retryLab}>Try again</button>
      </div>
    );
  const percent = Math.round(lab.progress * 100);
  return (
    <div className="lab-wait" role="status">
      <p><strong>{lab.stage === 'django' ? 'Python is here. Now Django.' : 'Getting real Python into this page.'}</strong> About 8 MB the first time. After that your browser keeps most of it. You can type already.</p>
      <div className="bar" aria-hidden="true"><i style={{ width: `${Math.max(4, percent)}%` }} /></div>
    </div>
  );
}
