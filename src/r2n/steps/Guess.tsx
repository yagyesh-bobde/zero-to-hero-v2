import type { GuessStep } from '../types';
import { CodeLines } from '../ui/CodeLines';
import { Questions } from './Questions';
import { Split, StepHead, type StepProps } from './shared';

export function Guess({ step, onDone }: StepProps<GuessStep>) {
  const questions = <Questions questions={step.questions} lang={step.lang ?? 'jsx'} onDone={onDone} />;
  return (
    <>
      <StepHead title={step.title} intro={step.intro ?? 'Say the answer in your head before you tap.'} />
      {step.code ? (
        <Split wide left={<CodeLines code={step.code} lang={step.lang ?? 'jsx'} file={step.file} />} right={questions} />
      ) : (
        <div className="max-w-3xl">{questions}</div>
      )}
    </>
  );
}
