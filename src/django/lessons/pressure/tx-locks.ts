import type { Lesson } from '../../types';

export default {
  id: 'tx-locks',
  steps: [
    {
      kind: 'watch',
      title: 'Two people buy the last seat',
      intro: 'A real site runs many copies of your code at once. Watch two of them handle two buyers in the same second.',
      words: [['Race condition', 'A bug that only shows up when two things happen at almost the same time.']],
      scenes: [
        { say: 'One seat is left. Asha and Ben both press Buy.', view: [{ t: 'timeline', lanes: ['Worker A (Asha)', 'Worker B (Ben)'], shared: 'Seats', rows: [{ lane: 0, text: 'Got a request', value: '1' }, { lane: 1, text: 'Got a request', value: '1' }] }] },
        { button: 'Both read', say: 'Both workers ask how many seats are left. Both hear “1”. That is true, right now.', view: [{ t: 'timeline', lanes: ['Worker A (Asha)', 'Worker B (Ben)'], shared: 'Seats', rows: [{ lane: 0, text: 'Read: 1 left', value: '1' }, { lane: 1, text: 'Read: 1 left', value: '1' }] }] },
        { button: 'A saves', say: 'A takes the seat and saves 0. But B still has the old “1” in its memory.', view: [{ t: 'timeline', lanes: ['Worker A (Asha)', 'Worker B (Ben)'], shared: 'Seats', rows: [{ lane: 0, text: 'Read: 1 left', value: '1' }, { lane: 1, text: 'Read: 1 left', value: '1' }, { lane: 0, text: 'Save 0. Sold to Asha', value: '0', tone: 'good' }] }] },
        { button: 'B saves', say: 'B does not know anything changed. It also saves 0, and sells the seat again.', view: [{ t: 'timeline', lanes: ['Worker A (Asha)', 'Worker B (Ben)'], shared: 'Seats', rows: [{ lane: 0, text: 'Read: 1 left', value: '1' }, { lane: 1, text: 'Read: 1 left', value: '1' }, { lane: 0, text: 'Save 0. Sold to Asha', value: '0', tone: 'good' }, { lane: 1, text: 'Save 0. Sold to Ben', value: '0', tone: 'bad' }] }] },
        { button: 'At the door', say: 'Two people, two tickets, one seat. No error, nothing in the logs.', view: [{ t: 'compare', sides: [{ title: 'Asha’s phone', blocks: [{ t: 'screen', title: 'You’re in!', kind: 'message', lines: ['Seat 40', 'Folk Night'] }] }, { title: 'Ben’s phone', tone: 'bad', blocks: [{ t: 'screen', title: 'You’re in!', kind: 'message', lines: ['Seat 40', 'Folk Night'] }] }] }] },
      ],
      moral: 'Read, decide, save is three steps. **Another worker can slip in between them.** The fix is to make the others wait, or to do it all in one step.',
    },
    {
      kind: 'code',
      title: 'Lock the row while you decide',
      intro: 'This is the safe version. Only two lines are different from the one that broke.',
      words: [['Row lock', 'A “please wait” sign on one row. Others who want to lock or change that row stop until you are done.']],
      file: 'gigs/buy.py',
      code: `
from django.db import transaction
from gigs.models import Event, Order


def buy_seat(event_id, customer_id):
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.seats_left == 0:
            return None
        event.seats_left -= 1
        event.save(update_fields=["seats_left"])
        return Order.objects.create(event=event, customer_id=customer_id)


print(buy_seat(event_id=1, customer_id=4))
print(buy_seat(event_id=2, customer_id=4))
`,
      js: `
// JS runs one thing at a time, but this can still race:
async function buySeat(id) {
  const event = await db.getEvent(id);
  if (event.seatsLeft === 0) return null;
  // Another request can run during any "await"!
  await db.setSeats(id, event.seatsLeft - 1);
}
`,
      jsTitle: 'JavaScript has the same trap',
      stops: [
        { line: 6, js: 2, say: 'Start a transaction. The lock lives until the transaction ends. Here that is the end of this block. If this code runs inside a bigger `atomic`, the lock stays until the bigger one ends.' },
        { line: 7, js: 3, say: '`select_for_update()` reads the row **and** locks it. If another worker holds the lock, this line waits here until that worker is done.', show: 'SELECT ... FROM event WHERE id = 1 FOR UPDATE' },
        { line: [8, 9], js: 4, say: 'Nobody can change the row now, so this number is the truth. Not a second ago. Now.' },
        { line: [10, 11], js: 6, say: 'Take a seat and save. `update_fields` writes only this one column, so we don’t overwrite other changes by accident.' },
        { line: 12, say: 'Make the order in the same transaction. If this fails, the seat goes back too.' },
        { line: [15, 16], say: 'Event 1 has seats, so we get an order. Event 2 is sold out, so we get `None`.' },
      ],
      lab: { file: 'gigs/buy.py', django: true },
      output: 'Order 8\nNone',
      more: [{ title: 'Why can’t I see the lock work on this page?', text: 'This page uses SQLite, which has no row locks. Django quietly leaves `FOR UPDATE` out there. The lab puts it back as a note in the SQL tab, so you can see where it would be. On Postgres, which most live sites use, the lock is real. The next step lets you play with it.' }],
    },
    {
      kind: 'sim',
      title: 'You control the two workers',
      intro: 'Pick who runs next. First break it, then try to break the fixed versions.',
      sim: 'race',
      done: 'No lock: both read the old number. With a lock: the second one waits, then reads the **new** number. With one UPDATE: the database checks and changes in a single step, so there is no gap at all.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'All of these are about Postgres on a live site.',
      questions: [
        { ask: 'You use `select_for_update()` without `transaction.atomic()` around it. What happens?', options: [
          { text: 'It locks the row until the function ends', why: 'A lock belongs to a transaction, not to a function.' },
          { text: 'Django raises a TransactionManagementError', right: true, why: 'With no transaction, the lock would be let go at once. So Django stops you.' },
          { text: 'It locks the row for ever', why: 'Luckily not. Django does not let it start.' },
        ] },
        { ask: 'Worker A holds the lock. Worker B does a normal `Event.objects.get(pk=1)`. What happens to B?', options: [
          { text: 'It gets the row at once, with the old values', right: true, why: 'Plain reads do not wait for row locks. Only others who want to lock or change the row must wait. So **every** place that changes seats must use the lock.' },
          { text: 'It waits for A', why: 'It would, if B also used `select_for_update()` or tried to save the row.' },
          { text: 'It gets an error', why: 'Reading is always allowed.' },
        ] },
        { ask: 'While holding the lock, you call a payment company, and that takes 3 seconds. Why is that bad?', options: [
          { text: 'Everyone else who wants that row waits 3 seconds too', right: true, why: 'Keep the locked part short. Talk to other services before or after it, not inside.' },
          { text: 'The payment company sees the lock', why: 'The lock is only inside your database.' },
          { text: 'It is fine, that is what locks are for', why: 'It is correct, but slow for everyone. On a popular event, requests pile up until the site stops.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'The one-step way',
      intro: 'For a simple counter you don’t need a lock. Let the database check and subtract in **one** UPDATE. You know `F("seats_left")` from the lesson “Q and F”: the value that is in the row right now.',
      template: `
from django.db.models import F
from gigs.models import Event

def take_seat(event_id):
    changed = Event.objects.filter(
        pk=event_id,
        seats_left__{{1}}=0,
    ).update(seats_left={{2}} - 1)
    return changed == {{3}}
`,
      gaps: [
        { answer: 'gt', hint: 'Only take a seat if there are **more than** 0. Two letters: greater than.', wrong: 'gte', tips: [[/^gte$/, '“0 or more” lets a sold-out event through.'], [/>/, 'Django writes it as letters after the two underscores.']] },
        { answer: 'F("seats_left")', hint: 'The value in the row right now. A capital F, brackets, and the column name in quotes.', wrong: '1', tips: [[/^F\(seats_left\)$/, 'The column name goes in quotes.'], [/^["']?seats_left["']?$/, 'Python has no such value here. Wrap the name in `F(...)`, with quotes.']] },
        { answer: '1', hint: '`update` tells you how many rows it changed. How many, if we got a seat?', wrong: '0' },
      ],
      lab: { file: 'gigs/buy.py', django: true, demo: 'print("event 1:", take_seat(1))\nprint("event 2 (sold out):", take_seat(2))' },
      checks: `
@check("Event 1 has seats, so it gives True and takes one")
def _():
    eq(take_seat(1), True)
    eq(Event.objects.get(pk=1).seats_left, 11)

@check("Event 2 is sold out, so it gives False")
def _():
    eq(take_seat(2), False)
    eq(Event.objects.get(pk=2).seats_left, 0)

@check("It does everything in one query")
def _():
    with queries() as q:
        take_seat(1)
    ok(len(q) == 1, f"It used {len(q)} queries.")
`,
      done: 'One UPDATE, no gap. The database lets only one worker change a row at a time, so the second one sees 0 and changes nothing.',
    },
    {
      kind: 'write',
      title: 'Write the safe version',
      intro: 'Ben wants to give a paid order to a friend. Two transfers at once must not both win. Lock the order, check it, then change it.',
      starter: `
from django.db import transaction
from gigs.models import Order


def transfer(order_id, from_id, to_id):
    # Give the order to customer to_id. Return True if it worked.
    # Return False if the order does not belong to from_id.
    order = Order.objects.get(pk=order_id)
    order.customer_id = to_id
    order.save()
    return True
`,
      answer: `
from django.db import transaction
from gigs.models import Order


def transfer(order_id, from_id, to_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)
        if order.customer_id != from_id:
            return False
        order.customer_id = to_id
        order.save(update_fields=["customer"])
        return True
`,
      hints: ['Three parts: open a transaction, read with a lock, then check who owns the order.', 'Start with `with transaction.atomic():` and push everything below it in by 4 spaces.', 'Read the order with `Order.objects.select_for_update().get(pk=order_id)`. Then `if order.customer_id != from_id: return False`.'],
      tips: [[/with\s+transaction\.atomic(?!\()/, 'Use brackets here: `with transaction.atomic():`.']],
      lab: { file: 'gigs/transfer.py', django: true, demo: 'print("Ben gives order 4 to Dev:", transfer(4, from_id=2, to_id=4))\nprint("Ben tries again:", transfer(4, from_id=2, to_id=3))' },
      checks: `
@check("The owner can give the order away")
def _():
    eq(transfer(4, 2, 4), True)
    eq(Order.objects.get(pk=4).customer_id, 4)

@check("Someone who does not own it can’t")
def _():
    eq(transfer(4, 3, 1), False)
    eq(Order.objects.get(pk=4).customer_id, 2)

@check("Two transfers at once can’t both win")
def _():
    from django.db import connection
    state = {"locked": False, "rival": False}
    def spy(execute, sql, params, many, context):
        # Right after a read without a lock, another worker gives the order to Chloe.
        result = execute(sql, params, many, context)
        state["locked"] = state["locked"] or "FOR UPDATE" in sql
        looked = sql.startswith("SELECT") and "gigs_order" in sql
        if looked and not state["locked"] and not state["rival"]:
            state["rival"] = True
            Order.objects.filter(pk=4).update(customer_id=3)
        return result
    with connection.execute_wrapper(spy):
        won = transfer(4, 2, 4)
    if state["rival"]:
        owner = Order.objects.get(pk=4).customer_id
        ok(owner == 3 and won is False, "You read the order without a lock. Right after that, Ben gave it to Chloe, and your code gave it away a second time. Read it with select_for_update(), inside transaction.atomic().")
`,
      wrong: [
        { code: 'from django.db import transaction\nfrom gigs.models import Order\n\n\ndef transfer(order_id, from_id, to_id):\n    with transaction.atomic():\n        order = Order.objects.get(pk=order_id)\n        if order.customer_id != from_id:\n            return False\n        order.customer_id = to_id\n        order.save()\n        return True\n', why: 'a transaction alone does not stop the race' },
        { code: 'from django.db import transaction\nfrom gigs.models import Order\n\n\ndef transfer(order_id, from_id, to_id):\n    order = Order.objects.select_for_update().get(pk=order_id)\n    if order.customer_id != from_id:\n        return False\n    order.customer_id = to_id\n    order.save()\n    return True\n', why: 'lock without a transaction' },
        { code: 'from django.db import transaction\nfrom gigs.models import Order\n\n\ndef transfer(order_id, from_id, to_id):\n    with transaction.atomic():\n        order = Order.objects.select_for_update().get(pk=order_id)\n        order.customer_id = to_id\n        order.save()\n        return True\n', why: 'locks but never checks the owner' },
        { code: 'from django.db import transaction\nfrom gigs.models import Order\n\n\ndef transfer(order_id, from_id, to_id):\n    order = Order.objects.get(pk=order_id)\n    if order.customer_id != from_id:\n        return False\n    with transaction.atomic():\n        Order.objects.select_for_update().get(pk=order_id)\n        order.customer_id = to_id\n        order.save()\n    return True\n', why: 'checks before the lock, and trusts the old answer' },
      ],
      alsoRight: [
        'from gigs.models import Order\n\n\ndef transfer(order_id, from_id, to_id):\n    changed = Order.objects.filter(pk=order_id, customer_id=from_id).update(customer_id=to_id)\n    return changed == 1\n',
        'from django.db import transaction\nfrom gigs.models import Order\n\n\n@transaction.atomic\ndef transfer(order_id, from_id, to_id):\n    order = Order.objects.select_for_update().filter(pk=order_id, customer_id=from_id).first()\n    if order is None:\n        return False\n    order.customer_id = to_id\n    order.save()\n    return True\n',
      ],
      done: 'Lock, check, change, commit. That is the shape of almost every safe money function. One `update` with the owner in the `filter` is safe too.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A bug report said two people got the same seat. An agent says this fixes it.',
      pr: 'Fix double booking with a row lock',
      claim: 'Uses `select_for_update` inside a transaction, so two buyers can’t get the same seat.',
      file: 'gigs/buy.py',
      diff: `
 def buy_seat(event_id, customer_id):
     event = Event.objects.get(pk=event_id)
     if event.seats_left == 0:
         return None
-    event.seats_left -= 1
-    event.save()
-    return Order.objects.create(event=event, customer_id=customer_id)
+    with transaction.atomic():
+        Event.objects.select_for_update().get(pk=event_id)
+        event.seats_left -= 1
+        event.save(update_fields=["seats_left"])
+        return Order.objects.create(event=event, customer_id=customer_id)
`,
      bug: [2, 3, 9, 10],
      found: 'The number was read and checked **before** the lock. The locked row is thrown away, and the old number is saved.',
      miss: 'That line is fine by itself. Ask when `seats_left` was read, and when the lock was taken.',
      questions: [
        { ask: 'Two people buy the last seat at once. What happens now?', options: [
          { text: 'Still two tickets for one seat', right: true, why: 'Both read 1 before the lock. The second one waits politely, then saves its old number anyway.' },
          { text: 'The second person gets “sold out”', why: 'That would need a check **after** the lock.' },
          { text: 'The site hangs for ever', why: 'The first worker finishes and lets go of the lock. The second goes on, with old data.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Read with the lock first, then check that row', right: true, why: '`event = Event.objects.select_for_update().get(...)` as the first line in the block. Then every line below it works with fresh data.' },
          { text: 'Add a second `select_for_update`', why: 'Locking twice does not make the old number new.' },
          { text: 'Remove the transaction', why: 'Then the lock can’t work at all.' },
        ] },
      ],
      ask: 'Is the value I check read **after** the lock, from the locked row?',
    },
  ],
  simulated: 'The two workers in “Try it” are a model. SQLite, which runs in this page, has no row locks. The code you write runs on real Django, and the lab checks that you asked for the lock in the right place.',
  sources: [
    { label: 'Django 5.2: select_for_update', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update' },
    { label: 'Django 5.2: F() and race conditions', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#avoiding-race-conditions-using-f' },
    { label: 'PostgreSQL: row-level locks', url: 'https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS' },
  ],
} satisfies Lesson;
