import { Check, Circle } from 'lucide-react';
import type { CheckResult } from '../engine/driver';
import { Card, Progress, Rich } from '../ui/basics';
import { cn } from '../ui/cn';

export function CheckList({ results }: { results: CheckResult[] }) {
  const passed = results.filter((r) => r.ok).length;
  return (
    <Card className="overflow-hidden">
      <div className="grid gap-2 border-b px-4 py-3">
        <div className="flex justify-between gap-3 text-sm">
          <span className="font-medium">Checks</span>
          <span className="text-soft tabular-nums">
            {passed} of {results.length} pass
          </span>
        </div>
        <Progress value={results.length ? passed / results.length : 0} color="var(--good)" label="Checks passed" />
      </div>
      <ul>
        {results.map((result) => (
          <li key={result.name} className="flex gap-3 border-b px-4 py-3 last:border-0">
            <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border', result.ok ? 'border-transparent bg-good text-card' : 'border-strong text-soft')}>
              {result.ok ? <Check aria-label="Passes" className="size-3.5" strokeWidth={3} /> : <Circle aria-label="Not yet" className="size-2" />}
            </span>
            <div className="min-w-0 text-[15px] leading-snug">
              <Rich>{result.name}</Rich>
              {result.message && (
                <p className="mt-1 text-soft [overflow-wrap:anywhere]">
                  <Rich>{result.message}</Rich>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
