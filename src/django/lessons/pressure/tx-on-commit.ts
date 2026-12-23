import type { Lesson } from '../../types';

const mail = `
from django.core.mail import send_mail
from gigs.models import Order


def write_to(order_id, subject):
    order = Order.objects.select_related("customer").get(pk=order_id)
    send_mail(subject, f"Order {order.id}",
              "tickets@example.com", [order.customer.email])
    print("email to", order.customer.name)


def send_ticket(order_id):
    write_to(order_id, "Your ticket")


def send_receipt(order_id):
    write_to(order_id, "Your receipt")


def send_cancel_note(order_id):
    write_to(order_id, "Your order is cancelled")
`;

export default {
  id: 'tx-on-commit',
  steps: [
    {
      kind: 'watch',
      title: 'An email about an order that isn’t there',
      intro: 'A database can take things back. A mailbox can’t. So the moment you send something matters a lot.',
      words: [['Side effect', 'Something your code does outside the database: an email, a message to a phone, a job for another program.']],
      scenes: [
        { say: 'Dev buys a ticket. The code makes the order and sends the email, all inside one transaction.', view: [{ t: 'timeline', lanes: ['Our code', 'Outside world'], shared: 'Saved orders', rows: [{ lane: 0, text: 'Start a transaction', value: '7' }, { lane: 0, text: 'Make order 8 (a draft)', value: '7' }] }] },
        { button: 'Send the email', say: 'The email goes out right away. The order is still a draft.', view: [{ t: 'timeline', lanes: ['Our code', 'Outside world'], shared: 'Saved orders', rows: [{ lane: 0, text: 'Make order 8 (a draft)', value: '7' }, { lane: 0, text: 'Send the email', value: '7' }, { lane: 1, text: 'Dev reads: “You’re in!”', value: '7', tone: 'warn' }] }] },
        { button: 'Then something fails', say: 'One line later an error comes, and the database rolls back. No order. But Dev has the email, and he will be at the door on Friday.', view: [{ t: 'timeline', lanes: ['Our code', 'Outside world'], shared: 'Saved orders', rows: [{ lane: 0, text: 'Send the email', value: '7' }, { lane: 1, text: 'Dev reads: “You’re in!”', value: '7', tone: 'warn' }, { lane: 0, text: 'Error. Roll back', value: '7', tone: 'bad' }] }] },
        { button: 'A second way it goes wrong', say: 'Big sites hand such work to another program, a background worker. It is quick. It looks for order 8 **before** our commit, and finds nothing.', view: [{ t: 'timeline', lanes: ['Our code', 'Background worker'], shared: 'Saved orders', rows: [{ lane: 0, text: 'Make order 8 (a draft)', value: '7' }, { lane: 0, text: 'Tell the worker: order 8', value: '7' }, { lane: 1, text: 'Get order 8: DoesNotExist', value: '7', tone: 'bad' }, { lane: 0, text: 'Commit', value: '8' }] }] },
        { button: 'Wait for the commit', say: 'The fix for both: write the email down as “to do after the commit”. If the commit never comes, nothing is sent.', view: [{ t: 'timeline', lanes: ['Our code', 'Outside world'], shared: 'Saved orders', rows: [{ lane: 0, text: 'Make order 8 (a draft)', value: '7' }, { lane: 0, text: 'Note: email later', value: '7' }, { lane: 0, text: 'Commit', value: '8', tone: 'good' }, { lane: 1, text: 'Dev reads: “You’re in!”', value: '8', tone: 'good' }] }] },
      ],
      moral: 'First make it true, then tell the world. Side effects go **after the commit**.',
    },
    {
      kind: 'code',
      title: 'transaction.on_commit',
      intro: 'You hand Django a function. Django keeps it, and calls it right after the commit. The email functions are given in `gigs/mail.py`.',
      words: [['Callback', 'A function you hand over so that someone else calls it later. Like the function you give to `setTimeout` in JS.']],
      file: 'gigs/buy.py',
      code: `
from django.db import transaction
from gigs.mail import send_ticket
from gigs.models import Order


def buy(customer_id, event_id, seat_free=True):
    with transaction.atomic():
        order = Order.objects.create(
            customer_id=customer_id, event_id=event_id)
        transaction.on_commit(lambda: send_ticket(order.id))
        print("still inside the block")
        if not seat_free:
            raise ValueError("no seat")
    print("the block is over")


buy(customer_id=4, event_id=1)
print("-----")
try:
    buy(customer_id=4, event_id=2, seat_free=False)
except ValueError:
    print("rolled back, no email")
`,
      js: `
// Hand over a function, don't call it
setTimeout(() => sendTicket(order.id), 0);

// Oops: this calls it right now
setTimeout(sendTicket(order.id), 0);
`,
      stops: [
        { line: [8, 9], say: 'The order is made, but only as a draft.' },
        { line: 10, js: [1, 2], say: '`lambda:` makes a small function without a name, like `() => ...` in JS. We hand it over. Nothing is sent yet.', show: 'to do after the commit: 1 function' },
        { line: 11, js: [4, 5], say: 'This prints **before** the email. That proves the email waits. Without the word `lambda`, `send_ticket` would run right here.' },
        { line: 14, say: 'The block ended well: commit, then the email, then this line. Look at the order of the lines below.' },
        { line: [19, 22], say: 'The second try fails inside the block. Rollback. Django throws the function away too, so Dev gets no wrong email.' },
      ],
      lab: { file: 'gigs/buy.py', django: true, given: { 'gigs/mail.py': mail } },
      output: `
still inside the block
email to Dev
the block is over
-----
still inside the block
rolled back, no email
`,
      more: [
        { title: 'What if there is no transaction?', text: 'Then there is nothing to wait for, and `on_commit` calls your function at once. So it is safe to use in a function that does not know who calls it.' },
        { title: 'What if the email itself fails?', text: 'The order stays: it is already committed. The error comes out of the `with` block, and the other waiting functions do not run. With `on_commit(fn, robust=True)` Django writes the error in the log and goes on with the next one. If an email **must** go out, keep a “to send” row in the database and let a job retry it.' },
        { title: 'In tests, nothing seems to happen', text: 'Django’s `TestCase` wraps each test in a transaction and never commits it. So `on_commit` functions never run there. Use this to run them:', code: 'with self.captureOnCommitCallbacks(execute=True):\n    buy(customer_id=4, event_id=1)' },
        { title: 'With background tasks', text: 'The tool for background work is often Celery, which has its own lesson later. The pattern is the same. Newer Celery versions also have a short form.', code: 'transaction.on_commit(lambda: send_ticket.delay(order.id))\n\n# the short form, Celery 5.4 and newer\nsend_ticket.delay_on_commit(order.id)' },
      ],
    },
    {
      kind: 'code',
      title: 'A trap: functions made in a loop',
      intro: 'This is plain Python, no Django. We make three small functions in a loop and call them later. That is exactly what happens with `on_commit` in a loop.',
      words: [['partial', '`partial(f, x)` makes a new function that remembers `x`. Calling it runs `f(x)`.']],
      code: `
from functools import partial


def send(name):
    print("email to", name)


later = []
for name in ["Asha", "Ben", "Chloe"]:
    later.append(lambda: send(name))

for job in later:
    job()

print("--- with partial")
later = []
for name in ["Asha", "Ben", "Chloe"]:
    later.append(partial(send, name))

for job in later:
    job()
`,
      js: `
const later = [];
// "let" makes a new name for each round
for (let name of ["Asha", "Ben"]) {
  later.push(() => send(name));
}
// Asha, Ben

const old = [];
// "var" has one name for all rounds, like Python
for (var name of ["Asha", "Ben"]) {
  old.push(() => send(name));
}
// Ben, Ben
`,
      jsTitle: 'JavaScript had this trap too, with var',
      stops: [
        { line: [9, 10], js: [8, 12], say: 'Three functions go in the list. Each one says “use `name`”. It does not remember a value. It remembers **where to look**.', show: 'later = [function, function, function]' },
        { line: [12, 13], js: 13, say: 'Now they run. The loop is over, so `name` is “Chloe”. All three look there. Chloe gets three emails, the others none.', show: 'name = "Chloe"' },
        { line: [17, 18], js: [1, 6], say: '`partial(send, name)` looks at `name` **right now** and stores the value. So each function has its own.' },
        { line: [20, 21], say: 'Now everyone gets one. In a loop with `on_commit`, use `partial`.' },
      ],
      lab: {},
      output: `
email to Chloe
email to Chloe
email to Chloe
--- with partial
email to Asha
email to Ben
email to Chloe
`,
    },
    {
      kind: 'guess',
      title: 'Guess when it runs',
      questions: [
        { ask: 'What is wrong with this code?', code: 'transaction.on_commit(\n    send_ticket(order.id)\n)', options: [
          { text: 'Nothing, it sends after the commit', why: 'Look at the brackets behind `send_ticket`. They call it right now, before the commit.' },
          { text: 'It sends the email now, not after the commit', right: true, why: 'Python first runs `send_ticket(...)`, then hands its **result**, `None`, to `on_commit`. Django raises a `TypeError`, but the email is already out.' },
          { text: 'It sends the email twice', why: 'Once, but too early. After that Django gets `None`, and that can’t be called.' },
        ] },
        { ask: '`on_commit` is called in an inner `atomic` block. The inner block ends fine. When does the function run?', options: [
          { text: 'When the inner block ends', why: 'The inner block is only a savepoint. Nothing is committed yet.' },
          { text: 'When the outer block commits', right: true, why: 'Only the outermost block really commits. If that one fails later, the function is thrown away. That is what you want.' },
          { text: 'Never, it only works in the outer block', why: 'It works at any depth. Django remembers it for the real commit.' },
        ] },
        { ask: 'The commit is done. Then the mail server is down, and the function raises an error. What about the order?', options: [
          { text: 'It is rolled back', why: 'Too late for that. After a commit there is no way back.' },
          { text: 'It is there, without an email', right: true, why: 'Better than the other way round. But know it: `on_commit` promises “not too early”. It does not promise “for sure”.' },
          { text: 'Django sends the email again later', why: 'Django does not try again. A background task with retries can.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Send the receipt at the right time',
      intro: 'When a payment comes in, the order becomes “paid” and the customer gets a receipt. Use `partial`, so that the line also works in a loop.',
      template: `
from functools import partial

from django.db import transaction
from gigs.mail import send_receipt
from gigs.models import Order

def mark_paid(order_id):
    with transaction.{{1}}():
        order = Order.objects.get(pk=order_id)
        order.status = "paid"
        order.save(update_fields=["status"])
        transaction.{{2}}(
            {{3}}(send_receipt, order.id)
        )
`,
      gaps: [
        { answer: 'atomic', hint: 'Open a transaction: all or nothing.', wrong: 'commit', tips: [[/\(/, 'The brackets are already there. Only the name.']] },
        { answer: 'on_commit', hint: 'Do this after the data is really saved.', wrong: 'atomic', tips: [[/^(commit|after_commit)$/, 'Close. It reads like “**on** commit, do this”.']] },
        { answer: 'partial', hint: 'It makes a function that remembers the order id. It is imported at the top.', wrong: 'print', tips: [[/^lambda/, 'With `lambda:` you would write `lambda: send_receipt(order.id)`. Here the comma form is asked for.']] },
      ],
      lab: { file: 'gigs/pay.py', django: true, given: { 'gigs/mail.py': mail }, demo: 'mark_paid(3)\nshow(Order.objects.filter(pk=3))' },
      checks: `
@check("Order 3 is paid, and Ben gets one receipt")
def _():
    from django.core import mail
    mark_paid(3)
    eq(Order.objects.get(pk=3).status, "paid")
    eq([m.to for m in mail.outbox], [["ben@example.com"]])

@check("While a bigger transaction is open, nothing is sent")
def _():
    from django.core import mail
    with transaction.atomic():
        mark_paid(3)
        ok(len(mail.outbox) == 0, "The receipt went out before the commit.")
    eq(len(mail.outbox), 1)

@check("After a rollback, nobody gets a receipt")
def _():
    from django.core import mail
    def fails():
        with transaction.atomic():
            mark_paid(3)
            raise KeyError("something else broke")
    raises(KeyError, fails)
    eq(Order.objects.get(pk=3).status, "pending")
    ok(len(mail.outbox) == 0, "The order is not paid, but Ben has a receipt.")
`,
      done: 'Not paid, no receipt. Paid, one receipt. In that order.',
    },
    {
      kind: 'write',
      title: 'Cancel an order',
      intro: 'Set the status to “cancelled”, give the seats back to the event, and tell the customer. Careful: another function may call yours **inside its own transaction**, and that one can still fail.',
      starter: `
from django.db import transaction
from django.db.models import F
from gigs.mail import send_cancel_note
from gigs.models import Event, Order


def cancel_order(order_id):
    order = Order.objects.get(pk=order_id)
    # 1. status becomes "cancelled"
    # 2. the event gets order.quantity seats back
    # 3. after the commit: send_cancel_note(order.id)
`,
      answer: `
from django.db import transaction
from django.db.models import F
from gigs.mail import send_cancel_note
from gigs.models import Event, Order


def cancel_order(order_id):
    with transaction.atomic():
        order = Order.objects.get(pk=order_id)
        order.status = "cancelled"
        order.save(update_fields=["status"])
        Event.objects.filter(pk=order.event_id).update(
            seats_left=F("seats_left") + order.quantity,
        )
        transaction.on_commit(lambda: send_cancel_note(order.id))
`,
      hints: ['The status and the seats belong together, so put both inside `with transaction.atomic():`.', 'Seats back in one step: `Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + order.quantity)`.', 'Hand over a function, don’t call it: `transaction.on_commit(lambda: send_cancel_note(order.id))`.'],
      tips: [[/on_commit\(\s*send_cancel_note\s*\(/, 'The brackets call it right now. Put `lambda:` in front, or use `partial`.']],
      lab: { file: 'gigs/cancel.py', django: true, given: { 'gigs/mail.py': mail }, demo: 'cancel_order(4)\nprint("order 4:", Order.objects.get(pk=4).status)\nprint("Paper Boats Live had 45 seats, now", Event.objects.get(pk=3).seats_left)' },
      checks: `
def state():
    from django.core import mail
    return Order.objects.get(pk=4).status, Event.objects.get(pk=3).seats_left, len(mail.outbox)

@check("Order 4 is cancelled, and its 4 seats are free again")
def _():
    cancel_order(4)
    eq(state()[:2], ("cancelled", 49))

@check("Ben gets exactly one note")
def _():
    from django.core import mail
    cancel_order(4)
    eq([m.to for m in mail.outbox], [["ben@example.com"]])

@check("Inside someone else’s transaction, the note waits")
def _():
    with transaction.atomic():
        cancel_order(4)
        ok(state()[2] == 0, "The note went out, but the bigger transaction is still open. It could fail now.")
    ok(state()[2] == 1, "The commit is done, but no note was sent.")

@check("If that transaction fails, Ben hears nothing")
def _():
    def fails():
        with transaction.atomic():
            cancel_order(4)
            raise KeyError("something else broke")
    raises(KeyError, fails)
    eq(state(), ("paid", 45, 0))

@check("If giving the seats back fails, the order is not cancelled")
def _():
    from django.db import connection
    def broken(execute, sql, params, many, context):
        if sql.startswith("UPDATE") and "gigs_event" in sql:
            raise RuntimeError("the database went away")
        return execute(sql, params, many, context)
    def fails():
        with connection.execute_wrapper(broken):
            cancel_order(4)
    raises(RuntimeError, fails)
    ok(state() == ("paid", 45, 0), "The order is cancelled, or a note was sent, but the seats never came back. Put both changes in one transaction.")
`,
      wrong: [
        { code: 'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.mail import send_cancel_note\nfrom gigs.models import Event, Order\n\n\ndef cancel_order(order_id):\n    with transaction.atomic():\n        order = Order.objects.get(pk=order_id)\n        order.status = "cancelled"\n        order.save(update_fields=["status"])\n        Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + order.quantity)\n    send_cancel_note(order.id)\n', why: 'after its own block, but maybe inside a bigger one' },
        { code: 'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.mail import send_cancel_note\nfrom gigs.models import Event, Order\n\n\ndef cancel_order(order_id):\n    order = Order.objects.get(pk=order_id)\n    order.status = "cancelled"\n    order.save(update_fields=["status"])\n    Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + order.quantity)\n    transaction.on_commit(lambda: send_cancel_note(order.id))\n', why: 'two changes that are not in one transaction' },
        { code: 'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.mail import send_cancel_note\nfrom gigs.models import Event, Order\n\n\ndef cancel_order(order_id):\n    with transaction.atomic():\n        order = Order.objects.get(pk=order_id)\n        order.status = "cancelled"\n        order.save(update_fields=["status"])\n        Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + 1)\n        transaction.on_commit(lambda: send_cancel_note(order.id))\n', why: 'gives back one seat, not four' },
      ],
      alsoRight: [
        'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.mail import send_cancel_note\nfrom gigs.models import Event, Order\n\n\ndef cancel_order(order_id):\n    order = Order.objects.get(pk=order_id)\n    with transaction.atomic():\n        Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + order.quantity)\n        Order.objects.filter(pk=order_id).update(status="cancelled")\n    transaction.on_commit(lambda: send_cancel_note(order_id))\n',
        'from functools import partial\n\nfrom django.db import transaction\nfrom gigs.mail import send_cancel_note\nfrom gigs.models import Event, Order\n\n\n@transaction.atomic\ndef cancel_order(order_id):\n    transaction.on_commit(partial(send_cancel_note, order_id))\n    order = Order.objects.select_for_update().get(pk=order_id)\n    event = Event.objects.select_for_update().get(pk=order.event_id)\n    event.seats_left += order.quantity\n    event.save(update_fields=["seats_left"])\n    order.status = Order.Status.CANCELLED\n    order.save(update_fields=["status"])\n',
      ],
      done: 'It is right on its own, and right inside a bigger transaction. A real one would also lock the order first, so that two clicks don’t give the seats back twice.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A show gets cancelled. Everyone with a paid order should get an email. An agent moved the emails after the commit.',
      pr: 'Send cancel emails only after commit',
      claim: 'Before, a rollback could leave people with a wrong email. Now `on_commit` waits. Tested with a show that has one order.',
      file: 'gigs/cancel.py',
      diff: `
 def cancel_event(event):
     with transaction.atomic():
         for order in event.orders.filter(status="paid"):
             order.status = "cancelled"
             order.save(update_fields=["status"])
-            send_cancel_note(order.id)
+            transaction.on_commit(
+                lambda: send_cancel_note(order.id)
+            )
`,
      bug: [7, 8, 9],
      found: 'All these small functions look at the same name, `order`. They run after the loop, and by then `order` is the last one.',
      miss: 'That line is fine. When do the waiting functions run, and what is `order` at that moment?',
      questions: [
        { ask: 'A show had 200 orders. Who gets an email?', options: [
          { text: 'Everyone, one each', why: 'That is the plan. But `lambda` does not store the value from its own round of the loop.' },
          { text: 'One person gets 200, the rest get nothing', right: true, why: 'And 199 people travel to a show that is cancelled. A test with one order can’t see this, because the last order is also the first.' },
          { text: 'Nobody, a loop can’t use `on_commit`', why: 'It can. All 200 functions run. They only ask the wrong question.' },
        ] },
        { ask: 'What is the smallest good fix?', options: [
          { text: '`on_commit(partial(send_cancel_note, order.id))`', right: true, why: '`partial` stores the id right away. Each function gets its own.' },
          { text: '`on_commit(send_cancel_note(order.id))`', why: 'This calls it at once, before the commit. That is the old bug, plus a `TypeError`.' },
          { text: 'Move `on_commit` below the loop', why: 'Then there is one function for one order, the last.' },
        ] },
      ],
      ask: 'Is a `lambda` made inside a loop? And does the test use two rows or more?',
    },
  ],
  simulated: 'No email leaves this page. Django keeps the emails in a list, and the checks look in that list. The transactions, the rollbacks and `on_commit` are real.',
  sources: [
    { label: 'Django 5.2: performing actions after commit', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#performing-actions-after-commit' },
    { label: 'Django 5.2: captureOnCommitCallbacks', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#django.test.TestCase.captureOnCommitCallbacks' },
    { label: 'Python: why lambdas in a loop give the same result', url: 'https://docs.python.org/3.12/faq/programming.html#why-do-lambdas-defined-in-a-loop-with-different-values-all-return-the-same-result' },
    { label: 'Python: functools.partial', url: 'https://docs.python.org/3.12/library/functools.html#functools.partial' },
    { label: 'Celery: tasks at the end of the transaction', url: 'https://docs.celeryq.dev/en/stable/django/first-steps-with-django.html#trigger-tasks-at-the-end-of-the-database-transaction' },
  ],
} satisfies Lesson;
