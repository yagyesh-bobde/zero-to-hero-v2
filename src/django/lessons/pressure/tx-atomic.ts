import type { Lesson } from '../../types';

export default {
  id: 'tx-atomic',
  steps: [
    {
      kind: 'watch',
      title: 'Paid, but no ticket',
      intro: 'Asha has 26.00 on her gift card and buys a ticket for 25.00. That is more than one change in the database. What if the second one fails?',
      words: [
        ['Transaction', 'A group of database steps that count as one. All of them happen, or none.'],
        ['Commit', 'The moment the database makes the whole group real, for everyone to see.'],
        ['Rollback', 'The database throws the whole group away, as if nothing ever happened.'],
      ],
      scenes: [
        { say: 'The code does two things: take the money, then take a seat. But in this second the show has just sold out.', view: [{ t: 'vars', items: [{ name: 'Asha’s card', value: '26.00' }, { name: 'seats left', value: '0' }] }] },
        { button: 'Take the money', say: 'Step 1 works. By default, Django saves each step for real right away. This is called autocommit.', view: [{ t: 'vars', items: [{ name: 'Asha’s card', value: '1.00', tone: 'warn' }, { name: 'seats left', value: '0' }] }] },
        { button: 'Take a seat', say: 'Step 2 fails. The code stops with an error. But the money is already gone, and nobody gives it back.', view: [{ t: 'row', blocks: [{ t: 'vars', items: [{ name: 'Asha’s card', value: '1.00', tone: 'bad' }, { name: 'tickets', value: '0', tone: 'bad' }] }, { t: 'screen', title: 'Something went wrong', kind: 'error', lines: ['Please try again'] }] }] },
        { button: 'Again, in a transaction', say: 'Now both steps are in one transaction. The money is taken, but only as a draft. Other people still see 26.00.', view: [{ t: 'vars', items: [{ name: 'in our draft', value: '1.00', tone: 'warn' }, { name: 'what others see', value: '26.00' }] }, { t: 'note', text: 'Not committed yet.', tone: 'info' }] },
        { button: 'The seat fails again', say: 'The error ends the transaction, so the database throws the draft away. That is a rollback.', view: [{ t: 'vars', items: [{ name: 'Asha’s card', value: '26.00', tone: 'good' }, { name: 'tickets', value: '0' }] }, { t: 'screen', title: 'Sold out', kind: 'message', lines: ['You have not paid anything'] }] },
        { button: 'And when a seat is free', say: 'Both steps work, the block ends, and the database commits. Money and seat change in the same instant.', view: [{ t: 'vars', items: [{ name: 'Asha’s card', value: '1.00', tone: 'good' }, { name: 'tickets', value: '1', tone: 'good' }] }, { t: 'note', text: 'Committed.', tone: 'good' }] },
      ],
      moral: 'Changes that belong together go in **one transaction**. Then there is no halfway.',
    },
    {
      kind: 'code',
      title: 'transaction.atomic()',
      intro: 'One `with` line makes the group. The rest is normal code. We try to sell a ticket for Loud Fridays, which is sold out.',
      file: 'gigs/buy.py',
      code: `
from django.db import transaction
from django.db.models import F
from gigs.models import Event, GiftCardEntry, Order

class SoldOut(Exception):
    pass

def buy(customer_id, event_id, cents, reference):
    with transaction.atomic():
        GiftCardEntry.objects.create(
            customer_id=customer_id, amount_cents=-cents,
            reason="order", reference=reference)
        free = Event.objects.filter(
            pk=event_id, seats_left__gt=0)
        if not free.update(seats_left=F("seats_left") - 1):
            raise SoldOut
        Order.objects.create(
            customer_id=customer_id, event_id=event_id)

try:
    buy(1, 2, cents=2500, reference="order-8")
except SoldOut:
    print("sold out")
print("lines:", GiftCardEntry.objects.count())
`,
      js: `
// The same idea with a JS database library
async function buy(customerId, eventId, cents) {
  await db.transaction(async (tx) => {
    await tx.takeMoney(customerId, cents);
    const ok = await tx.takeSeat(eventId);
    if (!ok) throw new SoldOut();
    await tx.makeOrder(customerId, eventId);
  });
}
`,
      stops: [
        { line: 9, js: 3, say: 'The transaction starts here. Everything pushed in below belongs to it.' },
        { line: [10, 12], js: 4, say: 'A new line: minus 25.00. Our own code can already see it. Nobody else can.', show: 'lines, for us: 4. For others: 3' },
        { line: [13, 15], js: 5, say: 'Take a seat in one step, but only if one is left. `update` says how many rows it changed. Here: 0.', show: 'free.update(...) = 0' },
        { line: 16, js: 6, say: 'So we raise an error, on purpose. The error leaves the `with` block, and **that** is the sign for Django to roll back.' },
        { line: [17, 18], js: 7, say: 'We only get here if there was a seat. When the block ends without an error, Django commits. Leaving with `return` also counts as “without an error”.' },
        { line: [20, 23], say: 'We catch the error **outside** the block. By then the rollback is done, and we can calmly say “sold out”.' },
        { line: 24, say: 'There were 3 lines before, and there are 3 now. The minus line is gone, as if it was never written.', show: 'GiftCardEntry.objects.count() = 3' },
      ],
      lab: { file: 'gigs/buy.py', django: true },
      output: `
sold out
lines: 3
`,
      more: [
        { title: 'What a rollback does not undo', text: 'Only the database goes back. An email you sent is still sent. A payment company you called has still taken the money. And a Python object in memory keeps its new values: if you wrote `event.seats_left = 5`, it still says 5. Load it again with `refresh_from_db()`.' },
        { title: 'A whole view in one transaction', text: 'You can write `@transaction.atomic` above a function. There is also a setting, `ATOMIC_REQUESTS`, that wraps every view. Then look twice before you call a slow service in a view, because the transaction stays open while you wait.' },
      ],
    },
    {
      kind: 'code',
      title: 'A smaller draft inside the big one',
      intro: 'You load 3 guests from a file. One is broken. You want to skip that one and keep the others, all in one transaction.',
      words: [['Savepoint', 'A bookmark inside a transaction. You can go back to the bookmark without losing what came before it.']],
      file: 'gigs/guests.py',
      code: `
from django.db import IntegrityError, transaction
from gigs.models import Customer


def add_guests(rows):
    skipped = []
    with transaction.atomic():
        for name, email in rows:
            try:
                with transaction.atomic():
                    Customer.objects.create(
                        name=name, email=email)
            except IntegrityError:
                skipped.append(name)
        print("customers:", Customer.objects.count())
    return skipped


print("skipped:", add_guests([
    ("Eli", "eli@example.com"),
    ("Asha again", "asha@example.com"),
    ("Fay", "fay@example.com"),
]))
`,
      stops: [
        { line: 7, say: 'The big transaction. If the file breaks halfway with an error we did not expect, no guest is saved at all.' },
        { line: 10, say: 'An `atomic` inside another one does not start a new transaction. It sets a savepoint.', show: 'SAVEPOINT' },
        { line: [11, 12], say: 'Eli is fine. The second one uses Asha’s email, which must be unique. The database says no with an `IntegrityError`.' },
        { line: [13, 14], say: 'The `try` is **around** the inner block. So first Django goes back to the bookmark, then we catch the error. The big transaction is still healthy.', show: 'ROLLBACK TO SAVEPOINT, skipped = ["Asha again"]' },
        { line: 15, say: 'So we can go on and ask the database things. There were 4 customers. Now there are 6.' },
      ],
      lab: { file: 'gigs/guests.py', django: true },
      output: `
customers: 6
skipped: ['Asha again']
`,
      more: [{ title: 'What if I leave out the inner atomic?', text: 'Then the database error breaks the big transaction. The next query raises a `TransactionManagementError`: “You can’t execute queries until the end of the ‘atomic’ block”. Postgres is just as strict: after an error it refuses everything until you roll back. The rule for database errors: put the `try` around an `atomic`, never a bare `try` inside one.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what gets saved',
      intro: 'One question decides it all: did an error **leave** the atomic block?',
      questions: [
        { ask: '`check_age` raises `TooYoung`. Is the order in the database afterwards?', code: 'with transaction.atomic():\n    order = Order.objects.create(...)\n    try:\n        check_age(customer)\n    except TooYoung:\n        print("too young")', options: [
          { text: 'No, an error always rolls back', why: 'Only an error that **gets out** of the block. This one was caught inside.' },
          { text: 'Yes, the order is saved', right: true, why: 'The error never left the block. Django sees a normal end, and commits. A 12 year old has a ticket for an 18+ show.' },
          { text: 'No, because `print` ends the block', why: '`print` only writes some text. It has nothing to do with the transaction.' },
        ] },
        { ask: 'Inside `atomic`, you send an email and then an error happens. What about the email?', options: [
          { text: 'It is never sent', why: 'It would be nice. But the mail left the moment you called the function.' },
          { text: 'Django calls it back', why: 'No program can call back an email. A rollback only reaches the database.' },
          { text: 'It is sent, for an order that does not exist', right: true, why: 'The database forgets, the mailbox does not. The lesson “After the commit” shows how to wait with it.' },
        ] },
        { ask: 'You call a payment company in the middle of a transaction. It takes 5 seconds to answer. What is the main problem?', options: [
          { text: 'Rows you changed stay locked for 5 seconds', right: true, why: 'Anyone else who wants to change them has to wait, and the database connection is busy too. Keep transactions short. Call others before or after.' },
          { text: 'Django stops a transaction after 1 second', why: 'There is no such limit in Django. That is why it hurts so quietly.' },
          { text: 'The payment gets rolled back', why: 'The payment is not in your database. It can’t be rolled back, which is a second good reason to keep it out.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Move an order to another show',
      intro: 'A customer wants to switch shows. Give the old seats back, then take the new ones. If the new show has too few seats, **nothing** may change.',
      template: `
from django.db import transaction
from django.db.models import F
from gigs.models import Event, Order

class NotEnoughSeats(Exception):
    pass

def switch_show(order_id, new_id):
    try:
        with {{1}}:
            order = Order.objects.get(pk=order_id)
            n = order.quantity
            old = Event.objects.filter(pk=order.event_id)
            old.update(seats_left=F("seats_left") + n)
            new = Event.objects.filter(
                pk=new_id, seats_left__gte=n)
            if not new.update(seats_left=F("seats_left") - n):
                {{2}} NotEnoughSeats
            order.event_id = new_id
            order.save(update_fields=["event"])
    {{3}} NotEnoughSeats:
        return False
    return True
`,
      gaps: [
        { answer: 'transaction.atomic()', hint: 'It opens the group: all or nothing. The import at the top gives you the first word.', wrong: 'transaction.on_commit(print)', tips: [[/atomic$/, 'Add the brackets: you have to call it.'], [/^atomic\(\)$/, 'Only `transaction` is imported. Write `transaction.` in front.']] },
        { answer: 'raise', hint: 'The old seats were already given back. How do you tell Django to undo that?', wrong: 'return', tips: [[/^return$/, 'A `return` is a normal end, so Django **commits**. The old seats would be given away.'], [/^throw$/, 'That is JS. In Python the word is `raise`.']] },
        { answer: 'except', hint: 'Catch the error here, outside the block, after the rollback.', wrong: 'finally', tips: [[/^catch$/, 'That is JS. In Python the word is `except`.']] },
      ],
      lab: { file: 'gigs/switch.py', django: true, demo: 'print("order 1 to Open Mic:", switch_show(1, 7))\nprint("order 4 to Loud Fridays (sold out):", switch_show(4, 2))\nshow([{"title": e.title, "seats_left": e.seats_left} for e in Event.objects.filter(pk__in=[1, 2, 3, 7]).order_by("id")], "seats")' },
      checks: `
def seats(pk):
    return Event.objects.get(pk=pk).seats_left

@check("Order 1 moves to Open Mic, and so do its 2 seats")
def _():
    eq(switch_show(1, 7), True)
    eq(Order.objects.get(pk=1).event_id, 7)
    eq((seats(1), seats(7)), (14, 38))

@check("Loud Fridays is sold out, so the answer is False")
def _():
    eq(switch_show(4, 2), False)
    eq(Order.objects.get(pk=4).event_id, 3)

@check("After a failed switch, the old show has not changed")
def _():
    before = seats(3)
    switch_show(4, 2)
    ok(seats(3) == before, f"Paper Boats Live had {before} seats and now has {seats(3)}. Ben’s seats were given away, but he still has his order.")
`,
      done: 'Raise to undo, catch outside. Without the transaction, Ben’s seats could be sold to someone else while he still holds his ticket. Two clicks at the same moment can still go wrong here. That is the next lesson.',
    },
    {
      kind: 'write',
      title: 'Load a list of orders',
      intro: 'A partner sends a list of orders. Some rows are bad. A bad row must leave **nothing** behind, and must not stop the good ones. The two steps are given, in `gigs/steps.py`.',
      starter: `
from django.db import transaction
from gigs.steps import BadRow, make_order, take_seats


def load_orders(rows):
    # rows is a list of (customer_id, event_id, quantity)
    # For each row: take the seats, then make the order.
    # Both can raise BadRow. Skip such a row.
    # Give back how many rows worked.
    worked = 0
    for customer_id, event_id, quantity in rows:
        take_seats(event_id, quantity)
        make_order(customer_id, event_id, quantity)
        worked += 1
    return worked
`,
      answer: `
from django.db import transaction
from gigs.steps import BadRow, make_order, take_seats


def load_orders(rows):
    worked = 0
    for customer_id, event_id, quantity in rows:
        try:
            with transaction.atomic():
                take_seats(event_id, quantity)
                make_order(customer_id, event_id, quantity)
            worked += 1
        except BadRow:
            pass
    return worked
`,
      hints: ['Each row is its own “all or nothing”. So where does `transaction.atomic()` go: around the loop, or inside it?', 'Inside the loop: a `try`, and inside that `with transaction.atomic():` with the two steps.', 'The `except BadRow:` lines up with the `try`, so it is **outside** the atomic block. Inside it, `pass` means “do nothing, next row”.'],
      tips: [[/except\s*:/, 'A bare `except:` also hides real bugs. Catch only `BadRow`.']],
      lab: {
        file: 'gigs/load.py', django: true,
        given: {
          'gigs/steps.py': `
from django.db.models import F
from gigs.models import Event, Order


class BadRow(Exception):
    pass


def take_seats(event_id, quantity):
    free = Event.objects.filter(
        pk=event_id, seats_left__gte=quantity)
    if not free.update(seats_left=F("seats_left") - quantity):
        raise BadRow("not enough seats")


def make_order(customer_id, event_id, quantity):
    if quantity > 4:
        raise BadRow("4 tickets at most")
    return Order.objects.create(
        customer_id=customer_id, event_id=event_id,
        quantity=quantity, status="paid")
`,
        },
        demo: 'from gigs.models import Event\nprint("worked:", load_orders([(1, 3, 2), (2, 3, 6), (3, 2, 1), (4, 3, 1)]))\nprint("Paper Boats Live had 45 seats, now", Event.objects.get(pk=3).seats_left)',
      },
      checks: `
from gigs.models import Event, Order

ROWS = [(1, 3, 2), (2, 3, 6), (3, 2, 1), (4, 3, 1)]

@check("2 of the 4 rows work")
def _():
    eq(load_orders(ROWS), 2)

@check("The good rows are saved, also after a bad one")
def _():
    load_orders(ROWS)
    eq(Order.objects.count(), 9)
    ok(Order.objects.filter(customer_id=4, event_id=3).exists(), "Dev’s order comes after the bad rows, and it is missing.")

@check("A bad row leaves no trace")
def _():
    load_orders(ROWS)
    left = Event.objects.get(pk=3).seats_left
    ok(left == 42, f"3 tickets were sold, so 45 - 3 = 42 seats should be left. You have {left}. Did the row with 6 tickets keep its seats?")

@check("Another kind of error is not hidden")
def _():
    from unittest import mock
    with mock.patch.object(module, "make_order", side_effect=ZeroDivisionError("a real bug")):
        raises(ZeroDivisionError, lambda: load_orders(ROWS), "A real bug happened, and your code kept quiet about it.")
`,
      wrong: [
        { code: 'from django.db import transaction\nfrom gigs.steps import BadRow, make_order, take_seats\n\n\ndef load_orders(rows):\n    worked = 0\n    for customer_id, event_id, quantity in rows:\n        try:\n            take_seats(event_id, quantity)\n            make_order(customer_id, event_id, quantity)\n            worked += 1\n        except BadRow:\n            pass\n    return worked\n', why: 'no transaction, so a bad row keeps its seats' },
        { code: 'from django.db import transaction\nfrom gigs.steps import BadRow, make_order, take_seats\n\n\ndef load_orders(rows):\n    worked = 0\n    with transaction.atomic():\n        for customer_id, event_id, quantity in rows:\n            try:\n                take_seats(event_id, quantity)\n                make_order(customer_id, event_id, quantity)\n                worked += 1\n            except BadRow:\n                pass\n    return worked\n', why: 'the error is caught inside the only transaction' },
        { code: 'from django.db import transaction\nfrom gigs.steps import BadRow, make_order, take_seats\n\n\ndef load_orders(rows):\n    worked = 0\n    try:\n        with transaction.atomic():\n            for customer_id, event_id, quantity in rows:\n                take_seats(event_id, quantity)\n                make_order(customer_id, event_id, quantity)\n                worked += 1\n    except BadRow:\n        pass\n    return worked\n', why: 'one bad row throws away the good ones' },
      ],
      alsoRight: [
        'from django.db import transaction\nfrom gigs.steps import BadRow, make_order, take_seats\n\n\n@transaction.atomic\ndef load_one(customer_id, event_id, quantity):\n    take_seats(event_id, quantity)\n    make_order(customer_id, event_id, quantity)\n\n\ndef load_orders(rows):\n    worked = 0\n    for row in rows:\n        try:\n            load_one(*row)\n        except BadRow:\n            continue\n        worked += 1\n    return worked\n',
        'from django.db import transaction\nfrom gigs.steps import BadRow, make_order, take_seats\n\n\ndef load_orders(rows):\n    worked = 0\n    with transaction.atomic():\n        for customer_id, event_id, quantity in rows:\n            try:\n                with transaction.atomic():\n                    take_seats(event_id, quantity)\n                    make_order(customer_id, event_id, quantity)\n            except BadRow:\n                continue\n            worked += 1\n    return worked\n',
      ],
      done: 'Try around atomic, once per row. You will see this shape in every import script that is any good.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A used voucher gave people an ugly error page. An agent made it friendlier. The view shows “Voucher already used” when it gets `None`.',
      pr: 'Handle used vouchers without a 500 error',
      claim: 'Catches `VoucherUsed` and returns `None`. Everything is still inside the transaction, so the data stays safe.',
      file: 'gigs/buy.py',
      diff: `
 def buy_with_voucher(customer_id, event_id, code):
     with transaction.atomic():
         take_seat(event_id)
-        use_voucher(customer_id, code)
+        try:
+            use_voucher(customer_id, code)
+        except VoucherUsed:
+            return None
         return Order.objects.create(
             customer_id=customer_id,
             event_id=event_id,
         )
`,
      bug: [7, 8],
      found: 'The error is caught **inside** the block. `return None` is a normal end, so Django commits, and the seat that was just taken stays taken.',
      miss: 'That line is fine by itself. Ask what was already changed before the voucher was checked, and who undoes it now.',
      questions: [
        { ask: 'What do people notice after a few weeks?', options: [
          { text: 'A show says “Sold out”, but the room has empty chairs', right: true, why: 'Every used voucher eats one seat, with no order for it. The old ugly version rolled back, so its data was right.' },
          { text: 'People get tickets for free', why: 'No order is made here, so nobody gets a ticket. A seat just disappears.' },
          { text: 'Vouchers can be used twice', why: '`use_voucher` still says no. The voucher is fine. The seat is not.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Add a second `transaction.atomic()` around `return None`', why: 'There is nothing in there to undo. The seat was taken before it.' },
          { text: 'Put the `try` around the whole `with` block', right: true, why: 'Then the error leaves the block, Django rolls back the seat, and after that you catch it and return `None`.' },
          { text: 'Remove the transaction', why: 'Then nothing is ever undone, for any error.' },
        ] },
      ],
      ask: 'Is an error caught inside the atomic block? Then what was already changed, and is it kept?',
    },
  ],
  sources: [
    { label: 'Django 5.2: atomic()', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#django.db.transaction.atomic' },
    { label: 'Django 5.2: savepoints', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#savepoints' },
    { label: 'Django 5.2: autocommit', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#autocommit' },
    { label: 'PostgreSQL: transactions', url: 'https://www.postgresql.org/docs/current/tutorial-transactions.html' },
  ],
} satisfies Lesson;
