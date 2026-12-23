import type { Lesson } from '../../types';

const POOL_START = `class PoolFull(Exception):
    pass


class Pool:
    def __init__(self, connect, size):
        self.connect = connect  # call it to open one connection
        self.size = size        # never have more than this
        self.free = []          # open, and nobody is using it
        self.opened = 0         # how many we opened so far

`;

export default {
  id: 'ship-pools',
  steps: [
    {
      kind: 'watch',
      title: 'Four slow pages can stop a whole site',
      intro: 'Your site has 4 workers. Think of 4 people at the counter of a shop. Each one serves one customer at a time.',
      words: [['Throughput', 'How many requests you finish in one second.'], ['Connection', 'An open line between your code and the database. A line can carry one query at a time.']],
      scenes: [
        { say: 'A normal page takes 0.1 seconds. So one worker does 10 in a second, and 4 workers do 40. Nobody waits.', view: [{ t: 'stack', name: 'Workers', items: [{ text: '1: event page', tone: 'good' }, { text: '2: buy a ticket', tone: 'good' }, { text: '3: free' }, { text: '4: free' }] }, { t: 'stack', name: 'Waiting in line', items: [], empty: 'Nobody' }] },
        { button: 'Someone opens a report', say: 'The sales report has a slow query: 10 seconds. The worker can’t do anything else while it waits for the database.', view: [{ t: 'stack', name: 'Workers', items: [{ text: '1: report, 10 s', tone: 'warn' }, { text: '2: buy a ticket', tone: 'good' }, { text: '3: event page', tone: 'good' }, { text: '4: free' }] }, { t: 'stack', name: 'Waiting in line', items: [], empty: 'Nobody' }] },
        { button: 'Three more open it', say: 'Now all 4 workers sit and wait. Chloe only wants to buy a ticket, which takes 0.1 seconds. But there is nobody to serve her.', view: [{ t: 'stack', name: 'Workers', items: [{ text: '1: report, 10 s', tone: 'bad' }, { text: '2: report, 10 s', tone: 'bad' }, { text: '3: report, 10 s', tone: 'bad' }, { text: '4: report, 10 s', tone: 'bad' }] }, { t: 'stack', name: 'Waiting in line', items: [{ text: 'Chloe: buy a ticket' }, { text: 'Dev: event page' }, { text: 'and 200 more' }] }] },
        { button: 'Add a lot more workers?', say: 'It helps, up to a point. Each worker also needs its own line to the database, and Postgres has a limit. The usual one is 100.', view: [{ t: 'flow', nodes: [{ name: '3 servers', icon: 'server', note: '40 workers each' }, { name: 'Postgres', icon: 'db', note: 'takes 100', tone: 'bad' }], move: { from: 0, to: 1, label: '120 connections', tone: 'bad' } }, { t: 'out', title: 'Error', text: 'FATAL: sorry, too many clients already', tone: 'bad' }] },
        { button: 'So there are two limits', say: 'Too few workers: people wait in line. Too many: the database turns them away. And one slow query uses up both.', view: [{ t: 'compare', sides: [{ title: 'Too few', tone: 'warn', blocks: [{ t: 'screen', title: 'Tickets', kind: 'loading', lines: [] }] }, { title: 'Too many', tone: 'bad', blocks: [{ t: 'screen', title: 'Tickets', kind: 'error', lines: ['Server error (500)'] }] }] }] },
      ],
      moral: 'A site is as fast as its **free** workers. Slow work inside a request takes a worker and a database connection away from everyone else.',
    },
    {
      kind: 'sim',
      title: 'Set up the servers yourself',
      intro: 'Move the sliders until enough people are served. Then go too far, on purpose. This database allows 60 connections.',
      words: [['Connection pool', 'A small set of open connections that many workers share. You take one, use it, and put it back.']],
      sim: 'pool',
      done: 'More processes and threads serve more people, until the database says no. A pool breaks that link: many workers, few connections. It works because most requests use the database for only a small part of their time.',
    },
    {
      kind: 'code',
      title: 'Do the maths before you change a number',
      intro: 'Five short sums tell you most of what you need. Run it, then compare it with your own servers.',
      file: 'capacity.py',
      code: `
servers = 3
processes = 4      # on each server
threads = 2        # in each process
page_seconds = 0.1

at_once = servers * processes * threads
print("requests at once:", at_once)
print("each second:", round(at_once / page_seconds))

# Now one slow query makes the page take 2 seconds
print("each second, when slow:", round(at_once / 2))

web = at_once      # one connection for each thread
celery = 2 * 8     # 2 machines, 8 tasks at once
by_hand = 5        # scripts, a shell, a report tool
total = web + celery + by_hand

free_for_us = 100 - 3
print("connections:", total, "of", free_for_us)
`,
      stops: [
        { line: [1, 4], say: 'A **process** has its own memory. A **thread** is a worker inside a process, and shares its memory. Each thread handles one request at a time.' },
        { line: 6, say: 'All threads on all servers. This is how many people can be served in the same moment. Number 25 waits.', show: 'at_once = 3 * 4 * 2 = 24' },
        { line: 8, say: 'Each place is free again after 0.1 seconds, so it is used 10 times in a second.', show: '24 / 0.1 = 240 requests each second' },
        { line: 11, say: 'Same servers, same people. The page got 20 times slower, so you serve 20 times fewer. This is why fixing one slow query often helps more than buying servers.', show: '24 / 2 = 12 requests each second' },
        { line: [13, 16], say: 'In Django, each thread has its own database connection. And the web is not alone: Celery workers, scripts and tools use the same database. Agents forget those.', show: 'total = 24 + 16 + 5 = 45' },
        { line: 18, say: 'Postgres usually allows 100, and keeps 3 of them for the database admin. So 97 are left for you.', show: '45 of 97, so there is room' },
      ],
      lab: {},
      output: `
requests at once: 24
each second: 240
each second, when slow: 12
connections: 45 of 97
`,
      more: [{ title: 'Threads or processes?', text: 'Threads need less memory, because they share it. But in normal Python only one thread in a process can compute at a time. While one waits for the database or the network, another can work. So threads fit web requests that mostly wait. Processes are better for heavy computing. Many sites use a few of each, then measure.' }],
    },
    {
      kind: 'code',
      title: 'The pool in Django’s settings',
      intro: 'Django can keep a pool for Postgres by itself, since version 5.1. This needs Postgres, so it does **not** run on this page.',
      words: [['PgBouncer', 'A small program that sits between your servers and Postgres, and shares a few connections among all of them.']],
      file: 'config/settings.py',
      code: `
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": "gigs",
        "CONN_MAX_AGE": 0,
        "OPTIONS": {
            "pool": {
                "min_size": 2,
                "max_size": 4,
                "timeout": 10,
            },
            "options": "-c statement_timeout=5000",
        },
    },
}
`,
      stops: [
        { line: 5, say: 'Without a pool, this says how many seconds a thread keeps its connection for the next request. 0 means: close it after each request. With a pool it **must** be 0, or Django refuses to start talking to the database.' },
        { line: [7, 9], say: 'Each **process** has its own pool, with 2 to 4 connections. So 12 processes use at most 48. It only saves something if a process has more than 4 threads that take turns.', show: '12 processes * 4 = at most 48' },
        { line: 10, say: 'All 4 in use? Then the request waits for one, but not longer than 10 seconds. After that it gets an error. A clear error is better than waiting for ever.' },
        { line: 12, say: 'Postgres stops any query that takes more than 5,000 milliseconds. One bad query fails, and its worker is free again. Without a limit, it could hold that worker for minutes.' },
      ],
      more: [
        { title: 'When do I need PgBouncer?', text: 'Django’s pool is shared inside one process only. With many processes on many servers, even small pools add up. PgBouncer is one shared pool for **all** of them. In its “transaction” mode, you get a connection for one transaction, then it goes to somebody else.' },
        { title: 'What breaks in transaction mode?', text: 'Anything that needs the **same** connection later on. For example `SET` for a whole session, session-level advisory locks, and `LISTEN`. Django’s `.iterator()` uses a server-side cursor, which has the same trouble, so set this:', code: 'DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True' },
        { title: 'What do I need to install?', text: 'The pool needs psycopg version 3 with its pool part: `pip install "psycopg[pool]"`. With the older `psycopg2` it does not work.' },
      ],
    },
    {
      kind: 'guess',
      title: 'What will people notice?',
      questions: [
        { ask: 'You have 8 threads in total. The “share” button calls another company’s API, which takes 10 seconds today. Eight people press it. What do all others notice?', options: [
          { text: 'Only the share button is slow', why: 'It would be, if other requests had free threads. All 8 are waiting for the other company.' },
          { text: 'Every page hangs, even the simple ones', right: true, why: 'No thread is free, so all requests wait in line. Set a short timeout on calls to others, or move the call to a background task.' },
          { text: 'The pages show an error at once', why: 'There is no error yet. They wait in line. That is why it looks like “the site is down”, with nothing in the logs.' },
        ] },
        { ask: 'Each process has a Django pool with `max_size` 4. You grow from 3 to 10 servers, with 4 processes of 8 threads each. Postgres allows 100. What happens on a busy day?', options: [
          { text: 'It is fine, the pool keeps it at 4', why: '4 for each **process**. How many processes are there now?' },
          { text: 'Some pages fail: too many clients', right: true, why: '10 × 4 × 4 = 160 connections. Each pool is polite, but they don’t know about each other. This is the moment for PgBouncer.' },
          { text: 'It is fine, 10 servers need 40', why: 'That counts one connection for each process. Each pool may open 4.' },
        ] },
        { ask: 'PgBouncer runs in transaction mode. Your code runs `SET statement_timeout = 1000`, and then a slow query, without a transaction. Does the limit work?', options: [
          { text: 'Yes, both lines run in the same request', why: 'PgBouncer does not know about requests. It only sees transactions.' },
          { text: 'Not for sure, the query may use another connection', right: true, why: 'After the first line, the connection goes back and may be given to someone else, together with your setting. In a transaction, use `SET LOCAL`: it ends with the transaction.' },
          { text: 'No, PgBouncer blocks every SET', why: 'It lets it through. That is what makes this so confusing.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Will it fit?',
      intro: 'Write the sums as functions, so that you can check a plan before it goes live.',
      template: `
def connections(servers, processes, threads, pool=None):
    # Without a pool: one connection for each thread.
    # With a pool: a process never opens more than its pool.
    in_process = threads
    if pool is not None:
        in_process = {{1}}(threads, pool)
    return servers * {{2}} * in_process

def fits(needed, limit=100, reserved=3):
    # A few are kept for the database admin.
    return needed <= {{3}}

now = connections(3, 4, 2)
plan = connections(4, 8, 8)
with_pool = connections(4, 8, 8, pool=3)
print("now:", now, fits(now))
print("plan:", plan, fits(plan))
print("plan with a pool:", with_pool, fits(with_pool))
`,
      gaps: [
        { answer: 'min', hint: 'The smaller of the two numbers. Python has a short word for it.', wrong: 'max', tips: [[/^max$/, 'That is the larger one. A pool of 3 should make the number smaller.'], [/^Math/, 'In Python it is only the last part, in small letters.']] },
        { answer: 'processes', hint: 'Each process has its own threads, or its own pool. So multiply by how many there are on a server.', wrong: 'threads', tips: [[/^threads$/, 'The threads are already counted in `in_process`.']] },
        { answer: 'limit - reserved', hint: 'Start with the limit, and take away what is not for you.', wrong: 'limit', tips: [[/^limit$/, 'Almost. Who gets the last 3?'], [/^97$/, 'Right for 100 and 3. Use the two names, so that it works for other databases too.']] },
      ],
      lab: {},
      checks: `
@check("3 servers with 4 processes of 2 threads need 24")
def _():
    eq(connections(3, 4, 2), 24)

@check("A pool of 3 brings 8 threads down to 3 for each process")
def _():
    eq(connections(4, 8, 8, pool=3), 96)

@check("A big pool does not open more than there are threads")
def _():
    eq(connections(2, 4, 2, pool=10), 16)

@check("The reserved connections are not for us")
def _():
    eq(fits(97), True)
    ok(not fits(98), "98 connections: 100 minus the 3 for the admin leaves 97.")
    eq(fits(195, limit=200, reserved=10), False)
`,
      done: 'The plan needs 256 connections and would have failed. With a pool of 3 it needs 96, which only just fits. Leave more room than that in real life.',
    },
    {
      kind: 'write',
      title: 'Build a tiny pool',
      intro: 'Write `run`. It borrows a connection, gives it to `work`, and hands back the answer. A real pool does the same, plus some waiting.',
      starter: `
${POOL_START}    def run(self, work):
        # 1. Take a free connection. None free? Open a new one.
        #    Already opened "size" of them? raise PoolFull
        # 2. Return work(connection)
        # 3. Put the connection back, even if work fails
        connection = self.connect()
        return work(connection)
`,
      answer: `
${POOL_START}    def run(self, work):
        if self.free:
            connection = self.free.pop()
        elif self.opened < self.size:
            connection = self.connect()
            self.opened += 1
        else:
            raise PoolFull("every connection is in use")
        try:
            return work(connection)
        finally:
            self.free.append(connection)
`,
      hints: ['There are three cases, so `if`, `elif`, `else`: something is free, we may open one more, or it is full.', '`self.free.pop()` takes one out of the list. When you open a new one, also do `self.opened += 1`.', 'For step 3, use `try:` with `return work(connection)`, and then `finally:` with `self.free.append(connection)`. `finally` runs after an error too.'],
      tips: [[/\.push\(/, 'Python lists use `append`.'], [/self\.opened\s*\+\+/, 'Python has no `++`. Write `self.opened += 1`.']],
      lab: {
        file: 'pool.py',
        demo: `
opened = []

def connect():
    opened.append(f"line {len(opened) + 1}")
    print("opened", opened[-1])
    return opened[-1]

pool = Pool(connect, size=2)
for person in ["Asha", "Ben", "Chloe"]:
    print(pool.run(lambda line: f"{person} used {line}"))
`,
      },
      checks: `
def make(size):
    opened = []
    def connect():
        opened.append(object())
        return opened[-1]
    return Pool(connect, size), opened

@check("It gives the connection to work, and returns the answer")
def _():
    pool, opened = make(2)
    eq(pool.run(lambda c: c in opened), True)

@check("20 jobs, one after the other, share the same few connections")
def _():
    pool, opened = make(2)
    for _ in range(20):
        pool.run(lambda c: None)
    ok(len(opened) <= 2, f"20 jobs opened {len(opened)} connections, but the size is 2. Put each one back after use, and use the free ones first.")

@check("Two jobs at the same time get two different connections")
def _():
    pool, opened = make(2)
    same = pool.run(lambda one: pool.run(lambda two: one is two))
    eq(same, False)

@check("A third job at the same time gets PoolFull")
def _():
    pool, opened = make(2)
    def third(_):
        return pool.run(lambda c: "got one")
    raises(PoolFull, lambda: pool.run(lambda a: pool.run(third)), "Two were in use and the size is 2, but a third job got a connection too.")

@check("A job that fails still puts its connection back")
def _():
    pool, opened = make(1)
    def bad(_):
        raise ValueError("bad query")
    raises(ValueError, lambda: pool.run(bad))
    try:
        eq(pool.run(lambda c: "works"), "works")
    except PoolFull:
        fail("One job failed, and its connection never came back. After a few errors, the pool is empty for ever. Use finally.")
`,
      wrong: [
        { code: `${POOL_START}    def run(self, work):\n        if self.free:\n            connection = self.free.pop()\n        elif self.opened < self.size:\n            connection = self.connect()\n            self.opened += 1\n        else:\n            raise PoolFull()\n        answer = work(connection)\n        self.free.append(connection)\n        return answer\n`, why: 'after an error, the connection is lost' },
        { code: `${POOL_START}    def run(self, work):\n        if self.free:\n            connection = self.free.pop()\n        else:\n            connection = self.connect()\n        try:\n            return work(connection)\n        finally:\n            self.free.append(connection)\n`, why: 'no limit' },
        { code: `${POOL_START}    def run(self, work):\n        if self.opened >= self.size:\n            raise PoolFull()\n        self.opened += 1\n        try:\n            return work(self.connect())\n        finally:\n            self.opened -= 1\n`, why: 'keeps the limit, but opens a new one for every job' },
      ],
      alsoRight: [
        `${POOL_START}    def run(self, work):\n        if not self.free:\n            if self.opened == self.size:\n                raise PoolFull("full")\n            self.free.append(self.connect())\n            self.opened += 1\n        connection = self.free.pop(0)\n        try:\n            answer = work(connection)\n        except Exception:\n            self.free.append(connection)\n            raise\n        self.free.append(connection)\n        return answer\n`,
        'class PoolFull(Exception):\n    pass\n\n\nclass Pool:\n    def __init__(self, connect, size):\n        self.free = [connect() for _ in range(size)]\n\n    def run(self, work):\n        try:\n            connection = self.free.pop()\n        except IndexError:\n            raise PoolFull("all in use") from None\n        try:\n            return work(connection)\n        finally:\n            self.free.append(connection)\n',
      ],
      done: 'That is the heart of every connection pool. Forgetting step 3 is a real bug with a name: a **connection leak**. The site works for hours, then stops.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The site was slow last Friday. An agent has a quick answer. On the test server, everything works.',
      pr: 'Handle more traffic',
      claim: 'Pages were slow because all workers were busy. This gives each server 8 times as many threads.',
      file: 'gunicorn.conf.py',
      diff: `
 # Used by each of our 3 servers.
 # They share one Postgres: max_connections = 100
 worker_class = "gthread"
-workers = 4
-threads = 2
+workers = 16
+threads = 4
 timeout = 30
`,
      bug: [6, 7],
      found: '3 servers × 16 × 4 = 192 threads, and each one can open a database connection. Postgres allows 100.',
      miss: 'That line stays the same. Multiply: servers, workers, threads. Then read the comment at the top.',
      questions: [
        { ask: 'When will people notice?', options: [
          { text: 'At once, because the servers will not start', why: 'Nothing is wrong at the start. Connections are only opened when requests need them.' },
          { text: 'Never, unused threads cost nothing', why: 'On a quiet day that is true. This change is for the busy days.' },
          { text: 'On the next busy evening, with random errors', right: true, why: 'Once more than 97 are needed, new ones are refused. Some pages work, some give a 500. And it is the busiest hour of the week.' },
        ] },
        { ask: 'What would you ask the agent to do first?', options: [
          { text: 'Find out what kept the workers busy', right: true, why: 'If one slow query held them, fixing it frees them all. Then raise the numbers a little, do the maths, and add a pool if you need more.' },
          { text: 'Set `max_connections` to 1000', why: 'Each connection costs the database memory and work. A thousand can make every query slower.' },
          { text: 'Change `timeout` from 30 to 300', why: 'Then a stuck worker may stay stuck for five minutes. That makes the line longer.' },
        ] },
      ],
      ask: 'Servers times processes times threads, plus Celery: is that less than what the database allows?',
    },
  ],
  simulated: 'The slider page is a model with made-up numbers, and your pool hands out pretend connections. This page has no Postgres, PgBouncer or Gunicorn. What we say about them comes from their docs.',
  sources: [
    { label: 'Django 5.2: persistent connections', url: 'https://docs.djangoproject.com/en/5.2/ref/databases/#persistent-database-connections' },
    { label: 'Django 5.2: connection pool for Postgres', url: 'https://docs.djangoproject.com/en/5.2/ref/databases/#postgresql-pool' },
    { label: 'Django 5.2: transaction pooling and cursors', url: 'https://docs.djangoproject.com/en/5.2/ref/databases/#transaction-pooling-server-side-cursors' },
    { label: 'PostgreSQL: max_connections', url: 'https://www.postgresql.org/docs/current/runtime-config-connection.html#GUC-MAX-CONNECTIONS' },
    { label: 'PostgreSQL: statement_timeout', url: 'https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-STATEMENT-TIMEOUT' },
    { label: 'PgBouncer: what works in each mode', url: 'https://www.pgbouncer.org/features.html' },
    { label: 'Gunicorn: workers and threads', url: 'https://gunicorn.org/design/' },
  ],
} satisfies Lesson;
