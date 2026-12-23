import type { Lesson } from '../../types';
import { inputsFile } from './fin-api';
import { modelsFile } from './fin-model';
import { expiryFile, ordersFile, urlsFile, viewsFile } from './fin-offer';
import { servicesFile, tasksFile } from './fin-task';

const feature = {
  'shop/services.py': servicesFile, 'shop/orders.py': ordersFile, 'shop/expiry.py': expiryFile, 'shop/tasks.py': tasksFile,
  'shop/views.py': viewsFile, 'shop/inputs.py': inputsFile, 'shop/models.py': modelsFile, 'config/urls.py': urlsFile,
};
const testTop = `
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from gigs.models import Event
from shop.models import WaitlistEntry
from shop.orders import NoOffer, take_offer
from shop.services import offer_next_seat


class OfferTests(TestCase):
    def setUp(self):
        # One free seat. Dev joined first, then Asha.
        Event.objects.filter(pk=2).update(seats_left=1)
        self.dev = WaitlistEntry.objects.create(
            event_id=2, customer_id=4
        )
        self.asha = WaitlistEntry.objects.create(
            event_id=2, customer_id=1
        )

`;
const first = `    def test_first_in_line_gets_the_seat(self):
        entry = offer_next_seat(2)
        self.assertEqual(entry, self.dev)
`;
const once = `    def test_one_seat_is_offered_once(self):
        offer_next_seat(2)
        self.assertIsNone(offer_next_seat(2))
`;
const late = `    def test_after_31_minutes_it_is_too_late(self):
        self.dev.status = "offered"
        self.dev.offered_at = timezone.now() - timedelta(minutes=31)
        self.dev.save()
        with self.assertRaises(NoOffer):
            take_offer(2, 4)
`;

