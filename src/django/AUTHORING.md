# Writing a lesson for “Django from zero” (`/django`)

A lesson is plain data: `src/django/lessons/<part id>/<lesson id>.ts`, default export, `satisfies Lesson`.
The list, order, titles and goals are in `course.ts`. The types, with comments, are in `types.ts`. Read both.

**Copy the level and the voice of these three:** `python/py-first.ts`, `orm/orm-n1.ts`, `pressure/tx-locks.ts`.

## Who reads it

Someone who knows some JavaScript and basic React. **No** Python, SQL, server or database knowledge. They ship code with AI
agents and want to explain, debug, change and review Django code. English may not be their first language.

- Write like you teach a middle school kid. Short sentences. Everyday words. Be warm, not cute. No jokes that need culture.
- Explain each new term in `words`, on the step where it first shows up in the course. Don’t explain it again later.
- Use JS as the bridge: “this is like X in JS, and here is where it differs”. Only when the comparison is true and helps.
- Say what a real person notices when it goes wrong (two people with one seat), not only what the computer does.
- One idea per step. If a sentence does not help them do the next thing, cut it.
- No em dashes or en dashes, no “simply”, “just” as filler, “robust”, “leverage”, “under the hood”. No “coming soon”.
- Facts are for **Django 5.2 and Python 3.12**. If the newest Django (6.x) differs in a way that matters, say so in one line.
  Check every fact against the official docs, not memory, and put those docs in `sources` with an exact 5.2 link that opens.

## The teaching flow

`watch` (or `sim`) → `code` → `guess` → `fill` → `write` → `review`. Usually 6 steps. Bend it when the topic needs it, but:

- Start with something to **see**, before any typing. Buggy next to fixed is great.
- The working answer comes **before** the exercise. Never ask for something that was not shown.
- Every lesson has a `guess`, and at least one of `fill` / `write` that really runs. Most have both, and a `review`.
- `fill` is easier than `write`, and is about the same idea with a different example.
- `write` is from memory, but possible: 3 to 12 lines. Starter code gives the function name and says what it should do.
- `review` is a small PR an AI agent might open. It looks fine and passes its tests. **One** clear bug, on topic for this lesson.
  The lines in `bug` count from 1 inside the diff. A `-` line and a `+` line must never be identical.

## Limits (tests check most of these)

- `title` ≤ 64 characters, `intro` ≤ 300, scene `say` ≤ 230, stop `say` ≤ 330, scene `button` ≤ 34. Shorter is better.
- Code lines: aim for ≤ 60 characters, never over 76, because people read this on a phone. Exercises ≤ 25 lines, code steps ≤ 24.
- 3 to 7 scenes. 4 to 8 stops. 2 to 3 questions with 3 options each. Wrong options must be things a real beginner believes, and
  each `why` says why it is wrong (never only “no”). Keep options about equal in length, so the right one does not stand out.
- `flow` has 2 to 4 boxes and short labels (≤ 28 characters). Tables have ≤ 5 columns and ≤ 6 rows. `compare` has 2 sides.

## The practice world

Everything is made up: a small site that sells tickets for little concerts. Models are in `engine/lab/gigs/models.py`, rows in
`engine/lab/gigs/seed.py`. Read them. Use only this world, or small everyday examples. **This repo is public: never put in any
real company, product, person or private code.**

## The lab (`engine/harness.py`)

Real Python 3.12 and real Django 5.2.18 with SQLite, in the browser. Each run is a fresh start: files, database, cache, task queue.

`lab: LabSetup`:
- `{}` = plain Python in `main.py`. `{ django: true, file: 'gigs/views.py' }` = Django. Always give Django files a real-looking path.
- `given`: other files, shown read-only in tabs. For view lessons give `config/urls.py` (it is the root URL file).
- `hidden`: files that must exist but don’t matter.
- `demo`: Python that runs after the learner’s file, to have something to look at. It sees the learner’s names plus
  `show(x)` (table for rows or QuerySets, card for a response), `client` (Django test client), `queries()`, `run(coro)`, `at(y, m, d, h)`.
  **Always add a demo to Django exercises.** The SQL it runs shows up in the SQL tab. Also print or show something in plain Python ones.
