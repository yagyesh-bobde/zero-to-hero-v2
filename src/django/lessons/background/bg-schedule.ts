import type { Lesson } from '../../types';

export default {
  id: 'bg-schedule',
  steps: [
    {
      kind: 'watch',
      title: 'Ben starts an order, and walks away',
      intro: 'While Ben types his card number, the site holds a seat for him. But Ben closes the tab. No request will ever come to tell us.',
      words: [
        ['Cron', 'An old and well-known way to say “run this at these times”. Like an alarm clock for programs.'],
        ['Celery beat', 'The clock of Celery. It does no work itself. When it is time, it puts a task in the queue.'],
      ],
      scenes: [
        { say: 'It is 10:00. Ben’s order is pending, and one seat is held for him. Nobody else can buy it.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer', 'status', 'created'], rows: [{ cells: ['3', 'Ben', 'pending', '10:00'] }, { cells: ['4', 'Asha', 'paid', '10:02'] }] }] },
        { button: 'Nothing happens', say: 'It is 11:00. The order is still pending. Code in a view only runs when a request comes in, and Ben is not coming back.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer', 'status', 'created'], rows: [{ cells: ['3', 'Ben', 'pending', '10:00'], tone: 'drop' }, { cells: ['4', 'Asha', 'paid', '10:02'] }] }, { t: 'note', tone: 'bad', text: 'An empty chair at a sold-out show.' }] },
        { button: 'Add a clock', say: 'So we need something that acts by itself. Every 5 minutes, beat puts a task in the queue. A normal Celery worker picks it up.', view: [{ t: 'flow', nodes: [{ name: 'Celery beat', icon: 'clock', note: 'every 5 minutes' }, { name: 'Queue', icon: 'queue', note: 'cancel unpaid' }, { name: 'Worker', icon: 'worker' }, { name: 'Database', icon: 'db' }], move: { from: 0, to: 1, label: 'time to check' } }] },
        { button: 'The task runs', say: 'The task cancels every order that has been pending for more than 15 minutes. The seat is free again.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer', 'status', 'created'], rows: [{ cells: ['3', 'Ben', 'cancelled', '10:00'], tone: 'changed' }, { cells: ['4', 'Asha', 'paid', '10:02'] }] }] },
        { button: 'Two clocks by accident', say: 'After a deploy, beat runs on two machines. Now every task goes into the queue twice, and two workers do the same job at the same time. For a job that sends emails, people get two.', view: [{ t: 'row', blocks: [{ t: 'stack', name: 'Beat on server 1', items: [{ text: 'time to check' }] }, { t: 'stack', name: 'Beat on server 2', items: [{ text: 'time to check', tone: 'bad' }] }, { t: 'stack', name: 'Queue', items: [{ text: 'cancel unpaid' }, { text: 'cancel unpaid', tone: 'bad' }] }] }] },
      ],
      moral: 'A scheduled job needs a clock (**exactly one beat**), and a plan for the day it runs twice, late, or not at all.',
    },
    {
      kind: 'code',
      title: 'Tell beat what to run, and when',
      intro: 'This file only holds the plan. Nothing in it does the work.',
      file: 'config/celery.py',
      code: `
from celery import Celery
from celery.schedules import crontab

app = Celery("config")
app.conf.timezone = "Asia/Kolkata"

app.conf.beat_schedule = {
    "cancel-unpaid-orders": {
        "task": "gigs.tasks.cancel_unpaid",
        "schedule": crontab(minute="*/5"),
    },
    "morning-report": {
        "task": "gigs.tasks.morning_report",
        "schedule": crontab(minute=0, hour=7),
    },
}
`,
      stops: [
        { line: 5, say: 'Whose 7 o’clock? Celery uses UTC if nobody says anything. In a Django project it takes your `TIME_ZONE` setting. Say it clearly, so the morning report does not come at lunch time.', show: '7:00 in India is 1:30 in UTC' },
        { line: [7, 8], say: 'A dict of jobs. The name on the left is only for people. You will see it in the logs.' },
        { line: 9, say: 'The task to put in the queue, as text: the path of its file, then the function name. One wrong letter here, and the worker says it does not know this task.' },
        { line: 10, say: '`"*/5"` means “every 5th minute”: 0, 5, 10, 15 and so on. What you leave out means “every”. So: every hour, every day.', show: 'as cron text: */5 * * * *' },
        { line: 14, say: 'At minute 0 of hour 7. So once a day, at 7:00.', show: 'as cron text: 0 7 * * *' },
      ],
      more: [{ title: 'How do I read the five stars of cron?', text: 'You will meet the short text form in many tools. The five places are: **minute, hour, day of the month, month, day of the week**. A star means “every”. And how do you start the clock? `celery -A config beat`, one time only, next to as many workers as you like.', code: `# minute hour day month weekday
# */5    *    *   *     *         every 5 minutes
# 0      7    *   *     *         each day at 7:00
# 30     9    *   *     1         Mondays at 9:30`, lang: 'text' }],
    },
    {
      kind: 'code',
      title: 'The job, with a “busy” sign on the door',
      intro: 'Two copies of this job may start at once. The first one hangs a sign in Redis. The second one sees the sign and goes home.',
      words: [['Distributed lock', 'A “busy” sign that all your machines can see, because it hangs in a shared place like Redis.']],
      file: 'gigs/tasks.py',
      code: `
from datetime import timedelta
from celery import shared_task
from django.core.cache import cache
from django.utils import timezone
from gigs.models import Order

LOCK = "lock:cancel-unpaid"


@shared_task
def cancel_unpaid():
    if not cache.add(LOCK, "busy", timeout=300):
        print("somebody else is on it")
        return
    try:
        too_old = timezone.now() - timedelta(minutes=15)
        count = Order.objects.filter(
            status="pending", created_at__lt=too_old
        ).update(status="cancelled")
        print("cancelled:", count)
    finally:
        cache.delete(LOCK)
`,
      stops: [
        { line: 12, say: '`cache.add` saves the key **only if it is not there yet**, and tells you if it worked. Looking and hanging the sign are one single step in Redis, so two workers can’t both win.', show: 'first worker: True, second worker: False' },
        { line: [13, 14], say: 'The sign was already there. No error, no waiting. This copy has nothing to do.' },
        { line: 12, say: 'Look at `timeout=300`. If this worker dies halfway, nobody takes the sign down. After 300 seconds it falls off by itself. Pick a time that is clearly longer than the job takes.' },
        { line: [16, 19], say: 'Now the real work. We do **not** ask “what happened in the last 5 minutes?”. We ask “which orders are too old **now**?”. If the clock was off for two hours, the next run finds them all. (The real job also gives the seats back, in the same transaction. We left that out to keep it short.)' },
        { line: [21, 22], say: '`finally` runs also when the work fails. Take the sign down, so the next run can start.' },
      ],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'old = timezone.now() - timedelta(minutes=20)\nOrder.objects.filter(pk=3).update(created_at=old)\ncancel_unpaid()\n\ncache.add(LOCK, "busy", timeout=300)\ncancel_unpaid()' },
      output: `
cancelled: 1
somebody else is on it
`,
      more: [
        { title: 'Can I trust this lock with money?', text: 'No. If the job is slower than the timeout, the sign falls off while the job is still busy, and a second copy starts. So use such a lock to **save work**, not to keep data right. Here the data is safe without it: `status="pending"` in the filter means that a second run finds nothing to cancel. For money, use a row lock or a unique row in the database.' },
        { title: 'Could I take down somebody else’s sign?', text: 'Yes. Your sign falls off, another worker hangs up a new one, and then your `finally` deletes **theirs**. The fix is to write your own random text on the sign, and only delete it if that text is still there. Redis can do that check and the delete in one step. The Python package for Redis has a ready-made lock that does this.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Think about the clock, and about what can go wrong.',
      questions: [
        { ask: 'You want a report once a day at 7. You write `crontab(hour=7)`. How often does it run?', options: [
          { text: 'Once a day, at 7:00', why: 'It looks like that. But the minute is left out, and what you leave out means “every”.' },
          { text: '60 times a day, from 7:00 to 7:59', right: true, why: 'Every minute of hour 7. The boss gets 60 emails. Write `crontab(minute=0, hour=7)`.' },
          { text: 'Every 7 hours', why: 'That would be `hour="*/7"`. A plain number is a time on the clock.' },
        ] },
        { ask: 'The lock has `timeout=60`. Today there is a lot to do, and the job takes 3 minutes. Beat starts it every minute. What happens?', options: [
          { text: 'The sign stays up until the job is done', why: 'Redis does not know about your job. It only counts the seconds.' },
          { text: 'After 60 seconds the first copy is stopped', why: 'The timeout is only about the sign. The first copy does not even notice that it is gone.' },
          { text: 'Two or three copies run at the same time', right: true, why: 'The sign falls off after 60 seconds, and the next copy gets in. Now they slow each other down, so tomorrow it is even worse.' },
        ] },
        { ask: 'Someone removes the timeout: `cache.add(LOCK, "busy", timeout=None)`. That night the machine loses power in the middle of the job. What about the next days?', options: [
          { text: 'The job never runs again, and there is no error', right: true, why: 'The sign hangs there for ever, and each new copy goes home politely. This is a very quiet kind of broken. Every lock needs an end time.' },
          { text: 'The `finally` part takes the sign down', why: 'With no power, no code runs. Not even `finally`.' },
          { text: 'The next run sees that the old worker is dead', why: 'The sign only says “busy”. It does not say who hung it there, or if they are still alive.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'One report a day, even with two clocks',
      intro: 'Here the sign has another use. We leave it up on purpose, with the date on it. Whoever comes second on the same day does nothing.',
      template: `
from celery import shared_task
from django.core.cache import cache
from django.core.mail import send_mail

@shared_task
def morning_report(day):
    key = f"report-sent:{{{1}}}"
    first = cache.{{2}}(
        key, "yes", {{3}}=60 * 60 * 24
    )
    if not first:
        return "already sent"
    send_mail("Sales", f"Report for {day}",
              "site@example.com", ["boss@example.com"])
    return "sent"
`,
      gaps: [
        { answer: 'day', hint: 'Tomorrow’s report must not be stopped by today’s sign. What makes them different?', wrong: '"today"', tips: [[/^["']/, 'With quotes it is the same text every day. Use the name from the function’s brackets.']] },
        { answer: 'add', hint: 'Save it only if it is not there yet, and say if that worked.', wrong: 'set', tips: [[/^set$/, '`set` always writes, and it gives back `None`. So nobody can tell who was first.'], [/^get_or_set$/, 'That gives you the value, not “were you first?”.']] },
        { answer: 'timeout', hint: 'After a day Redis may forget it. What is the name for that?', wrong: 'ttl', tips: [[/^(ttl|expires?|ex)$/i, 'Right idea, and Redis uses such words. Django calls it `timeout`.']] },
      ],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'print("beat 1:", morning_report("2030-05-03"))\nprint("beat 2:", morning_report("2030-05-03"))\nprint("next day:", morning_report("2030-05-04"))' },
      checks: `
from django.core import mail

@check("Two clocks, one email")
def _():
    eq(morning_report("2030-05-03"), "sent")
    eq(morning_report("2030-05-03"), "already sent")
    eq(len(mail.outbox), 1)

@check("The next day gets its own report")
def _():
    morning_report("2030-05-03")
    eq(morning_report("2030-05-04"), "sent")
    eq([m.body for m in mail.outbox], ["Report for 2030-05-03", "Report for 2030-05-04"])

@check("Redis can forget the sign after a day")
def _():
    import time
    morning_report("2030-05-03")
    time.sleep(60 * 60 * 24 + 1)
    eq(cache.get("report-sent:2030-05-03"), None)
`,
      done: 'Good enough for a report. But a cache can be emptied, and then a second email goes out. And if sending fails, the sign is already up, so that day has no report. If twice is **really** bad, use a unique row in the database, like in the last lesson.',
    },
    {
      kind: 'write',
      title: 'Take finished shows off the site',
      intro: 'Write `close_finished()`. It hides every published show that has already started. Last night the workers were off for two hours, and those shows must be found too. Use the lock, so only one copy works.',
      starter: `
from celery import shared_task
from django.core.cache import cache
from django.utils import timezone
from gigs.models import Event

LOCK = "lock:close-finished"


@shared_task
def close_finished():
    # 1. Take LOCK. If somebody has it, return 0.
    # 2. Set is_published to False for shows that have started.
    # 3. Give the lock back, even if step 2 fails.
    #    Return how many shows you closed.
    pass
`,
      answer: `
from celery import shared_task
from django.core.cache import cache
from django.utils import timezone
from gigs.models import Event

LOCK = "lock:close-finished"


@shared_task
def close_finished():
    if not cache.add(LOCK, "busy", timeout=300):
        return 0
    try:
        return Event.objects.filter(
            is_published=True, starts_at__lt=timezone.now()
        ).update(is_published=False)
    finally:
        cache.delete(LOCK)
`,
      hints: ['Three parts: `if not cache.add(...)`, then `try:` with the work, then `finally:` to take the sign down.', 'Don’t think in “the last 5 minutes”. Ask for all shows that are published **and** whose `starts_at` is before now.', '`Event.objects.filter(is_published=True, starts_at__lt=timezone.now()).update(is_published=False)` gives back how many rows it changed. That is the number you return.'],
      tips: [[/timeout\s*=\s*None/, 'With `None` the lock stays for ever if this worker dies. Give it a number of seconds.'], [/new Date|Date\.now/, 'That is JS. Use `timezone.now()`.']],
      lab: { file: 'gigs/tasks.py', django: true, demo: 'print("closed:", close_finished())\nprint("closed the second time:", close_finished())\nshow(Event.objects.filter(is_published=False), "Shows that are hidden now")' },
      checks: `
import time
from datetime import timedelta
from unittest.mock import patch

@check("An old show is hidden, and shows in the future stay")
def _():
    eq(close_finished(), 1, "Only Winter Warmup is over.")
    eq(Event.objects.get(title="Winter Warmup").is_published, False)
    eq(Event.objects.filter(is_published=True).count(), 6)
    eq(close_finished(), 0, "The second run has nothing left to close. Count only shows that were still published.")

@check("After two hours without workers, it finds all it missed")
def _():
    now = timezone.now()
    Event.objects.filter(pk=1).update(starts_at=now - timedelta(minutes=1))
    Event.objects.filter(pk=3).update(starts_at=now - timedelta(minutes=110))
    close_finished()
    left = Event.objects.filter(pk__in=[1, 3], is_published=True).count()
    eq(left, 0, "Two shows started while the workers were off, and they are still on sale.")

@check("If another copy has the lock, this one changes nothing")
def _():
    cache.add("lock:close-finished", "busy", timeout=300)
    eq(close_finished(), 0)
    eq(Event.objects.get(title="Winter Warmup").is_published, True)
    ok(cache.get("lock:close-finished") == "busy", "You took down the sign of the other copy. Only delete the lock if you got it yourself.")

@check("It gives the lock back, so the next run can work")
def _():
    close_finished()
    ok(cache.get("lock:close-finished") is None, "The lock is still there. Delete it when the work is done.")

@check("If the work fails, the lock is still given back")
def _():
    from django.db.models import Model, QuerySet
    def broken(*args, **kwargs):
        raise RuntimeError("the database is down")
    with patch.object(QuerySet, "update", broken), patch.object(Model, "save", broken):
        try:
            close_finished()
        except RuntimeError:
            pass
    ok(cache.get("lock:close-finished") is None, "The work failed, and the lock is still there. Put the delete in a finally block.")

@check("If the machine dies halfway, the lock goes away by itself")
def _():
    with patch.object(type(cache._connections[cache._alias]), "delete", lambda *a, **k: True):
        close_finished()
        ok(cache.get("lock:close-finished") is not None, "I looked for the lock during the work and it was not there. Take it with cache.add(LOCK, ...).")
        time.sleep(60 * 60 * 24)
        ok(cache.get("lock:close-finished") is None, "A day later the lock still hangs there. Give cache.add a timeout.")
`,
      wrong: [
        { code: 'from datetime import timedelta\nfrom celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    if not cache.add(LOCK, "busy", timeout=300):\n        return 0\n    now = timezone.now()\n    try:\n        return Event.objects.filter(is_published=True, starts_at__lt=now, starts_at__gte=now - timedelta(minutes=5)).update(is_published=False)\n    finally:\n        cache.delete(LOCK)\n', why: 'only looks at the last 5 minutes' },
        { code: 'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    if not cache.add(LOCK, "busy", timeout=300):\n        return 0\n    return Event.objects.filter(is_published=True, starts_at__lt=timezone.now()).update(is_published=False)\n', why: 'never gives the lock back' },
        { code: 'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    try:\n        if not cache.add(LOCK, "busy", timeout=300):\n            return 0\n        return Event.objects.filter(is_published=True, starts_at__lt=timezone.now()).update(is_published=False)\n    finally:\n        cache.delete(LOCK)\n', why: 'takes down the sign of another copy' },
        { code: 'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    if not cache.add(LOCK, "busy", timeout=None):\n        return 0\n    try:\n        return Event.objects.filter(is_published=True, starts_at__lt=timezone.now()).update(is_published=False)\n    finally:\n        cache.delete(LOCK)\n', why: 'a lock with no end time' },
        { code: 'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    if not cache.add(LOCK, "busy", timeout=300):\n        return 0\n    try:\n        return Event.objects.filter(starts_at__lt=timezone.now()).update(is_published=False)\n    finally:\n        cache.delete(LOCK)\n', why: 'counts shows that were already hidden' },
        { code: 'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    if not cache.add(LOCK, "busy", timeout=300):\n        return 0\n    count = Event.objects.filter(is_published=True, starts_at__lt=timezone.now()).update(is_published=False)\n    cache.delete(LOCK)\n    return count\n', why: 'keeps the lock when the work fails' },
      ],
      alsoRight: [
        'from celery import shared_task\nfrom django.core.cache import cache\nfrom django.utils import timezone\nfrom gigs.models import Event\n\nLOCK = "lock:close-finished"\n\n\n@shared_task\ndef close_finished():\n    got_it = cache.add(LOCK, 1, 600)\n    if not got_it:\n        return 0\n    count = 0\n    try:\n        for event in Event.objects.filter(is_published=True):\n            if event.starts_at <= timezone.now():\n                event.is_published = False\n                event.save(update_fields=["is_published"])\n                count += 1\n    finally:\n        cache.delete(LOCK)\n    return count\n',
      ],
      done: 'It can run late, twice, or after a bad night, and the result is right each time. That is what you want from every scheduled job.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Some guests got the same reminder twice, because two workers ran the job together. An agent added a lock.',
      pr: 'Stop double reminders with a Redis lock',
      claim: 'Only one worker can send reminders now. The lock ends by itself after 10 minutes, so it can’t get stuck.',
      file: 'gigs/tasks.py',
      diff: `
 @shared_task
 def send_reminders():
-    for order in orders_to_remind():
-        remind(order)
+    if cache.get("lock:reminders"):
+        return
+    cache.set("lock:reminders", "busy", timeout=600)
+    try:
+        for order in orders_to_remind():
+            remind(order)
+    finally:
+        cache.delete("lock:reminders")
`,
      bug: [5, 6, 7],
      found: 'Looking for the lock and taking it are two steps. Between them, a second worker can look too. Both see no lock, and both go on.',
      miss: 'That line is fine. Think of two workers that start in the same moment, and run them line by line, taking turns.',
      questions: [
        { ask: 'Two beats put this task in the queue at 9:00:00. What do the guests notice?', options: [
          { text: 'Two reminders, on some days', right: true, why: 'Both workers start at once, so both can look before one of them writes. It does not happen each time, and that makes it hard to find.' },
          { text: 'One reminder, the lock works', why: 'It works when the second worker comes a little later. The bug is about the ones that come together.' },
          { text: 'No reminder at all', why: 'That happens when a lock is never given back. This one is deleted, and has a timeout.' },
        ] },
        { ask: 'What is the smallest fix?', options: [
          { text: '`if not cache.add("lock:reminders", "busy", timeout=600): return`', right: true, why: 'One step that looks and takes. Redis lets only one worker win.' },
          { text: 'Wait a second between `get` and `set`', why: 'That makes the gap bigger. Even more workers can slip through.' },
          { text: 'Call `cache.get` a second time after `cache.set`', why: 'Both workers now see a lock there. Neither knows if it is its own.' },
        ] },
      ],
      ask: 'Is taking the lock **one** step, and does it still end if the worker dies?',
    },
  ],
  simulated: 'Nothing really ticks on this page. There is no beat and no Redis: you or the lab call the task by hand. Celery is a small stand-in, and the lock lives in Django’s in-memory cache, which has the same `add` and `delete`. The code, the clock settings and the database queries are what you would write for real.',
  sources: [
    { label: 'Celery: periodic tasks', url: 'https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html' },
    { label: 'Celery: crontab schedules', url: 'https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html#crontab-schedules' },
    { label: 'Django 5.2: cache.add', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#basic-usage' },
    { label: 'Redis: distributed locks', url: 'https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/' },
  ],
} satisfies Lesson;
