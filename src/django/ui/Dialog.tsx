import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** A native dialog: Esc closes it, focus stays inside, and a click outside closes it too. */
export function Dialog({ title, onClose, children, side }: { title: string; onClose: () => void; children: ReactNode; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className={side ? 'dialog side' : 'dialog'} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dialog-in">
        <header><h2>{title}</h2><button className="btn icon ghost" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="dialog-body">{children}</div>
      </div>
    </dialog>
  );
}
