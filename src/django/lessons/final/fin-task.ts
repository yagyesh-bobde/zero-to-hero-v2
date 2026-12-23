import type { Lesson } from '../../types';
import { expiryFile, services } from './fin-offer';
import { modelsFile, threeInLine } from './fin-model';

/** The finished `shop/services.py`: an offer now also sends the task, after the commit. */
export const servicesFile = services(
  { top: 'from functools import partial\n', shop: 'from shop.tasks import send_offer\n' },
  '        transaction.on_commit(partial(send_offer.delay, entry.id))\n',
);

const sendOffer = `
from celery import shared_task
from django.core.mail import send_mail
from django.utils import timezone

from shop.models import WaitlistEntry


@shared_task(
    autoretry_for=(OSError,), retry_backoff=True, max_retries=5
)
def send_offer(entry_id):
    entry = WaitlistEntry.objects.get(pk=entry_id)
    if entry.status != "offered" or entry.told_at:
        return
    send_mail(
        subject=f"A seat for {entry.event.title}",
        message="It is yours for 30 minutes. Open the app!",
        from_email="tickets@example.com",
        recipient_list=[entry.customer.email],
    )
    entry.told_at = timezone.now()
    entry.save(update_fields=["told_at"])
`;
const jobTop = `${sendOffer}

@shared_task
def pass_on_late_offers():
    # Imported here, because services.py imports this file.
    from shop.expiry import expire_offers
    from shop.services import HOLD

`;
export const tasksFile = `${jobTop}    late = WaitlistEntry.objects.filter(
        status="offered", offered_at__lte=timezone.now() - HOLD
    )
    for event_id in set(late.values_list("event_id", flat=True)):
        expire_offers(event_id)
`;
const beatFile = `
from celery import Celery

app = Celery("config")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "pass on late offers": {
        "task": "shop.tasks.pass_on_late_offers",
        "schedule": 60.0,  # seconds
    },
}
`;

