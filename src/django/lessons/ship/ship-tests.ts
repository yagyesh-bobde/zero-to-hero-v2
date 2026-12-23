import type { Lesson } from '../../types';

/** Real test runs start with an empty database. The practice rows are taken out first, so tests here behave the same way. */
const LAB = `
import logging
import re
from django.db import connection
from gigs.models import Artist, Customer, GiftCardEntry, Venue


def quiet(run_tests):
    logging.disable(logging.CRITICAL)
    try:
        return run_tests()
    finally:
        logging.disable(logging.NOTSET)


def empty():
    for model in (Venue, Artist, GiftCardEntry, Customer):
        model.objects.all().delete()
    connection.queries_log.clear()


def problems(result):
    found = {}
    for block in result.log.split("=" * 70)[1:]:
        name = re.search(r"(?:FAIL|ERROR): (\\w+)", block)[1]
        lines = re.findall(r"(?m)^[\\w.]+(?:Error|Exist|Exception)\\b.*", block)
        found[name] = lines[-1][:200] if lines else "red"
    return found


def first_problem(result):
    return next(iter(problems(result).values()), "red")


def report(result):
    red = problems(result)
    for line in result.log.splitlines():
        if " ... " in line:
            name = line.split(" (")[0]
            print("RED  " if name in red else "green", name)
            if name in red:
                print("      " + red[name])
    if not result.ran:
        print("No tests found. Names must start with test_")
`;

const HOLD_VIEW = `
from django.db.models import F
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from gigs.models import Event


@require_POST
def hold_seats(request, event_id):
    seats = int(request.POST["seats"])
    if not 1 <= seats <= 4:
        return JsonResponse({"error": "1 to 4 seats"}, status=400)
    changed = Event.objects.filter(
        pk=event_id, seats_left__gte=seats,
    ).update(seats_left=F("seats_left") - seats)
    if not changed:
        return JsonResponse({"error": "not enough seats"}, status=409)
    return JsonResponse({"held": seats}, status=201)
`;

