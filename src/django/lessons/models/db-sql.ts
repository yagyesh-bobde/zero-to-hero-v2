import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];

const helper = `
"""Two small helpers that send SQL to the database."""
from django.db import connection


def rows(sql):
    """Ask a question. Gives back a list of dicts."""
    with connection.cursor() as cursor:
        cursor.execute(sql)
        names = [column[0] for column in cursor.description]
        return [dict(zip(names, row)) for row in cursor.fetchall()]


def change(sql):
    """Change data. Gives back how many rows it touched."""
    with connection.cursor() as cursor:
        cursor.execute(sql)
        return cursor.rowcount
`;

const events = (rows: Row[], cols = ['id', 'title', 'price_cents', 'seats_left']): Block => ({ t: 'table', name: 'gigs_event', cols, rows });
const venues = (rows: Row[]): Block => ({ t: 'table', name: 'gigs_venue', cols: ['id', 'name', 'city', 'capacity'], rows });
const sql = (text: string, on?: number | [number, number]): Block => ({ t: 'code', lang: 'sql', text, on });

const folk = ['1', 'Folk Night', '1200', '12'];
const loud = ['2', 'Loud Fridays', '2500', '0'];
const boats = ['3', 'Paper Boats Live', '1800', '45'];
const attic = ['4', 'Attic Jazz', '900', '3'];
const mic = ['7', 'Open Mic', '0', '40'];

const blue = ['1', 'Blue Room', 'Pune', '40'];
const harbour = ['2', 'Harbour Hall', 'Goa', '120'];
const loft = ['3', 'The Attic', 'Pune', '25'];
const mill = ['4', 'Old Mill', 'Leeds', '80'];

