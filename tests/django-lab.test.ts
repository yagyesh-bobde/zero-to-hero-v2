import { beforeAll, describe, expect, it } from 'vitest';
import { DJANGO_VERSION } from '../src/django/engine/boot';
import type { RunResult, RunSpec } from '../src/django/engine/protocol';
import { startLab, type Lab } from './django-pyodide';

let lab: Lab;
const run = (spec: Partial<RunSpec> & { code: string }): RunResult => {
  const { code, main = 'main.py', files = {}, ...rest } = spec;
  return lab.run({ limit: 0.4, main, files: { ...files, [main]: code }, ...rest });
};
const dj = (spec: Partial<RunSpec> & { code: string }) => run({ django: true, limit: 4, main: 'gigs/work.py', ...spec });

beforeAll(async () => {
  lab = await startLab();
}, 40_000);

describe('the practice lab: Python', () => {
  it('runs code and keeps what it prints', () => {
    const r = run({ code: 'x = 2\nprint(x + 1)' });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe('3\n');
    expect(r.ok).toBe(true);
  });
  it('stops an endless loop, even when the code catches every Exception', () => {
    const r = run({ code: 'while True:\n    try:\n        x = 1\n    except Exception:\n        pass' });
    expect(r.error?.kind).toBe('Timeout');
    expect(run({ code: 'print(1)' }).stdout).toBe('1\n');
  });
  it('stops an endless loop inside a check', () => {
    const r = run({ code: 'def f():\n    while True: pass', checks: "@check('stops')\ndef _():\n    f()" });
    expect(r.checks[0]).toMatchObject({ ok: false });
    expect(r.checks[0].message).toContain('too long');
  });
  it('stops loops that sit on one line', () => {
    expect(run({ code: 'while True: pass' }).error?.kind).toBe('Timeout');
    expect(run({ code: 'import itertools\nx = [n for n in itertools.count() if n < 0]' }).error?.kind).toBe('Timeout');
  });
  it('explains errors in plain words, with the line', () => {
    expect(run({ code: 'a = 1\nb = true' }).error).toMatchObject({ kind: 'NameError', line: 2, plain: 'Python writes True with a capital T.' });
    expect(run({ code: 'if 1 == 1\n    pass' }).error).toMatchObject({ kind: 'SyntaxError', line: 1 });
    expect(run({ code: 'if True:\npass' }).error).toMatchObject({ kind: 'IndentationError', line: 2 });
    expect(run({ code: "d = {'a': 1}\nprint(d.a)" }).error?.plain).toContain('square brackets');
  });
  it('records each step with the values', () => {
    const r = run({ code: 'total = 0\nfor n in [1, 2]:\n    total += n\nprint(total)', trace: true });
    expect(r.trace.map((t) => t.line)).toEqual([1, 2, 3, 2, 3, 2, 4]);
    expect(r.trace.at(-1)?.vars).toMatchObject({ total: '3', n: '2' });
  });
  it('waits without waiting', () => {
    const started = Date.now();
    const r = run({
      code: 'import asyncio, time\nasync def nap(n):\n    await asyncio.sleep(n)\n    return n\nasync def both():\n    return await asyncio.gather(nap(2), nap(3))',
      checks: "@check('3 seconds, not 5')\ndef _():\n    start = elapsed()\n    eq(run(both()), [2, 3])\n    eq(elapsed() - start, 3)",
    });
    expect(r.checks).toEqual([{ label: '3 seconds, not 5', ok: true, message: '' }]);
    expect(Date.now() - started).toBeLessThan(1500);
  });
  it('forgets files from the run before', () => {
    expect(run({ code: 'import helper\nprint(helper.x)', files: { 'helper.py': 'x = 1' } }).stdout).toBe('1\n');
    expect(run({ code: 'import helper\nprint(helper.x)', files: { 'helper.py': 'x = 2' } }).stdout).toBe('2\n');
    expect(run({ code: 'import helper' }).error?.kind).toBe('ModuleNotFoundError');
  });
});