export default {
  id: 'ship-tests',
  steps: [
    {
      kind: 'watch',
      title: 'Two green tests. Only one is useful',
      intro: 'One person may buy up to 4 tickets. Two tests watch over that rule. Then someone breaks the rule by accident.',
      words: [['Test', 'A small piece of code that runs your code and checks the answer. Green means it passed, red means it failed.'], ['Assertion', 'One line in a test that says “this must be true”. If it is not, the test goes red.']],
      scenes: [
        { say: 'This is the rule. You may buy if there are enough seats **and** you want 4 or fewer.', view: [{ t: 'code', file: 'rules.py', text: 'def can_buy(wanted, seats_left):\n    return wanted <= seats_left and wanted <= 4' }] },
        { button: 'Run both tests', say: 'Test A tries 2 tickets. Test B tries 5. Both are green, so all looks well.', view: [{ t: 'code', file: 'rules.py', text: 'def can_buy(wanted, seats_left):\n    return wanted <= seats_left and wanted <= 4' }, { t: 'compare', sides: [{ title: 'Test A', tone: 'good', blocks: [{ t: 'code', text: 'can_buy(2, 10)\n# must be True' }, { t: 'out', title: 'Result', text: 'green', tone: 'good' }] }, { title: 'Test B', tone: 'good', blocks: [{ t: 'code', text: 'can_buy(5, 10)\n# must be False' }, { t: 'out', title: 'Result', text: 'green', tone: 'good' }] }] }] },
        { button: 'Break the rule', say: 'Someone tidies up the code. The “4 or fewer” part gets lost.', view: [{ t: 'code', file: 'rules.py', text: 'def can_buy(wanted, seats_left):\n    return wanted <= seats_left', on: 2 }] },
        { button: 'Run both tests again', say: 'Test A is still green. It never asked about the limit. Test B goes red and stops the mistake.', view: [{ t: 'compare', sides: [{ title: 'Test A', tone: 'warn', blocks: [{ t: 'code', text: 'can_buy(2, 10)\n# must be True' }, { t: 'out', title: 'Result', text: 'green', tone: 'good' }] }, { title: 'Test B', tone: 'good', blocks: [{ t: 'code', text: 'can_buy(5, 10)\n# must be False' }, { t: 'out', title: 'Result', text: 'RED: got True', tone: 'bad' }] }] }] },
        { button: 'What if there was only test A?', say: 'Then all is green, the change goes live, and one person buys every seat.', view: [{ t: 'row', blocks: [{ t: 'screen', title: 'Your order', kind: 'message', lines: ['Folk Night', '40 tickets'] }, { t: 'screen', title: 'Everyone else', kind: 'error', lines: ['Folk Night', 'Sold out'] }] }] },
      ],
      moral: 'Green tells you little by itself. Ask: **which mistake would turn this test red?** If you can’t name one, the test protects nothing.',
    },
    {
      kind: 'code',
      title: 'A Django test, line by line',
      intro: 'The view under test holds seats for you while you pay: at most 4. It answers 201 when it worked, and 400 when you ask for too many. You can read it at the end of this page.',
      words: [['Fixture', 'Ready-made data that a test starts with. Here it is one venue and one show.']],
      file: 'gigs/tests.py',
      code: `
from django.test import TestCase
from gigs.models import Event, Venue


class HoldSeatsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        shed = Venue.objects.create(
            name="Shed", city="Pune", capacity=9)
        cls.show = Event.objects.create(
            title="Shed Songs", venue=shed, seats_left=9,
            price_cents=500, starts_at="2030-01-05T19:00Z")

    def test_takes_the_seats(self):
        url = f"/events/{self.show.id}/hold/"
        response = self.client.post(url, {"seats": 2})
        self.assertEqual(response.status_code, 201)
        self.show.refresh_from_db()
        self.assertEqual(self.show.seats_left, 7)

    def test_says_no_to_five(self):
        url = f"/events/{self.show.id}/hold/"
        response = self.client.post(url, {"seats": 5})
        self.assertEqual(response.status_code, 400)
`,
      js: `
describe('hold seats', () => {
  let show;
  beforeAll(async () => {
    show = await makeShow({ seatsLeft: 9 });
  });

  it('takes the seats', async () => {
    const res = await post(holdUrl(show), { seats: 2 });
    expect(res.status).toBe(201);
    const fresh = await getShow(show.id);
    expect(fresh.seatsLeft).toBe(7);
  });
});
`,
      jsTitle: 'The same in Vitest or Jest',
      stops: [
        { line: 5, js: 1, say: 'A group of tests is a class that inherits from Django’s `TestCase`. You run all tests with `python manage.py test`. Django makes a **separate, empty database** for them, so your real rows are never touched.' },
        { line: [6, 12], js: [3, 5], say: '`setUpTestData` makes the starting rows, once for the whole class. `@classmethod` means: this method gets the class itself, `cls`, not one object. We store the show on it, so each test can read it as `self.show`.', show: 'one venue, one show with 9 seats' },
        { line: 14, js: 7, say: 'The name must start with `test`. If it does not, Django skips the method and tells you nothing. The rest of the name says what should be true.' },
        { line: [15, 16], js: 8, say: '`self.client` is a pretend browser. It sends a request through your URLs and your view, with no server running. This is the **act** part: do the one thing you want to test.', show: 'response.status_code = 201' },
        { line: 17, js: 9, say: 'The first assertion. `assertEqual(a, b)` goes red when the two are different, and it prints both values.' },
        { line: 18, js: 10, say: '`self.show` is a Python object that was made before the request. It still says 9. `refresh_from_db()` reads the row again.', show: 'self.show.seats_left = 7' },
        { line: 19, js: 11, say: 'The most important line. A 201 only says that the view **claims** it worked. This line checks that the seats are really gone.' },
        { line: [21, 24], say: 'The second test tries the thing that must not work. Bugs like to hide in the “no” cases, and people forget to test them.', show: 'response.status_code = 400' },
      ],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: { 'gigs/views.py': HOLD_VIEW, 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("events/<int:event_id>/hold/", views.hold_seats),\n]\n' },
        hidden: { 'config/lab.py': LAB },
        demo: 'from config.lab import empty, quiet, report\nempty()\nreport(quiet(run_tests))',
      },
      output: 'green test_says_no_to_five\ngreen test_takes_the_seats',
      more: [
        { title: 'Show me the view under test', text: 'It takes the seats in one UPDATE, as you learned in the lesson on races.', code: HOLD_VIEW },
        { title: 'The three parts of a test', text: 'Most good tests have the same shape. **Arrange**: make the rows you need. **Act**: do one thing. **Assert**: check what changed. If a test has many acts, split it, so that a red test points at one problem.' },
        { title: 'My project uses pytest. Is that different?', text: 'pytest is another tool that finds and runs tests. It can run these classes too. In pytest style, a test is a plain function and an assertion is the Python word `assert`. Its fixtures are functions that prepare data. The ideas on this page stay the same.', code: 'def test_can_buy():\n    assert can_buy(5, 10) is False' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'All three come up in real code reviews.',
      questions: [
        { ask: 'Test A makes an order in its first line. Test B, in the same class, counts the orders. What does B see?', code: 'def test_a(self):\n    Order.objects.create(customer=self.asha, event=self.show)\n\ndef test_b(self):\n    print(Order.objects.count())', options: [
          { text: '0, whichever of the two runs first', right: true, why: 'Each test runs inside its own transaction, and Django rolls it back at the end. So tests can’t leave a mess for each other.' },
          { text: '1, because A ran before B', why: 'The row was there while A ran. When A ended, Django rolled it back.' },
          { text: '1 at first, then 2 on the next run', why: 'Nothing is kept. Not between tests, and not between runs.' },
        ] },
        { ask: 'The view is broken and answers 500. What does this line do?', code: 'self.assertTrue(response.status_code, 201)', options: [
          { text: 'It goes red, because 500 is not 201', why: 'That is what `assertEqual` does. `assertTrue` only looks at its **first** argument.' },
          { text: 'It stays green', right: true, why: '500 is truthy, and that is all `assertTrue` checks. The 201 is only used as the message for a red test. This line can almost never fail. You want `assertEqual`.' },
          { text: 'It gives an error about two arguments', why: 'A second argument is allowed. It is the text to print when the test fails.' },
        ] },
        { ask: 'An agent adds this method to a test class. The run says “OK”. What did it prove?', code: 'def refund_gives_money_back(self):\n    refund(self.order.id)\n    self.assertEqual(self.balance(), 500)', options: [
          { text: 'That refunds give the money back', why: 'It would, if it ran. Look at the first word of its name.' },
          { text: 'Only that refund() does not crash', why: 'Not even that. The method was never called.' },
          { text: 'Nothing, because it never ran', right: true, why: 'The name does not start with `test`, so it was skipped. Always look at the number in “Ran 12 tests”. It should go up when you add one.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Pin down the number of queries',
      intro: 'You fixed an N+1 problem last week. This test makes sure it can’t come back. The checks run your test on good code, then on broken code.',
      template: `
from django.test import TestCase
from gigs.models import Event, Venue
from gigs.services import event_lines

class EventLinesTests(TestCase):
    @classmethod
    def {{1}}(cls):
        for n in range(3):
            venue = Venue.objects.create(
                name=f"Room {n}", city="Goa", capacity=9)
            Event.objects.create(
                title=f"Show {n}", venue=venue, seats_left=9,
                price_cents=500, starts_at="2030-01-05T19:00Z")

    def test_one_query_for_all_lines(self):
        with self.assertNumQueries({{2}}):
            lines = event_lines()
        self.{{3}}(len(lines), 3)
`,
      gaps: [
        { answer: 'setUpTestData', hint: 'It makes the starting rows, once for the class. You saw its name in the last code step.', wrong: 'setUpData', tips: [[/^setup/, 'Capital letters matter here: `setUp...`.'], [/^beforeAll$/, 'That is the Jest name. Django has a longer one.']] },
        { answer: '1', hint: '`assertNumQueries` goes red if the block makes more **or** fewer queries than this. How many should `event_lines` need? Look at the other tab.', wrong: '4', tips: [[/^4$/, 'That is the slow version: one for the list, and one for each of the 3 venues.']] },
        { answer: 'assertEqual', hint: 'Compare two values, and go red when they are different.', wrong: 'assertTrue', tips: [[/^assertTrue$/, 'It only looks at the first value, so 2 shows would be fine too.'], [/^(expect|toBe)/, 'That is the Jest way. Python’s name starts with `assert`.']] },
      ],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: { 'gigs/services.py': '\nfrom gigs.models import Event\n\n\ndef event_lines():\n    shows = Event.objects.select_related("venue").order_by("id")\n    return [f"{show.title} at {show.venue.name}" for show in shows]\n' },
        hidden: { 'config/lab.py': LAB },
        demo: 'from config.lab import empty, quiet, report\nempty()\nreport(quiet(run_tests))',
      },
      checks: `
from unittest.mock import patch
from config.lab import empty, first_problem, quiet

def with_code(broken):
    empty()
    first = quiet(run_tests)
    ok(first.ran and first.ok, "First get your test green on the good code.")
    with patch("gigs.services.event_lines", broken), patch.object(module, "event_lines", broken):
        return quiet(run_tests)

@check("The test is green on the good code")
def _():
    empty()
    result = quiet(run_tests)
    ok(result.ran == 1, "The test did not run.")
    ok(result.ok, f"The code is fine, but the test is red: {first_problem(result)}")

@check("It goes red when the N+1 comes back")
def _():
    def slow():
        return [f"{e.title} at {e.venue.name}" for e in Event.objects.order_by("id")]
    ok(not with_code(slow).ok, "We put the slow loop back, and your test stayed green.")

@check("It goes red when a show goes missing")
def _():
    def short():
        return [f"{e.title} at {e.venue.name}" for e in Event.objects.select_related("venue").order_by("id")[:2]]
    ok(not with_code(short).ok, "We gave back 2 lines for 3 shows, and your test stayed green.")
`,
      done: 'Now a slow loop turns the test red on your laptop, long before a page gets slow for people.',
    },
    {
      kind: 'write',
      title: 'Turn a useless test into a good one',
      intro: 'A show that is not published is a secret. `GET /events/` must never list it. This test is green, but it would stay green if we leaked every secret. Make it catch that.',
      starter: `
from django.test import TestCase
from gigs.models import Event, Venue


def make_show(title, published):
    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)
    return Event.objects.create(
        title=title, venue=shed, seats_left=9, price_cents=500,
        starts_at="2030-01-05T19:00Z", is_published=published)


class EventListTests(TestCase):
    # GET /events/ answers {"events": ["Title", "Title"]}
    # Published shows are in the list. Others never are.
    def test_list(self):
        response = self.client.get("/events/")
        self.assertEqual(response.status_code, 200)
`,
      answer: `
from django.test import TestCase
from gigs.models import Event, Venue


def make_show(title, published):
    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)
    return Event.objects.create(
        title=title, venue=shed, seats_left=9, price_cents=500,
        starts_at="2030-01-05T19:00Z", is_published=published)


class EventListTests(TestCase):
    def test_lists_only_published_shows(self):
        make_show("Open Show", True)
        make_show("Secret Show", False)
        response = self.client.get("/events/")
        self.assertEqual(response.json(), {"events": ["Open Show"]})
`,
      hints: ['The test database starts empty. So first make two shows: one that should be in the list, and one that should not.', 'Use the helper: `make_show("Open Show", True)` and `make_show("Secret Show", False)`. Then send the request.', '`response.json()` gives you the answer as a dict. Compare it with exactly what you expect, using `self.assertEqual(...)`.'],
      tips: [[/\bexpect\(/, 'That is the Jest way. In Django it is `self.assertEqual(got, wanted)`.'], [/assertTrue\([^()\n]*(\([^()\n]*\))?[^()\n]*,\s*[[{]/, '`assertTrue` only looks at its first argument. To compare two values, use `assertEqual`.']],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: {
          'gigs/views.py': 'from django.http import JsonResponse\nfrom gigs import services\n\n\ndef event_list(request):\n    shows = services.listed_shows()\n    return JsonResponse({"events": [show.title for show in shows]})\n',
          'gigs/services.py': 'from gigs.models import Event\n\n\ndef listed_shows():\n    return Event.objects.filter(is_published=True).order_by("id")\n',
          'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [path("events/", views.event_list)]\n',
        },
        hidden: { 'config/lab.py': LAB },
        demo: 'from config.lab import empty, quiet, report\nempty()\nreport(quiet(run_tests))',
      },
      checks: `
from unittest.mock import patch
from config.lab import empty, first_problem, quiet
from gigs.models import Event as RealEvent

def with_code(broken):
    empty()
    first = quiet(run_tests)
    ok(first.ran and first.ok, "First get your test green on the good code.")
    with patch("gigs.services.listed_shows", broken), patch.object(module, "listed_shows", broken, create=True):
        return quiet(run_tests)

@check("Your tests are green on the good code")
def _():
    empty()
    result = quiet(run_tests)
    ok(result.ran > 0, "No test ran. Its name must start with test_.")
    ok(result.ok, f"The code is fine, but a test is red: {first_problem(result)}")

@check("They go red when a secret show leaks")
def _():
    result = with_code(lambda: RealEvent.objects.order_by("id"))
    ok(result.ran and not result.ok, "We listed every show, also the secret ones, and your tests stayed green. Make a show that is not published, and check that it is not in the answer.")

@check("They go red when the list comes back empty")
def _():
    result = with_code(lambda: RealEvent.objects.none())
    ok(result.ran and not result.ok, "We gave back an empty list, and your tests stayed green. Also check that a published show is in the answer.")
`,
      wrong: [
        { code: 'from django.test import TestCase\nfrom gigs.models import Event, Venue\n\n\ndef make_show(title, published):\n    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)\n    return Event.objects.create(\n        title=title, venue=shed, seats_left=9, price_cents=500,\n        starts_at="2030-01-05T19:00Z", is_published=published)\n\n\nclass EventListTests(TestCase):\n    def test_list(self):\n        make_show("Open Show", True)\n        make_show("Secret Show", False)\n        titles = self.client.get("/events/").json()["events"]\n        self.assertTrue(titles, ["Open Show"])\n', why: 'assertTrue does not compare' },
        { code: 'from django.test import TestCase\nfrom gigs.models import Event, Venue\n\n\ndef make_show(title, published):\n    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)\n    return Event.objects.create(\n        title=title, venue=shed, seats_left=9, price_cents=500,\n        starts_at="2030-01-05T19:00Z", is_published=published)\n\n\nclass EventListTests(TestCase):\n    def test_list(self):\n        make_show("Secret Show", False)\n        self.assertNotContains(self.client.get("/events/"), "Secret Show")\n', why: 'an empty list passes too' },
        { code: 'from django.test import TestCase\nfrom gigs.models import Event, Venue\n\n\ndef make_show(title, published):\n    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)\n    return Event.objects.create(\n        title=title, venue=shed, seats_left=9, price_cents=500,\n        starts_at="2030-01-05T19:00Z", is_published=published)\n\n\nclass EventListTests(TestCase):\n    def lists_only_published_shows(self):\n        make_show("Open Show", True)\n        make_show("Secret Show", False)\n        response = self.client.get("/events/")\n        self.assertEqual(response.json(), {"events": ["Open Show"]})\n', why: 'the name does not start with test' },
      ],
      alsoRight: [
        `
from django.test import TestCase
from gigs.models import Event, Venue


def make_show(title, published):
    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)
    return Event.objects.create(
        title=title, venue=shed, seats_left=9, price_cents=500,
        starts_at="2030-01-05T19:00Z", is_published=published)


class EventListTests(TestCase):
    def test_list(self):
        make_show("Open Show", True)
        make_show("Secret Show", False)
        titles = self.client.get("/events/").json()["events"]
        self.assertTrue("Open Show" in titles, "the open show is missing")
        self.assertFalse("Secret Show" in titles)
`,
        'from django.test import TestCase\nfrom gigs.models import Event, Venue\n\n\nclass EventListTests(TestCase):\n    @classmethod\n    def setUpTestData(cls):\n        shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)\n        for title, published in [("Open Show", True), ("Secret Show", False)]:\n            Event.objects.create(title=title, venue=shed, seats_left=9, price_cents=5, starts_at="2030-01-05T19:00Z", is_published=published)\n\n    def test_published_is_listed(self):\n        self.assertContains(self.client.get("/events/"), "Open Show")\n\n    def test_secret_is_hidden(self):\n        self.assertNotContains(self.client.get("/events/"), "Secret Show")\n',
        'from django.test import TestCase\nfrom gigs.models import Event, Venue\nfrom gigs.services import listed_shows\n\n\nclass ListedShowsTests(TestCase):\n    def test_only_published(self):\n        shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)\n        made = [Event.objects.create(title=str(p), venue=shed, seats_left=9, price_cents=5, starts_at="2030-01-05T19:00Z", is_published=p) for p in (True, False)]\n        assert list(listed_shows()) == [made[0]]\n',
      ],
      done: 'You broke the code twice, and your test caught it twice. That is the only real proof that a test is good.',
    },
    {
      kind: 'review',
      title: 'Would you merge this test?',
      intro: 'A sold-out show must say “Sold out” in the list. An agent added a test for it, and the test is green.',
      pr: 'Add a test for the sold out label',
      claim: 'Covers the sold out label in the event list. All 48 tests pass.',
      file: 'gigs/tests.py',
      diff: `
 class EventListTests(TestCase):
+    def test_sold_out_label(self):
+        Event.objects.create(
+            title="Full House", venue=self.shed, seats_left=0,
+            price_cents=500, starts_at="2030-01-05T19:00Z")
+        response = self.client.get("/events/")
+        for event in response.json()["events"]:
+            self.assertEqual(event["label"], "Sold out")
`,
      bug: [3, 4, 5, 7, 8],
      found: 'The show is not published, so the list is empty. The loop runs zero times, and no assertion ever runs.',
      miss: 'That line is all right. Remember what the list hides, then count how many times the loop runs.',
      questions: [
        { ask: 'Someone changes the label to “Sold owt” by mistake. What does this test do?', options: [
          { text: 'It goes red, because the text is different', why: 'It would, if it compared anything. With an empty list, it never gets to that line.' },
          { text: 'It stays green, and people see “Sold owt”', right: true, why: 'A loop over an empty list does nothing. In Python that is no error, so the test ends happily.' },
          { text: 'It gives an error, because the list is empty', why: 'A `for` loop over an empty list is fine in Python. It does nothing at all.' },
        ] },
        { ask: 'Which change makes the test useful?', options: [
          { text: 'Publish the show, and compare the full list of labels', right: true, why: '`self.assertEqual([e["label"] for e in events], ["Sold out"])` goes red for a wrong label **and** for an empty list.' },
          { text: 'Add `assertEqual(response.status_code, 200)`', why: 'The page works fine with an empty list, so this is green too.' },
          { text: 'Make three sold-out shows instead of one', why: 'Three hidden shows are still zero shows in the list.' },
        ] },
      ],
      ask: 'Can you break the code on purpose and show me this test going red?',
    },
  ],
  simulated: 'On a real project, `python manage.py test` makes a fresh, empty test database. Here the lab empties the practice tables first, then runs your tests with the real Django `TestCase`.',
  sources: [
    { label: 'Django 5.2: writing and running tests', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/overview/' },
    { label: 'Django 5.2: TestCase and setUpTestData', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#django.test.TestCase.setUpTestData' },
    { label: 'Django 5.2: assertNumQueries', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#django.test.TransactionTestCase.assertNumQueries' },
    { label: 'Python 3.12: unittest assert methods', url: 'https://docs.python.org/3.12/library/unittest.html#unittest.TestCase.assertTrue' },
  ],
} satisfies Lesson;
