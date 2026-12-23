import type { Lesson } from '../../types';

export default {
  id: 'tx-ledger',
  steps: [
    {
      kind: 'watch',
      title: '“Where did my money go?”',
      intro: 'Asha writes to support: “I had 50.00 on my gift card. Now it says 26.00. Why?” Can you answer her? That depends on how you stored it.',
      words: [
        ['Ledger', 'A list of every change to some money, one line for each change. The balance is the sum of the lines.'],
        ['Append-only', 'You may add lines at the end. You never change or delete an old one.'],
      ],
      scenes: [
        { say: 'Way one: a single `balance` column. Each time something happens, the number gets overwritten.', view: [{ t: 'table', name: 'gift_card', cols: ['customer', 'balance'], rows: [{ cells: ['Asha', '26.00'], tone: 'changed' }] }, { t: 'note', text: 'It was 50.00. It is 26.00. The reason is gone for ever.', tone: 'bad' }] },
        { button: 'Way two: write every line', say: 'Way two never overwrites. Money in is a plus line, money out is a minus line. Now you can answer Asha: “You bought two tickets on Monday”.', view: [{ t: 'table', name: 'gift card ledger', cols: ['amount', 'reason', 'reference'], rows: [{ cells: ['+50.00', 'gift', 'gift-1'] }, { cells: ['-24.00', 'order', 'order-1'] }] }] },
        { button: 'Where is the balance?', say: 'You don’t store it, you work it out: 50.00 - 24.00 = 26.00. It can’t disagree with the lines, because it **is** the lines.', view: [{ t: 'table', name: 'gift card ledger', cols: ['amount', 'reason', 'reference'], rows: [{ cells: ['+50.00', 'gift', 'gift-1'] }, { cells: ['-24.00', 'order', 'order-1'] }] }, { t: 'vars', items: [{ name: 'balance', value: '26.00', tone: 'good' }] }] },
        { button: 'We made a mistake', say: 'The order was charged by mistake. Do we delete the line? No. We add the **opposite** line. The balance is right again, and everyone can see what happened.', view: [{ t: 'table', name: 'gift card ledger', cols: ['amount', 'reason', 'reference'], rows: [{ cells: ['+50.00', 'gift', 'gift-1'] }, { cells: ['-24.00', 'order', 'order-1'] }, { cells: ['+24.00', 'undo', 'undo-order-1'], tone: 'new' }] }, { t: 'vars', items: [{ name: 'balance', value: '50.00', tone: 'good' }] }] },
        { button: 'The same line twice?', say: 'A repeat tries to add `gift-1` again. `reference` is unique, so the database refuses. The money can’t come in twice.', view: [{ t: 'table', name: 'gift card ledger', cols: ['amount', 'reason', 'reference'], rows: [{ cells: ['+50.00', 'gift', 'gift-1'] }, { cells: ['+50.00', 'gift', 'gift-1'], tone: 'drop' }] }] },
      ],
      moral: '**Add lines, never edit them.** The balance is the sum, a mistake gets an opposite line, and a unique reference stops doubles.',
    },
    {
      kind: 'code',
      title: 'Spend money, but never too much',
      intro: 'Two payments at once could both see 26.00 and both spend 20.00. So we need a lock. But on which row?',
      file: 'gigs/ledger.py',
      code: `
from django.db import transaction
from django.db.models import Sum
from gigs.models import Customer, GiftCardEntry

def balance(customer_id):
    lines = GiftCardEntry.objects.filter(customer=customer_id)
    total = Sum("amount_cents", default=0)
    return lines.aggregate(total=total)["total"]

def spend(customer_id, cents, reference):
    with transaction.atomic():
        Customer.objects.select_for_update().get(pk=customer_id)
        if balance(customer_id) < cents:
            return False
        GiftCardEntry.objects.create(
            customer_id=customer_id, amount_cents=-cents,
            reason="order", reference=reference)
        return True

print(balance(1), spend(1, 2000, "order-21"))
print(balance(1), spend(1, 2000, "order-22"))
print(balance(1))
`,
      stops: [
        { line: [5, 8], say: 'The balance is always worked out from the lines. All money is in whole cents, so there are no rounding errors.', show: '5000 - 2400 = 2600' },
        { line: 12, say: 'Lock the **customer** row. We don’t change it. It is like a key on a hook: whoever wants to spend this person’s money must hold it first. We can’t lock the new line, because it isn’t there yet.', show: 'SELECT ... FROM customer WHERE id = 1 FOR UPDATE' },
        { line: [13, 14], say: 'Only now look at the balance. Nobody else who uses this key can add a minus line until we are done, so the number stays true.' },
        { line: [15, 17], say: 'Spending is a new line with a minus. No old line is touched. The same `reference` a second time would raise an `IntegrityError`, so one order can’t be charged twice.' },
        { line: [20, 21], say: 'The first 20.00 works. For the second there is only 6.00 left, so the answer is False, and nothing is written.' },
      ],
      lab: { file: 'gigs/ledger.py', django: true },
      output: `
2600 True
600 False
600
`,
      more: [
        { title: 'Is adding up all lines not slow?', text: 'For one person with some hundred lines it is quick, with an index on the customer. If it gets slow, people store the balance **as well**: often a `balance_after` in each line, written under the same lock. The lines stay the truth, and a job at night checks that both agree.' },
        { title: 'Show the balance after each line', text: 'A window function adds up “this line and all before it”. That gives you a page like the one from your bank.', code: `from django.db.models import F, Sum, Window

lines = GiftCardEntry.objects.filter(customer=1).annotate(
    balance_after=Window(
        Sum("amount_cents"), order_by=F("id").asc(),
    ),
)` },
      ],
    },
    {
      kind: 'code',
      title: 'Let the database guard the old lines',
      intro: '“We never edit lines” is a promise. People forget promises, and agents never heard them. This **trigger** makes the database keep it.',
      words: [['Trigger', 'A small rule stored in the database. It runs by itself when someone inserts, changes or deletes a row.']],
      file: 'gigs/guard.py',
      code: `
from django.db import IntegrityError, connection
from gigs.models import GiftCardEntry

with connection.cursor() as cursor:
    for action in ["UPDATE", "DELETE"]:
        cursor.execute(f"""
            CREATE TRIGGER no_{action} BEFORE {action}
            ON gigs_giftcardentry
            BEGIN
                SELECT RAISE(ABORT, 'ledger: add a new line');
            END
        """)

line = GiftCardEntry.objects.get(reference="gift-1")
line.amount_cents = 9900
try:
    line.save()
except IntegrityError as error:
    print("save:", error)
try:
    GiftCardEntry.objects.filter(customer=1).delete()
except IntegrityError as error:
    print("delete:", error)
print("lines:", GiftCardEntry.objects.count())
`,
      stops: [
        { line: [5, 12], say: 'Two rules, one for changing and one for deleting. Each one stops the write with an error. The f-string is safe here: the words come from our own list, not from a visitor. On a real site this SQL lives in a migration.' },
        { line: [14, 17], say: 'Someone tries to “fix” an amount. The normal way, with `save()`.' },
        { line: [18, 19], say: 'The database refuses. It would refuse raw SQL and other programs too, not only Django.', show: 'IntegrityError: ledger: add a new line' },
        { line: [20, 23], say: 'Deleting many rows at once is refused as well.' },
        { line: 24, say: 'All 3 lines are still there. Adding a **new** line still works, because there is no rule for INSERT.' },
      ],
      lab: { file: 'gigs/guard.py', django: true },
      output: `
save: ledger: add a new line
delete: ledger: add a new line
lines: 3
`,
      more: [
        { title: 'How it looks on Postgres', text: 'This is the SQLite way of writing a trigger. On Postgres a trigger calls a function that you write first. Django then raises another error there, not `IntegrityError`. Many teams do something simpler there: they take the right to change and delete away from the user that Django logs in with.', code: 'REVOKE UPDATE, DELETE, TRUNCATE\nON gigs_giftcardentry FROM website;', lang: 'sql' },
        { title: 'When Django may only read the ledger', text: 'Some teams go further. Only a function **inside** Postgres may add lines: it locks, checks and writes in one place, for every program. Django calls it with a cursor, and reads the table through a read-only model with `managed = False`, like in the raw SQL lesson. In such a project, `objects.create()` on the ledger is a bug, even if it seems to work. The name of the function below is made up.', code: `with connection.cursor() as cursor:
    cursor.execute(
        "SELECT gift_card_spend(%s, %s, %s)",
        [customer_id, cents, reference],
    )
    new_balance = cursor.fetchone()[0]` },
      ],
    },
    {
      kind: 'guess',
      title: 'What would you do?',
      intro: 'Questions you may meet when a team keeps money in a ledger.',
      questions: [
        { ask: 'Someone typed a gift of 500.00, but it should be 50.00. How do you fix it?', options: [
          { text: 'Change the line to 50.00', why: 'Then the ledger says it was always 50.00. But Asha saw 550.00 yesterday, and nobody can explain why.' },
          { text: 'Delete the line and add a new one', why: 'The history is gone, and so is its `reference`. A repeat of the old gift would be accepted again.' },
          { text: 'Add a line of -450.00 with a reason', right: true, why: 'The balance is right, and the mistake and the fix can both be seen. Bookkeepers have done it like this for hundreds of years.' },
        ] },
        { ask: 'Why do we lock the customer row, and not the ledger lines?', options: [
          { text: 'The danger is a new line, and that can’t be locked yet', right: true, why: 'Another worker could add a minus line while we decide. Locking the old lines does not stop that. One shared row, that everyone must lock first, does.' },
          { text: 'Because ledger lines can’t be locked', why: 'Any row can be locked. It would only not help here.' },
          { text: 'Because we change the customer', why: 'We never change that row. It is only the key on the hook.' },
        ] },
        { ask: 'On one team, only a function in the database may write the ledger. An agent adds a line with `objects.create(...)`. The tests pass. What do you say?', options: [
          { text: 'Fine, a new line is always allowed', why: 'In other projects, yes. Here it goes around the lock and the balance check that live in that function.' },
          { text: 'Ask for a lock around it', why: 'Then there are two places with the same rules, and one day they will not be the same any more.' },
          { text: 'Stop. Call the function, and make the model read-only', right: true, why: 'One door for all money. If the model refuses to write, the next agent finds out from an error and not from you.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'A points ledger that says no',
      intro: 'Fans collect points for each show. Here the guard is in Python: adding a line works, changing or deleting one raises a `LedgerError`. `_state.adding` is True as long as the object is not in the database yet.',
      template: `
from django.db import models

class LedgerError(Exception):
    pass

def refuse(*args, **kwargs):
    raise LedgerError("Add a new line instead")

class LedgerQuerySet(models.QuerySet):
    {{1}} = delete = refuse

class PointsLine(models.Model):
    customer = models.ForeignKey("gigs.Customer", models.PROTECT)
    points = models.IntegerField()
    reference = models.CharField(max_length=80, {{2}}=True)

    objects = LedgerQuerySet.as_manager()
    delete = refuse

    def save(self, *args, **kwargs):
        if not self._state.adding:
            refuse()
        {{3}}.save(*args, **kwargs)
`,
      gaps: [
        { answer: 'update', hint: 'Which QuerySet method changes many rows at once, and never calls `save()`?', wrong: 'save', tips: [[/^save$/, 'A QuerySet has no `save`. Which method did you use with `F()`?'], [/^create$/, 'Creating is allowed. That is how you add a line.']] },
        { answer: 'unique', hint: 'The same reference may be there only once. Which word goes on the field?', wrong: 'null', tips: [[/^primary_key$/, 'It would be unique, but the line already has an id. One word is enough here.']] },
        { answer: 'super()', hint: 'For a new line, do what a normal model does. How do you call the method of the parent class?', wrong: 'self', tips: [[/^self$/, 'Then `save` calls itself, again and again.'], [/^super$/, 'Python needs the brackets here.']] },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no models yet',
        demo: `
line = PointsLine.objects.create(customer_id=1, points=10, reference="show-1")
print("added:", line.points, "points")
line.points = 999
try:
    line.save()
except LedgerError as error:
    print("change it:", error)
`,
      },
      checks: `
from django.db import IntegrityError

def add(points=10, reference="show-1"):
    return PointsLine.objects.create(customer_id=1, points=points, reference=reference)

@check("You can add lines, and they add up")
def _():
    from django.db.models import Sum
    add(10, "show-1")
    add(-4, "mug-1")
    eq(PointsLine.objects.aggregate(total=Sum("points"))["total"], 6)

@check("Changing a line is refused")
def _():
    line = add()
    line.points = 999
    raises(LedgerError, line.save, "save() changed an old line.")
    raises(LedgerError, lambda: PointsLine.objects.filter(pk=line.pk).update(points=999), "update() changed an old line.")
    eq(PointsLine.objects.get().points, 10)

@check("Deleting a line is refused")
def _():
    line = add()
    raises(LedgerError, line.delete, "delete() removed a line.")
    raises(LedgerError, lambda: PointsLine.objects.all().delete(), "Deleting many lines at once worked.")
    eq(PointsLine.objects.count(), 1)

@check("The same reference can’t be added twice")
def _():
    add()
    raises(IntegrityError, add, "The points for show-1 were added twice.")
`,
      done: 'New lines pass, and a line you loaded can’t be saved again. This stops honest mistakes. Raw SQL and a few clever tricks still get past it, so you need the guard in the database too.',
    },
    {
      kind: 'write',
      title: 'Take a line back',
      intro: 'Support has an “undo” button. It adds the **opposite** line, with the reference `undo-` plus the old one. Two clicks at once must not undo it twice.',
      starter: `
from gigs.models import GiftCardEntry


def undo(reference):
    # Add the opposite of the line with this reference:
    #   same customer, amount with the other sign,
    #   reason "undo", reference f"undo-{reference}"
    # Return True if you added it now.
    # Return False if it was undone before,
    # or if there is no line with this reference.
    return False
`,
      answer: `
from gigs.models import GiftCardEntry


def undo(reference):
    line = GiftCardEntry.objects.filter(
        reference=reference).first()
    if line is None:
        return False
    _, created = GiftCardEntry.objects.get_or_create(
        reference=f"undo-{reference}",
        defaults={
            "customer_id": line.customer_id,
            "amount_cents": -line.amount_cents,
            "reason": "undo",
        },
    )
    return created
`,
      hints: ['First find the old line. `filter(reference=reference).first()` gives you the line or `None`.', 'The other sign is `-line.amount_cents`. It turns -2400 into 2400, and 5000 into -5000.', 'Adding once, also with two clicks, is the job of `get_or_create`. Search by the new reference, and put the rest in `defaults`.'],
      tips: [[/\.delete\(\)/, 'Don’t delete lines in a ledger. Add the opposite one.'], [/\.update\(|\bline\.amount_cents\s*=[^=]/, 'Don’t change old lines. Add a new one.']],
      lab: { file: 'gigs/ledger.py', django: true, demo: 'print("undo order-1:", undo("order-1"))\nprint("click again:", undo("order-1"))\nshow(GiftCardEntry.objects.filter(customer_id=1).order_by("id"))' },
      checks: `
from django.db import IntegrityError, connection
from django.db.models import Sum
from gigs.models import GiftCardEntry

def total(customer_id):
    return GiftCardEntry.objects.filter(customer_id=customer_id).aggregate(t=Sum("amount_cents", default=0))["t"]

def with_a_second_click(action):
    """Right after your code looked for undo-order-1, the other click adds it."""
    state = {"done": False, "locked": False}

    def spy(execute, sql, params, many, context):
        result = execute(sql, params, many, context)
        state["locked"] = state["locked"] or "FOR UPDATE" in sql
        looked = sql.startswith("SELECT") and "undo-order-1" in str(params)
        if looked and not state["done"] and not state["locked"]:
            state["done"] = True
            GiftCardEntry.objects.bulk_create([GiftCardEntry(
                customer_id=1, amount_cents=2400, reason="undo", reference="undo-order-1")])
        return result

    with connection.execute_wrapper(spy):
        return action()

@check("Undoing order-1 gives Asha her 24.00 back")
def _():
    eq(undo("order-1"), True)
    ok(total(1) == 5000, f"Asha should have 5000 cents again. She has {total(1)}.")
    line = GiftCardEntry.objects.get(reference="undo-order-1")
    eq((line.customer_id, line.amount_cents, line.reason), (1, 2400, "undo"))

@check("The old line is still there, just as it was")
def _():
    undo("order-1")
    old = GiftCardEntry.objects.filter(reference="order-1").first()
    ok(old is not None, "The old line is gone. In a ledger, nothing gets deleted.")
    eq((old.amount_cents, old.reason), (-2400, "order"))

@check("Undoing a gift takes the money out again")
def _():
    eq(undo("gift-2"), True)
    eq(total(2), 0)

@check("A second click gives False and changes nothing")
def _():
    undo("order-1")
    eq(undo("order-1"), False)
    eq(total(1), 5000)

@check("Two clicks in the same moment undo it once")
def _():
    try:
        with_a_second_click(lambda: undo("order-1"))
    except IntegrityError:
        fail("The other click was faster by a blink, and your create crashed. Let get_or_create handle that.")
    eq(total(1), 5000)

@check("An unknown reference gives False")
def _():
    eq(undo("order-999"), False)
    eq(GiftCardEntry.objects.count(), 3)
`,
      wrong: [
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef undo(reference):\n    deleted, _ = GiftCardEntry.objects.filter(reference=reference).delete()\n    return deleted > 0\n', why: 'deletes the old line' },
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef undo(reference):\n    changed = GiftCardEntry.objects.filter(reference=reference).exclude(amount_cents=0).update(amount_cents=0, reason="undo")\n    return changed == 1\n', why: 'changes the old line to zero' },
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef undo(reference):\n    line = GiftCardEntry.objects.filter(reference=reference).first()\n    new = f"undo-{reference}"\n    if line is None or GiftCardEntry.objects.filter(reference=new).exists():\n        return False\n    GiftCardEntry.objects.create(customer_id=line.customer_id, amount_cents=-line.amount_cents, reason="undo", reference=new)\n    return True\n', why: 'checks first, then creates, so two clicks can crash' },
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef undo(reference):\n    line = GiftCardEntry.objects.filter(reference=reference).first()\n    if line is None:\n        return False\n    _, created = GiftCardEntry.objects.get_or_create(\n        reference=f"undo-{reference}",\n        defaults={"customer_id": line.customer_id, "amount_cents": abs(line.amount_cents), "reason": "undo"})\n    return created\n', why: 'undoing a gift gives even more money' },
      ],
      alsoRight: [
        'from django.db import IntegrityError, transaction\nfrom gigs.models import GiftCardEntry\n\n\ndef undo(reference):\n    try:\n        line = GiftCardEntry.objects.get(reference=reference)\n        with transaction.atomic():\n            GiftCardEntry.objects.create(\n                customer=line.customer, amount_cents=-line.amount_cents,\n                reason="undo", reference="undo-" + reference)\n    except (GiftCardEntry.DoesNotExist, IntegrityError):\n        return False\n    return True\n',
        'from django.db import transaction\nfrom gigs.models import GiftCardEntry\n\n\n@transaction.atomic\ndef undo(reference):\n    line = GiftCardEntry.objects.select_for_update().filter(reference=reference).first()\n    new = f"undo-{reference}"\n    if not line or GiftCardEntry.objects.filter(reference=new).exists():\n        return False\n    GiftCardEntry.objects.create(\n        customer_id=line.customer_id, amount_cents=0 - line.amount_cents, reason="undo", reference=new)\n    return True\n',
      ],
      done: 'The mistake, the fix and the date of both are there for ever. One thing to talk about with your team: undoing a gift that is already spent makes the balance go below zero.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The ledger got long. Many lines cancel each other out: a line, and its undo. An agent wrote a clean-up that runs every night. (`removeprefix` cuts a piece off the start of a text.)',
      pr: 'Clean up ledger lines that add up to zero',
      claim: 'Removes a line together with its undo line. The balance of every customer stays exactly the same. A test proves it.',
      file: 'gigs/cleanup.py',
      diff: `
+def clean_ledger():
+    undone = GiftCardEntry.objects.filter(reason="undo")
+    for line in undone:
+        first = line.reference.removeprefix("undo-")
+        GiftCardEntry.objects.filter(
+            reference__in=[first, line.reference],
+        ).delete()
`,
      bug: [5, 6, 7],
      found: 'The balance is the same, that is true. But it deletes ledger lines, and with them their unique references. The ledger forgets that it has seen them.',
      miss: 'That line only looks for the pairs. Which lines take something away that you can’t get back?',
      questions: [
        { ask: 'Ben’s gift `gift-2` was undone, because the payment failed after all. At night both lines are deleted. Next day the payment company sends `gift-2` once more. What happens?', options: [
          { text: 'It is refused, `gift-2` was used before', why: 'The unique rule only knows the rows that are in the table. That row is gone.' },
          { text: 'Ben gets 20.00 that nobody paid for', right: true, why: 'To the database, `gift-2` is brand new. The old line was the thing that stopped the double. Deleting it opened the door again.' },
          { text: 'The balance goes below zero', why: 'The other way: it goes up by 20.00.' },
        ] },
        { ask: 'The ledger page really is slow. What is a better idea?', options: [
          { text: 'Delete only lines older than a year', why: 'Then the sum is wrong, and questions about last year can’t be answered.' },
          { text: 'Hide the pairs on the page, keep them in the table', right: true, why: 'And add an index on the customer, or store a checked balance next to the lines. The lines themselves stay.' },
          { text: 'Put each pair together into one line of 0.00', why: 'That is still editing the past. And at least one of the two references is lost.' },
        ] },
      ],
      ask: 'Does anything here change or delete a line? What did that line protect us from?',
    },
  ],
  simulated: 'SQLite, which runs in this page, has no row locks and no users with rights. The lab shows where the lock would be, and adds the second click by itself. The trigger, the sums and the unique rule are real.',
  sources: [
    { label: 'Django 5.2: select_for_update', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update' },
    { label: 'Django 5.2: window functions', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#window-functions' },
    { label: 'SQLite: triggers and RAISE()', url: 'https://www.sqlite.org/lang_createtrigger.html' },
    { label: 'PostgreSQL: rights (GRANT and REVOKE)', url: 'https://www.postgresql.org/docs/current/ddl-priv.html' },
    { label: 'PostgreSQL: trigger functions', url: 'https://www.postgresql.org/docs/current/plpgsql-trigger.html' },
  ],
} satisfies Lesson;
