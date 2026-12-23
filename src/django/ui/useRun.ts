import { useCallback, useEffect, useRef, useState } from 'react';
import { runLab } from '../engine/client';
import type { RunResult, RunSpec } from '../engine/protocol';

/** Run code, and ignore answers that come back after newer code was sent. */
export function useRun(onPass: () => void) {
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [stale, setStale] = useState(false);
  const turn = useRef(0);
  const timer = useRef<number>(undefined);
  const pass = useRef(onPass);
  pass.current = onPass;

  useEffect(() => () => {
    turn.current += 1;
    window.clearTimeout(timer.current);
  }, []);

  const run = useCallback(async (spec: RunSpec) => {
    window.clearTimeout(timer.current);
    const mine = ++turn.current;
    setBusy(true);
    setProblem('');
    try {
      const answer = await runLab(spec);
      if (mine !== turn.current) return;
      setResult(answer);
      setStale(false);
      if (answer.ok && spec.checks) pass.current();
    } catch (e) {
      if (mine !== turn.current) return;
      setProblem(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }, []);
  const runSoon = useCallback((spec: RunSpec, wait: number) => {
    window.clearTimeout(timer.current);
    setStale(true);
    timer.current = window.setTimeout(() => void run(spec), wait);
  }, [run]);
  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    turn.current += 1;
    setBusy(false);
    setResult(null);
    setProblem('');
  }, []);
  return { result, busy, problem, stale, run, runSoon, clear };
}
