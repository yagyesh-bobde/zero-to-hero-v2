import type { Lesson } from '../../types';

export default {
  id: 'bg-retries',
  steps: [
    {
      kind: 'watch',
      title: 'The mail service is down for five seconds',
      intro: 'A task calls another company’s server to send an email. Sometimes that server is busy or down. It is nobody’s fault, and it is over soon.',
      words: [
        ['Retry', 'Try the same task again later, because it failed.'],
        ['Backoff', 'Wait longer after each failed try: 1 second, then 2, then 4, then 8.'],
      ],
      scenes: [
        { say: 'The worker tries to send the ticket. The mail service does not answer, so the task fails. With no other plan, this email is lost.', view: [{ t: 'timeline', lanes: ['Worker', 'Mail service'], shared: 'Time', rows: [{ lane: 1, text: 'Down', value: '0 s', tone: 'bad' }, { lane: 0, text: 'Try 1 fails', value: '0 s', tone: 'bad' }] }] },
        { button: 'Try again at once', say: 'So try again right away? Three more tries, all in the same second. The service is still down. We gave up too early.', view: [{ t: 'timeline', lanes: ['Worker', 'Mail service'], shared: 'Time', rows: [{ lane: 1, text: 'Down', value: '0 s', tone: 'bad' }, { lane: 0, text: 'Try 1 fails', value: '0 s', tone: 'bad' }, { lane: 0, text: 'Try 2 fails', value: '0.1 s', tone: 'bad' }, { lane: 0, text: 'Try 3 fails', value: '0.2 s', tone: 'bad' }, { lane: 0, text: 'Try 4 fails. Give up', value: '0.3 s', tone: 'bad' }] }] },
        { button: 'Wait longer each time', say: 'Now with backoff. Wait 1 second, then 2, then 4. The fourth try comes after 7 seconds, and the service is back.', view: [{ t: 'timeline', lanes: ['Worker', 'Mail service'], shared: 'Time', rows: [{ lane: 1, text: 'Down', value: '0 s', tone: 'bad' }, { lane: 0, text: 'Try 1 fails', value: '0 s', tone: 'bad' }, { lane: 0, text: 'Try 2 fails', value: '1 s', tone: 'bad' }, { lane: 0, text: 'Try 3 fails', value: '3 s', tone: 'bad' }, { lane: 1, text: 'Back again', value: '5 s', tone: 'good' }, { lane: 0, text: 'Try 4: sent', value: '7 s', tone: 'good' }] }] },
        { button: '1000 tasks failed together', say: 'One more problem. If 1000 tasks all wait exactly 4 seconds, they all come back in the same moment and knock the service over again.', view: [{ t: 'flow', nodes: [{ name: '1000 tasks', icon: 'worker', note: 'all wait 4 s' }, { name: 'Mail service', icon: 'mail', note: 'down again', tone: 'bad' }], move: { from: 0, to: 1, label: '1000 calls at once', tone: 'bad' } }] },
        { button: 'Mix the waiting times', say: 'So Celery adds some luck: each task waits a **random** time, up to those 4 seconds. The calls spread out. This is called jitter, and it is on by default.', view: [{ t: 'flow', nodes: [{ name: '1000 tasks', icon: 'worker', note: '0 s, 3 s, 1 s, 4 s ...' }, { name: 'Mail service', icon: 'mail', note: 'can keep up', tone: 'good' }], move: { from: 0, to: 1, label: 'a few at a time', tone: 'good' } }] },
      ],
      moral: 'Short problems go away by themselves. So **try again, wait longer each time, and stop at some point**.',
    },
    {
      kind: 'sim',
      title: 'Now the worker itself crashes',
      intro: 'A retry helps when the task fails. But what if the whole worker dies in the middle, because the machine loses power? Then nobody is left to try again. Play the worker, and crash it.',
      words: [['At least once', 'A promise a queue can make: your task runs one time **or more**. It is never lost, but it may run twice.']],
      sim: 'queue',
      done: 'You have to choose. Forget the task at the start, and a crash can **lose** it. Forget it at the end (`acks_late`), and a crash can **repeat** it. For real work, choose repeat, and write tasks that are fine with running twice.',
    },
    {
      kind: 'code',
      title: 'A task that can fail, crash and repeat',
      intro: 'The settings on top say what to do when it goes wrong. The body makes sure that a second run does no harm.',
      file: 'gigs/tasks.py',
      code: `
from celery import shared_task
from gigs.mailer import mail_ticket
from shop.models import SentEmail


@shared_task(
    autoretry_for=(ConnectionError,),
    retry_backoff=True,
    max_retries=5,
    acks_late=True,
)
def send_ticket(order_id):
    key = f"ticket-{order_id}"
    if SentEmail.objects.filter(key=key).exists():
        print("already sent, nothing to do")
        return
    mail_ticket(order_id)
    SentEmail.objects.create(key=key)
    print("sent")
`,
      stops: [
        { line: 7, say: 'If the body raises a `ConnectionError`, put the task back and try again. List only errors that can go away by themselves. A typo in your code will still be there in 4 seconds.' },
        { line: 8, say: 'Wait longer after each try. With jitter, these numbers are the longest it will wait.', show: 'up to 1 s, 2 s, 4 s, 8 s, 16 s' },
        { line: 9, say: 'After 5 retries, stop. That makes 6 tries in all: the first one, and 5 more. If you leave this out, Celery does 3 retries.' },
        { line: 10, say: 'Tell the broker “done” only **after** the task has finished. If the machine dies before that, the broker gives the task to another worker.' },
        { line: [13, 16], say: 'So this body can run twice for one order. First we ask our own table: did this email go out already? If yes, stop.', show: 'second run: a row with key "ticket-1" exists' },
        { line: [17, 18], say: 'Send, then write down that we sent it. If the send fails, no row is written, and the next try starts fresh.' },
      ],
      lab: {
        file: 'gigs/tasks.py', django: true,
        // `before` makes this table even when no shop models were loaded yet.
        before: 'from django.db import models\n\n\nclass SentEmail(models.Model):\n    key = models.CharField(max_length=80, unique=True)\n',
        hidden: {
          'gigs/mailer.py': 'fails_left = 2\n\n\ndef mail_ticket(order_id):\n    global fails_left\n    if fails_left:\n        fails_left -= 1\n        print("the mail service is down")\n        raise ConnectionError("no answer")\n',
        },
        demo: 'import celery\n\nsend_ticket.delay(1)\ncelery.run_all()\nprint("--- the queue hands out the same task again")\nsend_ticket.delay(1)\ncelery.run_all()',
      },
      output: `
the mail service is down
the mail service is down
sent
--- the queue hands out the same task again
already sent, nothing to do
`,
      more: [
        { title: 'Is there still a gap in this code?', text: 'Yes, a tiny one. If the machine dies **between** sending the email and writing the row, the next run sends it again. No code can close that gap by itself, because the email and your database can’t be saved together. For an email, that is fine. For money, ask if the other service takes an **idempotency key**: you send the same key twice, and it does the work once.' },
        { title: 'Does acks_late help with every crash?', text: 'It helps when the machine or the whole worker dies. When only the small process that runs your task is killed, for example because it used too much memory, Celery still tells the broker “done”, and the task is lost. The setting `task_reject_on_worker_lost` changes that. Be careful: a task that always kills its worker would then come back for ever.' },
        { title: 'Why did my slow task run twice, with no crash?', text: 'With Redis as the broker, a task that is not marked as done within one hour is given out again. This time is called the visibility timeout. A task with `acks_late` that runs for two hours will be started a second time while the first is still busy.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'A queue gives the same task out twice. Which of these tasks does harm the second time?', options: [
          { text: 'Set the order’s status to “paid”', why: 'Setting it to “paid” twice gives “paid”. Nobody can see that it ran two times.' },
          { text: 'Take 1 away from the seats that are left', right: true, why: 'Every run takes another seat. “Set it to this” is safe to repeat. “Add” and “take away” are not, unless you first check that it was done.' },
          { text: 'Delete the saved copy of a page', why: 'The second time there is nothing left to delete. No harm.' },
        ] },
        { ask: 'A task has `autoretry_for=(Exception,)` and `max_retries=3`. It asks for an order that was deleted. What happens?', options: [
          { text: 'It runs 4 times and fails every time', right: true, why: '1 first try and 3 retries. The order does not come back, so all of them are wasted. Catch only errors that waiting can fix, like a lost connection.' },
          { text: 'It fails once, Celery sees that a retry is useless', why: 'Celery can’t judge that. You told it that **every** error is worth a retry.' },
          { text: 'It runs 3 times, and then it stops', why: 'Close. `max_retries` counts the tries **after** the first one.' },
        ] },
        { ask: 'All retries are used up. Your broker is Redis, and you did nothing special. Where is the task now?', options: [
          { text: 'At the back of the queue, for tomorrow', why: 'After the last retry Celery stops. Nothing puts the task back.' },
          { text: 'Gone. There is only an error in the log', right: true, why: 'So decide what should happen then. Many teams keep failed tasks in a **dead letter queue**: a separate place where a person can look at them and start them again. A simple table for failed jobs also works.' },
          { text: 'Kept by Celery until someone looks', why: 'You would have to build that. It is a good idea, and often forgotten.' },
        ] },
      ],
      words: [['Dead letter queue', 'A side queue for tasks that failed too many times, so that a person can look at them.']],
    },
    {
      kind: 'fill',
      title: 'Tell a partner about a new price',
      intro: 'A partner site also sells our tickets. Their server is often slow and raises a `TimeoutError`. Try again up to **4 more** times, with longer and longer waits.',
      template: `
from celery import shared_task
from gigs.partner import push_price

@shared_task(
    {{1}}=(TimeoutError,),
    retry_backoff={{2}},
    {{3}}=4,
)
def tell_partner(event_id):
    push_price(event_id)
`,
      gaps: [
        { answer: 'autoretry_for', hint: 'For which errors should Celery try again by itself?', wrong: 'retry_for', tips: [[/^(retry_for|retry|autoretry)$/, 'Very close. The full name says that it happens by itself, and for which errors.']] },
        { answer: 'True', hint: 'Do we want longer and longer waits? Yes or no, the Python way.', wrong: 'False', tips: [[/^true$/, 'Python writes it with a capital T.'], [/^["']/, 'No quotes needed.']] },
        { answer: 'max_retries', hint: 'After how many extra tries do we stop?', wrong: 'max_tries', tips: [[/^(retries|max_retry|max_tries|retry_max)$/, 'Almost. It starts with `max_`, and then the word for many tries again.']] },
      ],
      lab: {
        file: 'gigs/tasks.py', django: true,
        given: { 'gigs/partner.py': `
class Partner:
    """Plays the other company's server."""
    failures_left = 3
    error = TimeoutError
    calls = 0
    prices = []


def push_price(event_id):
    Partner.calls += 1
    if Partner.failures_left > 0:
        Partner.failures_left -= 1
        raise Partner.error("no answer")
    Partner.prices.append(event_id)
` },
        demo: 'import celery\n\ntell_partner.delay(1)\ncelery.run_all()\nfor line in celery.log:\n    print(line)',
      },
      checks: `
import celery
from gigs.partner import Partner

def start(failures, error=TimeoutError):
    Partner.failures_left, Partner.error = failures, error
    Partner.calls, Partner.prices = 0, []
    tell_partner.delay(1)
    celery.run_all()

@check("Down for 3 tries, then back: the price arrives")
def _():
    start(3)
    eq(Partner.prices, [1])

@check("Each wait is longer than the one before")
def _():
    start(3)
    waits = [line.split(" in ")[1] for line in celery.log if line.startswith("retry")]
    eq(waits, ["1s", "2s", "4s"])

@check("Down all day: it stops after 1 try and 4 retries")
def _():
    start(99)
    eq(Partner.calls, 5)

@check("A mistake in our own code is not tried again")
def _():
    start(99, ValueError)
    eq(Partner.calls, 1)
`,
      done: 'Three small settings, and a slow partner is no longer your problem.',
    },
    {
      kind: 'write',
      title: 'Give the thank-you credit once',
      intro: 'Every **paid** order earns 500 cents on the customer’s gift card. The queue may hand this task out twice, but the money must be added once. The `reference` column of `GiftCardEntry` is unique, so the database can help you.',
      starter: `
from celery import shared_task
from gigs.models import GiftCardEntry, Order


@shared_task(acks_late=True)
def give_credit(order_id):
    order = Order.objects.get(pk=order_id)
    # Add 500 cents for order.customer, with the reason "thanks".
    # Only for a paid order. A second run must change nothing,
    # and must not crash.
`,
      answer: `
from celery import shared_task
from gigs.models import GiftCardEntry, Order


@shared_task(acks_late=True)
def give_credit(order_id):
    order = Order.objects.get(pk=order_id)
    if order.status != "paid":
        return
    GiftCardEntry.objects.get_or_create(
        reference=f"thanks-{order.id}",
        defaults={
            "customer": order.customer,
            "amount_cents": 500,
            "reason": "thanks",
        },
    )
`,
      hints: ['You know a method that makes a row only if it is not there yet: `get_or_create`.', 'What should be the same on both runs, but different for each order? Build the `reference` from that, like `f"thanks-{order.id}"`.', 'Put `reference=...` outside of `defaults`, because that is what it looks for. Everything else goes in `defaults={...}`.'],
      tips: [[/uuid|random|timezone\.now|time\.time/, 'This gives a new value on every run, so the database sees a new entry each time. Build the reference from the order id.']],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'import celery\n\ngive_credit.delay(1)\ngive_credit.delay(1)\ncelery.run_all()\nshow(GiftCardEntry.objects.filter(reason="thanks"), "Entries after two runs for order 1")' },
      checks: `
import celery

def thanks(**which):
    return GiftCardEntry.objects.filter(reason="thanks", **which)

@check("Order 1 gives Asha 500 cents")
def _():
    give_credit.delay(1)
    celery.run_all()
    ok(thanks().count() == 1, f"I looked for 1 entry with the reason “thanks” and found {thanks().count()}.")
    entry = thanks().get()
    eq((entry.customer.name, entry.amount_cents), ("Asha", 500))

@check("The same task twice still gives 500 cents, with no crash")
def _():
    give_credit.delay(1)
    give_credit.delay(1)
    celery.run_all()
    total = sum(e.amount_cents for e in thanks())
    ok(total == 500, f"Asha got {total} cents for one order, but it should be 500.")
    failed = [line for line in celery.log if line.startswith("failed")]
    ok(not failed, f"The second run crashed: {failed[0] if failed else ''}. Someone will be woken up for nothing.")

@check("Asha’s second order gives her another 500")
def _():
    give_credit.delay(1)
    give_credit.delay(2)
    celery.run_all()
    eq(sum(e.amount_cents for e in thanks(customer_id=1)), 1000)

@check("An order that is not paid gives nothing")
def _():
    give_credit.delay(3)
    give_credit.delay(5)
    celery.run_all()
    eq(thanks().count(), 0, "Order 3 is pending and order 5 is cancelled.")
`,
      wrong: [
        { code: 'import uuid\nfrom celery import shared_task\nfrom gigs.models import GiftCardEntry, Order\n\n\n@shared_task(acks_late=True)\ndef give_credit(order_id):\n    order = Order.objects.get(pk=order_id)\n    if order.status != "paid":\n        return\n    GiftCardEntry.objects.create(customer=order.customer, amount_cents=500, reason="thanks", reference=str(uuid.uuid4()))\n', why: 'a new reference on every run' },
        { code: 'from celery import shared_task\nfrom gigs.models import GiftCardEntry, Order\n\n\n@shared_task(acks_late=True)\ndef give_credit(order_id):\n    order = Order.objects.get(pk=order_id)\n    if order.status != "paid":\n        return\n    GiftCardEntry.objects.get_or_create(\n        reference=f"thanks-{order.customer_id}",\n        defaults={"customer": order.customer, "amount_cents": 500, "reason": "thanks"},\n    )\n', why: 'one credit per person instead of per order' },
        { code: 'from celery import shared_task\nfrom gigs.models import GiftCardEntry, Order\n\n\n@shared_task(acks_late=True)\ndef give_credit(order_id):\n    order = Order.objects.get(pk=order_id)\n    if order.status == "paid":\n        GiftCardEntry.objects.create(customer=order.customer, amount_cents=500, reason="thanks", reference=f"thanks-{order_id}")\n', why: 'the money is safe, but the second run crashes' },
      ],
      alsoRight: [
        'from celery import shared_task\nfrom django.db import IntegrityError, transaction\nfrom gigs.models import GiftCardEntry, Order\n\n\n@shared_task(acks_late=True)\ndef give_credit(order_id):\n    order = Order.objects.get(pk=order_id)\n    if order.status != "paid":\n        return\n    try:\n        with transaction.atomic():\n            GiftCardEntry.objects.create(customer=order.customer, amount_cents=500, reason="thanks", reference=f"thanks-{order_id}")\n    except IntegrityError:\n        pass\n',
        'from celery import shared_task\nfrom gigs.models import GiftCardEntry, Order\n\n\n@shared_task(acks_late=True)\ndef give_credit(order_id):\n    order = Order.objects.filter(pk=order_id, status="paid").first()\n    if order:\n        entry = GiftCardEntry(customer=order.customer, amount_cents=500, reason="thanks", reference=f"credit:{order_id}")\n        GiftCardEntry.objects.bulk_create([entry], ignore_conflicts=True)\n',
      ],
      done: 'Run it once or ten times, Asha gets 500 cents. And this version has no gap, because the check and the money are the **same row**.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Some refund emails never arrived, because the mail server was down. An agent added retries.',
      pr: 'Retry refunds when the mail server is down',
      claim: 'If sending the email fails, Celery now tries the task again, up to 5 times.',
      file: 'gigs/tasks.py',
      diff: `
-@shared_task
+@shared_task(
+    autoretry_for=(ConnectionError,),
+    retry_backoff=True,
+    max_retries=5,
+)
 def refund(order_id):
     order = Order.objects.get(pk=order_id)
     GiftCardEntry.objects.create(
         customer=order.customer,
         amount_cents=order.event.price_cents * order.quantity,
         reason="refund",
         reference=f"refund-{uuid4()}",
     )
     send_refund_email(order)
`,
      bug: [9, 13],
      found: '`uuid4()` makes a new random reference on every try. So each retry adds the refund **again**, and the database can’t see that it is the same one.',
      miss: 'That line is fine. Now pretend that the last line fails, and run the whole task a second time from the top. What happens twice?',
      questions: [
        { ask: 'The mail server is down for two tries, and the third one works. What does the customer have?', options: [
          { text: 'One refund and one email', why: 'A retry starts the function again **from the first line**, not from the line that failed.' },
          { text: 'Three refunds and one email', right: true, why: 'Every try adds a new line to the gift card. A happy customer, and a hole in your money.' },
          { text: 'No refund, because the task failed', why: 'The refund row was already saved when the email failed. Nothing takes it back.' },
        ] },
        { ask: 'What is the smallest good fix?', options: [
          { text: 'Use `f"refund-{order.id}"` with `get_or_create`', right: true, why: 'The same order always gives the same reference, so the second try finds the first refund. Moving the email into its own task is a good next step.' },
          { text: 'Set `max_retries` to 1', why: 'Then the customer can still get two refunds, and more emails are lost.' },
          { text: 'Send the email first, then add the refund', why: 'Now a crash in between gives an email about a refund that does not exist.' },
        ] },
      ],
      ask: 'If this task runs again from the first line, what happens a second time?',
    },
  ],
  simulated: 'Celery is a small stand-in here, and the crash in “Try it” is a model. In that model, sending the email and remembering it happen in one step, while real life has a tiny gap in between. The lab does not really wait between tries, and it leaves out the jitter so that you always see the same numbers. Django and the database are real.',
  sources: [
    { label: 'Celery: automatic retry, backoff and jitter', url: 'https://docs.celeryq.dev/en/stable/userguide/tasks.html#automatic-retry-for-known-exceptions' },
    { label: 'Celery: acks_late', url: 'https://docs.celeryq.dev/en/stable/userguide/tasks.html#Task.acks_late' },
    { label: 'Celery: should I use retry or acks_late?', url: 'https://docs.celeryq.dev/en/stable/faq.html#should-i-use-retry-or-acks-late' },
    { label: 'Celery with Redis: visibility timeout', url: 'https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html#visibility-timeout' },
  ],
} satisfies Lesson;
