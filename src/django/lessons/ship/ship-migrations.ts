import type { Lesson } from '../../types';

const COUPON = `
from django.db import models


class Coupon(models.Model):
    code = models.CharField(max_length=20)
    euros = models.PositiveIntegerField()
    cents = models.PositiveIntegerField(null=True)
`;

const COUPON_ROWS = `
Coupon.objects.bulk_create([Coupon(code=f"OLD{n}", euros=5 + n % 20) for n in range(1100)])
Coupon.objects.create(code="NEW1", euros=12, cents=1250)
Coupon.objects.create(code="NEW2", euros=7, cents=799)
`;

export default {
  id: 'ship-migrations',
  steps: [
    {
      kind: 'watch',
      title: 'Renaming a column breaks the site for minutes',
      intro: 'You want to rename `name` to `full_name`. It is one line in the model. Watch what happens on a live site with two servers.',
      words: [['Downtime', 'Time when the site does not work for people.'], ['Expand and contract', 'First add the new thing next to the old one. Move over. Remove the old one last.']],
      scenes: [
        { say: 'Servers are updated one after the other, so the site stays up. That means old code and new code run **at the same time** for a while.', view: [{ t: 'timeline', lanes: ['Server 1', 'Server 2'], shared: 'Column', rows: [{ lane: 0, text: 'Old code reads name', value: 'name' }, { lane: 1, text: 'Old code reads name', value: 'name' }] }] },
        { button: 'Run the rename', say: 'The migration runs first. It takes less than a second. But both servers still run old code, and that asks for a column that is gone.', view: [{ t: 'timeline', lanes: ['Server 1', 'Server 2'], shared: 'Column', rows: [{ lane: 0, text: 'Old code reads name: error', value: 'full_name', tone: 'bad' }, { lane: 1, text: 'Old code reads name: error', value: 'full_name', tone: 'bad' }] }, { t: 'screen', title: 'Tickets', kind: 'error', lines: ['Server error (500)'] }] },
        { button: 'New code arrives', say: 'Server 1 gets the new code and works again. Server 2 still fails. For minutes, people see an error about every second time.', view: [{ t: 'timeline', lanes: ['Server 1', 'Server 2'], shared: 'Column', rows: [{ lane: 0, text: 'New code reads full_name', value: 'full_name', tone: 'good' }, { lane: 1, text: 'Old code reads name: error', value: 'full_name', tone: 'bad' }] }] },
        { button: 'Now the safe way: add', say: 'Start again. This time, **add** `full_name` next to `name`. Old code does not care about an extra column. Nothing breaks.', view: [{ t: 'table', name: 'customer', cols: ['id', 'name', 'full_name'], rows: [{ cells: ['1', 'Asha', 'empty'] }, { cells: ['2', 'Ben', 'empty'] }] }, { t: 'note', text: 'Old code works. New code will work too.', tone: 'good' }] },
        { button: 'Move over', say: 'New code goes live. It writes both columns. Then a small job copies the old rows. Now every row has both.', view: [{ t: 'table', name: 'customer', cols: ['id', 'name', 'full_name'], rows: [{ cells: ['1', 'Asha', 'Asha'], tone: 'changed' }, { cells: ['2', 'Ben', 'Ben'], tone: 'changed' }, { cells: ['3', 'Chloe', 'Chloe'], tone: 'new' }] }] },
        { button: 'Remove the old one', say: 'The next release reads only `full_name`. When no server uses `name` any more, a last release drops it. More steps, but nobody saw an error.', view: [{ t: 'table', name: 'customer', cols: ['id', 'full_name'], rows: [{ cells: ['1', 'Asha'] }, { cells: ['2', 'Ben'] }, { cells: ['3', 'Chloe'] }] }] },
      ],
      moral: 'During a deploy, old and new code share one database. So after **every** step, both must still work: add, move over, and only then remove.',
    },
    {
      kind: 'sim',
      title: 'Add a required column, live',
      intro: 'The site is running and people keep signing up. Every customer needs a phone number. First break it, then find the order that works.',
      words: [['Backfill', 'To fill a new column for the rows that were there before it.']],
      sim: 'deploy',
      done: 'Add it and allow empty. Deploy code that fills it for new rows. Backfill the old rows. Only then make it required. Any other order breaks something.',
    },
    {
      kind: 'code',
      title: 'Fill old rows in small bites',
      intro: 'This is the backfill step for a newsletter table with 1,200 old rows. `0002` has already added `country`, and it may be empty.',
      file: 'shop/migrations/0003_fill_country.py',
      code: `
from django.db import migrations


def fill(apps, schema_editor):
    Subscriber = apps.get_model("shop", "Subscriber")
    empty = Subscriber.objects.filter(country=None)
    while True:
        ids = list(empty.values_list("pk", flat=True)[:500])
        if not ids:
            break
        batch = Subscriber.objects.filter(pk__in=ids)
        print("filled", batch.update(country="IN"))


class Migration(migrations.Migration):
    atomic = False
    dependencies = [("shop", "0002_subscriber_country")]
    operations = [
        migrations.RunPython(fill, migrations.RunPython.noop),
    ]
`,
      stops: [
        { line: 5, say: 'As in the lesson on migrations: ask `apps` for the model, don’t import it. This one looks the way the table looks at **this** step.' },
        { line: 6, say: 'Only the rows that are still empty. So we never overwrite what new code has already saved. And if the job stops halfway, you can start it again and it goes on where it was.', show: '1200 rows still empty' },
        { line: 8, say: 'Take the ids of the next 500. Why two steps? Django does not allow `.update()` on a slice.', show: 'ids = [1, 2, 3, ... 500]' },
        { line: [9, 10], say: '`while True` goes round again and again, until it meets `break`. No ids left means we are done. Without this check, the loop would never end.' },
        { line: [11, 12], say: 'One UPDATE for 500 rows. On Postgres, an UPDATE locks its rows until it is saved. A small batch holds them for a moment. One huge UPDATE could make people wait for minutes.', show: 'filled 500, then 500, then 200' },
        { line: 16, say: 'By default, Django puts the whole migration in **one** transaction. Then all locks stay until the very end, and the batches would help nobody. `atomic = False` saves each batch by itself.' },
        { line: 19, say: 'The second function is for going backwards. `noop` means “do nothing”. The column will be dropped by `0002` anyway.' },
      ],
      lab: {
        file: 'shop/migrations/0003_fill_country.py', django: true,
        before: 'from django.db import models\n\n\nclass Subscriber(models.Model):\n    name = models.CharField(max_length=80)\n    country = models.CharField(max_length=2, null=True)\n',
        rows: 'Subscriber.objects.bulk_create([Subscriber(name=f"Person {n}") for n in range(1200)])',
        demo: 'apply_migration()',
      },
      output: 'filled 500\nfilled 500\nfilled 200',
      more: [{ title: 'What if there are 50 million rows?', text: 'Then the backfill takes hours, and you don’t want a deploy to wait for it. Many teams put the same loop in a management command or a background task, with a tiny pause between batches. The rules are the same: small batches, only empty rows, safe to run again.' }],
    },
    {
      kind: 'code',
      title: 'Postgres: big tables need special tools',
      intro: 'Some changes read the whole table while others wait. These three migrations avoid that. They need Postgres, so they do **not** run on this page.',
      file: 'three small migration files',
      code: `
# 0004: build the index while people keep buying
class Migration(migrations.Migration):
    atomic = False
    operations = [
        AddIndexConcurrently("subscriber", models.Index(
            fields=["country"], name="sub_country_idx")),
    ]


# 0005: a rule for new rows. Do not look at old ones yet
class Migration(migrations.Migration):
    operations = [
        AddConstraintNotValid("subscriber", models.CheckConstraint(
            condition=models.Q(country__isnull=False),
            name="country_is_set")),
    ]


# 0006: now check the old rows too
class Migration(migrations.Migration):
    operations = [
        ValidateConstraint("subscriber", name="country_is_set"),
    ]
`,
      stops: [
        { line: 5, say: 'A normal index build blocks all inserts, updates and deletes on the table until it is ready. On a big table, that means nobody can buy for minutes. The `Concurrently` version takes longer, but lets people work.' },
        { line: 3, say: 'Postgres does not allow a concurrent build inside a transaction. So this migration needs `atomic = False`, or it fails.' },
        { line: [13, 15], say: '`NOT VALID` in SQL. The rule counts for every new or changed row from now on, but Postgres skips the slow look at the old rows. So this is quick.' },
        { line: 22, say: 'Now Postgres reads all old rows. People can still insert and update while it does. It must be its own migration: in the same transaction as `0005`, you would win nothing.' },
        { line: [19, 23], say: 'After this, you can change the field to `null=False` in `0007`. Postgres sees the checked rule, knows that no row is empty, and skips its own long scan. Then the extra rule can go.' },
      ],
      more: [
        { title: 'Don’t let a migration wait in line for ever', text: 'Most table changes need a lock on the whole table, for a moment. If a slow query is using the table, your migration waits for it. And while it waits, everyone who comes later waits behind it. So tell Postgres to give up after a short time. Then nothing changed, and you try again later.', code: 'operations = [\n    migrations.RunSQL("SET LOCAL lock_timeout = \'2s\'"),\n    migrations.AddField(...),\n]' },
        { title: 'Where do these come from?', text: 'All three are in `django.contrib.postgres.operations`. If a concurrent index build fails, it leaves a broken index behind, marked INVALID. Drop it, and run the migration again.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'A live site, Postgres, and a table with many millions of rows.',
      questions: [
        { ask: 'You add `language = CharField(max_length=2, default="en")`. The migration is done, but server 2 still runs old code. Someone signs up there.', options: [
          { text: 'The row is saved, with “en” in it', why: '`default` lives in Python. Old code does not have that line, so nobody fills in “en”.' },
          { text: 'The row is saved, with an empty language', why: 'The column does not allow empty values, so the database refuses.' },
          { text: 'An error: language may not be empty', right: true, why: 'Django uses “en” for the old rows, then the database forgets it. Old code sends no language, so the database says no. The fix is `db_default`, which you will use next.' },
        ] },
        { ask: 'An agent’s migration has `migrations.AddIndex(...)` on the orders table. It is deployed at noon. What do buyers notice?', options: [
          { text: 'Pages load, but buying hangs until it is built', right: true, why: 'A normal build lets people read, but blocks every write to that table. On Postgres, use `AddIndexConcurrently`.' },
          { text: 'Nothing, an index only makes things faster', why: 'Once it is there, yes. Building it is the problem.' },
          { text: 'All pages with orders give an error', why: 'Reading still works during the build. Only writes wait.' },
        ] },
        { ask: 'Why not backfill all rows with one `update()`? It is a single line.', options: [
          { text: 'Django can’t update that many rows at once', why: 'It can. The database would do it. The problem is what others have to wait for.' },
          { text: 'All those rows stay locked until it ends', right: true, why: 'Anyone who wants to change one of them has to wait. And if it fails after 20 minutes, all the work is undone.' },
          { text: 'It would also change the rows of new customers', why: 'Not with the right filter. That is about which rows, not how many.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Two new columns that old code can live with',
      intro: 'The migration has run, but old code is still adding rows. It has never heard of these two columns. Make sure that it can go on.',
      template: `
from django.db import models

class Subscriber(models.Model):
    name = models.CharField(max_length=80)
    city = models.CharField(max_length=60)

    # Never empty. The database itself fills in "en".
    language = models.CharField(max_length=2, {{1}}="en")

    # We don't know it for old rows, so it may be empty.
    phone = models.CharField(max_length=20, {{2}}=True)
`,
      gaps: [
        { answer: 'db_default', hint: 'Like `default`, but it lives in the database. So it works for old code too.', wrong: 'default', tips: [[/^default$/, 'That one lives in Python. Old code does not have this line, so its rows get no language.'], [/^server_default$/, 'That is the name in another library. Django’s starts with `db_`.']] },
        { answer: 'null', hint: 'Which option lets the **database** store “no value”?', wrong: 'blank', tips: [[/^blank$/, '`blank` is about forms and validation. The column would still refuse an empty value.'], [/^None$/, 'That is the value. What is the option called?']] },
      ],
      lab: {
        file: 'shop/models.py', django: true,
        before: 'from django.db import models\n\n\nclass Subscriber(models.Model):\n    name = models.CharField(max_length=80)\n    city = models.CharField(max_length=60)\n',
        rows: 'Subscriber.objects.create(name="Asha", city="Pune")',
        demo: `
from django.db import IntegrityError, connection
OLD_CODE = "INSERT INTO shop_subscriber (name, city) VALUES ('Ben', 'Goa')"
try:
    connection.cursor().execute(OLD_CODE)
    print("Old code added Ben")
except IntegrityError as error:
    print("Old code could not add Ben:", error)
show(Subscriber.objects.order_by("id"))
`,
      },
      checks: `
from django.db import IntegrityError, connection

def old_code():
    try:
        connection.cursor().execute("INSERT INTO shop_subscriber (name, city) VALUES ('Ben', 'Goa')")
    except IntegrityError as error:
        fail(f"Old code tried to add Ben, and the database said no: {error}")
    return Subscriber.objects.get(name="Ben")

@check("Rows that were there before got “en”")
def _():
    eq(Subscriber.objects.get(name="Asha").language, "en")

@check("Old code can still add a row")
def _():
    eq(old_code().language, "en")

@check("A phone we don’t know is stored as None")
def _():
    eq(old_code().phone, None)
`,
      done: 'Old code keeps working, and new code finds a language in every row. `db_default` came with Django 5.0.',
    },
    {
      kind: 'write',
      title: 'Write a backfill that nobody notices',
      intro: 'Coupons move from whole `euros` to `cents`, so 12.50 is possible. New code already fills `cents`. Fill the 1,100 old rows: at most 500 in one UPDATE, each batch saved by itself.',
      starter: `
from django.db import migrations
from django.db.models import F


def fill_cents(apps, schema_editor):
    Coupon = apps.get_model("shop", "Coupon")
    # cents = euros * 100, only where cents is still empty.
    # At most 500 rows in one UPDATE.
    Coupon.objects.update(cents=F("euros") * 100)


class Migration(migrations.Migration):
    dependencies = [("shop", "0002_coupon_cents")]
    operations = [
        migrations.RunPython(fill_cents, migrations.RunPython.noop),
    ]
`,
      answer: `
from django.db import migrations
from django.db.models import F


def fill_cents(apps, schema_editor):
    Coupon = apps.get_model("shop", "Coupon")
    empty = Coupon.objects.filter(cents=None)
    while True:
        ids = list(empty.values_list("pk", flat=True)[:500])
        if not ids:
            break
        batch = Coupon.objects.filter(pk__in=ids)
        batch.update(cents=F("euros") * 100)


class Migration(migrations.Migration):
    atomic = False
    dependencies = [("shop", "0002_coupon_cents")]
    operations = [
        migrations.RunPython(fill_cents, migrations.RunPython.noop),
    ]
`,
      hints: ['Three things are missing: a filter for the empty rows, a loop with small batches, and one line in the `Migration` class.', 'In a `while True:` loop, take the next ids with `list(empty.values_list("pk", flat=True)[:500])`. Stop when the list is empty.', 'Update `Coupon.objects.filter(pk__in=ids)`. And put `atomic = False` as the first line in the class.'],
      tips: [[/\[:\s*\d+\s*\]\s*\.update\(/, 'Django can’t update a slice. Get the ids of the slice first, then update `filter(pk__in=ids)`.'], [/^\s+atomic\s*=\s*false/m, 'Python writes `False` with a capital F.']],
      lab: {
        file: 'shop/migrations/0003_fill_cents.py', django: true,
        given: { 'shop/models.py': COUPON }, before: COUPON, rows: COUPON_ROWS,
        demo: `
from django.db import connection
connection.queries_log.clear()
apply_migration()
from shop.models import Coupon as Now
print("still empty:", Now.objects.filter(cents=None).count())
show(list(Now.objects.order_by("id")[:2]) + list(Now.objects.filter(code__startswith="NEW")))
`,
      },
      checks: `
from django.db import connection
from shop.models import Coupon as Real

ONE_BIG = "We stopped the migration after 500 rows, and all of that work was undone. The whole migration is one transaction. Set atomic = False in the class."

class PowerCut(Exception):
    pass

def watch_updates(stop_after=None):
    sizes = []
    def wrapper(execute, sql, params, many, context):
        if not sql.lstrip().upper().startswith("UPDATE"):
            return execute(sql, params, many, context)
        if stop_after and sum(sizes) >= stop_after:
            raise PowerCut("the server went down")
        result = execute(sql, params, many, context)
        sizes.append(context["cursor"].rowcount)
        return result
    return sizes, connection.execute_wrapper(wrapper)

@check("Every old coupon has the right cents")
def _():
    apply_migration()
    left = Real.objects.filter(cents=None).count()
    ok(left == 0, f"{left} coupons still have no cents.")
    first = Real.objects.order_by("id").first()
    eq((first.euros, first.cents), (5, 500))

@check("Coupons that new code already saved stay as they are")
def _():
    apply_migration()
    now = Real.objects.get(code="NEW1").cents
    ok(now == 1250, f"New code saved a coupon of 12.50. You turned it into {now} cents. Only touch rows where cents is empty.")

@check("No single UPDATE locks more than 500 rows")
def _():
    sizes, watching = watch_updates()
    with watching:
        apply_migration()
    ok(sizes and max(sizes) <= 500, f"One UPDATE changed {max(sizes, default=0)} rows at once.")

@check("If the server stops halfway, finished batches stay saved")
def _():
    sizes, watching = watch_updates(stop_after=500)
    with watching:
        try:
            apply_migration()
        except Exception:
            pass
    ok(not connection.in_atomic_block, ONE_BIG)
    done = Real.objects.filter(code__startswith="OLD").exclude(cents=None).count()
    ok(done > 0, ONE_BIG)
`,
      wrong: [
        { code: 'from django.db import migrations\nfrom django.db.models import F\n\n\ndef fill_cents(apps, schema_editor):\n    Coupon = apps.get_model("shop", "Coupon")\n    empty = Coupon.objects.filter(cents=None)\n    while True:\n        ids = list(empty.values_list("pk", flat=True)[:500])\n        if not ids:\n            break\n        Coupon.objects.filter(pk__in=ids).update(cents=F("euros") * 100)\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_coupon_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n', why: 'one big transaction, so all locks stay' },
        { code: 'from django.db import migrations\nfrom django.db.models import F\n\n\ndef fill_cents(apps, schema_editor):\n    Coupon = apps.get_model("shop", "Coupon")\n    Coupon.objects.filter(cents=None).update(cents=F("euros") * 100)\n\n\nclass Migration(migrations.Migration):\n    atomic = False\n    dependencies = [("shop", "0002_coupon_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n', why: 'one UPDATE for all rows' },
        { code: 'from django.db import migrations\nfrom django.db.models import F\n\n\ndef fill_cents(apps, schema_editor):\n    Coupon = apps.get_model("shop", "Coupon")\n    ids = list(Coupon.objects.values_list("pk", flat=True))\n    for start in range(0, len(ids), 500):\n        batch = ids[start:start + 500]\n        Coupon.objects.filter(pk__in=batch).update(cents=F("euros") * 100)\n\n\nclass Migration(migrations.Migration):\n    atomic = False\n    dependencies = [("shop", "0002_coupon_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n', why: 'overwrites what new code saved' },
      ],
      alsoRight: [
        `
from django.db import migrations
from django.db.models import F


def fill_cents(apps, schema_editor):
    Coupon = apps.get_model("shop", "Coupon")
    changed = 1
    while changed:
        ids = Coupon.objects.filter(cents=None).values("pk")[:500]
        batch = Coupon.objects.filter(pk__in=ids)
        changed = batch.update(cents=F("euros") * 100)


class Migration(migrations.Migration):
    atomic = False
    dependencies = [("shop", "0002_coupon_cents")]
    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]
`,
        'from django.db import migrations, transaction\n\n\ndef fill_cents(apps, schema_editor):\n    Coupon = apps.get_model("shop", "Coupon")\n    while Coupon.objects.filter(cents__isnull=True).exists():\n        with transaction.atomic():\n            rows = list(Coupon.objects.filter(cents__isnull=True)[:200])\n            for row in rows:\n                row.cents = row.euros * 100\n            Coupon.objects.bulk_update(rows, ["cents"])\n\n\nclass Migration(migrations.Migration):\n    atomic = False\n    dependencies = [("shop", "0002_coupon_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n',
        'from django.db import migrations\nfrom django.db.models import F\n\n\ndef fill_cents(apps, schema_editor):\n    Coupon = apps.get_model("shop", "Coupon")\n    ids = list(Coupon.objects.filter(cents=None).values_list("pk", flat=True))\n    for start in range(0, len(ids), 250):\n        Coupon.objects.filter(pk__in=ids[start:start + 250], cents=None).update(cents=F("euros") * 100)\n\n\nclass Migration(migrations.Migration):\n    atomic = False\n    dependencies = [("shop", "0002_coupon_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n',
      ],
      done: 'Small batches, only empty rows, each one saved. We even stopped the migration halfway, and the finished work was still there.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Nothing uses `nickname` any more, so an agent cleans it up. The migration takes less than a second, and all tests pass.',
      pr: 'Remove the unused nickname column',
      claim: 'No code reads or writes `nickname`. Drops the field and its column.',
      file: 'models.py and 0008_remove_nickname.py',
      diff: `
 class Subscriber(models.Model):
     name = models.CharField(max_length=80)
-    nickname = models.CharField(max_length=40, null=True)
 
 # shop/migrations/0008_remove_nickname.py
+class Migration(migrations.Migration):
+    dependencies = [("shop", "0007_country_required")]
+    operations = [
+        migrations.RemoveField("subscriber", "nickname"),
+    ]
`,
      bug: [8, 9],
      found: 'The column is dropped in the same release that stops using it. The servers with old code still have `nickname` in their model, so they still ask for it.',
      miss: 'That line is fine. Think of the few minutes when the migration has run, and one server still has the old model.',
      questions: [
        { ask: 'No code uses `nickname`. Why does old code still break?', options: [
          { text: 'Django asks for every column of the model by name', right: true, why: '`Subscriber.objects.all()` becomes `SELECT id, name, nickname, …`. The old model still lists `nickname`, so every such query fails until the server is updated.' },
          { text: 'It doesn’t, because nobody reads the value', why: 'Nobody reads it in Python. But the SQL that Django writes still names it.' },
          { text: 'The rows are locked until the deploy is done', why: 'Dropping a column is quick, and the lock is gone after it. The missing column is the problem.' },
        ] },
        { ask: 'What is the safe way?', options: [
          { text: 'Release the new code first, drop the column later', right: true, why: 'Release one takes the field out of the model only. When every server runs it, release two drops the column. For the first part, Django has `SeparateDatabaseAndState`: it notes the change but leaves the table alone.' },
          { text: 'Run the migration at night', why: 'Fewer people see the errors, but they are the same errors.' },
          { text: 'Put `atomic = False` in the migration', why: 'That is about transactions. The column would still be gone too early.' },
        ] },
      ],
      ask: 'In the minutes when old and new code run together, does each of them still work with this table?',
    },
  ],
  simulated: 'The deploy game is a model. The migrations you write really run, but on SQLite, which has no servers and no waiting locks. What we say about locks, `Concurrently` and `NOT VALID` is about Postgres, and comes from its docs.',
  sources: [
    { label: 'Django 5.2: writing migrations, non-atomic', url: 'https://docs.djangoproject.com/en/5.2/howto/writing-migrations/#non-atomic-migrations' },
    { label: 'Django 5.2: db_default', url: 'https://docs.djangoproject.com/en/5.2/ref/models/fields/#db-default' },
    { label: 'Django 5.2: Postgres migration operations', url: 'https://docs.djangoproject.com/en/5.2/ref/contrib/postgres/operations/#concurrent-index-operations' },
    { label: 'Django 5.2: SeparateDatabaseAndState', url: 'https://docs.djangoproject.com/en/5.2/ref/migration-operations/#separatedatabaseandstate' },
    { label: 'PostgreSQL: building indexes concurrently', url: 'https://www.postgresql.org/docs/current/sql-createindex.html#SQL-CREATEINDEX-CONCURRENTLY' },
    { label: 'PostgreSQL: ALTER TABLE, NOT VALID and SET NOT NULL', url: 'https://www.postgresql.org/docs/current/sql-altertable.html' },
    { label: 'PostgreSQL: lock_timeout', url: 'https://www.postgresql.org/docs/current/runtime-config-client.html#GUC-LOCK-TIMEOUT' },
  ],
} satisfies Lesson;