describe('the practice lab: Django', () => {
  it('uses the models file of the learner in a lab that has only started', () => {
    const r = dj({ main: 'shop/models.py', code: 'from django.db import models\n\nclass Mug(models.Model):\n    name = models.CharField(max_length=20)\n', demo: 'Mug.objects.create(name="Blue")\nprint(Mug.objects.count())' });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe('1\n');
  });
  it('counts queries around a request, also after other queries, and after assertNumQueries', () => {
    const r = dj({
      code: 'from django.http import JsonResponse\nfrom django.test import TestCase\nfrom gigs.models import Event\n\ndef view(request):\n    return JsonResponse({"n": Event.objects.count()})\n\nclass T(TestCase):\n    def test_a(self):\n        with self.assertNumQueries(1):\n            Event.objects.count()\n',
      files: { 'config/urls.py': 'from django.urls import path\nfrom gigs.work import view\n\nurlpatterns = [path("n/", view)]\n' },
      checks: "@check('one query')\ndef _():\n    run_tests()\n    Event.objects.count()\n    Event.objects.count()\n    with queries() as q:\n        client.get('/n/')\n    eq(len(q), 1)",
    });
    expect(r.checks).toMatchObject([{ ok: true }]);
  });
  it('does not write expected 4xx answers to the browser console', () => {
    lab.noise.length = 0;
    const r = dj({ code: 'x = 1', files: { 'config/urls.py': 'from django.http import HttpResponse\nfrom django.urls import path\n\nurlpatterns = [path("a/", lambda r: HttpResponse("a"))]\n' }, demo: "print(client.get('/nope/').status_code)" });
    expect(r.stdout).toBe('404\n');
    expect(lab.noise).toEqual([]);
  });
  it('is Django 5.2 with fresh rows each time', () => {
    const code = 'import django\nfrom gigs.models import Event\nprint(django.get_version(), Event.objects.count())\nEvent.objects.all().delete()';
    expect(dj({ code }).stdout).toBe(`${DJANGO_VERSION} 8\n`);
    expect(dj({ code }).stdout).toBe(`${DJANGO_VERSION} 8\n`);
  });
  it('shows rows and the SQL behind them', () => {
    const r = dj({ code: 'from gigs.models import Event', demo: 'show(Event.objects.filter(price_cents__lt=1000))' });
    expect(r.panels[0]).toMatchObject({ type: 'table', title: 'Event' });
    expect(r.sql).toHaveLength(1);
    expect(r.sql[0].sql).toContain('price_cents < 1000');
  });
  it('gives each check its own copy of the database', () => {
    const r = dj({
      code: 'from gigs.models import Event\ndef wipe():\n    Event.objects.all().delete()',
      checks: "@check('a')\ndef _():\n    wipe()\n    eq(Event.objects.count(), 0)\n@check('b')\ndef _():\n    eq(Event.objects.count(), 8)",
    });
    expect(r.checks.map((c) => c.ok)).toEqual([true, true]);
  });
  it('recovers after code breaks inside a transaction', () => {
    const r = dj({ code: 'from django.db import transaction\nfrom gigs.models import Event\nwith transaction.atomic():\n    Event.objects.all().delete()\n    1/0' });
    expect(r.error?.kind).toBe('ZeroDivisionError');
    expect(dj({ code: 'from gigs.models import Event\nprint(Event.objects.count())' }).stdout).toBe('8\n');
  });
  it('answers requests through the real URL and view code', () => {
    const r = dj({
      main: 'gigs/views.py',
      code: "from django.http import JsonResponse\ndef hello(request):\n    return JsonResponse({'hi': request.GET.get('name')})",
      files: { 'config/urls.py': "from django.urls import path\nfrom gigs import views\nurlpatterns = [path('hello/', views.hello)]" },
      demo: "show(client.get('/hello/?name=Asha'))",
      checks: "@check('ok')\ndef _():\n    eq(client.get('/hello/?name=B').json(), {'hi': 'B'})",
    });
    expect(r.error).toBeNull();
    expect(r.panels[0]).toMatchObject({ type: 'http', status: 200 });
    expect(r.ok).toBe(true);
  });
  it('builds tables for models the learner writes, and can write migrations', () => {
    const before = 'from django.db import models\nclass Mug(models.Model):\n    name = models.CharField(max_length=20)\n';
    const r = dj({
      main: 'shop/models.py',
      before,
      rows: "Mug.objects.create(name='red')",
      code: `${before}    price = models.IntegerField(default=5)\n`,
      demo: 'm = make_migrations()[0]\nprint(m.name)\nprint(migration_text(m))\nshow(Mug.objects.all())',
    });
    expect(r.error).toBeNull();
    expect(r.stdout).toContain('0002_mug_price');
    expect(r.stdout).toContain('migrations.AddField');
    expect(r.panels[0]).toMatchObject({ rows: [['1', 'red', '5']] });
    const none = dj({ main: 'shop/models.py', before, code: `${before}    price = models.IntegerField()\n` });
    expect(none.error?.message).toContain('non-nullable');
    const own = dj({ main: 'shop/models.py', code: before, checks: "@check('works')\ndef _():\n    Mug.objects.create(name='a')\n    eq(Mug.objects.count(), 1)" });
    expect(own.ok).toBe(true);
  });
  it('acts like Postgres about select_for_update outside a transaction', () => {
    const code = 'from gigs.models import Event\nEvent.objects.select_for_update().get(pk=1)';
    expect(dj({ code }).error?.kind).toBe('TransactionManagementError');
    const ok = dj({ code: 'from django.db import transaction\nfrom gigs.models import Event\nwith transaction.atomic():\n    Event.objects.select_for_update().get(pk=1)' });
    expect(ok.error).toBeNull();
    expect(ok.sql.some((q) => q.sql.includes('FOR UPDATE'))).toBe(true);
  });
  it('runs async views, and keeps the real sync-in-async error', () => {
    const code = 'from asgiref.sync import sync_to_async, async_to_sync\nfrom gigs.models import Event\nasync def bad():\n    return Event.objects.count()\nasync def good():\n    return await Event.objects.acount(), await sync_to_async(Event.objects.count)()';
    const r = dj({ code, checks: "@check('good')\nasync def _():\n    eq(await good(), (8, 8))\n@check('bridge')\ndef _():\n    eq(async_to_sync(good)(), (8, 8))\n@check('bad')\ndef _():\n    run(bad())" });
    expect(r.checks.map((c) => c.ok)).toEqual([true, true, false]);
    expect(r.checks[2].message).toContain('async');
  });
  it('runs on_commit, tasks and tests', () => {
    const r = dj({
      main: 'gigs/tasks.py',
      code: 'from celery import shared_task\nfrom django.db import transaction\nfrom django.test import TestCase\nfrom gigs.models import Event\n\n@shared_task(bind=True, max_retries=2)\ndef ping(self, pk):\n    if self.request.retries < 1:\n        raise self.retry(countdown=5)\n    return pk\n\ndef send():\n    with transaction.atomic():\n        transaction.on_commit(lambda: ping.delay(1))\n\nclass T(TestCase):\n    def test_a(self):\n        self.assertEqual(Event.objects.count(), 8)\n    def test_b(self):\n        self.assertEqual(1, 2)\n',
      checks: "@check('tasks')\ndef _():\n    import celery\n    send()\n    celery.run_all()\n    eq(celery.log, ['sent ping(1,)', 'retry ping in 5s', 'done ping'])\n@check('tests')\ndef _():\n    r = run_tests()\n    eq((r.ran, r.ok, r.problems[0][0]), (2, False, 'test_b'))",
    });
    expect(r.checks).toEqual([{ label: 'tasks', ok: true, message: '' }, { label: 'tests', ok: true, message: '' }]);
  });
  it('sends a task after the commit, and keeps a socket session', () => {
    const r = dj({
      code: 'import socketio\nfrom celery import shared_task\n\nsio = socketio.AsyncServer()\nseen = []\n\n@shared_task\ndef ping(pk):\n    return pk\n\n@sio.event\nasync def connect(sid, environ, auth):\n    async with sio.session(sid) as session:\n        session["name"] = auth\n\n@sio.event\nasync def disconnect(sid, reason):\n    seen.append((await sio.get_session(sid))["name"])\n',
      checks: "@check('task')\ndef _():\n    import celery\n    from django.db import transaction\n    with transaction.atomic():\n        ping.delay_on_commit(1)\n        eq(len(celery.queue), 0)\n    eq(len(celery.queue), 1)\n@check('session')\ndef _():\n    async def go():\n        one = sio.lab_client()\n        await one.connect('Asha')\n        await one.disconnect()\n    run(go())\n    eq(seen, ['Asha'])",
    });
    expect(r.checks).toMatchObject([{ ok: true }, { ok: true }]);
  });
  it('can open the real admin', () => {
    dj({ main: 'gigs/admin.py', code: 'from django.contrib import admin\nfrom gigs.models import Event\n\n@admin.register(Event)\nclass EventAdmin(admin.ModelAdmin):\n    list_display = ["title", "is_published"]\n    search_fields = ["title"]\n', files: { 'config/urls.py': "from django.contrib import admin\nfrom django.urls import path\nurlpatterns = [path('admin/', admin.site.urls)]" } });
    const page = lab.browse({ url: '/admin/gigs/event/', fresh: true }) as { status: number; html: string };
    expect(page.status).toBe(200);
    expect(page.html).toContain('Folk Night');
    expect(page.html).toContain('<style>');
    expect(page.html).not.toContain('<script');
    expect(page.html).not.toContain('<img');
    expect(page.html).toContain('✔');
  });
  it('uses the changed settings for one run only', () => {
    const files = { 'config/urls.py': "from django.http import JsonResponse\nfrom django.urls import path\nurlpatterns = [path('x/', lambda r: JsonResponse({}))]" };
    const code = "def tag(get_response):\n    def inner(request):\n        response = get_response(request)\n        response['X-Tag'] = 'yes'\n        return response\n    return inner";
    const demo = "print(client.get('/x/').headers.get('X-Tag'))";
    expect(dj({ main: 'gigs/middleware.py', code, files, demo, settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.tag']}" }).stdout).toBe('yes\n');
    expect(dj({ main: 'gigs/middleware.py', code, files, demo }).stdout).toBe('None\n');
  });
});
