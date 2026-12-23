import { describe, expect, it } from 'vitest';
import { spy } from '../../src/r2n/engine/driver';
import { compile } from '../../src/r2n/engine/compile';
import { runChecks, type RunSpec } from '../../src/r2n/engine/run';
import { sandbox } from './harness';

const counter = `import { useState } from 'react';
export default function App() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Count {n}</button>;
}`;
const web = (checks: RunSpec['checks'], more: Partial<RunSpec> = {}): RunSpec => ({ env: 'web', checks, ...more });
const check = async (code: string, spec: RunSpec) => runChecks(code, spec, await sandbox(spec.env));

describe('compile', () => {
  it('finds names and reports the line of a mistake', () => {
    expect(compile('const { a, b: [c] } = x; function F() {} let d = 1')).toMatchObject({ ok: true, unit: { names: ['a', 'c', 'F', 'd'] } });
    expect(compile('const a = 1;\nconst b = (;')).toMatchObject({ ok: false, line: 2 });
  });
});

describe('sandbox', () => {
  it('renders, clicks and reads', async () => {
    const out = await check(counter, web([{ name: 'counts', run: async (t) => {
      await t.render();
      await t.click('Count 0');
      await t.click('button');
      t.expect((await t.text()) === 'Count 2', 'no');
    } }]));
    expect(out).toEqual({ state: 'checked', passed: true, results: [{ name: 'counts', ok: true }] });
  });

  const never = (name: string, code: string, run: RunSpec['checks'][number]['run']) =>
    it(`survives ${name}`, async () => {
      const out = await check(code, web([{ name, run }]));
      expect(out).toMatchObject({ state: 'checked', passed: false });
      if (out?.state === 'checked') expect(out.results[0].message).toBeTruthy();
      // and still works afterwards
      expect(await check(counter, web([{ name: 'ok', run: async (t) => t.render() }]))).toMatchObject({ passed: true });
    });
  never('an endless while loop', 'function go() { while (true) {} }', async (t) => void (await t.call('go')));
  never('an endless loop without braces', 'function go() { for (;;) 1; }', async (t) => void (await t.call('go')));
  never('endless promises', 'function go() { const f = () => Promise.resolve().then(f); return f(); }', async (t) => void (await t.call('go')));
  never('endless recursion', 'function go() { return go() + 1; }', async (t) => void (await t.call('go')));
  never('state set while drawing', `import { useState } from 'react'; export default function App() { const [n, s] = useState(0); s(n + 1); return n; }`, (t) => t.render());
  never('an effect that feeds itself', `import { useState, useEffect } from 'react'; export default function App() { const [n, s] = useState(0); useEffect(() => { s(n + 1); }); return <p>{n}</p>; }`, (t) => t.render());
  never('a crash in a tap handler', `export default function App() { return <button onClick={() => { null.x; }}>Go</button>; }`, async (t) => {
    await t.render();
    await t.click('Go');
  });

  it('stops a top-level endless loop before any check', async () => {
    expect(await check('while (true) {}', web([{ name: 'x', run: async () => undefined }]))).toMatchObject({ state: 'stopped' });
  });

  it('moves a fake clock and counts timers', async () => {
    const out = await check(
      `import { useEffect, useState } from 'react';
       export default function App() { const [s, set] = useState(0);
         useEffect(() => { const id = setInterval(() => set((x) => x + 1), 1000); return () => clearInterval(id); }, []);
         return <p>{s}s</p>; }`,
      web([{ name: 'ticks', run: async (t) => {
        await t.render();
        await t.advance(3000);
        t.expect((await t.text()) === '3s', await t.text());
        t.expect((await t.timers()) === 1, 'one timer');
        await t.unmount();
        t.expect((await t.timers()) === 0, 'cleaned');
      } }]),
    );
    expect(out).toMatchObject({ passed: true });
  });

  it('names a missing import', async () => {
    const out = await check('export default function App() { useState(0); return null; }', web([{ name: 'x', run: (t) => t.render() }]));
    expect(out).toMatchObject({ results: [{ message: expect.stringContaining('didn\'t import it') }] });
  });

  it('runs React Native code', async () => {
    const out = await check(
      `import { useState } from 'react';
       import { View, Text, Pressable, TextInput, FlatList, AppState } from 'react-native';
       import AsyncStorage from '@react-native-async-storage/async-storage';
       export default function App() {
         const [name, setName] = useState('');
         const [sent, setSent] = useState([]);
         return <View style={{ padding: 12 }}>
           <TextInput accessibilityLabel="Name" value={name} onChangeText={setName} onSubmitEditing={() => setSent([...sent, name])} />
           <Pressable accessibilityRole="button" onPress={async () => { await AsyncStorage.setItem('n', name); setSent([...sent, name]); }}><Text>Send</Text></Pressable>
           <FlatList data={sent} keyExtractor={(x) => x} renderItem={({ item }) => <Text>Hi {item}</Text>} />
         </View>;
       }`,
      { env: 'rn', checks: [{ name: 'rn', run: async (t) => {
        await t.render();
        await t.type('Name', 'Ada');
        await t.click('Send');
        t.expect((await t.text()).includes('Hi Ada'), await t.text());
        t.expect((await t.eval(`phone.storage.get('n')`)) === 'Ada', 'saved');
        await t.type('Name', 'Bo');
        await t.enter('Name');
        t.expect((await t.text()).includes('Hi Bo'), await t.text());
      } }] },
    );
    expect(out).toEqual({ state: 'checked', passed: true, results: [{ name: 'rn', ok: true }] });
  });

  const one = (run: RunSpec['checks'][number]['run']): RunSpec['checks'] => [{ name: 'it works', run }];
  const passes = async (code: string, spec: RunSpec) => expect(await check(code, spec)).toEqual({ state: 'checked', passed: true, results: [{ name: 'it works', ok: true }] });

  it('pretends focus, and finds a field by its label', () =>
    passes(
      `import { useRef, useState } from 'react';
       export default function App() {
         const box = useRef(null);
         const [text, setText] = useState('');
         const [log, setLog] = useState([]);
         return <div>
           <label>City <input ref={box} value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setLog((l) => [...l, 'in'])} onBlur={() => setLog((l) => [...l, 'out'])} /></label>
           <button onClick={() => box.current.focus()}>Go there</button>
           <button onClick={() => box.current.blur()}>Leave</button>
           <p>{log.join(' ')}</p>
         </div>;
       }`,
      web(one(async (t) => {
        await t.render();
        await t.click('Go there');
        t.expect((await t.focused()) === 'City', await t.focused());
        await t.click('Leave');
        t.expect((await t.text('p')) === 'in out', await t.text('p'));
        await t.type('City', 'Oslo');
        t.expect((await t.value('City')) === 'Oslo', await t.value('City'));
      })),
    ));

  it('records a tap event in a spy, and keeps every part of console.error', () =>
    passes(
      `export default function App({ onTap }) { return <button onClick={(e) => { onTap(e); console.error('Failed', 404, 'x'); }}>Go</button>; }`,
      web(one(async (t) => {
        await t.render('App', { onTap: spy('tap') });
        await t.click('Go');
        t.expect(JSON.stringify(await t.calls('tap')) === '[["[event]"]]', JSON.stringify(await t.calls('tap')));
        t.expect((await t.warnings()).includes('Failed 404 x'), (await t.warnings()).join());
      })),
    ));

  it('sees a React Native Modal, and lets paddingTop beat padding in any order', () =>
    passes(
      `import { useState } from 'react';
       import { Modal, Pressable, Text, View } from 'react-native';
       export default function App() {
         const [open, setOpen] = useState(false);
         return <View testID="box" style={{ paddingTop: 70, padding: 20 }}>
           <Pressable accessibilityRole="button" onPress={() => setOpen(true)}><Text>Open</Text></Pressable>
           <Modal visible={open}><Text>Inside</Text></Modal>
         </View>;
       }`,
      { env: 'rn', checks: one(async (t) => {
        await t.render();
        t.expect((await t.style('[data-testid=box]', 'padding-top')) === '70px', await t.style('[data-testid=box]', 'padding-top'));
        t.expect((await t.style('[data-testid=box]', 'padding-left')) === '20px', 'left');
        await t.click('Open');
        t.expect((await t.text()).includes('Inside'), await t.text());
      }) },
    ));
});
