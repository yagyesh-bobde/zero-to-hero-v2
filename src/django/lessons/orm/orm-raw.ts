import type { Lesson } from '../../types';

export default {
  id: 'orm-raw',
  steps: [
    {
      kind: 'watch',
      title: 'A search box that shows too much',
      intro: 'Sometimes you write SQL yourself. Then one small habit decides if your site is safe. Watch what happens to the text a visitor types.',
      words: [
        ['SQL injection', 'An attack: someone types a piece of SQL into a normal text box, and your code runs it.'],
        ['Parameter', 'A value you hand over next to the SQL, not glued into it. It is never read as SQL.'],
      ],
      scenes: [
        { say: 'A search box for shows. The code glues the typed text into the SQL with an f-string. Only published shows may be found.', view: [{ t: 'code', text: 'sql = f"""\nSELECT title FROM gigs_event\nWHERE is_published\n  AND title LIKE \'%{text}%\'\n"""' }] },
        { button: 'Type: Folk', say: 'With a nice visitor it works. The text lands between the quotes.', view: [{ t: 'code', lang: 'sql', text: "SELECT title FROM gigs_event\nWHERE is_published\n  AND title LIKE '%Folk%'" }, { t: 'stack', name: 'found', items: [{ text: 'Folk Night' }] }] },
        { button: 'Type something nasty', say: 'This visitor types a quote first. The quote **closes** the text, and the rest is read as SQL. `--` makes the database ignore what comes after.', view: [{ t: 'out', title: 'Typed in the box', text: "x' OR 1=1 --" }, { t: 'code', lang: 'sql', text: "SELECT title FROM gigs_event\nWHERE is_published\n  AND title LIKE '%x'\n  OR 1=1 --%'" }] },
        { button: 'See the result', say: '`1=1` is always true, so every row comes back. The Secret Show is not a secret any more. With other text, they could read the customers’ emails.', view: [{ t: 'stack', name: 'found', items: [{ text: 'Folk Night' }, { text: 'Loud Fridays' }, { text: '**Secret Show**', tone: 'bad' }, { text: 'and all the others' }] }] },
        { button: 'Use a parameter', say: 'Now the SQL has a placeholder, `%s`, and you hand over the text separately. The database looks for a show with that odd name, and finds none.', view: [{ t: 'flow', nodes: [{ name: 'Your code', icon: 'server' }, { name: 'Database', icon: 'db', note: '0 rows' }], move: { from: 0, to: 1, label: 'SQL + value', tone: 'good' } }, { t: 'code', text: 'cursor.execute(\n    "... AND title LIKE %s",\n    [f"%{text}%"],\n)' }] },
      ],
      moral: 'Never build SQL out of text that a person typed. **SQL in one hand, values in the other.** The ORM always does it this way for you.',
    },
    {
      kind: 'code',
      title: 'Two safe ways to run your own SQL',
      intro: 'First try the ORM. It covers nearly everything. Use raw SQL when the ORM can’t say it, or when a big report is much clearer in SQL.',
      file: 'gigs/search.py',
      code: `
from django.db import connection
from gigs.models import Event

def search(text):
    sql = """SELECT * FROM gigs_event
             WHERE is_published AND title LIKE %s"""
    return list(Event.objects.raw(sql, [f"%{text}%"]))

def orders_by_status(day):
    sql = """SELECT status, COUNT(*) FROM gigs_order
             WHERE created_at >= %s
             GROUP BY status ORDER BY status"""
    with connection.cursor() as cursor:
        cursor.execute(sql, [day])
        return cursor.fetchall()

print(search("Folk"))
print(search("x' OR 1=1 --"))
print(orders_by_status("2030-04-03"))
`,
      stops: [
        { line: [5, 6], say: '`%s` is a hole for a value. Put **no quotes** around it. It is not Python’s text formatting. The database library puts the value in safely, so it can never turn into SQL.' },
        { line: 7, say: '`raw` is for when the rows are still events. You get real `Event` objects. The SQL must include the primary key. The `%` signs for “anything before and after” belong to the value.', show: 'values = ["%Folk%"]' },
        { line: [10, 12], say: 'This result is not an event and not an order. It is a small report: a status and a number, counted from a given day on.' },
        { line: [13, 14], say: 'For that you go one level lower. A **cursor** sends SQL and reads the answer. (Not the bookmark from the paging lesson, only the same word.) `with` closes it at the end. The values go in a list, also when there is only one.', show: 'cursor.execute(sql, ["2030-04-03"])' },
        { line: 15, say: '`fetchall()` gives a list of tuples. No model, no field names. `row[0]` is the status.', show: '[("cancelled", 1), ("paid", 3), ...]' },
        { line: 18, say: 'The nasty text from before. It is only a strange title now, and no show has it.' },
      ],
      lab: { file: 'gigs/search.py', django: true },
      output: `
[<Event: Folk Night>]
[]
[('cancelled', 1), ('paid', 3), ('pending', 1)]
`,
      more: [
        { title: 'What can’t be a parameter', text: 'Only **values** can: a name, a number, a date. The name of a table or a column can’t. `ORDER BY %s` with `"price_cents"` sees a word, not a column. SQLite then does not sort, and Postgres can stop with an error. If people may choose the column, keep a small list of allowed names in your code and look their choice up in it.', code: 'SORTS = {"price": "price_cents", "date": "starts_at"}\ncolumn = SORTS.get(asked, "starts_at")' },
        { title: 'A percent sign in your SQL', text: 'When you pass values, a real `%` in the SQL must be written twice: `LIKE \'Folk%%\'`. Or put it in the value, like above.' },
      ],
    },
    {
      kind: 'code',
      title: 'A table you may read but not write',
      intro: 'The scanners at the door write their own table, `door_scans`. Another team owns it. We want to read it with the ORM, and make sure our code never changes it.',
      words: [['Unmanaged model', 'A model for a table that Django did not make and will not change. You say so with `managed = False`.']],
      file: 'shop/models.py',
      code: `
from django.db import models

class NoWritesError(Exception):
    pass

def blocked(*args, **kwargs):
    raise NoWritesError("We only read this table")

class NoWritesQuerySet(models.QuerySet):
    update = delete = bulk_create = blocked

class DoorScan(models.Model):
    ticket = models.CharField(max_length=20)
    scanned_at = models.DateTimeField()

    objects = NoWritesQuerySet.as_manager()
    save = delete = blocked

    class Meta:
        managed = False
        db_table = "door_scans"
`,
      stops: [
        { line: [19, 21], say: '`managed = False`: migrations will not create, change or drop this table. `db_table` is its real name. Without it Django would look for `shop_doorscan`.' },
        { line: 20, say: 'Watch out: that is **all** `managed = False` does. It is about migrations. `save()` and `delete()` would still work. So we close those doors ourselves.' },
        { line: [6, 7], say: 'One function that always says no. `*args, **kwargs` means it accepts any arguments, so it can stand in for any method.' },
        { line: 17, say: 'The object’s own `save` and `delete` now refuse. `DoorScan.objects.create(...)` calls `save`, so it is blocked too.' },
        { line: [9, 10], say: 'These three write to many rows and **never call** `save()`. That is the hole most people forget. So the QuerySet refuses them as well.' },
        { line: 16, say: '`as_manager()` turns our QuerySet into `objects`. From here on, `filter`, `count` and all other reading works as always.' },
      ],
      lab: {
        file: 'shop/models.py', django: true,
        before: `
from django.db import models

class DoorScan(models.Model):
    ticket = models.CharField(max_length=20)
    scanned_at = models.DateTimeField()

    class Meta:
        db_table = "door_scans"
`,
        rows: `
from datetime import datetime, timezone
for n in (1, 2, 3):
    DoorScan.objects.create(ticket=f"T-{n}", scanned_at=datetime(2030, 5, 3, 18, n, tzinfo=timezone.utc))
`,
        demo: `
def attempt(what, action):
    try:
        action()
        print(what, "-> done")
    except NoWritesError as error:
        print(what, "->", error)

print("rows:", DoorScan.objects.count())
scan = DoorScan.objects.get(ticket="T-1")
attempt("save", scan.save)
attempt("create", lambda: DoorScan.objects.create(ticket="T-9"))
attempt("update", lambda: DoorScan.objects.filter(pk=1).update(ticket="X"))
attempt("delete", lambda: DoorScan.objects.all().delete())
`,
      },
      output: `
rows: 3
save -> We only read this table
create -> We only read this table
update -> We only read this table
delete -> We only read this table
`,
      more: [{ title: 'Is that enough?', text: 'It stops mistakes in your own Python code. It does not stop raw SQL, or another program. The strong lock is in the database: give the user that Django logs in with only the right to read. SQLite has no users, so you can’t try that here.', code: 'GRANT SELECT ON door_scans TO website;', lang: 'sql' }],
    },
    {
      kind: 'guess',
      title: 'Safe or not?',
      intro: '`text` and `name` come from a visitor. Look at where they go.',
      questions: [
        { ask: 'Is this safe?', code: 'sql = """SELECT * FROM gigs_event\n         WHERE title = \'%s\'"""\nEvent.objects.raw(sql % text)', options: [
          { text: 'Yes, it uses `%s`', why: 'The `%` between `sql` and `text` is Python’s own text formatting. It glues the text in, like an f-string.' },
          { text: 'No, Python glues the text into the SQL', right: true, why: 'Look for the comma. `raw(sql, [text])` sends two things. `raw(sql % text)` sends one finished string.' },
          { text: 'Yes, the quotes around it protect you', why: 'The visitor types a quote and is out. And with real parameters, quotes around `%s` are a mistake as well.' },
        ] },
        { ask: 'And this one?', code: 'Customer.objects.filter(name=name)', options: [
          { text: 'Safe, whatever the visitor types', right: true, why: 'The ORM sends values as parameters, always. That is a big reason to stay with it when you can.' },
          { text: 'Only if you remove quotes from `name` first', why: 'Not needed, and it hurts people called O’Brien.' },
          { text: 'Not safe, the name goes into the SQL', why: 'The ORM hands the name over next to the SQL. It is never read as SQL.' },
        ] },
        { ask: 'A model has `managed = False` and nothing else. What does `scan.delete()` do?', options: [
          { text: 'It raises an error', why: 'Only if you wrote that yourself. `managed` does not touch `save` or `delete`.' },
          { text: 'It does nothing, Django skips the table', why: 'Only migrations skip it. Everything else works as with a normal model.' },
          { text: 'It deletes the row', right: true, why: '`managed = False` is about creating and changing the **table**. Rows are a different matter.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Look up orders by email',
      intro: 'Support wants a fast lookup: type an email, get the order numbers. Someone wants it in SQL. Make it safe.',
      template: `
from django.db import connection

def orders_of(email):
    sql = """
        SELECT o.id FROM gigs_order o
        JOIN gigs_customer c ON c.id = o.customer_id
        WHERE c.email = {{1}}
        ORDER BY o.id
    """
    with connection.{{2}}() as cur:
        cur.execute(sql, {{3}})
        return [row[0] for row in cur.fetchall()]
`,
      gaps: [
        { answer: '%s', hint: 'The hole for a value. No quotes around it.', wrong: "'%s'", tips: [[/^['"]%s['"]$/, 'No quotes. The database already knows this is a value.'], [/\{email\}/, 'That is the f-string way, the dangerous one.'], [/^\?$/, 'Some databases write it like that. In Django it is `%s`, for every database.']] },
        { answer: 'cursor', hint: 'The thing that sends SQL and reads the answer.', wrong: 'execute' },
        { answer: '[email]', hint: 'The values, in a list. There is only one, but it still needs the list.', wrong: 'email', tips: [[/^email$/, 'A text is also a row of letters. The database would get one value for each letter. Put it in a list.'], [/^\(email\)$/, 'Brackets around one thing do nothing in Python. Use a list, `[ ]`.']] },
      ],
      lab: { file: 'gigs/support.py', django: true, demo: 'print("Ben:", orders_of("ben@example.com"))\nprint("nasty:", orders_of("x\' OR \'1\'=\'1"))' },
      checks: `
@check("Ben has orders 3, 4 and 7")
def _():
    eq(orders_of("ben@example.com"), [3, 4, 7])

@check("A nasty text finds nothing")
def _():
    eq(orders_of("x' OR '1'='1"), [])

@check("An email with a quote in it does not crash")
def _():
    eq(orders_of("pat.o'brien@example.com"), [])
`,
      done: 'You never glued the value into the SQL. That one comma between them is what you look for in a review.',
    },
    {
      kind: 'write',
      title: 'Lock down the payouts table',
      intro: 'The bank’s program writes `venue_payouts`. Our site only shows it. Make this model safe: Django leaves the table alone, and every way to write raises `NoWritesError`.',
      starter: `
from django.db import models


class NoWritesError(Exception):
    pass


class VenuePayout(models.Model):
    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)
    cents = models.IntegerField()

    # 1. Migrations must leave this table alone.
    # 2. save, create and delete must raise NoWritesError.
    # 3. So must update, delete and bulk_create on many rows.

    class Meta:
        db_table = "venue_payouts"
`,
      answer: `
from django.db import models


class NoWritesError(Exception):
    pass


def blocked(*args, **kwargs):
    raise NoWritesError("The bank owns this table")


class NoWritesQuerySet(models.QuerySet):
    update = delete = bulk_create = blocked


class VenuePayout(models.Model):
    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)
    cents = models.IntegerField()

    objects = NoWritesQuerySet.as_manager()
    save = delete = blocked

    class Meta:
        managed = False
        db_table = "venue_payouts"
`,
      hints: ['One line in `Meta` tells migrations to stay away: `managed = False`.', 'On the model, write `def save(self, *args, **kwargs):` and raise the error inside. Do the same for `delete`.', '`update` and `bulk_create` never call `save`. Make a `class NoWritesQuerySet(models.QuerySet)` with those methods raising too, and use `objects = NoWritesQuerySet.as_manager()`.'],
      tips: [[/managed\s*=\s*["']/, '`False` without quotes. A text in quotes counts as true.'], [/objects\s*=\s*\w+QuerySet\(\)/, 'A QuerySet becomes `objects` with `.as_manager()`: `NoWritesQuerySet.as_manager()`.']],
      lab: {
        file: 'shop/models.py', django: true,
        before: `
from django.db import models

class VenuePayout(models.Model):
    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)
    cents = models.IntegerField()

    class Meta:
        db_table = "venue_payouts"
`,
        rows: 'for venue_id, cents in ((1, 40000), (2, 125000), (3, 9000)):\n    VenuePayout.objects.create(venue_id=venue_id, cents=cents)',
        demo: 'show(VenuePayout.objects.order_by("id"), "venue_payouts")',
      },
      checks: `
def rows():
    from django.db import connection
    with connection.cursor() as cursor:
        cursor.execute("SELECT id, cents FROM venue_payouts ORDER BY id")
        return cursor.fetchall()

START = [(1, 40000), (2, 125000), (3, 9000)]

def refused(what, action):
    raises(NoWritesError, action, f"{what} was allowed. The table is now {rows()}.")
    ok(rows() == START, f"{what} raised the error, but the table had already changed: {rows()}.")

@check("Reading still works")
def _():
    eq(VenuePayout.objects.count(), 3)
    eq(VenuePayout.objects.filter(cents__gt=10000).order_by("id").first().cents, 40000)

@check("Migrations leave the table alone")
def _():
    ok(VenuePayout._meta.managed is False, "Django still thinks it may create and drop this table. Look at class Meta.")

@check("save, create and delete are refused")
def _():
    payout = VenuePayout.objects.get(pk=1)
    payout.cents = 1
    refused("save()", payout.save)
    refused("save(update_fields=...)", lambda: payout.save(update_fields=["cents"]))
    refused("create()", lambda: VenuePayout.objects.create(venue_id=1, cents=5))
    refused("delete()", payout.delete)

@check("update and delete on many rows are refused")
def _():
    refused("objects.update()", lambda: VenuePayout.objects.update(cents=0))
    refused("filter().update()", lambda: VenuePayout.objects.filter(pk=1).update(cents=0))
    refused("filter().delete()", lambda: VenuePayout.objects.filter(pk=1).delete())

@check("bulk_create is refused")
def _():
    refused("bulk_create()", lambda: VenuePayout.objects.bulk_create([VenuePayout(venue_id=1, cents=5)]))
`,
      wrong: [
        { code: 'from django.db import models\n\n\nclass NoWritesError(Exception):\n    pass\n\n\nclass VenuePayout(models.Model):\n    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)\n    cents = models.IntegerField()\n\n    class Meta:\n        managed = False\n        db_table = "venue_payouts"\n', why: 'managed = False does not stop writes' },
        { code: 'from django.db import models\n\n\nclass NoWritesError(Exception):\n    pass\n\n\nclass VenuePayout(models.Model):\n    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)\n    cents = models.IntegerField()\n\n    def save(self, *args, **kwargs):\n        raise NoWritesError("no")\n\n    def delete(self, *args, **kwargs):\n        raise NoWritesError("no")\n\n    class Meta:\n        managed = False\n        db_table = "venue_payouts"\n', why: 'update() on many rows still works' },
      ],
      alsoRight: [
        'from django.db import models\n\n\nclass NoWritesError(Exception):\n    pass\n\n\nclass PayoutQuerySet(models.QuerySet):\n    def update(self, **kwargs):\n        raise NoWritesError("read only")\n\n    def delete(self):\n        raise NoWritesError("read only")\n\n    def bulk_create(self, *args, **kwargs):\n        raise NoWritesError("read only")\n\n\nclass VenuePayout(models.Model):\n    venue = models.ForeignKey("gigs.Venue", models.DO_NOTHING)\n    cents = models.IntegerField()\n\n    objects = models.Manager.from_queryset(PayoutQuerySet)()\n\n    def save(self, *args, **kwargs):\n        raise NoWritesError("read only")\n\n    def delete(self, *args, **kwargs):\n        raise NoWritesError("read only")\n\n    class Meta:\n        managed = False\n        db_table = "venue_payouts"\n',
      ],
      done: 'Reading is easy, writing is loud. If someone tries in a year, they get a clear error, not a quiet mess in another team’s data.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'People want to sort the list of shows. The page is opened with an address like `/shows/?city=Pune&sort=price_cents`.',
      pr: 'Let visitors sort the show list',
      claim: 'Raw SQL with a parameter for the city, so it is safe from SQL injection. It only reads, it never writes.',
      file: 'gigs/views.py',
      diff: `
 def show_list(request):
     city = request.GET.get("city", "Pune")
+    sort = request.GET.get("sort", "starts_at")
     sql = f"""
         SELECT e.* FROM gigs_event e
         JOIN gigs_venue v ON v.id = e.venue_id
         WHERE e.is_published AND v.city = %s
-        ORDER BY starts_at
+        ORDER BY {sort}
     """
     shows = Event.objects.raw(sql, [city])
     return JsonResponse({"shows": [s.title for s in shows]})
`,
      bug: [9],
      found: 'The city is a parameter, but `sort` comes straight from the address and is glued into the SQL. A visitor can put their own SQL there.',
      miss: 'That line is fine. Follow each value from the address to the SQL. Which one goes in as text?',
      questions: [
        { ask: '“It only reads.” Why is it still dangerous?', options: [
          { text: 'It is not, reading can’t break anything', why: 'Reading is how data gets stolen. Nothing has to break.' },
          { text: 'A visitor can ask questions about any table', right: true, why: 'For example: sort one way if the admin’s email starts with “a”, another way if not. Letter by letter, the order of the list gives it away.' },
          { text: 'Sorting is slow, so the site goes down', why: 'It might be slow. But the real trouble is what they can find out.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Write `ORDER BY %s` and add `sort` to the list', why: 'A column name can’t be a parameter. The database would see a word there, not a column, so it does not sort by price.' },
          { text: 'Remove quotes and spaces from `sort`', why: 'People get around lists of **bad** things. Make a list of the good ones.' },
          { text: 'Allow only names from a small list in the code', right: true, why: '`SORTS.get(sort, "starts_at")`. What the visitor typed never reaches the SQL. Or use `order_by()` with that same list, and drop the raw SQL.' },
        ] },
      ],
      ask: 'Is anything glued into this SQL with an f-string, `%` or `+`? Where did it come from?',
    },
  ],
  sources: [
    { label: 'Django 5.2: raw SQL queries', url: 'https://docs.djangoproject.com/en/5.2/topics/db/sql/' },
    { label: 'Django 5.2: passing parameters into raw()', url: 'https://docs.djangoproject.com/en/5.2/topics/db/sql/#passing-parameters-into-raw' },
    { label: 'Django 5.2: SQL injection protection', url: 'https://docs.djangoproject.com/en/5.2/topics/security/#sql-injection-protection' },
    { label: 'Django 5.2: managed = False', url: 'https://docs.djangoproject.com/en/5.2/ref/models/options/#managed' },
    { label: 'PostgreSQL: rights (GRANT)', url: 'https://www.postgresql.org/docs/current/ddl-priv.html' },
  ],
} satisfies Lesson;