export default {
  id: 'db-sql',
  steps: [
    {
      kind: 'watch',
      title: 'Ask a table a question',
      intro: 'A database is a program that keeps data safe on disk, and answers questions about it. Watch one question grow, one line at a time.',
      words: [
        ['Table, row, column', 'A table is like a sheet of paper with a grid. Each **row** is one thing. Each **column** is one fact about it.'],
        ['Primary key', 'The column that names each row, usually `id`. Two rows never have the same one.'],
        ['SQL', 'The language you use to talk to a database.'],
        ['Query', 'One question, or one order, that you send to the database.'],
      ],
      scenes: [
        { say: 'This table holds concerts. One row is one concert. The `id` is its name tag: only one row can ever be number 4.', view: [events([{ cells: folk }, { cells: loud }, { cells: boats }, { cells: attic, tone: 'keep' }, { cells: mic }])] },
        { button: 'Ask for everything', say: '`SELECT` says which columns you want. The star means all of them. `FROM` says which table. You get every row.', view: [sql('SELECT *\nFROM gigs_event', [1, 2]), events([{ cells: folk }, { cells: loud }, { cells: boats }, { cells: attic }, { cells: mic }])] },
        { button: 'Add WHERE', say: '`WHERE` is a test for each row. Loud Fridays has 0 seats left, so it fails the test and stays out.', view: [sql('SELECT *\nFROM gigs_event\nWHERE seats_left > 0', 3), events([{ cells: folk }, { cells: loud, tone: 'drop' }, { cells: boats }, { cells: attic }, { cells: mic }])] },
        { button: 'Add ORDER BY', say: '`ORDER BY` sorts what is left. Small numbers come first. Write `DESC` after the column to turn it around.', view: [sql('SELECT *\nFROM gigs_event\nWHERE seats_left > 0\nORDER BY price_cents', 4), events([{ cells: mic }, { cells: attic }, { cells: folk }, { cells: boats }])] },
        { button: 'Add LIMIT', say: '`LIMIT 2` stops after two rows. Now the question is: which two concerts are the cheapest, and still have seats?', view: [sql('SELECT *\nFROM gigs_event\nWHERE seats_left > 0\nORDER BY price_cents\nLIMIT 2', 5), events([{ cells: mic }, { cells: attic }, { cells: folk, tone: 'drop' }, { cells: boats, tone: 'drop' }])] },
        { button: 'Pick two columns', say: 'Swap the star for column names, and you get only those columns. The answer to a question is always a small table again.', view: [sql('SELECT title, price_cents\nFROM gigs_event\nWHERE seats_left > 0\nORDER BY price_cents\nLIMIT 2', 1), events([{ cells: ['Open Mic', '0'] }, { cells: ['Attic Jazz', '900'] }], ['title', 'price_cents'])] },
      ],
      moral: 'Read a query in this order: **which table** (`FROM`), **which rows** (`WHERE`), **which columns** (`SELECT`), then the order and how many.',
    },
    {
      kind: 'code',
      title: 'Send real SQL from Python',
      intro: 'Django can write SQL for you, and soon it will. First send some by hand, so you can read what Django writes. The helper `rows` is in the other tab when you practise.',
      file: 'gigs/ask.py',
      code: `
from gigs.sql import rows

cheap = rows("""
    SELECT title, price_cents
    FROM gigs_event
    WHERE seats_left > 0
      AND price_cents <= 1200
    ORDER BY price_cents DESC
    LIMIT 3
""")

for row in cheap:
    print(row["title"], row["price_cents"])
`,
      js: `
// The same question about a JS array
const cheap = events
  .filter((e) => e.seats > 0)
  .filter((e) => e.price <= 1200)
  .sort((a, b) => b.price - a.price)
  .slice(0, 3);

for (const row of cheap) {
  console.log(row.title, row.price);
}
`,
      stops: [
        { line: 3, say: 'Three quotes start a text that can go over many lines. To Python this is only text. The database is the one that understands it.' },
        { line: [4, 5], js: 2, say: 'Two columns, from the table `gigs_event`. Django names a table after the app and the model: app `gigs`, model `Event`.' },
        { line: [6, 7], js: [3, 4], say: 'Two tests, joined with `AND`. Both must be true. In SQL you compare with **one** equals sign, like `id = 4`. Python uses two, and JS two or three.' },
        { line: 8, js: 5, say: '`DESC` means biggest first. Without it you get smallest first.' },
        { line: 9, js: 6, say: 'At most 3 rows come back. In JS you would first load **all** the concerts and then throw most away. Here the database does the work and sends only 3.' },
        { line: [12, 13], js: [8, 10], say: 'The helper turns each row into a dict, so you read it by column name.', show: "row = {'title': 'Folk Night', 'price_cents': 1200}" },
      ],
      lab: { file: 'gigs/ask.py', django: true, given: { 'gigs/sql.py': helper } },
      output: 'Folk Night 1200\nWinter Warmup 1000\nAttic Jazz 900',
      more: [{ title: 'Why is the price 1200 and not 12.00?', text: 'Money is kept as whole cents, so 1200 means 12.00. Whole numbers never lose a tiny bit when you add them, and numbers with a dot sometimes do.' }],
    },
    {
      kind: 'fill',
      title: 'Find the biggest paid orders',
      intro: 'The orders live in the table `gigs_order`. Get the ones with status `paid`, and put the biggest quantity first.',
      template: `
from gigs.sql import rows

big_orders = rows("""
    SELECT id, quantity, status
    FROM {{1}}
    {{2}} status = {{3}}
    ORDER BY quantity {{4}}
""")
`,
      gaps: [
        { answer: 'gigs_order', hint: 'The name of the table. It is in the text above.', wrong: 'gigs_orders', tips: [[/^gigs_orders$/i, 'Close. Django uses the model name `Order`, with no s at the end.'], [/^orders?$/i, 'Django puts the app name in front: `gigs_` and then the model name.']] },
        { answer: 'WHERE', hint: 'The word that starts a test for each row.', wrong: 'FILTER', tips: [[/^(if|filter|when)$/i, 'SQL has its own word for this. You saw it in the first step.']] },
        { answer: "'paid'", hint: 'A piece of text in SQL goes in **single** quotes.', wrong: 'paid', tips: [[/^paid$/i, 'Without quotes, the database looks for a **column** called paid.'], [/^"/, 'SQL uses single quotes for text. In Postgres, double quotes mean the name of a column.']] },
        { answer: 'DESC', hint: 'Biggest first. Four letters.', wrong: 'ASC', tips: [[/^asc$/i, 'That is smallest first.']] },
      ],
      lab: { file: 'gigs/ask.py', django: true, given: { 'gigs/sql.py': helper }, demo: 'show(big_orders, "big_orders")' },
      checks: `
@check("Only paid orders are in the list")
def _():
    ok('"paid"' not in source, "SQLite lets this pass, but Postgres does not. Put paid in single quotes.")
    eq(sorted({row["status"] for row in big_orders}), ["paid"])

@check("All 5 paid orders are there")
def _():
    eq(sorted(row["id"] for row in big_orders), [1, 2, 4, 6, 7])

@check("The biggest order comes first")
def _():
    eq([row["quantity"] for row in big_orders], [4, 2, 2, 1, 1])
`,
      done: 'You just asked a real database a real question. Open the SQL tab to see it.',
    },
    {
      kind: 'watch',
      title: 'Three ways to change data',
      intro: 'Reading is safe. These three change the table for everybody, right away. This time the table holds venues, the places where concerts happen.',
      scenes: [
        { say: 'Four venues. Now we add one, fix one, and remove one.', view: [venues([{ cells: blue }, { cells: harbour }, { cells: loft }, { cells: mill }])] },
        { button: 'INSERT a row', say: '`INSERT` adds a new row. We give no `id`. The database picks the next free number by itself.', view: [sql("INSERT INTO gigs_venue (name, city, capacity)\nVALUES ('Shed', 'Pune', 30)"), venues([{ cells: blue }, { cells: harbour }, { cells: loft }, { cells: mill }, { cells: ['5', 'Shed', 'Pune', '30'], tone: 'new' }])] },
        { button: 'UPDATE a row', say: '`UPDATE` changes rows that are already there. `WHERE id = 1` picks exactly one. The primary key is the safest way to point at a row.', view: [sql('UPDATE gigs_venue\nSET capacity = 45\nWHERE id = 1', 3), venues([{ cells: ['1', 'Blue Room', 'Pune', '45'], tone: 'changed' }, { cells: harbour }, { cells: loft }, { cells: mill }, { cells: ['5', 'Shed', 'Pune', '30'] }])] },
        { button: 'DELETE a row', say: '`DELETE` removes rows. Again, `WHERE` says which ones.', view: [sql('DELETE FROM gigs_venue\nWHERE id = 5', 2), venues([{ cells: ['1', 'Blue Room', 'Pune', '45'] }, { cells: harbour }, { cells: loft }, { cells: mill }, { cells: ['5', 'Shed', 'Pune', '30'], tone: 'drop' }])] },
        { button: 'Forget the WHERE', say: 'Same UPDATE, but the last line is missing. No error and no “are you sure?”. **Every** venue now has 45 places, and the old numbers are gone.', view: [sql('UPDATE gigs_venue\nSET capacity = 45'), venues([{ cells: ['1', 'Blue Room', 'Pune', '45'] }, { cells: ['2', 'Harbour Hall', 'Goa', '45'], tone: 'changed' }, { cells: ['3', 'The Attic', 'Pune', '45'], tone: 'changed' }, { cells: ['4', 'Old Mill', 'Leeds', '45'], tone: 'changed' }]), { t: 'note', tone: 'bad', text: '4 rows changed. You wanted 1.' }] },
      ],
      moral: 'With `UPDATE` and `DELETE`, **the WHERE line decides which rows change**. No WHERE means all rows.',
    },
    {
      kind: 'write',
      title: 'Cancel one order',
      intro: 'Ben never paid for order 3. Write two updates: cancel that order, and give his 1 seat back to event 1. Touch nothing else.',
      starter: `
from gigs.sql import change

# 1. In the table gigs_order:
# order 3 gets the status 'cancelled'.
change("""

""")

# 2. In the table gigs_event:
# event 1 has 12 in seats_left.
# Make it 13.
change("""

""")
`,
      answer: `
from gigs.sql import change

# 1. In the table gigs_order:
# order 3 gets the status 'cancelled'.
change("""
    UPDATE gigs_order
    SET status = 'cancelled'
    WHERE id = 3
""")

# 2. In the table gigs_event:
# event 1 has 12 in seats_left.
# Make it 13.
change("""
    UPDATE gigs_event
    SET seats_left = 13
    WHERE id = 1
""")
`,
      hints: ['An update has three lines: `UPDATE` the table, `SET` a column to a new value, `WHERE` to pick the row.', 'Text goes in single quotes: `\'cancelled\'`. Numbers have no quotes.', 'The first one is `UPDATE gigs_order`, then `SET status = \'cancelled\'`, then `WHERE id = 3`.'],
      tips: [[/==/, 'SQL uses one equals sign, also in the WHERE line.'], [/UPDATE\s+(order|event)s?\b/i, 'Use the full table names: `gigs_order` and `gigs_event`.'], [/SET[^"]*"(cancelled)"/i, 'Use single quotes for text in SQL: `\'cancelled\'`.']],
      lab: { file: 'gigs/fix.py', django: true, given: { 'gigs/sql.py': helper }, demo: 'from gigs.sql import rows\nshow(rows("SELECT id, status FROM gigs_order"), "gigs_order")\nshow(rows("SELECT id, title, seats_left FROM gigs_event"), "gigs_event")' },
      checks: `
from gigs.models import Event, Order

@check("Order 3 is cancelled")
def _():
    ok('"cancelled"' not in source, "SQLite lets double quotes pass, but Postgres does not. Put cancelled in single quotes.")
    status = Order.objects.get(pk=3).status
    ok(status == "cancelled", f"Order 3 still says {status!r}. It should say 'cancelled'.")

@check("The other 6 orders are the same as before")
def _():
    was = {1: "paid", 2: "paid", 4: "paid", 5: "cancelled", 6: "paid", 7: "paid"}
    now = {o.pk: o.status for o in Order.objects.exclude(pk=3)}
    changed = [pk for pk in was if now.get(pk) != was[pk]]
    ok(not changed, f"You also changed these orders: {changed}. Pick only order 3 with WHERE.")

@check("Event 1 has 13 seats left")
def _():
    eq(Event.objects.get(pk=1).seats_left, 13)

@check("The other events keep their seats")
def _():
    was = {2: 0, 3: 45, 4: 3, 5: 25, 6: 60, 7: 40, 8: 5}
    now = {e.pk: e.seats_left for e in Event.objects.exclude(pk=1)}
    changed = [pk for pk in was if now.get(pk) != was[pk]]
    ok(not changed, f"You also changed these events: {changed}. Pick only event 1 with WHERE.")
`,
      wrong: [
        { code: 'from gigs.sql import change\n\nchange("UPDATE gigs_order SET status = \'cancelled\'")\nchange("UPDATE gigs_event SET seats_left = 13")\n', why: 'no WHERE, so all rows change' },
        { code: 'from gigs.sql import change\n\nchange("UPDATE gigs_order SET status = \'cancelled\' WHERE event_id = 1")\nchange("UPDATE gigs_event SET seats_left = 13 WHERE id = 1")\n', why: 'cancels every order for the event, also Asha’s' },
        { code: 'from gigs.sql import change\n\nchange("DELETE FROM gigs_order WHERE id = 3")\nchange("UPDATE gigs_event SET seats_left = 13 WHERE id = 1")\n', why: 'deletes the order instead of marking it' },
        { code: 'from gigs.sql import change\n\nchange("""\n    UPDATE gigs_order\n    SET status = "cancelled"\n    WHERE id = 3\n""")\nchange("UPDATE gigs_event SET seats_left = 13 WHERE id = 1")\n', why: 'double quotes mean a column name in Postgres' },
      ],
      alsoRight: [
        'from gigs.sql import change\n\nchange("UPDATE gigs_order SET status = \'cancelled\' WHERE id = 3")\nchange("UPDATE gigs_event SET seats_left = seats_left + 1 WHERE id = 1")\n',
        'from gigs.sql import change\n\nchange("update gigs_event set seats_left = 13 where title = \'Folk Night\'")\nchange("update gigs_order set status = \'cancelled\' where id = 3 and status = \'pending\'")\n',
      ],
      done: 'One order, one event, nothing else. You can also write `SET seats_left = seats_left + 1`. Then you don’t need to know the old number.',
    },
    {
      kind: 'watch',
      title: 'Two tables, one answer',
      intro: 'You will not write many of these by hand. But Django writes them all day, and they are the first thing to read when a page is slow or wrong.',
      words: [['Join', 'Put rows from two tables next to each other, where a number in one matches a number in the other.']],
      scenes: [
        { say: 'An order does not store the title of its concert. It stores only the concert’s `id`, in the column `event_id`.', view: [{ t: 'row', blocks: [{ t: 'table', name: 'gigs_order (first 3)', cols: ['id', 'event_id', 'quantity'], rows: [{ cells: ['1', '1', '2'] }, { cells: ['2', '4', '1'] }, { cells: ['3', '1', '1'] }] }, { t: 'table', name: 'gigs_event (2 of them)', cols: ['id', 'title'], rows: [{ cells: ['1', 'Folk Night'] }, { cells: ['4', 'Attic Jazz'] }] }] }] },
        { button: 'JOIN them', say: '`JOIN` puts the matching concert next to each order. The `ON` line says what “matching” means.', view: [sql('SELECT *\nFROM gigs_order\nJOIN gigs_event\n  ON gigs_event.id = gigs_order.event_id', [3, 4]), { t: 'table', name: 'orders with their event', cols: ['order', 'event_id', 'event', 'title'], rows: [{ cells: ['1', '1', '1', 'Folk Night'] }, { cells: ['2', '4', '4', 'Attic Jazz'] }, { cells: ['3', '1', '1', 'Folk Night'] }] }] },
        { button: 'See the repeat', say: 'Folk Night shows up twice, because two orders point at it. A join gives one row for each **match**, not for each concert. A concert with no orders is not in there at all.', view: [{ t: 'table', name: 'orders with their event', cols: ['order', 'event_id', 'event', 'title'], rows: [{ cells: ['1', '1', '1', 'Folk Night'], tone: 'changed' }, { cells: ['2', '4', '4', 'Attic Jazz'] }, { cells: ['3', '1', '1', 'Folk Night'], tone: 'changed' }] }] },
        { button: 'Count per concert', say: '`GROUP BY title` makes one pile for each title. `COUNT(*)` says how many rows are in each pile.', view: [sql('SELECT title, COUNT(*)\nFROM gigs_order\nJOIN gigs_event\n  ON gigs_event.id = gigs_order.event_id\nGROUP BY title', [1, 5]), { t: 'table', name: 'answer', cols: ['title', 'COUNT(*)'], rows: [{ cells: ['Folk Night', '2'] }, { cells: ['Attic Jazz', '1'] }] }] },
        { button: 'Now read Django’s SQL', say: 'This is what Django writes. It looks busy, but you know every part. `INNER JOIN` is the same as `JOIN`, and it writes the table name in front of each column.', view: [sql('SELECT gigs_order.id,\n       gigs_order.quantity,\n       gigs_event.title\nFROM gigs_order\nINNER JOIN gigs_event\n  ON (gigs_order.event_id\n      = gigs_event.id)\nWHERE gigs_order.quantity >= 2')] },
      ],
      moral: 'A join follows a number from one table to another. **One row per match**, so the same thing can show up more than once.',
    },
    {
      kind: 'guess',
      title: 'What does the database do?',
      questions: [
        { ask: 'You run this on the live site. What happens?', code: 'DELETE FROM gigs_order', lang: 'sql', options: [
          { text: 'An error, because it does not say which rows', why: 'The database does not think anything is missing. No WHERE is allowed, and it means all rows.' },
          { text: 'Every order is gone, and there is no question first', right: true, why: 'No WHERE means every row. The way back is a backup, if you have one.' },
          { text: 'Only the newest order is deleted', why: 'The database never guesses which row you meant. You say it with WHERE.' },
        ] },
        { ask: 'There are 8 concerts. Which 3 do you get?', code: 'SELECT title\nFROM gigs_event\nLIMIT 3', lang: 'sql', options: [
          { text: 'The 3 that were added last', why: 'For that you would say `ORDER BY id DESC`. Here nobody asked for an order.' },
          { text: 'Always the ones with id 1, 2 and 3', why: 'It often looks that way on a small table. But the database never promised it, and one day it changes.' },
          { text: 'Any 3. The database picks what is easy for it', right: true, why: 'With no ORDER BY there is no fixed order. If you use LIMIT, say the order too.' },
        ] },
        { ask: 'Loud Fridays has 2 orders. You join events with orders. How many rows have the title Loud Fridays?', options: [
          { text: '2', right: true, why: 'One row for each match. This is why a list on a page sometimes shows the same thing twice.' },
          { text: '1', why: 'There is one concert, but the join makes a row for each **order** that matches it.' },
          { text: '0, because the titles are in another table', why: 'The join brings both tables together, so the title is there.' },
        ] },
      ],
    },
    {
      kind: 'review',
      title: 'Would you run this?',
      intro: 'Support asks to cancel one order. An agent wrote this small script for the live database. A line that starts with `--` is a comment.',
      pr: 'Cancel order 3 for Ben',
      claim: 'Ben (customer 2) wants to cancel order 3. Sets the order to cancelled and gives his seat back.',
      file: 'scripts/cancel_order_3.sql',
      lang: 'sql',
      diff: `
+-- Order 3: 1 seat for event 1
+UPDATE gigs_order
+SET status = 'cancelled'
+WHERE customer_id = 2;
+
+UPDATE gigs_event
+SET seats_left = seats_left + 1
+WHERE id = 1;
`,
      bug: [4],
      found: 'There is a WHERE, but it is too wide. It picks **all** of Ben’s orders, not only order 3.',
      miss: 'That line does what the note says. For each UPDATE, ask: which rows pass the WHERE test?',
      questions: [
        { ask: 'Ben also has two paid orders. What happens to him?', options: [
          { text: 'Nothing, paid orders can’t be cancelled', why: 'The database does not know that rule. It changes every row that passes the test.' },
          { text: 'All his tickets are cancelled, also the paid ones', right: true, why: 'He stands at the door with a ticket he paid for, and the scanner says no.' },
          { text: 'The script stops, because 3 rows match', why: 'An UPDATE is happy to change 3 rows, or 3 million.' },
        ] },
        { ask: 'What is the right WHERE line?', options: [
          { text: '`WHERE id = 3`', right: true, why: 'The primary key points at exactly one row.' },
          { text: '`WHERE event_id = 1`', why: 'Then Asha’s order for the same concert is cancelled too.' },
          { text: '`WHERE quantity = 1`', why: 'Many people buy one seat. All of them would lose it.' },
        ] },
      ],
      ask: 'How many rows will this change? Run a `SELECT` with the same `WHERE` first, and count them.',
    },
  ],
  sources: [
    { label: 'PostgreSQL tutorial: querying a table', url: 'https://www.postgresql.org/docs/current/tutorial-select.html' },
    { label: 'PostgreSQL tutorial: joins between tables', url: 'https://www.postgresql.org/docs/current/tutorial-join.html' },
    { label: 'PostgreSQL: LIMIT, and why you need ORDER BY', url: 'https://www.postgresql.org/docs/current/queries-limit.html' },
    { label: 'SQLite: UPDATE without a WHERE clause', url: 'https://www.sqlite.org/lang_update.html' },
    { label: 'Django 5.2: running SQL yourself', url: 'https://docs.djangoproject.com/en/5.2/topics/db/sql/#executing-custom-sql-directly' },
  ],
} satisfies Lesson;
