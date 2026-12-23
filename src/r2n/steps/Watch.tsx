import { useCallback, useState } from 'react';
import type { WatchStep } from '../types';
import { Card, Note, Rich } from '../ui/basics';
import { StepHead, type StepProps } from './shared';

export function Watch({ step, isDone, onDone }: StepProps<WatchStep>) {
  const [seen, setSeen] = useState(isDone);
  const done = useCallback(() => {
    setSeen(true);
    onDone();
  }, [onDone]);
  const { View } = step;
  return (
    <>
      <StepHead title={step.title} intro={step.intro} simulated={step.simulated} />
      <Card className="p-4 sm:p-6">
        <div className="grid min-w-0 gap-5">
          <View done={done} />
        </div>
      </Card>
      <div aria-live="polite">
        {seen && (
          <Note tone="good" className="animate-rise">
            <Rich>{step.takeaway}</Rich>
          </Note>
        )}
      </div>
    </>
  );
}
