import type { GuessStep } from '../../types';
import { Code, CodeCard } from '../Code';
import { Questions } from '../Questions';
import { StepHead, type StepProps } from '../StepShell';

export default function Guess({ step, onDone }: StepProps<GuessStep>) {
  return (
    <>
      <StepHead step={step} />
      <div className={step.code ? 'guess with-code' : 'guess'}>
        {step.code && <div className="stick"><CodeCard title={step.file} lang={step.lang}><Code code={step.code} lang={step.lang} /></CodeCard></div>}
        <Questions questions={step.questions} onDone={onDone} />
      </div>
    </>
  );
}
