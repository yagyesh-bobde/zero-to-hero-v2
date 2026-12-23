import type { Lesson } from '../../types';

export default {
  id: 'bg-celery',
  steps: [
    {
      kind: 'watch',
      title: 'Asha pays, and then she waits',
      intro: 'After a sale the site must save the order, make a PDF ticket and send an email. Who should wait for all that?',
      words: [
        ['Task', 'One piece of work to do later, like “send the ticket for order 8”.'],
        ['Task queue', 'A waiting line of tasks. The web server puts them in, and other programs take them out.'],
        ['Celery', 'The most used task queue tool for Django. It gives you the line, and the programs that do the work.'],
        ['Broker', 'The program that holds the line. Often that is Redis.'],
      ],
      scenes: [
        { say: 'Here everything happens inside the request. The order is saved in 20 ms. Asha could have her answer now.', view: [{ t: 'timeline', lanes: ['Web server', 'Asha’s phone'], shared: 'Time', rows: [{ lane: 1, text: 'Taps Pay', value: '0 s' }, { lane: 0, text: 'Saves the order', value: '0.02 s', tone: 'good' }] }] },
        { button: 'Do the rest', say: 'But the PDF takes 3 seconds and the email takes 2. Asha looks at a spinner. If the mail server is down, she even gets an error, for an order that is fine.', view: [{ t: 'timeline', lanes: ['Web server', 'Asha’s phone'], shared: 'Time', rows: [{ lane: 1, text: 'Taps Pay', value: '0 s' }, { lane: 0, text: 'Saves the order', value: '0.02 s', tone: 'good' }, { lane: 0, text: 'Makes the PDF', value: '3 s', tone: 'warn' }, { lane: 0, text: 'Sends the email', value: '5 s', tone: 'warn' }, { lane: 1, text: '“Thank you!”', value: '5 s', tone: 'bad' }] }] },
        { button: 'Write a note instead', say: 'Now the web server only writes a short note: “send the ticket for order 8”. It puts the note in a queue. That takes about 1 ms.', view: [{ t: 'flow', nodes: [{ name: 'Web server', icon: 'server', note: 'saved order 8' }, { name: 'Queue in Redis', icon: 'queue', note: '1 note' }, { name: 'Celery worker', icon: 'worker', note: 'free' }], move: { from: 0, to: 1, label: 'send ticket 8' } }] },
        { button: 'Answer Asha', say: 'Asha gets her “Thank you!” right away. The slow work has not even started, and she does not have to know.', view: [{ t: 'row', blocks: [{ t: 'screen', title: 'Thank you, Asha!', kind: 'message', lines: ['Your ticket is on its way', 'to asha@example.com'] }, { t: 'stack', name: 'Queue in Redis', items: [{ text: 'send ticket 8' }] }] }] },
        { button: 'A worker takes the note', say: 'A Celery worker is **another program**, often on another machine. It runs your same Django code, but it never talks to phones. It takes notes out of the queue and does the work.', view: [{ t: 'flow', nodes: [{ name: 'Queue in Redis', icon: 'queue', note: 'empty' }, { name: 'Celery worker', icon: 'worker', note: 'PDF, then email' }, { name: 'Asha’s inbox', icon: 'mail', note: '1 new', tone: 'good' }], move: { from: 1, to: 2, label: 'your ticket', tone: 'good' } }] },
      ],
      moral: 'In the request, do only what the person needs **right now**. Everything else goes into the queue as a short note.',
    },
    {
      kind: 'code',
      title: 'A task is a function with a label',
      intro: 'Put `@shared_task` on a function, and you can send it to the queue. Tasks live in a file called `tasks.py` in your app, so Celery can find them.',
      file: 'gigs/tasks.py',
      code: `
from celery import shared_task
from django.core.mail import send_mail
from gigs.models import Order


@shared_task
def send_ticket(order_id):
    order = Order.objects.get(pk=order_id)
    print("worker: writing to", order.customer.email)
    send_mail(
        subject=f"Your ticket for {order.event.title}",
        message="See you there!",
        from_email="tickets@example.com",
        recipient_list=[order.customer.email],
    )


def order_paid(order_id):
    Order.objects.filter(pk=order_id).update(status="paid")
    send_ticket.delay(order_id)
    print("web server: thank you!")
`,
      stops: [
        { line: 6, say: 'This decorator turns the function into a Celery task. The function itself stays the same, and gets a few new abilities, like `.delay`.' },
        { line: 7, say: 'The task gets the **id** of the order, not the order itself. The note in the queue is JSON text, so it can only hold plain things: numbers, text, lists, dicts.', show: 'the note: send_ticket, args [3]' },
        { line: 8, say: 'The worker reads the order from the database when it starts. So it sees how the order looks **now**, not how it looked when the note was written.', show: 'order.customer.email = "ben@example.com"' },
        { line: [10, 15], say: '`send_mail` is Django’s own function. It can take seconds, or fail. Here nobody is waiting for it.' },
        { line: 19, say: 'This part runs in the web server. First save, so the worker can find the change.' },
        { line: 20, say: '`.delay(...)` means “put this in the queue, and go on”. It does **not** run the function. It gives back a receipt, not the result.', show: 'queue: 1 task' },
        { line: 21, say: 'The answer goes out before the email. Look at the order of the printed lines below.' },
      ],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'order_paid(3)\n\nimport celery\ncelery.run_all()' },
      output: `
web server: thank you!
worker: writing to ben@example.com
`,
      more: [
        { title: 'What do I have to set up in a real project?', text: 'A small `config/celery.py` file, one setting that says where the broker is, and one more program to start next to your web server. If nobody starts the worker, the notes pile up and nothing happens.', code: `# config/celery.py
import os
from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
app = Celery("config")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

# config/__init__.py
from .celery import app as celery_app

# config/settings.py
CELERY_BROKER_URL = "redis://127.0.0.1:6379/0"

# in a second terminal:
# celery -A config worker` },
        { title: 'Doesn’t Django have its own tasks now?', text: 'Django 6.0 added `django.tasks`, a shared way to write a task and put it in line. But Django has no worker for a live site. You still need another program, like Celery, to do the work. In Django 5.2 it is not there at all.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Same `send_ticket` task as before.',
      questions: [
        { ask: 'Somebody writes `send_ticket(8)` in the view, without `.delay`. What happens?', options: [
          { text: 'The email is sent right there, and the person waits', right: true, why: 'Without `.delay` it is a normal function call. Nothing goes into the queue. It works, so this slip is hard to notice.' },
          { text: 'It goes into the queue, `@shared_task` sees to that', why: 'The label only makes `.delay` possible. A plain call still runs the function on the spot.' },
          { text: 'An error, tasks can only be called with `.delay`', why: 'Plain calls are allowed. That is handy in tests, and a trap in views.' },
        ] },
        { ask: 'What about `send_ticket.delay(order)`, with the whole order?', options: [
          { text: 'It works, and saves the worker a query', why: 'It would be nice, but the note has to become text first. A Django object can’t.' },
          { text: 'An error: the order can’t be turned into JSON', right: true, why: 'Send `order.id`. It is also safer: the order may change before a worker gets to the note.' },
          { text: 'The worker gets a copy without the customer', why: 'It never gets that far. The web server already fails while it writes the note.' },
        ] },
        { ask: 'After a deploy, nobody started the Celery worker. Asha buys a ticket. What does she notice?', options: [
          { text: 'The Pay button gives an error', why: 'The web server only needs the broker, and Redis is running. It writes its note and is happy.' },
          { text: 'It works, but her email never comes', right: true, why: 'The notes wait in the queue. When a worker starts, it does them all. So when people say “no emails since this morning”, first check that a worker is running.' },
          { text: 'It works, the web server does the task itself', why: 'The web server never takes notes out of the queue. That is the worker’s job.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Tell people their order is cancelled',
      intro: 'The change is in a transaction. Remember “After the commit”: a note that goes out too early can talk about something that never got saved.',
      template: `
from celery import shared_task
from django.core.mail import send_mail
from django.db import transaction
from gigs.models import Order

@{{1}}
def tell_customer(order_id):
    order = Order.objects.get(pk=order_id)
    send_mail("Cancelled", f"Order {order.id} is {order.status}.",
              "tickets@example.com", [order.customer.email])

def cancel_order(order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)
        order.status = "cancelled"
        order.save(update_fields=["status"])
        transaction.{{2}}(
            lambda: tell_customer.{{3}}({{4}})
        )
`,
      gaps: [
        { answer: 'shared_task', hint: 'The label that makes it a task. It is imported at the top.', wrong: 'transaction.atomic', tips: [[/^@/, 'The @ is already there.'], [/^task$/, 'Nearly. Look at the first import line.']] },
        { answer: 'on_commit', hint: 'Only when the change is really saved.', wrong: 'atomic', tips: [[/^commit$/, 'You want to say “when it has committed, do this”.']] },
        { answer: 'delay', hint: 'Put it in the queue, don’t run it here.', wrong: 'run', tips: [[/^(run|call|send|start)$/, 'The word says that the work happens later.'], [/^apply_async$/, 'That is real Celery too, but it wants its values in a list. Use the short one.']] },
        { answer: 'order.id', hint: 'The note is text. Send something small that lets the worker find the order.', wrong: 'order', tips: [[/^order$/, 'A whole order does not fit in a JSON note. Send only its id.'], [/^["']/, 'No quotes. You want the value.']] },
      ],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'import celery\nfrom django.core import mail\n\ncancel_order(4)\nprint("in the queue:", len(celery.queue), "| emails sent:", len(mail.outbox))\ncelery.run_all()\nprint("in the queue:", len(celery.queue), "| emails sent:", len(mail.outbox))\nprint(mail.outbox[0].to, mail.outbox[0].body)' },
      checks: `
import celery
from django.core import mail

@check("The email waits in the queue, and is not sent in the request")
def _():
    cancel_order(4)
    eq(len(mail.outbox), 0, "The email was sent during the request.")
    ok(len(celery.queue) == 1, f"There are {len(celery.queue)} tasks in the queue. It should be 1.")

@check("The worker sends Ben one email")
def _():
    cancel_order(4)
    celery.run_all()
    eq([m.to for m in mail.outbox], [["ben@example.com"]])
    eq(mail.outbox[0].body, "Order 4 is cancelled.")

@check("If the change is undone, no email goes out")
def _():
    try:
        with transaction.atomic():
            cancel_order(4)
            raise ValueError("something else went wrong")
    except ValueError:
        pass
    eq(len(celery.queue), 0, "The order was not cancelled after all, but the task is in the queue.")
`,
      done: 'Save, commit, then the note. Since Celery 5.4 there is a short form of this line in Django projects: `tell_customer.delay_on_commit(order.id)`. You can try it here too.',
    },
    {
      kind: 'write',
      title: 'Move the slow loop out of the request',
      intro: 'A button for staff sends a reminder to everybody who paid for a show. With 300 guests, that request takes ten minutes. Make a task that mails **one** order, and put one task in the queue for each paid order.',
      starter: `
from django.core.mail import send_mail
from gigs.models import Order


def remind_guests(event_id):
    # Return how many reminders are on their way.
    orders = Order.objects.filter(event_id=event_id, status="paid")
    for order in orders:
        send_mail(
            "See you soon", "Your show is tomorrow!",
            "tickets@example.com", [order.customer.email],
        )
    return len(orders)
`,
      answer: `
from celery import shared_task
from django.core.mail import send_mail
from gigs.models import Order


@shared_task
def send_reminder(order_id):
    order = Order.objects.get(pk=order_id)
    send_mail(
        "See you soon", "Your show is tomorrow!",
        "tickets@example.com", [order.customer.email],
    )


def remind_guests(event_id):
    orders = Order.objects.filter(event_id=event_id, status="paid")
    for order in orders:
        send_reminder.delay(order.id)
    return len(orders)
`,
      hints: ['You need two functions: the task `send_reminder(order_id)`, and `remind_guests`, which only fills the queue.', 'Move the `send_mail` part into the task. The task first gets the order by its id.', 'Import the label with `from celery import shared_task`. In the loop, write `send_reminder.delay(order.id)`.'],
      tips: [[/\.delay\(\s*order\s*\)/, 'The whole order does not fit in a note. Send `order.id`.'], [/setTimeout|async function|=>/, 'That is JS. In Python, put `@shared_task` above a function and call it with `.delay(...)`.']],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'import celery\nfrom django.core import mail\n\nprint("reminders on their way:", remind_guests(3))\nprint("emails sent before the worker starts:", len(mail.outbox))\ncelery.run_all()\nprint("emails sent after:", [m.to[0] for m in mail.outbox])' },
      checks: `
import celery
from django.core import mail

@check("The button answers at once: no email is sent in the request")
def _():
    eq(remind_guests(3), 2, "Show 3 has 2 paid orders.")
    ok(len(mail.outbox) == 0, f"{len(mail.outbox)} emails were sent while the staff member was waiting. Use .delay(...) in the loop.")

@check("There is one task for each paid order")
def _():
    remind_guests(3)
    ok(len(celery.queue) == 2, f"There are {len(celery.queue)} tasks in the queue for 2 paid orders. One task each means one bad address can’t stop the others.")

@check("Ben and Chloe each get one email")
def _():
    remind_guests(3)
    celery.run_all()
    eq(sorted(m.to[0] for m in mail.outbox), ["ben@example.com", "chloe@example.com"])

@check("People who did not pay get nothing")
def _():
    eq(remind_guests(1), 1, "Show 1 has 1 paid order and 1 that is still pending.")
    celery.run_all()
    eq([m.to[0] for m in mail.outbox], ["asha@example.com"])
`,
      wrong: [
        { code: 'from celery import shared_task\nfrom django.core.mail import send_mail\nfrom gigs.models import Order\n\n\n@shared_task\ndef send_reminder(order_id):\n    order = Order.objects.get(pk=order_id)\n    send_mail("See you soon", "Tomorrow!", "tickets@example.com", [order.customer.email])\n\n\ndef remind_guests(event_id):\n    orders = Order.objects.filter(event_id=event_id, status="paid")\n    for order in orders:\n        send_reminder(order.id)\n    return len(orders)\n', why: 'calls the task like a normal function' },
        { code: 'from celery import shared_task\nfrom django.core.mail import send_mail\nfrom gigs.models import Order\n\n\n@shared_task\ndef send_reminder(order):\n    send_mail("See you soon", "Tomorrow!", "tickets@example.com", [order.customer.email])\n\n\ndef remind_guests(event_id):\n    orders = Order.objects.filter(event_id=event_id, status="paid")\n    for order in orders:\n        send_reminder.delay(order)\n    return len(orders)\n', why: 'sends the whole order' },
        { code: 'from celery import shared_task\nfrom django.core.mail import send_mail\nfrom gigs.models import Order\n\n\n@shared_task\ndef send_all(event_id):\n    for order in Order.objects.filter(event_id=event_id, status="paid"):\n        send_mail("See you soon", "Tomorrow!", "tickets@example.com", [order.customer.email])\n\n\ndef remind_guests(event_id):\n    send_all.delay(event_id)\n    return Order.objects.filter(event_id=event_id, status="paid").count()\n', why: 'one big task for everybody' },
      ],
      alsoRight: [
        'from celery import shared_task\nfrom django.core.mail import send_mail\nfrom gigs.models import Order\n\n\n@shared_task\ndef send_reminder(email):\n    send_mail("See you soon", "Your show is tomorrow!", "tickets@example.com", [email])\n\n\ndef remind_guests(event_id):\n    paid = Order.objects.filter(event_id=event_id, status="paid")\n    emails = list(paid.values_list("customer__email", flat=True))\n    for email in emails:\n        send_reminder.delay(email)\n    return len(emails)\n',
        'from celery import shared_task\nfrom django.core.mail import send_mail\nfrom gigs.models import Order\n\n\n@shared_task\ndef send_reminder(order_id):\n    order = Order.objects.select_related("customer").get(pk=order_id)\n    send_mail("See you soon", "Your show is tomorrow!", "tickets@example.com", [order.customer.email])\n\n\ndef remind_guests(event_id):\n    count = 0\n    for order_id in Order.objects.filter(event_id=event_id, status="paid").values_list("id", flat=True):\n        send_reminder.apply_async(args=[order_id])\n        count += 1\n    return count\n',
      ],
      done: 'The button now answers at once. And if one email fails, the other 299 still go out.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Making a PDF ticket takes 3 seconds. An agent moved it to Celery.',
      pr: 'Make PDF tickets in the background',
      claim: 'The slow PDF work now runs in a Celery worker, so the page is fast again.',
      file: 'gigs/views.py',
      diff: `
 @require_POST
 def make_ticket(request, order_id):
     order = get_object_or_404(
         Order, pk=order_id, customer=request.customer
     )
-    url = build_pdf(order.id)
+    job = build_pdf.delay(order.id)
+    url = job.get()
     return JsonResponse({"url": url})
`,
      bug: [8],
      found: '`job.get()` means “wait here until the worker is done”. So the request waits for the PDF after all.',
      miss: 'That line is fine. Go through the view and ask at each line: how long does the person wait here?',
      questions: [
        { ask: 'What does the customer notice on a busy evening, with 200 tasks in the queue?', options: [
          { text: 'The page is slower than before', right: true, why: 'Now they wait for the 3 seconds of work **and** for everybody who is ahead of them in the queue.' },
          { text: 'The page is fast, and the link works a bit later', why: 'That was the plan. But `.get()` holds the answer back until the PDF exists.' },
          { text: 'The page is as fast as with an empty queue', why: 'The task has to wait for its turn, and the page waits with it.' },
        ] },
        { ask: 'What should the view do instead?', options: [
          { text: 'Answer “we are making it”, and email the link when it is ready', right: true, why: 'The app could also ask again every few seconds. Either way, the request does not wait for the worker.' },
          { text: 'Start more Celery workers', why: 'The queue gets shorter, but each person still waits for the whole PDF.' },
          { text: 'Give `.get()` a timeout of 30 seconds', why: 'Then people wait up to 30 seconds, and after that they get an error.' },
        ] },
      ],
      ask: 'After `.delay()`, does the request go on, or does it sit and wait for the result?',
    },
  ],
  simulated: 'A browser tab has no Redis and no second program. So `celery` here is a small stand-in with the same names: your tasks wait in a list, and then the lab plays the worker. Django, the database and the emails (kept in a list) are real Django.',
  sources: [
    { label: 'Celery: first steps with Django', url: 'https://docs.celeryq.dev/en/stable/django/first-steps-with-django.html' },
    { label: 'Celery: tasks', url: 'https://docs.celeryq.dev/en/stable/userguide/tasks.html' },
    { label: 'Celery: calling a task and getting results', url: 'https://docs.celeryq.dev/en/stable/getting-started/first-steps-with-celery.html#keeping-results' },
    { label: 'Django 6.0: the new tasks framework', url: 'https://docs.djangoproject.com/en/6.0/topics/tasks/' },
  ],
} satisfies Lesson;
