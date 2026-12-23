import type { Lesson } from '../../types';

export default {
  id: 'orm-indexes',
  steps: [
    {
      kind: 'watch',
      title: 'Find one page in a thick book',
      intro: 'How do you find “volcano” in a 600 page book? You don’t read all of it. You look in the index at the back. Tables can have one too.',
      words: [['Index', 'A small sorted list that the database keeps next to a table. It says where each value is, so nobody has to read the whole table.']],
      scenes: [
        { say: 'Someone opens “My orders”. The database needs the orders of customer 3. Without an index it can only start at the top.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer_id'], rows: [{ cells: ['1', '1'] }, { cells: ['2', '1'] }, { cells: ['3', '2'] }, { cells: ['4', '2'] }, { cells: ['5', '3'] }, { cells: ['6', '3'] }] }] },
        { button: 'Read every row', say: 'Not this one. Not this one. It reads **every** row, also after the first match, because there could be more. This is called a scan.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer_id'], rows: [{ cells: ['1', '1'], tone: 'drop' }, { cells: ['2', '1'], tone: 'drop' }, { cells: ['3', '2'], tone: 'drop' }, { cells: ['4', '2'], tone: 'drop' }, { cells: ['5', '3'], tone: 'new' }, { cells: ['6', '3'], tone: 'new' }] }, { t: 'note', text: '6 rows is nothing. With 5 million orders, one page can take seconds, and it keeps the database busy for everyone else.', tone: 'warn' }] },
        { button: 'Look in the index', say: 'An index on `customer_id` is sorted. Jump to 3, read which rows it points to, done.', view: [{ t: 'row', blocks: [{ t: 'stack', name: 'index on customer_id', items: [{ text: '1: rows 1, 2' }, { text: '2: rows 3, 4' }, { text: '**3: rows 5, 6**', tone: 'good' }] }, { t: 'table', name: 'order', cols: ['id', 'customer_id'], rows: [{ cells: ['5', '3'], tone: 'new' }, { cells: ['6', '3'], tone: 'new' }] }] }] },
        { button: 'Now add an order', say: 'It is not free. A new order goes into the table **and** into every index of that table. Ten indexes means ten more places to write.', view: [{ t: 'flow', nodes: [{ name: 'New order', icon: 'card' }, { name: 'Table', icon: 'db', note: 'write 1' }, { name: 'Index', icon: 'file', note: 'write 2' }], move: { from: 0, to: 2, label: 'customer 3' } }] },
        { button: 'An index on two columns', say: 'A phone book is sorted by last name, then first name. Finding all “Rao” is easy. Finding all “Sam” is not: they are spread over the whole book.', view: [{ t: 'table', name: 'phone book', cols: ['last name', 'first name'], rows: [{ cells: ['Iyer', 'Sam'] }, { cells: ['Rao', 'Asha'], tone: 'new' }, { cells: ['Rao', 'Sam'], tone: 'new' }, { cells: ['Shah', 'Sam'] }] }] },
      ],
      moral: 'An index makes finding fast and writing a little slower. With two columns, **the first one must be in your question**, or the index helps little.',
    },
    {
      kind: 'code',
      title: 'Ask the database for its plan',
      intro: 'Don’t guess if an index is used. `.explain()` asks the database how it would find the rows.',
      file: 'gigs/plans.py',
      code: `
from gigs.models import Customer, Order


def plan(rows):
    text = rows.explain()
    return "one by one" if "SCAN" in text else "index"


print("quantity:", plan(Order.objects.filter(quantity=2)))
print("customer:", plan(Order.objects.filter(customer=3)))
print("id:", plan(Order.objects.filter(pk=5)))

ben = "ben@example.com"
print("email:", plan(Customer.objects.filter(email=ben)))
print(Order.objects.filter(quantity=2).explain())
`,
      stops: [
        { line: [4, 6], say: '`explain()` gives back text. SQLite says `SCAN` when it reads the whole table, and `SEARCH` when it can jump to the right place.' },
        { line: 9, say: 'Nobody made an index on `quantity`, so every order is read.', show: 'SCAN gigs_order' },
        { line: 10, say: 'We never asked for this one. Django makes an index for every `ForeignKey` by itself, because people look things up that way all the time.', show: 'SEARCH gigs_order USING INDEX gigs_order_customer_id_...' },
        { line: 11, say: 'The primary key always has one. That is why `get(pk=...)` is quick in a huge table.' },
        { line: [13, 14], say: 'And `unique=True` makes an index too. How else could the database check quickly that nobody has this email yet?' },
        { line: 15, say: 'This is the raw answer. On Postgres it looks different: `Seq Scan` means it reads everything, `Index Scan` means it uses an index.', show: '2 0 0 SCAN gigs_order' },
      ],
      lab: { file: 'gigs/plans.py', django: true },
      output: `
quantity: one by one
customer: index
id: index
email: index
2 0 0 SCAN gigs_order
`,
      more: [
        { title: 'My table is tiny. Why does Postgres ignore my index?', text: 'Because reading a tiny table from top to bottom is faster than looking in an index first. Postgres picks what it thinks is cheapest. So test plans with a realistic number of rows, not with 7.' },
        { title: 'Adding an index to a big live table', text: 'On Postgres, a normal `CREATE INDEX` lets people read but blocks writes until it is done. On a big table that can take minutes. The lesson on safe migrations shows the way around it.' },
      ],
    },
    {
      kind: 'code',
      title: 'Rules the database keeps for you',
      intro: 'Your Python checks can be skipped: by a bug, a script, or two requests at once. A rule inside the database can’t. Here is a model for booking tables at a show.',
      words: [
        ['Constraint', 'A rule that the database checks on every write, whoever does the writing.'],
        ['IntegrityError', 'The error you get when a write would break such a rule. Nothing is saved.'],
      ],
      file: 'shop/models.py',
      code: `
from django.db import models

class TableBooking(models.Model):
    event = models.ForeignKey("gigs.Event", models.CASCADE)
    table_no = models.PositiveIntegerField()
    guests = models.PositiveIntegerField()
    cancelled = models.BooleanField(default=False)
    made_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(
            fields=["event", "-made_at"], name="newest_first",
        )]
        constraints = [
            models.UniqueConstraint(
                fields=["event", "table_no"],
                condition=models.Q(cancelled=False),
                name="one_live_booking_per_table",
            ),
            models.CheckConstraint(
                condition=models.Q(guests__range=(1, 8)),
                name="guests_1_to_8",
            ),
        ]
`,
      stops: [
        { line: [11, 13], say: 'An index for one page: “bookings of this event, newest first”. `event` comes first because we look for it. Then `-made_at`, so the rows are already in the right order.' },
        { line: [15, 16], say: 'No two rows may have the same event **and** the same table number.' },
        { line: 17, say: 'But only look at rows that are not cancelled. So a cancelled booking stays in the table as history, and the table number is free for someone else.' },
        { line: [20, 23], say: 'Each row must pass this test: 1 to 8 guests. The word `condition` is new since Django 5.1. Older code says `check=`, and Django 6.0 no longer knows that one.' },
        { line: 22, say: 'Every rule has a name. On Postgres you see it in the error, so pick one that a tired person understands at night.' },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no models yet',
        demo: `
from django.db import IntegrityError

def book(what, **values):
    try:
        TableBooking.objects.create(event_id=1, **values)
        print(what, "-> booked")
    except IntegrityError:
        print(what, "-> IntegrityError")

book("Table 5", table_no=5, guests=2)
book("Table 5 again", table_no=5, guests=4)
TableBooking.objects.update(cancelled=True)
print("(first booking cancelled)")
book("Table 5 again", table_no=5, guests=4)
book("Table 6 for 12", table_no=6, guests=12)
`,
      },
      output: `
Table 5 -> booked
Table 5 again -> IntegrityError
(first booking cancelled)
Table 5 again -> booked
Table 6 for 12 -> IntegrityError
`,
      more: [
        { title: 'What if the table already has bad rows?', text: 'Then the migration that adds the rule fails, and that is good news: you found them. Clean up those rows first, then add the rule.' },
        { title: 'Where do people see a nice message?', text: 'Not from the database. Still check in your view or form, and tell people “This table is taken”. The constraint is the safety net below that. `full_clean()` checks these rules too, but `save()` does not call it.' },
        { title: 'Unique and empty values', text: 'For most databases, two empty values (`NULL`) are not “the same”. So a unique column can hold many `NULL`s. `UniqueConstraint` has `nulls_distinct=False` to change that, on Postgres 15 and newer.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what helps',
      intro: 'Think of the phone book: sorted by the first column, then by the second.',
      questions: [
        { ask: 'There is an index on `["event", "-created_at"]`. Which page gets faster?', options: [
          { text: 'The newest orders of one event', right: true, why: 'Jump to the event, and its orders are already sorted by time. It is made for this question.' },
          { text: 'The newest orders of the whole site', why: 'That is like “all people called Sam”. The times are sorted only **inside** each event, not over all of them.' },
          { text: 'All orders with 2 tickets', why: '`quantity` is not in this index at all.' },
        ] },
        { ask: 'An agent suggests an index on every column, “to be safe”. What is the cost?', options: [
          { text: 'There is no cost, only faster pages', why: 'Reading may get faster. But each new or changed row has to be written into the indexes too.' },
          { text: 'Every write gets slower, and it takes disk space', right: true, why: 'Pay for the questions you really ask often. An index that nobody uses is only a cost.' },
          { text: 'The database refuses more than one index', why: 'You can have many. That is why people overdo it.' },
        ] },
        { ask: 'A view checks `if not taken: create()`. There is no unique constraint. Two people click in the same second. What happens?', options: [
          { text: 'The second one waits for the first', why: 'Nothing here makes anyone wait. Both checks can run before either row is there.' },
          { text: 'Django notices and raises an error', why: 'Django does not watch other requests. Only a rule in the database sees both.' },
          { text: 'Both can pass the check, and both get saved', right: true, why: 'Both looked before anyone had saved. With the constraint, the second save would raise an `IntegrityError`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Star ratings with rules',
      intro: 'People rate a show with 1 to 5 stars, once per show. The show page lists the newest ratings first.',
      template: `
from django.db import models
from django.db.models import Q

class Rating(models.Model):
    event = models.ForeignKey("gigs.Event", models.CASCADE)
    customer = models.ForeignKey("gigs.Customer", models.CASCADE)
    stars = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=[{{1}}], name="rating_page"),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["event", "{{2}}"], name="rate_once",
            ),
            models.CheckConstraint(
                {{3}}=Q(stars__gte=1, stars__lte=5),
                name="stars_1_to_5",
            ),
        ]
`,
      gaps: [
        { answer: '"event", "-created_at"', hint: 'Two column names in quotes, with a comma between. First the one we search for, then the one we sort by, newest first (a minus sign).', wrong: '"-created_at", "event"', tips: [[/^["']-?created_at["']\s*,/, 'Phone book rule: first the column you **look for**. The page asks for one event.'], [/^[a-z]/, 'Put each name in quotes, like `"event"`.']] },
        { answer: 'customer', hint: 'One rating per show for each ... who?', wrong: 'stars', tips: [[/^stars$/, 'Then only one person could give 5 stars to a show.']] },
        { answer: 'condition', hint: 'The name of the argument that holds the test. It is the same word as in the booking model.', wrong: 'checks', tips: [[/^check$/, 'That is the old name. It still works in 5.2 with a warning, but it is gone in Django 6.0. Use the new one.']] },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no models yet',
        demo: 'Rating.objects.create(event_id=1, customer_id=1, stars=5)\nRating.objects.create(event_id=1, customer_id=2, stars=4)\nshow(Rating.objects.filter(event_id=1).order_by("-created_at"))\nprint(Rating.objects.filter(event_id=1).order_by("-created_at").explain())',
      },
      checks: `
from django.db import IntegrityError

@check("The rating page can use your index, with no extra sorting")
def _():
    plan = Rating.objects.filter(event_id=1).order_by("-created_at").explain()
    ok("rating_page" in plan and "TEMP B-TREE" not in plan, f"The database says: {plan}. It can't use your index for this page.")

@check("Two people can both give 5 stars, but nobody can rate twice")
def _():
    Rating.objects.create(event_id=1, customer_id=1, stars=5)
    Rating.objects.create(event_id=1, customer_id=2, stars=5)
    raises(IntegrityError, lambda: Rating.objects.create(event_id=1, customer_id=1, stars=1), "Asha rated Folk Night twice.")

@check("6 stars and 0 stars are refused")
def _():
    for stars in [0, 6]:
        raises(IntegrityError, lambda: Rating.objects.create(event_id=1, customer_id=1, stars=stars), f"{stars} stars was saved.")
`,
      done: 'Now a buggy script at 3 in the morning can’t put a 6 star rating in the table either.',
    },
    {
      kind: 'write',
      title: 'Discounts that can’t go wrong',
      intro: 'Last month a show had two discounts at once, and one was 100%. Add two rules to the model, so the database refuses both mistakes.',
      starter: `
from django.db import models


class Discount(models.Model):
    event = models.ForeignKey("gigs.Event", models.CASCADE)
    percent = models.IntegerField()
    is_active = models.BooleanField(default=True)

    class Meta:
        # 1. Only one ACTIVE discount per event.
        #    Old ones (is_active=False) stay in the table.
        # 2. percent must be from 1 to 90.
        constraints = []
`,
      answer: `
from django.db import models


class Discount(models.Model):
    event = models.ForeignKey("gigs.Event", models.CASCADE)
    percent = models.IntegerField()
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["event"],
                condition=models.Q(is_active=True),
                name="one_active_discount",
            ),
            models.CheckConstraint(
                condition=models.Q(percent__gte=1, percent__lte=90),
                name="percent_1_to_90",
            ),
        ]
`,
      hints: ['You need one `models.UniqueConstraint` and one `models.CheckConstraint` in the list.', 'The unique one has `fields=["event"]`. Its `condition` says which rows count: `models.Q(is_active=True)`.', 'The check is `condition=models.Q(percent__gte=1, percent__lte=90)`. Both rules need a `name`.'],
      tips: [[/check\s*=/, '`check=` is the old name, and Django 6.0 removed it. Write `condition=`.'], [/unique\s*=\s*True/, '`unique=True` on the event would count the old discounts too. You need a unique rule with a `condition`.']],
      lab: {
        file: 'shop/models.py', django: true, before: '# no models yet',
        demo: `
from django.db import IntegrityError

def add(**values):
    try:
        Discount.objects.create(event_id=1, **values)
        print(values, "-> saved")
    except IntegrityError as error:
        print(values, "-> refused")

add(percent=20)
add(percent=30)
add(percent=30, is_active=False)
add(percent=100, is_active=False)
`,
      },
      checks: `
from django.db import IntegrityError

@check("A second active discount for the same show is refused")
def _():
    Discount.objects.create(event_id=1, percent=20)
    raises(IntegrityError, lambda: Discount.objects.create(event_id=1, percent=30), "Folk Night now has 20% and 30% at the same time.")

@check("Old discounts don’t get in the way")
def _():
    Discount.objects.create(event_id=1, percent=10, is_active=False)
    Discount.objects.create(event_id=1, percent=15, is_active=False)
    Discount.objects.create(event_id=1, percent=20)
    eq(Discount.objects.count(), 3)

@check("Another show can have its own discount")
def _():
    Discount.objects.create(event_id=1, percent=20)
    Discount.objects.create(event_id=2, percent=20)

@check("0% and 91% are refused, 1% and 90% are fine")
def _():
    for percent in [0, 91]:
        raises(IntegrityError, lambda: Discount.objects.create(event_id=3, percent=percent), f"{percent}% was saved.")
    Discount.objects.create(event_id=3, percent=1)
    Discount.objects.create(event_id=4, percent=90)

@check("A direct update can’t get around the rule")
def _():
    Discount.objects.create(event_id=1, percent=20)
    raises(IntegrityError, lambda: Discount.objects.update(percent=100), "update() set it to 100%.")
`,
      wrong: [
        { code: 'from django.db import models\n\n\nclass Discount(models.Model):\n    event = models.ForeignKey("gigs.Event", models.CASCADE)\n    percent = models.IntegerField()\n    is_active = models.BooleanField(default=True)\n\n    class Meta:\n        constraints = [\n            models.UniqueConstraint(fields=["event"], name="one_discount"),\n            models.CheckConstraint(condition=models.Q(percent__gte=1, percent__lte=90), name="percent_ok"),\n        ]\n', why: 'old discounts block new ones' },
        { code: 'from django.db import models\n\n\nclass Discount(models.Model):\n    event = models.ForeignKey("gigs.Event", models.CASCADE)\n    percent = models.IntegerField()\n    is_active = models.BooleanField(default=True)\n\n    class Meta:\n        constraints = [\n            models.UniqueConstraint(fields=["event", "is_active"], name="one_each"),\n            models.CheckConstraint(condition=models.Q(percent__gte=1, percent__lte=90), name="percent_ok"),\n        ]\n', why: 'allows only one old discount per show' },
        { code: 'from django.core.validators import MaxValueValidator, MinValueValidator\nfrom django.db import models\n\n\nclass Discount(models.Model):\n    event = models.ForeignKey("gigs.Event", models.CASCADE)\n    percent = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(90)])\n    is_active = models.BooleanField(default=True)\n\n    class Meta:\n        constraints = [\n            models.UniqueConstraint(fields=["event"], condition=models.Q(is_active=True), name="one_active"),\n        ]\n', why: 'validators do not run on save or update' },
      ],
      alsoRight: [
        'from django.db import models\nfrom django.db.models import Q\n\n\nclass Discount(models.Model):\n    event = models.ForeignKey("gigs.Event", models.CASCADE)\n    percent = models.IntegerField()\n    is_active = models.BooleanField(default=True)\n\n    class Meta:\n        constraints = [\n            models.CheckConstraint(condition=Q(percent__gt=0), name="percent_min"),\n            models.CheckConstraint(condition=Q(percent__lt=91), name="percent_max"),\n            models.UniqueConstraint("event", condition=Q(is_active=True), name="one_active"),\n        ]\n',
        'from django.db import models\n\n\nclass Discount(models.Model):\n    event = models.ForeignKey("gigs.Event", models.CASCADE)\n    percent = models.IntegerField()\n    is_active = models.BooleanField(default=True)\n\n    class Meta:\n        constraints = [\n            models.UniqueConstraint(fields=["event"], condition=~models.Q(is_active=False), name="one_active"),\n            models.CheckConstraint(condition=models.Q(percent__range=(1, 90)), name="percent_ok"),\n        ]\n',
      ],
      done: 'Even `update()` can’t get around it. A unique rule with a condition is one of the most useful things you can ask an agent for.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'People booked two tables for the same show and blocked them for others. An agent added a rule.',
      pr: 'One table booking per customer and event',
      claim: 'Uses a database constraint, so two clicks at once can’t get around it. Tested: the second booking is refused.',
      file: 'shop/models.py',
      diff: `
 class TableBooking(models.Model):
     event = models.ForeignKey(Event, models.CASCADE)
     customer = models.ForeignKey(Customer, models.CASCADE)
     table_no = models.PositiveIntegerField()
     cancelled = models.BooleanField(default=False)
+
+    class Meta:
+        constraints = [
+            models.UniqueConstraint(
+                fields=["event", "customer"],
+                name="one_booking_per_customer",
+            ),
+        ]
`,
      bug: [9, 10, 11, 12],
      found: 'A database rule is the right idea. But this one also counts cancelled bookings, because it has no `condition`.',
      miss: 'That line is fine. Look at all the fields of a booking. Which rows should this rule leave alone?',
      questions: [
        { ask: 'Ben books a table, cancels it, and changes his mind an hour later. What happens?', options: [
          { text: 'He gets his table back', why: 'His cancelled booking is still a row in the table, and this rule counts it.' },
          { text: 'He gets an error, for ever', right: true, why: 'The old row has the same event and customer. He can never book for this show again, and support can’t see why.' },
          { text: 'His old row is replaced', why: 'A constraint only says yes or no. It never changes rows.' },
        ] },
        { ask: 'What is the best fix?', options: [
          { text: 'Add `condition=Q(cancelled=False)` to the rule', right: true, why: 'Then only live bookings count. Ben can book again, and still not twice at once.' },
          { text: 'Delete the row when someone cancels', why: 'It works, but you lose the history. Who cancelled, and when? Nobody can tell any more.' },
          { text: 'Check it in the view in place of the database', why: 'Then two clicks at once get through again. That was the problem in the first place.' },
        ] },
      ],
      ask: 'Which rows should this rule ignore: cancelled, old, deleted?',
    },
  ],
  sources: [
    { label: 'Django 5.2: constraints', url: 'https://docs.djangoproject.com/en/5.2/ref/models/constraints/' },
    { label: 'Django 5.2: indexes', url: 'https://docs.djangoproject.com/en/5.2/ref/models/indexes/' },
    { label: 'Django 5.2: explain()', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#explain' },
    { label: 'Django 6.0: check= was removed', url: 'https://docs.djangoproject.com/en/6.0/releases/6.0/#features-removed-in-6-0' },
    { label: 'PostgreSQL: indexes on several columns', url: 'https://www.postgresql.org/docs/current/indexes-multicolumn.html' },
    { label: 'PostgreSQL: what an index costs', url: 'https://www.postgresql.org/docs/current/indexes-intro.html' },
  ],
} satisfies Lesson;