export default {
  id: 'fin-task',
  steps: [
    {
      kind: 'watch',
      title: 'Dev has a seat, but nobody told him',
      intro: 'The seat is held and saved. Now Dev needs an email. When should we send it, and who should do it?',
      scenes: [
        { say: 'An email can take seconds, and it can fail. Ben, who only wanted to cancel, should not wait for that. So we put a note in the queue, and a Celery worker sends the email.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'holds the seat' }, { name: 'Queue', icon: 'queue', note: 'entry 1' }, { name: 'Worker', icon: 'worker', note: 'send_offer' }, { name: 'Dev', icon: 'mail', note: 'gets an email' }], move: { from: 0, to: 1, label: 'tell entry 1' } }] },
        { button: 'Send the note right away', say: 'Too early. The worker is so fast that it looks before Django has committed. It sees “waiting”, thinks there is nothing to tell, and stops.', view: [{ t: 'timeline', lanes: ['Django', 'Worker'], shared: 'Saved?', rows: [{ lane: 0, text: 'Offer to Dev, not saved yet', value: 'no' }, { lane: 0, text: 'Put the note in the queue', value: 'no' }, { lane: 1, text: 'Dev is waiting. Nothing to do', value: 'no', tone: 'bad' }, { lane: 0, text: 'Commit', value: 'yes' }] }] },
        { button: 'Send it after the commit', say: 'With `on_commit`, the note goes out only when the offer is really saved. And if everything is rolled back, no note goes out at all.', view: [{ t: 'timeline', lanes: ['Django', 'Worker'], shared: 'Saved?', rows: [{ lane: 0, text: 'Offer to Dev, not saved yet', value: 'no' }, { lane: 0, text: 'Commit', value: 'yes' }, { lane: 0, text: 'Put the note in the queue', value: 'yes' }, { lane: 1, text: 'Dev has an offer. Send it', value: 'yes', tone: 'good' }] }] },
        { button: 'The note arrives twice', say: 'Queues sometimes deliver the same note again. So the worker writes down that it told Dev. The second time it sees `told_at` and stops.', view: [{ t: 'table', name: 'waitlist', cols: ['customer', 'status', 'told_at'], rows: [{ cells: ['Dev', 'offered', '10:02'], tone: 'changed' }] }, { t: 'timeline', lanes: ['Worker, 1st time', 'Worker, 2nd time'], rows: [{ lane: 0, text: 'told_at is empty: send, write 10:02', tone: 'good' }, { lane: 1, text: 'told_at is 10:02: stop', tone: 'good' }] }] },
        { button: 'Nobody presses anything', say: 'Dev sleeps. No request comes in, so no code runs, and the 30 minutes pass quietly. We need a job on a clock that looks for late offers every minute.', view: [{ t: 'flow', nodes: [{ name: 'Clock', icon: 'clock', note: 'every minute' }, { name: 'Worker', icon: 'worker', note: 'any late offers?' }, { name: 'Database', icon: 'db', note: 'Dev: 31 minutes' }], move: { from: 0, to: 1, label: 'wake up' } }] },
      ],
      moral: 'Save first, then tell. **The task gets only an id, looks at the row itself, and is safe to run twice.**',
    },
    {
      kind: 'code',
      title: 'The task that tells one person',
      intro: 'It runs in another process, maybe seconds later, maybe twice. So it trusts nothing but the row in the database.',
      file: 'shop/tasks.py',
      code: sendOffer,
      stops: [
        { line: [8, 10], say: 'If the email server is down, Python raises an `OSError`. All errors from Python’s email sender are of that kind too. Celery then tries again, up to 5 times, and waits longer each time.' },
        { line: 11, say: 'Only the id travels through the queue. Sending the whole object would not work, and it would be old by the time it arrives.', show: 'entry_id = 1' },
        { line: 12, say: 'Read the row now. This is the truth at this moment, not at the moment when the note was written.', show: 'status = "offered", told_at = None' },
        { line: [13, 14], say: 'Two reasons to stop. The offer is over, because the queue was slow. Or Dev was told before, because the note came twice.' },
        { line: [15, 20], say: '`send_mail` comes with Django. You give it a subject, a text, who it is from, and a list of people.', show: 'to: dev@example.com' },
        { line: [21, 22], say: 'Write down that he was told, **after** the email went out. If sending fails, this line is never reached, so the next try still sends.', show: 'told_at = 10:02' },
      ],
      lab: {
        file: 'shop/tasks.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'shop/models.py': modelsFile },
        demo: `
import celery
from django.core import mail

WaitlistEntry.objects.filter(pk=1).update(status="offered", offered_at=timezone.now())
for n in (1, 2):
    send_offer.delay(1)
    celery.run_all()
    print("after run", n, "->", len(mail.outbox), "email")
print(mail.outbox[0].to[0], "|", mail.outbox[0].subject)
`,
      },
      output: `
after run 1 -> 1 email
after run 2 -> 1 email
dev@example.com | A seat for Loud Fridays
`,
      more: [
        { title: 'Can Dev still get two emails?', text: 'Yes, very rarely. If the worker dies after the email went out but before `told_at` is saved, the next try sends it again. We could write `told_at` first, but then a crash means Dev hears nothing and loses his seat. Two emails are better than none, so we choose this order.' },
        { title: 'I saw delay_on_commit in other code. What is that?', text: 'A shortcut in Celery 5.4 and newer, for projects that use Celery with Django. `send_offer.delay_on_commit(entry.id)` does the same as `on_commit` with `partial`. We write the long form, so you can see what happens.' },
        { title: 'Does Django have its own tasks now?', text: 'Django 6.0 adds a small Tasks framework with a `@task` decorator. It can put tasks in a queue, but you still need something else to run them. The ideas here stay the same: after the commit, by id, safe to run twice.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what Dev gets',
      intro: 'Use the task you have seen. Count the emails.',
      questions: [
        { ask: 'The email server is down for the first two tries. Then it works. How many emails does Dev get?', options: [
          { text: '0, the task gave up', why: 'It may try again up to 5 times. Two failures are fine.' },
          { text: '1, a little later', right: true, why: 'The first two tries stop at `send_mail`, so `told_at` stays empty. The third one sends and writes the time.' },
          { text: '3, one for each try', why: 'The first two never went out. A failed try sends nothing.' },
        ] },
        { ask: 'The queue was stuck for 40 minutes. In that time Dev’s offer ended and Asha has the seat. Now his old note is worked on. What happens?', options: [
          { text: 'Dev gets “the seat is yours”, which is wrong', why: 'That would happen if the note held the whole text. Ours holds only an id, and the task looks again.' },
          { text: 'The task crashes, because the offer is gone', why: 'The row is still there. Only its status changed.' },
          { text: 'Nothing, the task sees `expired` and stops', right: true, why: 'It reads the row fresh. No offer, no email. That is the reason for the check on `status`.' },
        ] },
        { ask: 'The clock job was off for 10 minutes during an update. Then it runs again. What about offers that ended in between?', options: [
          { text: 'They are found and passed on, only later', right: true, why: 'The job asks “which offers are older than 30 minutes?”, not “what happened in the last minute?”. So it catches up by itself.' },
          { text: 'They are lost, their minute has passed', why: 'That would be true for a job that only looks at the last minute. Ours looks at all late offers.' },
          { text: 'They are offered 10 times', why: 'After the first time the status is expired, so they are not found again.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Connect the two',
      intro: 'One new line in `offer_next_seat`: when the offer is saved, tell the person. `partial(f, x)` makes a function that calls `f(x)` later. (The rest of the file is not shown.)',
      template: `
from functools import partial

from django.db import transaction
from django.utils import timezone

from gigs.models import Event
from shop.models import WaitlistEntry
from shop.tasks import send_offer


def offer_next_seat(event_id):
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.seats_left == 0:
            return None
        waiting = event.waitlist.filter(status="waiting")
        entry = waiting.order_by("created_at", "id").first()
        if entry is None:
            return None
        event.seats_left -= 1
        event.save(update_fields=["seats_left"])
        entry.status = "offered"
        entry.offered_at = timezone.now()
        entry.save(update_fields=["status", "offered_at"])
        transaction.{{1}}(
            partial({{2}}, {{3}})
        )
        return entry
`,
      gaps: [
        { answer: 'on_commit', hint: 'Run this only when the transaction is really saved. Two words with an underscore.', wrong: 'atomic', tips: [[/commit\(|^commit$/, 'That would try to commit now, in the middle of the block. You want “when the commit happens”.'], [/^onCommit$/, 'Python names use underscores: `on_commit`.']] },
        { answer: 'send_offer.delay', hint: 'Not the task itself. The way to put it in the **queue**.', wrong: 'send_offer', tips: [[/^send_offer$/, 'This runs the task right here, so Ben waits for Dev’s email. Add the part that puts it in the queue.'], [/\(/, 'No brackets. With brackets you call it now. `partial` wants the function itself.']] },
        { answer: 'entry.id', hint: 'What should travel through the queue? Something small that never gets old.', wrong: 'entry', tips: [[/^entry$/, 'A whole object can’t travel through the queue. Send its id.'], [/event/, 'The task wants the place in line, not the show.']] },
      ],
      lab: {
        file: 'shop/services.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'shop/tasks.py': sendOffer, 'shop/models.py': modelsFile },
        demo: `
import celery
from django.core import mail

Event.objects.filter(pk=2).update(seats_left=1)
offer_next_seat(2)
print("in the queue:", len(celery.queue), "| emails:", len(mail.outbox))
celery.run_all()
print("in the queue:", len(celery.queue), "| emails:", len(mail.outbox))
show(WaitlistEntry.objects.all())
`,
      },
      checks: `
import celery
from django.core import mail

def one_free_seat():
    Event.objects.filter(pk=2).update(seats_left=1)

@check("After the commit, one task with Dev’s entry is in the queue")
def _():
    one_free_seat()
    offer_next_seat(2)
    eq(len(mail.outbox), 0, "The email went out right away, inside the request.")
    eq([m["args"] for m in celery.queue], [[1]], "In the queue there should be one task, with the id 1.")

@check("The worker sends one email, to Dev")
def _():
    one_free_seat()
    offer_next_seat(2)
    celery.run_all()
    eq([m.to for m in mail.outbox], [["dev@example.com"]])

@check("Before the commit, the queue is still empty")
def _():
    one_free_seat()
    with transaction.atomic():
        offer_next_seat(2)
        eq(len(celery.queue), 0, "The task was sent too early.")
    eq(len(celery.queue), 1)

@check("If all is rolled back, nobody is told")
def _():
    one_free_seat()
    try:
        with transaction.atomic():
            offer_next_seat(2)
            raise ValueError("something went wrong")
    except ValueError:
        pass
    eq(len(celery.queue), 0, "The offer was undone, but the task was sent.")
`,
      done: 'Look at the third check. When `cancel_order` calls this function inside its own transaction, the note waits for the **outer** commit. That is exactly what we want.',
    },
    {
      kind: 'write',
      title: 'The job on the clock',
      intro: 'Write `pass_on_late_offers`. It finds every show with a late offer and calls `expire_offers(event_id)` for it. Celery beat will start it every 60 seconds (see `config/celery.py`).',
      starter: `${jobTop}    # Late: status "offered", and offered_at is 30 minutes ago
    # or more. HOLD is 30 minutes.
    # Call expire_offers(event_id) for each event with a late offer.
    pass
`,
      answer: tasksFile,
      hints: ['You only change the bottom of the file. First find the late entries, then loop over their events.', 'Late entries: `WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD)`.', 'You need the ids of the shows: `late.values_list("event_id", flat=True)`. Put `set(...)` around it, so each show comes once.'],
      tips: [[/expire_offers\.delay/, '`expire_offers` is a plain function, not a task. Call it directly.'], [/expire_offers\(\s*(entry|entry\.id|entry\.pk)\s*\)/, 'The function wants the id of the show: `entry.event_id`.']],
      lab: {
        file: 'shop/tasks.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'config/celery.py': beatFile, 'shop/expiry.py': expiryFile, 'shop/services.py': servicesFile, 'shop/models.py': modelsFile },
        demo: `
import celery
from datetime import timedelta
from django.core import mail
from gigs.models import Event
from shop.services import offer_next_seat

Event.objects.filter(pk=2).update(seats_left=1)
offer_next_seat(2)
celery.run_all()
WaitlistEntry.objects.filter(pk=1).update(offered_at=timezone.now() - timedelta(minutes=31))
print("31 minutes later, the clock job runs")
pass_on_late_offers()
celery.run_all()
for message in mail.outbox:
    print("email to", message.to[0])
show(WaitlistEntry.objects.all())
`,
      },
      checks: `
import celery
from datetime import timedelta
from django.core import mail
from gigs.models import Event

def offered(minutes, event_id=2, customer_id=4):
    entry, _ = WaitlistEntry.objects.get_or_create(event_id=event_id, customer_id=customer_id, status="waiting")
    WaitlistEntry.objects.filter(pk=entry.pk).update(status="offered", offered_at=timezone.now() - timedelta(minutes=minutes))
    return entry

def status(entry):
    entry.refresh_from_db()
    return entry.status

@check("Dev’s late offer ends, and Asha gets the email")
def _():
    dev = offered(31)
    pass_on_late_offers()
    celery.run_all()
    eq(status(dev), "expired")
    eq([m.to for m in mail.outbox], [["asha@example.com"]])

@check("An offer that is 10 minutes old is left alone")
def _():
    dev = offered(10)
    pass_on_late_offers()
    eq(status(dev), "offered")

@check("Late offers of other shows are found too")
def _():
    dev, ben = offered(31), offered(45, event_id=4, customer_id=2)
    pass_on_late_offers()
    eq((status(dev), status(ben)), ("expired", "expired"), "There were late offers for Loud Fridays and for Attic Jazz.")
    eq(Event.objects.get(pk=4).seats_left, 4, "Nobody waits for Attic Jazz, so its seat goes on sale.")

@check("Running it twice tells nobody twice")
def _():
    offered(31)
    pass_on_late_offers()
    pass_on_late_offers()
    celery.run_all()
    eq(len(mail.outbox), 1)

@check("With nothing late, it does nothing")
def _():
    pass_on_late_offers()
    eq(len(celery.queue), 0)
`,
      wrong: [
        { code: `${jobTop}    late = WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD).first()\n    if late:\n        expire_offers(late.event_id)\n`, why: 'only looks at one show' },
        { code: `${jobTop}    late = WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD)\n    late.update(status="expired")\n`, why: 'ends the offers but passes no seat on' },
        { code: `${jobTop}    for entry in WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD):\n        expire_offers(entry.id)\n`, why: 'gives the id of the entry instead of the show' },
      ],
      alsoRight: [
        `${jobTop}    late = WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD)\n    for event_id in late.values_list("event_id", flat=True).distinct():\n        expire_offers(event_id)\n`,
        `${jobTop}    for entry in WaitlistEntry.objects.filter(status="offered", offered_at__lte=timezone.now() - HOLD):\n        expire_offers(entry.event_id)\n`,
        `${jobTop}    from gigs.models import Event\n\n    for event in Event.objects.filter(waitlist__status="offered").distinct():\n        expire_offers(event.id)\n`,
      ],
      done: 'The line moves even when nobody is looking. Notice that you did not need a special lock for the job. If two of them run at once, they meet at the event row, and the second one finds nothing to do.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'One person got the email twice last week. An agent has a fix, and the title sounds right.',
      pr: 'Never send an offer email twice',
      claim: 'Saves `told_at` before sending. If the task runs again, it sees the time and stops.',
      file: 'shop/tasks.py',
      diff: `
 def send_offer(entry_id):
     entry = WaitlistEntry.objects.get(pk=entry_id)
     if entry.status != "offered" or entry.told_at:
         return
+    row = WaitlistEntry.objects.filter(pk=entry_id)
+    row.update(told_at=timezone.now())
     send_mail(
         subject=f"A seat for {entry.event.title}",
         message="It is yours for 30 minutes. Open the app!",
         from_email="tickets@example.com",
         recipient_list=[entry.customer.email],
     )
-    entry.told_at = timezone.now()
-    entry.save(update_fields=["told_at"])
`,
      bug: [5, 6, 13, 14],
      found: 'If `send_mail` fails now, the row already says “told”. The retry sees that and stops. So no email is ever sent.',
      miss: 'That line is the same as before. Think of a day when the email server is down. What does the second try do?',
      questions: [
        { ask: 'The email server is down for one minute. What does Dev notice?', options: [
          { text: 'Nothing at all, until his offer is gone', right: true, why: 'The first try fails, the second one stops early. He loses his turn and never knows that he had one.' },
          { text: 'He gets the email one minute later', why: 'That is what the old order did. Now the second try thinks the work is done.' },
          { text: 'He gets the email twice', why: 'This change does stop doubles. But it pays for that with emails that never go out.' },
        ] },
        { ask: 'And what do **we** see?', options: [
          { text: 'A task that failed 5 times', why: 'Only the first try fails. The second returns early, and that counts as a success.' },
          { text: 'A task that looks fine, and a `told_at` time', right: true, why: 'The retry ends without an error, and the table says he was told. A false “done” is very hard to find later.' },
          { text: 'The offer goes back to waiting', why: 'Nothing changes the status here. Only the clock job does, after 30 minutes.' },
        ] },
      ],
      ask: 'Do we write “done” before or after the thing is really done? What does a retry see in each case?',
    },
  ],
  simulated: 'Celery and its queue are a small copy here, because a browser has no worker process. No real email is sent: the lab keeps it in a list. The transaction, `on_commit` and the rows are real Django.',
  sources: [
    { label: 'Django 5.2: on_commit', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#performing-actions-after-commit' },
    { label: 'Django 5.2: send_mail', url: 'https://docs.djangoproject.com/en/5.2/topics/email/#send-mail' },
    { label: 'Celery: automatic retry', url: 'https://docs.celeryq.dev/en/stable/userguide/tasks.html#automatic-retry-for-known-exceptions' },
    { label: 'Celery: periodic tasks', url: 'https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html#entries' },
    { label: 'Python: SMTPException is an OSError', url: 'https://docs.python.org/3.12/library/smtplib.html#smtplib.SMTPException' },
    { label: 'Django 6.0 release notes: Tasks', url: 'https://docs.djangoproject.com/en/6.0/releases/6.0/' },
  ],
} satisfies Lesson;