- `settings`: a Python dict as text, e.g. `"{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.Timer']}"`.
- The learner writes models in `shop/models.py` (app label `shop`, tables are made for you). They can point at `"gigs.Event"`.
- Migrations: `before` = the old `shop/models.py`, `rows` = Python that adds rows to it. In `demo`/`checks`: `make_migrations()`,
  `migration_text(m)`, `migration_sql(m)` (SQLite’s SQL!), `apply_migration()` for a learner-written `shop/migrations/0002_x.py`.
- `site: '/admin/'` opens the learner’s site in a small browser after all checks pass (logged in as staff user `admin`).

`checks`: functions with `@check("plain words")`. Each gets a fresh database, cache and queue.
- `eq(got, want)`, `ok(condition, "message")`, `fail("message")`, `raises(Error, lambda: ...)`, `need("name")`, `with queries() as q:`
  then `len(q)` and `q.sql`, `with printed() as out:` then `out.getvalue()`, `client`, `uses("name")` (is this name in the code), `source`.
- `run_tests()` runs the learner’s TestCase classes: `.ran`, `.ok`, `.problems`. To see if their test is any good, swap in broken code
  with `unittest.mock.patch.object(...)` and check that their test **fails**.
- **Check behaviour, not text.** Accept every correct way. Use `uses()` only when behaviour can’t show it.
- A check label says what should be true for a person: “5 seats give ‘Almost gone’”. Messages say what to do next.
- Checks may import from `gigs.models` themselves. The learner’s own names win, so don’t shadow them.
- `wrong`: real mistakes people make. Tests prove each one fails. `alsoRight`: other correct ways. Tests prove each one passes.
- `tips`: patterns for slips (JS habits). They must never match a right answer.

Stand-ins, because a browser has no servers or threads:
- `celery` (`shared_task`, `.delay`, `.apply_async(countdown=)`, `self.retry`, `autoretry_for`, `retry_backoff`, `max_retries`, `Celery`,
  `celery.schedules.crontab`). In checks: `import celery`, `celery.queue`, `celery.run_all()`, `celery.log`. See `engine/lab/celery/__init__.py`.
- `socketio` (`AsyncServer`, `lab_client()`). See `engine/lab/socketio/__init__.py`.
- `asyncio` is real, but waiting moves a pretend clock: `elapsed()` gives pretend seconds. `time.sleep` too, so cache timeouts can be tested.
- `sync_to_async` / `async_to_sync` run in place. The “can’t use the database in async code” error is the real one.
- `select_for_update` leaves `/* FOR UPDATE */` in the SQL and raises outside a transaction, like Postgres. There is no real lock.
- The cache is Django’s own in-memory cache, with the same API as the Redis one.

When a lesson uses any of these or a `sim`, set `simulated`: one or two sentences on what is not real, and what is.

`sim` steps: `race`, `cache`, `queue`, `webhook`, `rooms`, `eventloop`, `onion`, `deploy`, `pool`, `ratelimit` (see `sims/`). Open the file to
see its goals, and write a `title`, `intro` and `done` that fit. You can’t change a sim from a lesson.

## Checking your work

```bash
DJANGO_LESSON=my-lesson npx vitest run tests/django-course tests/django-run   # words, shape, and every exercise for real
npx tsc -b
npx vitest run tests/django-course --update   # refresh manifest.json after steps change
node scripts/django-qa.mjs --lessons my-lesson   # walks through every step in a real browser
```

A brand new lesson file: add `--fsModuleCache=false` to vitest once, or it may use its old list of files. Then refresh the manifest,
because the page and the browser walker take the number of steps from it.

Tests can't see if a `line` or a `bug` number points at the wrong line. Look at those yourself.

In template strings, write `\\n` when Python should see `\n`, and escape backticks and `${`.
