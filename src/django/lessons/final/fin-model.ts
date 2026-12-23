import type { Lesson } from '../../types';

/** The finished `shop/models.py`. The later lessons of this part give it to the learner. */
export const modelsFile = `
from django.db import models
from django.db.models import Q


class WaitlistEntry(models.Model):
    class Status(models.TextChoices):
        WAITING = "waiting"
        OFFERED = "offered"
        TAKEN = "taken"
        EXPIRED = "expired"

    ACTIVE = [Status.WAITING, Status.OFFERED]

    event = models.ForeignKey(
        "gigs.Event", on_delete=models.CASCADE, related_name="waitlist"
    )
    customer = models.ForeignKey("gigs.Customer", on_delete=models.CASCADE)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.WAITING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    offered_at = models.DateTimeField(null=True, blank=True)
    told_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["event", "customer"],
                condition=Q(status__in=["waiting", "offered"]),
                name="one_active_entry_per_person",
            )
        ]
        indexes = [
            models.Index(
                fields=["event", "status", "created_at"],
                name="next_in_line",
            )
        ]
`;

/** Three people wait for Loud Fridays (event 2, sold out): Dev, then Asha, then Chloe. */
export const threeInLine = `
from gigs.seed import at
for hour, customer_id in [(10, 4), (11, 1), (12, 3)]:
    entry = WaitlistEntry.objects.create(event_id=2, customer_id=customer_id)
    WaitlistEntry.objects.filter(pk=entry.pk).update(created_at=at(2026, 1, 5, hour))
`;

const fields = `
from django.db import models
from django.db.models import Q


class WaitlistEntry(models.Model):
    class Status(models.TextChoices):
        WAITING = "waiting"
        OFFERED = "offered"
        TAKEN = "taken"
        EXPIRED = "expired"

    event = models.ForeignKey(
        "gigs.Event", on_delete=models.CASCADE, related_name="waitlist"
    )
    customer = models.ForeignKey("gigs.Customer", on_delete=models.CASCADE)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.WAITING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    offered_at = models.DateTimeField(null=True, blank=True)
    told_at = models.DateTimeField(null=True, blank=True)
`;
const index = `
        indexes = [
            models.Index(
                fields=["event", "status", "created_at"],
                name="next_in_line",
            )
        ]
`;
const meta = (rule: string, more = index) => `${fields}
    class Meta:
        constraints = [
            models.UniqueConstraint(
${rule}
                name="one_active_entry_per_person",
            )
        ]${more}`;
const people = '                fields=["event", "customer"],\n';
const right = `${people}                condition=Q(status__in=["waiting", "offered"]),`;

