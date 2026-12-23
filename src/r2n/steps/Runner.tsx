import { RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { compile } from '../engine/compile';
import { friendly } from '../engine/friendly';
import { compileOwn, runChecks, type Outcome, type RunSpec } from '../engine/run';
import { Sandbox } from '../engine/sandbox';
import { useDark } from '../storage';
import { Btn, Card } from '../ui/basics';
import { cn } from '../ui/cn';

const WAIT_MS = 400;

/** Runs code twice: once hidden with the checks, once on screen so you can try it. */
export function useRunner(spec: RunSpec, source: string) {
  const checkBox = useRef<HTMLDivElement>(null);
  const viewBox = useRef<HTMLDivElement>(null);
  const boxes = useRef<{ check: Sandbox; view: Sandbox } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [crash, setCrash] = useState<string | null>(null);
  const [height, setHeight] = useState(160);
  const [blank, setBlank] = useState(true);
  const run = useRef(0);
  const dark = useDark();

  useEffect(() => {
    const check = new Sandbox(checkBox.current!, spec.env, 'Hidden checks');
    const view = new Sandbox(viewBox.current!, spec.env, 'Live preview of your code', (event) => {
      if (event.type === 'log') setLogs((old) => [...old.slice(-99), event.text]);
      if (event.type === 'crash') setCrash(friendly(event.message));
      if (event.type === 'height') setHeight(event.px);
    });
    boxes.current = { check, view };
    return () => {
      check.close();
      view.close();
      boxes.current = null;
    };
  }, [spec.env]);

  const show = useCallback(
    async (text: string) => {
      const view = boxes.current?.view;
      const made = compile(text);
      // Half-typed code keeps the last good preview on screen.
      if (!view || !made.ok) return;
      setLogs([]);
      setCrash(null);
      const loaded = await view.send({ cmd: 'load', args: { mode: 'live', support: compileOwn(spec.support), code: made.unit, preview: compileOwn(spec.preview) } });
      if (!loaded.ok) {
        if (loaded.error !== 'R2N_CLOSED') setCrash(friendly(loaded.error));
        return;
      }
      const names = loaded.value as string[];
      const name = names.includes('Preview') ? 'Preview' : names.includes('default') ? 'default' : names.includes('App') ? 'App' : null;
      setBlank(!name);
      if (!name) return;
      const drawn = await view.send({ cmd: 'render', args: { name, props: {} } });
      if (!drawn.ok && drawn.error !== 'R2N_CLOSED') setCrash(friendly(drawn.error));
    },
    [spec],
  );

  useEffect(() => {
    void boxes.current?.view.send({ cmd: 'theme', args: { dark } });
  }, [dark, spec.env]);

  useEffect(() => {
    const mine = ++run.current;
    const isStale = () => mine !== run.current || !boxes.current;
    setBusy(true);
    const timer = window.setTimeout(
      async () => {
        const shown = show(source);
        const box = boxes.current;
        if (!box) return;
        const next = await runChecks(source, spec, box.check.send, isStale);
        if (!next || isStale()) return;
        setOutcome(next);
        await shown;
        if (isStale()) return;
        setBusy(false);
      },
      mine === 1 ? 0 : WAIT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [source, spec, show]);

  return { checkBox, viewBox, outcome, busy, logs, crash, height, blank, restart: () => void show(source) };
}

export function Preview({ runner, spec }: { runner: ReturnType<typeof useRunner>; spec: RunSpec }) {
  const { busy, checkBox, viewBox, logs, crash, height, blank, restart } = runner;
  const phone = spec.env === 'rn';
  return (
    <Card className="overflow-hidden">
      {busy && <span hidden data-busy />}
      <div className="flex min-h-11 items-center justify-between gap-3 border-b py-1 pr-1.5 pl-4">
        <span className="text-sm font-medium">Live preview</span>
        <Btn variant="ghost" size="sm" onClick={restart}>
          <RotateCcw aria-hidden />
          Restart
        </Btn>
      </div>
      <div className={cn('relative', phone && 'bg-muted p-4')}>
        <div
          ref={viewBox}
          className={cn('r2n-frame', phone && 'mx-auto w-full max-w-[290px] overflow-hidden rounded-[30px] border-[6px] border-foreground/85 bg-white')}
          style={{ height: phone ? 440 : Math.min(420, Math.max(110, height)) }}
        />
        {blank && !crash && (
          <p className={cn('absolute inset-0 grid place-items-center p-6 text-center text-sm text-soft', phone && 'mx-auto max-w-[250px]')}>Your code shows up here once it is complete.</p>
        )}
        {crash && (
          <div className="absolute inset-0 grid place-items-center overflow-auto bg-card/95 p-4 text-center text-sm">
            <p className="max-w-[36ch]">
              <strong className="mb-1 block text-bad">The preview stopped</strong>
              {crash}
            </p>
          </div>
        )}
      </div>
      {logs.length > 0 && (
        <div className="border-t">
          <div className="px-4 pt-2 text-xs font-medium text-soft">console.log</div>
          <div tabIndex={0} role="log" aria-label="console.log" className="max-h-32 overflow-auto px-4 pt-1 pb-3 font-mono text-[12.5px] leading-6">
            {logs.map((line, i) => (
              <div key={i} className="[overflow-wrap:anywhere] whitespace-pre-wrap">{line}</div>
            ))}
          </div>
        </div>
      )}
      {phone && (
        <p className="border-t px-4 py-2.5 text-[13px] leading-snug text-soft">
          Your React Native code really runs, but a browser draws it (react-native-web). A real phone can look and feel a bit different.
        </p>
      )}
      <div ref={checkBox} aria-hidden inert className="pointer-events-none fixed top-0 -left-[2000px] h-[800px] w-[390px] opacity-0" />
    </Card>
  );
}