export default {
  id: 'fin-test',
  steps: [
    {
      kind: 'watch',
      title: 'Green does not mean right',
      intro: 'The feature is built. Now you prove it. First look at two tests for the same thing. Both are green today.',
      scenes: [
        { say: 'The rule: the first in line gets the seat. Dev joined before Asha. Here are two tests for it.', view: [{ t: 'compare', sides: [{ title: 'Test A', blocks: [{ t: 'code', text: 'entry = offer_next_seat(2)\nself.assertIsNotNone(entry)' }] }, { title: 'Test B', blocks: [{ t: 'code', text: 'entry = offer_next_seat(2)\nself.assertEqual(entry, self.dev)' }] }] }] },
        { button: 'Run them', say: 'Both pass. If you only look at the colour, they are equally good.', view: [{ t: 'compare', sides: [{ title: 'Test A', tone: 'good', blocks: [{ t: 'out', text: 'OK' }] }, { title: 'Test B', tone: 'good', blocks: [{ t: 'out', text: 'OK' }] }] }] },
        { button: 'Break the code on purpose', say: 'Now add two small minus signs to the code. The line is sorted the wrong way round, so the **last** person gets the seat.', view: [{ t: 'code', file: 'shop/services.py', text: '# before\nwaiting.order_by("created_at", "id").first()\n\n# now, with a bug\nwaiting.order_by("-created_at", "-id").first()', on: 5 }] },
        { button: 'Run them again', say: 'Test A is still green. Somebody got the seat, and it never asked who. Test B is red, and it tells you what is wrong.', view: [{ t: 'compare', sides: [{ title: 'Test A', tone: 'bad', blocks: [{ t: 'out', text: 'OK' }] }, { title: 'Test B', tone: 'good', blocks: [{ t: 'out', text: 'FAILED\nThis is Asha’s entry,\nnot Dev’s.', tone: 'bad' }] }] }] },
      ],
      moral: 'A test is worth something only if it **turns red when the code is wrong**. So break the code on purpose, and look.',
    },
    {
      kind: 'code',
      title: 'One test, from the cancel to the task',
      intro: 'This test follows one story: Dev waits, Ben cancels, Dev is told once. It covers three files, but it only looks at what comes out.',
      file: 'shop/tests.py',
      code: `
from unittest.mock import patch

from django.test import TestCase

from gigs.models import Event
from shop.models import WaitlistEntry
from shop.orders import cancel_order


class CancelTests(TestCase):
    def setUp(self):
        self.dev = WaitlistEntry.objects.create(
            event_id=2, customer_id=4
        )

    @patch("shop.services.send_offer.delay")
    def test_cancel_tells_the_first_in_line(self, delay):
        with self.captureOnCommitCallbacks(execute=True):
            cancel_order(7)
        self.dev.refresh_from_db()
        self.assertEqual(self.dev.status, "offered")
        event = Event.objects.get(pk=2)
        self.assertEqual(event.seats_left, 1)
        delay.assert_called_once_with(self.dev.id)
`,
      stops: [
        { line: [11, 14], say: 'Set the scene. Dev waits for Loud Fridays. The show and Ben’s order 7 are in this lab already. In your own project a test starts with empty tables, so you make those rows here too.', show: 'Dev: waiting' },
        { line: 16, say: 'No real queue in a test. `patch` swaps `send_offer.delay` for a mock, in the place where our code uses it.' },
        { line: 18, say: 'A Django `TestCase` never really commits, so `on_commit` would stay silent. This block catches those functions and runs them at its end, as if there was a commit.' },
        { line: 19, say: 'The one thing we test: Ben cancels his two seats.', show: 'seats_left: 0 -> 2 -> 1' },
        { line: [20, 21], say: 'Dev’s row changed in the database, not in our Python object. So we read it again, and then compare.', show: 'Dev: offered' },
        { line: [22, 23], say: 'Two seats came back, and one person was waiting. So one seat is held, and one is for sale.', show: 'seats_left = 1' },
        { line: 24, say: 'Told exactly **once**, and with the right id. If someone deletes the call, or sends it twice, this line turns red. One thing it can’t see: a call that comes too early, before the commit.' },
      ],
      lab: {
        file: 'shop/tests.py', django: true, before: modelsFile, given: feature,
        demo: `
result = run_tests()
print("tests:", result.ran)
print("OK" if result.ok else "FAILED")
`,
      },
      output: `
tests: 1
OK
`,
    },
    {
      kind: 'guess',
      title: 'Would this test notice?',
      intro: 'For each bug, ask: does a test turn red? If not, the bug goes live.',
      questions: [
        { ask: 'Someone deletes the `on_commit` line, so nobody is told any more. Does the test you have seen turn red?', options: [
          { text: 'No, the offer itself still works', why: 'The status is fine, but the last line of the test also asks about the task.' },
          { text: 'Yes, at `assert_called_once_with`', right: true, why: 'The mock was never called. The test says: expected one call, got 0.' },
          { text: 'Yes, at `cancel_order(7)`', why: 'That call works without any error. This bug is silent, which is why the test must ask.' },
        ] },
        { ask: 'You want to test “too late after 30 minutes”. How do you do that?', options: [
          { text: 'Wait in the test with `time.sleep(1800)`', why: 'Then your tests take half an hour. Nobody will run them.' },
          { text: 'Save an `offered_at` that is 31 minutes ago', right: true, why: 'You can’t move the clock, but you can move the data. The code only compares two times.' },
          { text: 'You can’t, only real use will show it', why: 'Rules about time are easy to get wrong, and easy to test once you change the row.' },
        ] },
        { ask: 'All tests are green. Two workers still give one seat to two people on a busy night. Why did no test see it?', options: [
          { text: 'A test runs one step after the other', right: true, why: 'Races need two things at once. Check for the lock itself, as this course did, and read the code with that question in mind.' },
          { text: 'Tests don’t check the database', why: 'They do. Django gives tests a real database of their own.' },
          { text: 'The tests need more asserts', why: 'More asserts in the same quiet order still never create the race.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Write tests that catch real bugs',
      intro: 'Fill in the three tests. The lab runs them on the good code, where they must pass. Then it breaks the code in three ways, and your tests must turn red each time.',
      starter: `${testTop}    def test_first_in_line_gets_the_seat(self):
        pass

    def test_one_seat_is_offered_once(self):
        # Call offer_next_seat(2) two times.
        pass

    def test_after_31_minutes_it_is_too_late(self):
        # Give Dev an offer, then move offered_at into the past.
        pass
`,
      answer: `${testTop}${first}\n${once}\n${late}`,
      hints: ['`offer_next_seat(2)` gives back the entry that got the offer, or `None`. So you can compare: `self.assertEqual(entry, self.dev)`.', 'For the second test: call it once, then `self.assertIsNone(offer_next_seat(2))`. Only one seat was free.', 'For the third: set `self.dev.status = "offered"` and `self.dev.offered_at = timezone.now() - timedelta(minutes=31)`, then `self.dev.save()`.', 'An error that **should** come is tested like this: `with self.assertRaises(NoOffer):` and, pushed in below it, `take_offer(2, 4)`.'],
      tips: [[/\bexpect\(/, 'That is the JS way. Here you write `self.assertEqual(got, wanted)`.'], [/sleep\(/, 'Don’t wait for real. Move `offered_at` into the past.']],
      lab: {
        file: 'shop/tests.py', django: true, before: modelsFile, given: feature,
        demo: `
result = run_tests()
print("tests:", result.ran, "|", "OK" if result.ok else "FAILED")
for name, problem in result.problems:
    print(name, "->", problem)
`,
      },
      checks: `
import contextlib
from unittest.mock import patch
import shop.expiry, shop.orders, shop.services, shop.views
from gigs.models import Order as AnyOrder

def run_with(name, broken):
    """Run the learner's tests while one function of the feature is broken."""
    with contextlib.ExitStack() as stack:
        for place in (module, shop.services, shop.orders, shop.expiry, shop.views):
            if hasattr(place, name):
                stack.enter_context(patch.object(place, name, broken))
        return run_tests()

def offer(order, takes_seat=True):
    def offer_next_seat(event_id):
        event = Event.objects.get(pk=event_id)
        entry = event.waitlist.filter(status="waiting").order_by(*order).first()
        if event.seats_left == 0 or entry is None:
            return None
        if takes_seat:
            event.seats_left -= 1
            event.save()
        entry.status, entry.offered_at = "offered", timezone.now()
        entry.save()
        return entry
    return offer_next_seat

def take_any_time(event_id, customer_id):
    entry = WaitlistEntry.objects.filter(event_id=event_id, customer_id=customer_id, status="offered").first()
    if entry is None:
        raise shop.orders.NoOffer
    entry.status = "taken"
    entry.save()
    return AnyOrder.objects.create(event_id=event_id, customer_id=customer_id)

@check("Your tests pass on the good code")
def _():
    result = run_tests()
    ok(result.ran > 0, "I found no tests. Their names must start with test_.")
    ok(result.ok, "The code is right, but a test failed: " + "; ".join(f"{n}: {p}" for n, p in result.problems))

@check("They notice when the last in line gets the seat")
def _():
    ok(not run_with("offer_next_seat", offer(["-created_at", "-id"])).ok, "I gave the seat to Asha, and your tests stayed green. Check that it is Dev who gets it.")

@check("They notice when one seat is offered to two people")
def _():
    ok(not run_with("offer_next_seat", offer(["created_at", "id"], takes_seat=False)).ok, "I offered one seat to Dev and then to Asha, and your tests stayed green. Call the function twice and look at the second result.")

@check("They notice when a late offer still works")
def _():
    ok(not run_with("take_offer", take_any_time).ok, "I let Dev take his seat after 31 minutes, and your tests stayed green. Does Dev really have an old offer in your test?")
`,
      wrong: [
        { code: `${testTop}    def test_first_in_line_gets_the_seat(self):\n        self.assertIsNotNone(offer_next_seat(2))\n\n${once}\n${late}`, why: 'only asks if somebody got the seat' },
        { code: `${testTop}${first}\n${once}\n    def test_after_31_minutes_it_is_too_late(self):\n        with self.assertRaises(NoOffer):\n            take_offer(2, 4)\n`, why: 'Dev never had an offer, so the test passes for the wrong reason' },
        { code: `${testTop}${first}\n    def test_one_seat_is_offered_once(self):\n        offer_next_seat(2)\n        self.dev.refresh_from_db()\n        self.assertEqual(self.dev.status, "offered")\n\n${late}`, why: 'calls it only once, so a second offer is never seen' },
      ],
      alsoRight: [
        `${testTop}    def test_first_in_line_gets_the_seat(self):\n        offer_next_seat(2)\n        self.dev.refresh_from_db()\n        self.asha.refresh_from_db()\n        self.assertEqual(self.dev.status, "offered")\n        self.assertEqual(self.asha.status, "waiting")\n\n    def test_one_seat_is_offered_once(self):\n        offer_next_seat(2)\n        offer_next_seat(2)\n        offered = WaitlistEntry.objects.filter(status="offered")\n        self.assertEqual(offered.count(), 1)\n\n    def test_after_31_minutes_it_is_too_late(self):\n        offer_next_seat(2)\n        old = timezone.now() - timedelta(minutes=31)\n        WaitlistEntry.objects.update(offered_at=old)\n        answer = self.client.post(\n            "/events/2/waitlist/take/",\n            {"customer_id": 4},\n            content_type="application/json",\n        )\n        self.assertEqual(answer.status_code, 409)\n`,
      ],
      done: 'Three small tests, three bugs that can’t come back quietly. When an agent changes this code next month, these tests speak for Dev and Asha.',
    },
    {
      kind: 'review',
      title: 'The last review, part 1: the code',
      intro: 'An agent opened a bigger PR: people can now leave the line. It copied your style well. The lock is there, the names are good. Read it with everything you know.',
      pr: 'Let people leave the waitlist (1 of 2)',
      claim: 'Adds `leave_waitlist`. It locks the event first, like the other functions, and ends the active entry.',
      file: 'shop/services.py',
      diff: `
+def leave_waitlist(event_id, customer_id):
+    """The person does not want to wait any more."""
+    with transaction.atomic():
+        event = Event.objects.select_for_update().get(pk=event_id)
+        entry = event.waitlist.filter(
+            customer_id=customer_id,
+            status__in=WaitlistEntry.ACTIVE,
+        ).first()
+        if entry is None:
+            return False
+        entry.status = Status.EXPIRED
+        entry.save(update_fields=["status"])
+        return True
`,
      bug: [7, 11, 12, 13],
      found: 'Active also means **offered**. If Dev leaves while a seat is held for him, the entry ends, but the seat is never given back.',
      miss: 'That line is good. Now think of the two kinds of active people. What does each of them hold?',
      questions: [
        { ask: 'Dev has an offer and presses “Leave”. What happens to the seat?', options: [
          { text: 'Asha gets it within a minute, from the clock job', why: 'The clock job looks for late rows with the status offered. Dev’s row is expired now, so it is never found.' },
          { text: 'It is lost: not for sale, and not held for anyone', right: true, why: '`seats_left` still says 0, and no entry holds the seat. On the evening of the show there is an empty chair, while Asha is at home.' },
          { text: 'It goes back on sale by itself', why: '`seats_left` is only a number in a row. It changes only when some code changes it.' },
        ] },
        { ask: 'What is a good fix?', options: [
          { text: 'If the entry was offered, add the seat back and call `offer_next_seat`', right: true, why: 'The same steps as in `expire_offers`: end the entry, give the seat back, save, offer it to the next person. All behind the same door.' },
          { text: 'Delete the entry instead of changing it', why: 'The seat is lost just the same. And you also lose the history of what happened.' },
          { text: 'Let only waiting people leave', why: 'It would not lose a seat. But Dev, who can’t come, would now block the seat for the full 30 minutes.' },
        ] },
      ],
      ask: 'What does this row **hold** for the person, and who gives it back when the row ends?',
    },
    {
      kind: 'review',
      title: 'The last review, part 2: the test',
      intro: 'You wrote that comment. The agent answers: “Fixed, and here is a test that proves the seat goes back.” It is green.',
      pr: 'Let people leave the waitlist (2 of 2)',
      claim: 'Adds a test: when a person with an offer leaves, the next person in line gets the seat.',
      file: 'shop/tests.py',
      diff: `
+class LeaveTests(TestCase):
+    @patch("shop.views.leave_waitlist")
+    def test_seat_goes_to_the_next_person(self, leave):
+        leave.return_value = True
+        answer = self.client.post(
+            "/events/2/waitlist/leave/",
+            {"customer_id": 4},
+            content_type="application/json",
+        )
+        self.assertEqual(answer.status_code, 200)
+        leave.assert_called_once_with(2, 4)
`,
      bug: [2, 4, 11],
      found: 'The test swaps out `leave_waitlist`, the very function it says it proves. The real code never runs here.',
      miss: 'That line does what it says. But which code really runs in this test, and which is only a stand-in?',
      questions: [
        { ask: 'You empty the real `leave_waitlist`, so that it does nothing. What does this test do?', options: [
          { text: 'It stays green', right: true, why: 'The mock always answers `True`. The test proves that the view calls something, and nothing about seats.' },
          { text: 'It turns red, the seat is not given back', why: 'It would, if the real function ran and the test looked at Asha’s row. It does neither.' },
          { text: 'It crashes, because the function is empty', why: 'The real function is not even called. The mock stands in its place.' },
        ] },
        { ask: 'What should you ask for instead?', options: [
          { text: 'A test with real rows: Dev offered, Asha waiting. Dev leaves, Asha is offered', right: true, why: 'That is the sentence from the claim, turned into a test. Only the email task should be a mock, because it leaves our system.' },
          { text: 'The same test, but with more calls checked', why: 'More questions to the mock still tell you nothing about the real code.' },
          { text: 'No test, the code is easy to read', why: 'You found a lost seat in this code one step ago. It was easy to read, too.' },
        ] },
      ],
      ask: 'If I empty the function that this test is about, does the test turn red?',
    },
    {
      kind: 'code',
      title: 'Now run the whole thing',
      intro: 'Everything you built, in one go: URLs, views, rules, database, queue, emails. Nothing is mocked in this story. Read it from top to bottom, like a story.',
      file: 'shop/story.py',
      code: `
import celery
from django.core import mail
from django.test import Client

from shop.orders import cancel_order

LINE = "/events/2/waitlist/"


def post(who, url, customer_id):
    answer = Client().post(
        url, {"customer_id": customer_id},
        content_type="application/json",
    )
    print(who, answer.status_code, answer.json())


post("Dev joins:", LINE, 4)
post("Asha joins:", LINE, 1)
post("Dev taps again:", LINE, 4)
post("Chloe joins:", LINE, 3)

print("Ben cancels 2 seats:", cancel_order(7))
celery.run_all()  # the lab's worker
for message in mail.outbox:
    print("email to", message.to[0])

post("Dev takes it:", LINE + "take/", 4)
post("Chloe tries:", LINE + "take/", 3)
`,
      stops: [
        { line: [10, 15], say: 'A small helper that acts like the app. It sends a real request through your URLs to your views.' },
        { line: [18, 19], say: '**The endpoint.** The URL finds the view, the view reads the body, and `join_waitlist` locks the event and makes a row.', show: '201 Created' },
        { line: 20, say: '**The rule in the table.** Dev is in line already. He gets a friendly 200, and there is still one row.', show: '200 OK' },
        { line: 23, say: '**The hard part.** In one transaction: the order is cancelled, two seats come back, and Dev and Asha each get one held for them.', show: 'Dev: offered, Asha: offered, Chloe: waiting' },
        { line: [24, 26], say: '**The background task.** After the commit two notes went into the queue. The worker sends two emails and writes down that they were told.' },
        { line: 28, say: '**The second URL.** Dev’s offer is a minute old at most, so it becomes an order.', show: 'Dev: taken' },
        { line: 29, say: 'Chloe has no offer yet, so she gets a clear 409. If Asha does not answer in 30 minutes, the clock job will offer that seat to Chloe.', show: '409 Conflict' },
      ],
      lab: {
        file: 'shop/story.py', django: true, before: modelsFile, given: feature,
        // Chloe's 409 is expected, so keep Django's log line about it out of the browser console.
        rows: 'import logging\nlogging.getLogger("django.request").disabled = True',
        demo: 'import logging\nlogging.getLogger("django.request").disabled = False\nfrom shop.models import WaitlistEntry\nshow(WaitlistEntry.objects.all())',
      },
      output: `
Dev joins: 201 {'status': 'waiting'}
Asha joins: 201 {'status': 'waiting'}
Dev taps again: 200 {'status': 'waiting'}
Chloe joins: 201 {'status': 'waiting'}
Ben cancels 2 seats: True
email to dev@example.com
email to asha@example.com
Dev takes it: 201 {'order': 8}
Chloe tries: 409 {'error': 'No open offer'}
`,
      more: [{ title: 'How do I build this in my own project?', text: 'Make an app with `python manage.py startapp shop` and add `"shop"` to `INSTALLED_APPS`. The app `gigs` came with this lab, so you also need your own `Event`, `Customer` and `Order` models. Then add the files in this order. At the end, two more programs run next to Django: the worker and the clock.', lang: 'text', code: `1. shop/models.py
   python manage.py makemigrations shop
   python manage.py migrate
2. shop/inputs.py, shop/services.py, shop/views.py
   and two lines in config/urls.py
3. shop/orders.py, shop/expiry.py
4. shop/tasks.py, config/celery.py
   celery -A config worker
   celery -A config beat
5. shop/tests.py
   python manage.py test` }],
    },
    {
      kind: 'watch',
      title: 'What you can do now',
      intro: 'In the first lesson you learned that spaces matter in Python. Look at what you have now.',
      scenes: [
        { say: 'You built a feature all the way through. And you can point at each box and say what it does, and why it is there.', view: [{ t: 'flow', nodes: [{ name: 'URL and view', icon: 'globe', note: 'five clear answers' }, { name: 'Rules', icon: 'lock', note: 'one door, one lock' }, { name: 'Table', icon: 'db', note: 'keeps its promise' }, { name: 'Task', icon: 'worker', note: 'after the commit' }] }] },
        { button: 'Explain and debug', say: 'When something is wrong, you know where to look first.', view: [{ t: 'table', name: 'What people say, where you look', cols: ['They say', 'Look at'], rows: [{ cells: ['“The page is slow”', 'The number of queries'] }, { cells: ['“I got two seats”', 'The lock, the constraint'] }, { cells: ['“No email came”', 'on_commit, the queue, retries'] }, { cells: ['“It says error 500”', 'The last line of the traceback'] }, { cells: ['“It broke after the update”', 'The migration, old apps'] }] }] },
        { button: 'Review an agent’s work', say: 'Keep these five questions next to you. One of them fits almost every bug you met in this last part.', view: [{ t: 'stack', name: 'Ask of every PR', items: [{ text: 'What if two of these run at the same time?' }, { text: 'What if this runs twice, or stops in the middle?' }, { text: 'What about rows from the past?' }, { text: 'Does the database keep the rule, or only the code?' }, { text: 'Which test turns red if I break this?' }] }] },
        { button: 'What to build next', say: 'The best next step is a small one, on this same feature. Ask an agent to do it, then review its work as you did here.', view: [{ t: 'stack', name: 'Good small next steps', items: [{ text: 'Leave the line, and give a held seat back' }, { text: 'Show “you are number 3 in line”' }, { text: 'Stop the offers when the show has started' }, { text: 'Show the line to staff in the admin' }, { text: 'Take the customer from the login, not from the body' }] }] },
      ],
      moral: 'You can read Django code, change it, find what is wrong with it, and say **why**. That is the part no agent does for you. Well done.',
    },
  ],
  simulated: 'Celery’s queue and worker are a small copy, and emails stay in a list. The lab checks your tests by swapping in broken code. The requests, the views, the transactions and the test runner are real Django.',
  sources: [
    { label: 'Django 5.2: captureOnCommitCallbacks', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#django.test.TestCase.captureOnCommitCallbacks' },
    { label: 'Django 5.2: writing and running tests', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/overview/' },
    { label: 'Django 5.2: emails in tests', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#email-services' },
    { label: 'Python: where to patch', url: 'https://docs.python.org/3.12/library/unittest.mock.html#where-to-patch' },
  ],
} satisfies Lesson;