export default {
  id: 'fin-model',
  steps: [
    {
      kind: 'watch',
      title: 'Dev taps the button twice',
      intro: 'Dev is on a slow train. He taps “Join the waitlist”, nothing happens, so he taps again. Two requests are on their way.',
      scenes: [
        { say: 'Without any rule, each request makes a row. Dev is in line twice.', view: [{ t: 'table', name: 'waitlist for Loud Fridays', cols: ['id', 'customer', 'status'], rows: [{ cells: ['1', 'Dev', 'waiting'], tone: 'new' }, { cells: ['2', 'Dev', 'waiting'], tone: 'new' }, { cells: ['3', 'Asha', 'waiting'] }] }] },
        { button: 'Two seats come back', say: 'Two seats are free. The site offers them to the first two rows. Dev gets both, and Asha gets nothing.', view: [{ t: 'table', name: 'waitlist for Loud Fridays', cols: ['id', 'customer', 'status'], rows: [{ cells: ['1', 'Dev', 'offered'], tone: 'changed' }, { cells: ['2', 'Dev', 'offered'], tone: 'changed' }, { cells: ['3', 'Asha', 'waiting'] }] }, { t: 'note', tone: 'bad', text: 'Asha did everything right. A double tap from Dev took her seat.' }] },
        { button: 'Check in Python first', say: '“Look first, then save” is two steps. Both workers look before either one saves. You know this gap from the lesson on races.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Dev’s rows', rows: [{ lane: 0, text: 'Is Dev in line? No', value: '0' }, { lane: 1, text: 'Is Dev in line? No', value: '0' }, { lane: 0, text: 'Save a row', value: '1' }, { lane: 1, text: 'Save a row', value: '2', tone: 'bad' }] }] },
        { button: 'Let the database say no', say: 'Now the rule lives in the table. The database checks it at the very moment a row goes in. The second one can’t get past.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Dev’s rows', rows: [{ lane: 0, text: 'Save a row', value: '1', tone: 'good' }, { lane: 1, text: 'Save a row: refused', value: '1', tone: 'warn' }] }] },
        { button: 'Dev comes back next week', say: 'But careful. Dev’s offer ran out, and he wants to try again. That must work. So the rule only counts **active** rows: waiting or offered.', view: [{ t: 'table', name: 'waitlist for Loud Fridays', cols: ['id', 'customer', 'status'], rows: [{ cells: ['1', 'Dev', 'expired'] }, { cells: ['3', 'Asha', 'taken'] }, { cells: ['4', 'Dev', 'waiting'], tone: 'new' }] }] },
      ],
      moral: 'Python code can **check** a rule. The database can **keep** it, because every worker, script and admin page has to go through it.',
    },
    {
      kind: 'code',
      title: 'A rule that only counts some rows',
      intro: 'First the same kind of rule on another table. The ticket site lets people ask for a refund. An order can have many old requests, but only one that is **open**.',
      file: 'shop/models.py',
      code: `
from django.db import models
from django.db.models import Q


class OrderRefund(models.Model):
    order = models.ForeignKey(
        "gigs.Order", on_delete=models.CASCADE
    )
    status = models.CharField(max_length=10, default="open")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["order"],
                condition=Q(status="open"),
                name="one_open_refund_per_order",
            )
        ]
        indexes = [
            models.Index(
                fields=["status", "created_at"],
                name="oldest_open_refund",
            )
        ]
`,
      stops: [
        { line: [6, 8], say: 'The order lives in another app, so we point at it with text: app name, a dot, model name. No import needed.' },
        { line: [9, 10], say: 'A new request starts as `"open"`. Django fills in the time by itself, once, when the row is made.', show: 'status = "open"' },
        { line: 12, say: '`Meta` holds facts about the whole table, not about one column.' },
        { line: [14, 15], say: 'No two rows may have the same order. With only this line, an order could have one refund request in its whole life. That is too strict.' },
        { line: 16, say: 'This line makes it fair. The rule only looks at rows where the status is open. Closed requests don’t count.' },
        { line: 17, say: 'Every rule needs a name. You will see it in the error, and in the logs, so make it say what the rule is.' },
        { line: [21, 24], say: 'Staff often ask “which open request is the oldest?”. This index keeps the rows sorted by status and then by time, so the database can go straight there.' },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no tables yet',
        demo: `
from django.db import IntegrityError, transaction

def ask(status):
    try:
        with transaction.atomic():
            OrderRefund.objects.create(order_id=1, status=status)
        print(status, "request for order 1: saved")
    except IntegrityError:
        print(status, "request for order 1: refused")

ask("closed")
ask("closed")
ask("open")
ask("open")
`,
      },
      output: `
closed request for order 1: saved
closed request for order 1: saved
open request for order 1: saved
open request for order 1: refused
`,
    },
    {
      kind: 'guess',
      title: 'Guess what the rule does',
      intro: 'Now think about the waitlist. The rule: one **active** entry per person and event. Active means waiting or offered.',
      questions: [
        { ask: 'Dev has an entry with status `offered`. He opens the page and joins again. What does the database do?', options: [
          { text: 'It saves a second row, he is not waiting now', why: 'Offered counts as active too. If not, Dev could hold a seat and stand in line for one more.' },
          { text: 'It refuses, and Django raises IntegrityError', right: true, why: 'An offered entry is still active, so a second one breaks the rule. In the next lesson we turn that into a friendly answer.' },
          { text: 'It changes the old row back to waiting', why: 'A rule only says yes or no. It never changes your data.' },
        ] },
        { ask: 'What if we leave out `event` and make only `customer` unique?', options: [
          { text: 'Dev can wait for only one show at a time', right: true, why: 'The rule would see “Dev already has an active entry”, for any show. The fields together say what must be different.' },
          { text: 'Nothing changes, a customer is a customer', why: 'Dev may want to wait for two shows. The database would refuse the second one.' },
          { text: 'Only one person can wait for each show', why: 'That would be the rule with only `event` in it.' },
        ] },
        { ask: 'There are 200,000 old entries. We need the first person waiting for event 2. What does the index `event, status, created_at` do?', options: [
          { text: 'It keeps the answer ready in the cache', why: 'An index is not a saved answer. It is a sorted list that the database can search quickly.' },
          { text: 'It deletes old rows, so the table stays small', why: 'An index never removes data. It adds a second, sorted list next to the table.' },
          { text: 'The database jumps to “event 2, waiting” and takes the first', right: true, why: 'Inside that small part the rows are already sorted by time. So the first one is the answer, and nothing else is read.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'The columns',
      intro: 'Now the real table. Start with the columns from the plan. A person who joins has no offer yet, so two of the times start empty.',
      template: `
from django.db import models


class WaitlistEntry(models.Model):
    class Status(models.TextChoices):
        WAITING = "waiting"
        OFFERED = "offered"
        TAKEN = "taken"
        EXPIRED = "expired"

    event = models.ForeignKey(
        {{1}},
        on_delete=models.CASCADE,
        related_name="waitlist",
    )
    customer = models.ForeignKey(
        "gigs.Customer", on_delete=models.CASCADE
    )
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default={{2}},
    )
    created_at = models.DateTimeField({{3}}=True)
    offered_at = models.DateTimeField({{4}}=True, blank=True)
    told_at = models.DateTimeField(null=True, blank=True)
`,
      gaps: [
        { answer: '"gigs.Event"', hint: 'The model `Event` in the app `gigs`. Look at how `customer` does it.', wrong: '"Event"', tips: [[/^gigs\.Event$/, 'Put it in quotes. Nothing is imported here, so Python does not know the name `gigs`.'], [/^["']Event["']$/, 'Without the app name, Django looks for `Event` in this app, `shop`. It lives in `gigs`.']] },
        { answer: 'Status.WAITING', hint: 'What is a person right after joining? Use a name from the `Status` class above.', wrong: 'Status.OFFERED', tips: [[/^WAITING$/, 'Almost. It lives inside `Status`, so write `Status.WAITING`.'], [/OFFERED/, 'Nobody has a seat the moment they join.']] },
        { answer: 'auto_now_add', hint: 'Django should fill in the time **once**, when the row is added.', wrong: 'auto_now', tips: [[/^auto_now$/, 'That one sets a new time on every save. Your place in line would get worse each time the row changes.']] },
        { answer: 'null', hint: 'Which option lets the database keep an empty value? The line below has it too.', wrong: 'blank', tips: [[/^blank$/, '`blank` is about forms, and it is there already. For the database you need the other word.']] },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no tables yet',
        demo: 'from gigs.models import Event\nevent = Event.objects.get(title="Loud Fridays")\nWaitlistEntry.objects.create(event=event, customer_id=4)\nWaitlistEntry.objects.create(event=event, customer_id=1)\nshow(event.waitlist.all())',
      },
      checks: `
@check("Someone who joins is waiting, with no offer yet")
def _():
    entry = WaitlistEntry.objects.create(event_id=2, customer_id=4)
    entry.refresh_from_db()
    eq(entry.status, "waiting")
    eq((entry.offered_at, entry.told_at), (None, None))

@check("From an event you can walk to its line")
def _():
    from gigs.models import Event
    WaitlistEntry.objects.create(event_id=2, customer_id=4)
    eq(Event.objects.get(pk=2).waitlist.count(), 1)

@check("The joining time stays the same when the row changes")
def _():
    entry = WaitlistEntry.objects.create(event_id=2, customer_id=4)
    WaitlistEntry.objects.filter(pk=entry.pk).update(created_at=at(2026, 1, 5))
    entry.refresh_from_db()
    entry.status = "offered"
    entry.save()
    entry.refresh_from_db()
    eq(entry.created_at, at(2026, 1, 5), "The joining time moved when the status changed.")
`,
      done: 'The table can hold a line now. But Dev can still join twice. That is your next job.',
    },
    {
      kind: 'write',
      title: 'Now add the rule and the index',
      intro: 'Add a `Meta` class at the bottom. One **active** entry (waiting or offered) per event and customer. And an index to find the next in line. The fields are done.',
      starter: `${fields}
    class Meta:
        # 1. constraints: one active entry per event and customer
        # 2. indexes: find the first waiting person of an event
        pass
`,
      answer: meta(right),
      hints: ['Start with `constraints = [ ... ]` and `indexes = [ ... ]`, both inside `Meta`. The refund model two steps back has the same shape.', 'The rule is `models.UniqueConstraint(fields=[...], condition=Q(...), name="...")`. Which two fields together must be different?', '“Waiting or offered” is `Q(status__in=["waiting", "offered"])`. Write the words themselves. Inside `Meta`, Python can’t see `Status` from the class around it.', 'For the index: `models.Index(fields=["event", "status", "created_at"], name="next_in_line")`. First what you search for, then what you sort by.'],
      tips: [[/status__in\s*=\s*\[?\s*WaitlistEntry/, 'The class `WaitlistEntry` is not finished yet at this line, so you can’t use it here. Write the words: `["waiting", "offered"]`.'], [/unique_together/, '`unique_together` has no condition. It would also count old, expired entries. Use `UniqueConstraint`.']],
      lab: {
        file: 'shop/models.py', django: true, before: '# no tables yet',
        demo: `
from django.db import IntegrityError, transaction

def join(status):
    try:
        with transaction.atomic():
            WaitlistEntry.objects.create(event_id=2, customer_id=4, status=status)
        print("Dev,", status + ": saved")
    except IntegrityError:
        print("Dev,", status + ": refused")

join("expired")
join("waiting")
join("waiting")
show(WaitlistEntry.objects.all())
`,
      },
      checks: `
from django.db import IntegrityError, transaction

def join(status="waiting", event_id=2, customer_id=4):
    with transaction.atomic():
        return WaitlistEntry.objects.create(event_id=event_id, customer_id=customer_id, status=status)

@check("Dev can’t wait twice for the same show")
def _():
    join()
    raises(IntegrityError, join, "Dev joined twice, and the database let him. Add a UniqueConstraint on event and customer.")

@check("Dev can’t join again while he has an offer")
def _():
    join("offered")
    raises(IntegrityError, join, "Dev has an offer and got a second place in line. The condition must count offered rows too.")

@check("After an offer ran out, or was taken, he can join again")
def _():
    join("expired")
    join("taken")
    try:
        join()
    except IntegrityError:
        fail("Dev has only old entries, but the database refused him. Add a condition, so old rows don’t count.")

@check("Other people, and other shows, are fine")
def _():
    join()
    try:
        join(customer_id=1)
        join(event_id=4)
    except IntegrityError:
        fail("Only the same person for the same event should be refused. Which fields are in your rule?")

@check("The next in line is found with an index")
def _():
    plan = WaitlistEntry.objects.filter(event_id=2, status="waiting").order_by("created_at").explain()
    ok("SEARCH" in plan and "TEMP" not in plan, "The database still has to sort the rows by hand. Put event, status and created_at in one index, in that order.")
`,
      wrong: [
        { code: meta(people), why: 'no condition, so nobody can ever try again' },
        { code: meta(`${people}                condition=Q(status="waiting"),`), why: 'forgets that an offered entry is active too' },
        { code: meta('                fields=["customer"],\n                condition=Q(status__in=["waiting", "offered"]),'), why: 'one show at a time for each person' },
        { code: meta(right, '\n'), why: 'the rule is there, but not the index' },
      ],
      alsoRight: [
        meta(`${people}                condition=Q(status="waiting") | Q(status="offered"),`),
        meta('                fields=["customer", "event"],\n                condition=~Q(status__in=["taken", "expired"]),', index.replace('"event", "status"', '"status", "event"')),
      ],
      done: 'From now on it does not matter who writes the code that adds a row. You, an agent, or a script at night: Dev is in line once.',
    },
    {
      kind: 'code',
      title: 'What the database is told to do',
      intro: 'Run `python manage.py makemigrations shop` and Django writes a file like this. It is a little shorter here, to make it easy to read. **Always read it before you run it.**',
      file: 'shop/migrations/0001_initial.py',
      code: `
from django.db import migrations, models
from django.db.models import CASCADE, Q


class Migration(migrations.Migration):
    dependencies = [("gigs", "0001_initial")]

    operations = [
        migrations.CreateModel(
            name="WaitlistEntry",
            fields=[
                ("id", models.BigAutoField(primary_key=True)),
                ("event", models.ForeignKey("gigs.event", CASCADE)),
                ("customer", models.ForeignKey("gigs.customer", CASCADE)),
                ("status", models.CharField(max_length=10)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("offered_at", models.DateTimeField(null=True)),
                ("told_at", models.DateTimeField(null=True)),
            ],
            options={
                "indexes": [models.Index(
                    fields=["event", "status", "created_at"],
                    name="next_in_line",
                )],
                "constraints": [models.UniqueConstraint(
                    fields=["event", "customer"],
                    condition=Q(status__in=["waiting", "offered"]),
                    name="one_active_entry_per_person",
                )],
            },
        ),
    ]
`,
      stops: [
        { line: 6, say: 'Our table points at events and customers. So the tables of `gigs` must be there first.' },
        { line: [9, 10], say: 'One operation: make a table. It is brand new and empty, so nobody is using it yet. That makes it one of the easy migrations on a live site.' },
        { line: [13, 14], say: 'In the database these become `event_id` and `customer_id`. Each one holds the id of a row in another table.' },
        { line: [17, 18], say: 'Look for `null=True` on the two times. If it is missing here, joining will crash, because a new entry has no offer yet.' },
        { line: [21, 24], say: 'The index. It becomes the second command that you see below.' },
        { line: [25, 29], say: 'The rule. It becomes a unique index with a `WHERE`: only waiting and offered rows are in it. If a `condition` is missing here, stop and ask why.', show: "CREATE UNIQUE INDEX ... WHERE status IN ('waiting', 'offered')" },
      ],
      lab: {
        file: 'shop/migrations/0001_initial.py', django: true, before: '# no tables yet',
        demo: `
sql = migration_sql(Migration("0001_initial", "shop"))
for name in ("next_in_line", "one_active_entry_per_person"):
    line = next(l for l in sql.splitlines() if name in l)
    print(line.replace(" ON ", "\\n  ON ").replace(" WHERE ", "\\n  WHERE "))
`,
      },
      output: `
CREATE INDEX next_in_line
  ON shop_waitlistentry (event_id, status, created_at);
CREATE UNIQUE INDEX one_active_entry_per_person
  ON shop_waitlistentry (event_id, customer_id)
  WHERE status IN ('waiting', 'offered');
`,
      more: [{ title: 'How do I see this SQL in my own project?', text: 'Run `python manage.py sqlmigrate shop 0001`. It prints the SQL and changes nothing. Then `python manage.py migrate` runs it for real. This page uses SQLite. On Postgres some words look different, but it has this kind of rule too, and calls it a partial index.' }],
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'People saw an ugly error page when they tapped twice. An agent made the message nicer. The new code is tidy and tested.',
      pr: 'Friendlier error for joining twice',
      claim: 'Moves the “already in line” rule into `save()`, so we can show a clear message instead of a database error.',
      file: 'shop/models.py',
      diff: `
+    def save(self, *args, **kwargs):
+        others = WaitlistEntry.objects.filter(
+            event=self.event,
+            customer=self.customer,
+            status__in=["waiting", "offered"],
+        ).exclude(pk=self.pk)
+        active = self.status in ["waiting", "offered"]
+        if active and others.exists():
+            raise ValidationError("You are already in line")
+        super().save(*args, **kwargs)
+
     class Meta:
-        constraints = [
-            models.UniqueConstraint(
-                fields=["event", "customer"],
-                condition=Q(status__in=["waiting", "offered"]),
-                name="one_active_entry_per_person",
-            )
-        ]
         indexes = [
             models.Index(
                 fields=["event", "status", "created_at"],
`,
      bug: [13, 14, 15, 16, 17, 18, 19],
      found: 'The rule in the database is gone. What is left is “look, then save”, and two taps at once slip through that gap.',
      miss: 'This line is fine if the database still keeps the rule. Does it?',
      questions: [
        { ask: 'The agent’s test creates two entries, one after the other, and gets the nice error. Why does the test not find the bug?', options: [
          { text: 'The second one starts after the first is saved', right: true, why: 'In real life both requests can look at the same time and both see nothing. A test that goes step by step never gets into that gap.' },
          { text: 'Tests don’t use a database', why: 'Django tests do use a real one. The timing is what is different.' },
          { text: 'The test should expect IntegrityError', why: 'With the rule removed, the database raises nothing at all.' },
        ] },
        { ask: 'How do we get the friendly message **and** stay safe?', options: [
          { text: 'Put the check in the button of the app', why: 'The app can hide the button, and that is nice. But two phones, or a slow train, still send two requests.' },
          { text: 'Keep the constraint, and handle “already in line” in the code that joins', right: true, why: 'The database keeps the promise. Our code gives a kind answer. That is the very next lesson.' },
          { text: 'Call `exists()` two times, to be sure', why: 'Two looks are still only looks. Someone can save right after the second one.' },
        ] },
      ],
      ask: 'If this Python check is skipped, or two run at once, does the database still say no?',
    },
  ],
  sources: [
    { label: 'Django 5.2: UniqueConstraint and its condition', url: 'https://docs.djangoproject.com/en/5.2/ref/models/constraints/#condition' },
    { label: 'Django 5.2: model indexes', url: 'https://docs.djangoproject.com/en/5.2/ref/models/indexes/' },
    { label: 'Django 5.2: sqlmigrate', url: 'https://docs.djangoproject.com/en/5.2/ref/django-admin/#sqlmigrate' },
    { label: 'PostgreSQL: partial indexes', url: 'https://www.postgresql.org/docs/current/indexes-partial.html' },
  ],
} satisfies Lesson;
