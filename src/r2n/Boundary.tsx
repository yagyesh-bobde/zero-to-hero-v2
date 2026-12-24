import { Component, type ReactNode } from 'react';
import { Btn } from './ui/basics';
import { cn } from './ui/cn';

/** One broken part shows a message. The rest of the page keeps working. */
export class Boundary extends Component<{ what: string; className?: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    if (!this.state.failed) return this.props.children;
    return <Broken title={`${this.props.what} didn’t load`} className={this.props.className} />;
  }
}

/** The button refreshes the page: React and some browsers remember a file that failed, so drawing again is not enough. */
export function Broken({ title, className }: { title: string; className?: string }) {
  return (
    <div role="alert" className={cn('grid content-start justify-items-start gap-3 py-12', className)}>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="text-soft">Check your internet connection, then refresh. Your progress is saved. If it happens again, it is our bug, not yours.</p>
      <Btn onClick={() => window.location.reload()}>Refresh the page</Btn>
    </div>
  );
}
