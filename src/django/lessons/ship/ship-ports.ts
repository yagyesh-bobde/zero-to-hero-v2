import type { Lesson } from '../../types';

const CORE = `
from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class Booking:
    paid_cents: int
    hours_left: int
    cancelled: bool = False


class Bookings(Protocol):
    def find(self, booking_id: int) -> Booking: ...
    def mark_cancelled(self, booking_id: int) -> None: ...


def cancel(booking_id: int, bookings: Bookings) -> int:
    booking = bookings.find(booking_id)
    if booking.cancelled:
        return 0
    bookings.mark_cancelled(booking_id)
    if booking.hours_left < 48:
        return booking.paid_cents // 2
    return booking.paid_cents
`;

const TANGLED = `def cancel_view(request, order_id):
    order = Order.objects.get(pk=order_id)
    paid = order.quantity * order.event.price_cents
    left = order.event.starts_at - timezone.now()
    if left < timedelta(hours=48):
        paid = paid // 2
    order.status = "cancelled"
    order.save()
    return JsonResponse({"refund": paid})`;

const PRICING_HEAD = `from typing import Protocol


class History(Protocol):
    def shows_seen(self, customer_id: int) -> int: ...


`;

export default {
  id: 'ship-ports',
  steps: [
    {
      kind: 'watch',
      title: 'Two lines of rules, stuck in the middle of Django',
      intro: 'If you cancel less than 48 hours before the show, you get half your money back. That is a business rule. Where does it live?',
      words: [['Port', 'Another meaning of a word you know. This is **not** the door number of a server. Here, a port is a short list of what your rules need from the outside, like “find a booking”. It says what, not how.'], ['Adapter', 'A class that does what a port asks for. One can use Django, another can be a fake for tests.']],
      scenes: [
        { say: 'Here is a normal view. It works. But look how small the rule is, and how much is packed around it.', view: [{ t: 'code', file: 'gigs/views.py', text: TANGLED, on: [5, 6] }] },
        { button: 'Try to test the rule', say: 'You want to know: do 47 hours give half? For that you need a venue, an event, a customer, an order, a request and a database. All that for one `if`.', view: [{ t: 'stack', name: 'Needed to test 2 lines', items: [{ text: 'a venue' }, { text: 'an event that starts in 47 hours' }, { text: 'a customer' }, { text: 'an order' }, { text: 'a web request' }] }] },
        { button: 'Someone else needs it too', say: 'The support team gets a cancel button in the admin. An agent copies the rule there. Later the 48 becomes 24, in one of the two places.', view: [{ t: 'compare', sides: [{ title: 'Cancel in the app', blocks: [{ t: 'code', text: 'if left < 24 hours:\n    half' }] }, { title: 'Cancel by phone', tone: 'bad', blocks: [{ t: 'code', text: 'if left < 48 hours:\n    half' }] }] }] },
        { button: 'Pull the rule out', say: 'Put the rule in plain Python, with no Django in it. It still needs a few things from outside. It writes them down as a short list: the **port**.', view: [{ t: 'flow', nodes: [{ name: 'View', icon: 'globe' }, { name: 'The rule', icon: 'code', note: 'plain Python', tone: 'good' }, { name: 'Port', icon: 'file', note: 'find, mark_cancelled' }] }] },
        { button: 'Plug in the real thing', say: 'On the live site, you plug in an **adapter** that uses Django. The rule does not know. It only calls `find`.', view: [{ t: 'flow', nodes: [{ name: 'The rule', icon: 'code', tone: 'good' }, { name: 'Port', icon: 'file' }, { name: 'DjangoBookings', icon: 'db', note: 'uses the ORM' }], move: { from: 0, to: 2, label: 'find(7)' } }] },
        { button: 'Plug in a fake', say: 'In a test, you plug in a small fake with a dict inside. Same rule, no database. Now “47 hours” is one number that you type.', view: [{ t: 'flow', nodes: [{ name: 'The rule', icon: 'code', tone: 'good' }, { name: 'Port', icon: 'file' }, { name: 'FakeBookings', icon: 'shield', note: 'a dict' }], move: { from: 0, to: 2, label: 'find(7)' } }] },
      ],
      moral: 'Rules in the middle, tools at the edge. A port is like a wall socket: the lamp does not care which power station is behind it.',
    },
    {
      kind: 'code',
      title: 'The middle: a rule that has never heard of Django',
      intro: 'This whole file is plain Python. Look at the imports: no models, no request, no settings.',
      words: [['Dependency injection', 'A long name for a small idea: hand a function the tools it needs, so it does not go and get them itself.']],
      file: 'gigs/cancel.py',
      code: CORE,
      js: `
// TypeScript has the same idea: an interface.
type Bookings = {
  find(id: number): Booking;
  markCancelled(id: number): void;
};

function cancel(id: number, bookings: Bookings): number {
  const booking = bookings.find(id);
  if (booking.cancelled) return 0;
  bookings.markCancelled(id);
  if (booking.hoursLeft < 48) {
    return Math.floor(booking.paidCents / 2);
  }
  return booking.paidCents;
}
`,
      jsTitle: 'The same in TypeScript',
      stops: [
        { line: [5, 9], say: 'What the rule needs to know about a booking. Not the whole order with 20 fields, only these three. It is a dataclass, not a Django model.' },
        { line: [12, 14], js: [2, 5], say: 'The port. `Protocol` means: “anything that has these two methods is fine”. The `...` is real Python. It says that there is no code here, only the shape.' },
        { line: 17, js: 7, say: 'The tool comes in as an argument. In React you know this as passing a function in through props. The component calls it, and does not care where it comes from.' },
        { line: 18, js: 8, say: 'Ask the port. This may be a real database or a dict. This line looks the same in both cases.', show: 'booking = Booking(3000, 47, False)' },
        { line: [19, 20], js: 9, say: 'A rule about money: cancel twice, and the second time gives nothing.' },
        { line: [22, 24], js: [11, 14], say: 'And the rule we wanted. You can read it, test it, and talk about it with someone who does not know Django.', show: '47 < 48, so 3000 // 2 = 1500' },
      ],
      lab: {
        file: 'gigs/cancel.py',
        demo: `
class FakeBookings:
    def __init__(self, booking):
        self.booking = booking
    def find(self, booking_id):
        return self.booking
    def mark_cancelled(self, booking_id):
        pass

for hours in (100, 48, 47):
    print(hours, "hours left:", cancel(7, FakeBookings(Booking(3000, hours))))
`,
      },
      output: `
100 hours left: 3000
48 hours left: 3000
47 hours left: 1500
`,
    },
    {
      kind: 'code',
      title: 'The edge: Django gets plugged in',
      intro: 'All the Django is here: one adapter that talks to the database, and one thin view.',
      file: 'gigs/views.py',
      code: `
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from gigs.cancel import Booking, cancel
from gigs.models import Order


class DjangoBookings:
    def find(self, booking_id):
        order = Order.objects.select_for_update().get(pk=booking_id)
        left = order.event.starts_at - timezone.now()
        return Booking(
            paid_cents=order.quantity * order.event.price_cents,
            hours_left=int(left.total_seconds() // 3600),
            cancelled=order.status == "cancelled")

    def mark_cancelled(self, booking_id):
        Order.objects.filter(pk=booking_id).update(status="cancelled")


def cancel_view(request, order_id):
    with transaction.atomic():
        refund = cancel(order_id, DjangoBookings())
    return JsonResponse({"refund_cents": refund})
`,
      stops: [
        { line: 8, say: 'The adapter. It does not have to inherit from `Bookings`. It has the two methods with the right names, and that is enough for Python and for a type checker.' },
        { line: [9, 10], say: 'Database worries stay here. It locks the row, so two taps on “Cancel” can’t both get the money. The rule does not need to know what a lock is.' },
        { line: [11, 15], say: 'Translate: from a Django row to the small `Booking` that the rule understands.', show: 'paid_cents = 2400, cancelled = False, and years left to go' },
        { line: [21, 24], say: 'The view is thin now. It opens the transaction, plugs the adapter into the rule, and turns the answer into JSON. No `if` about money in here. (To keep it short, we left out the login, the check that it is your order, and `require_POST`. A real one needs them.)', show: 'refund = 2400' },
      ],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'gigs/cancel.py': CORE, 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [path("orders/<int:order_id>/cancel/", views.cancel_view)]\n' },
        demo: 'print("first tap: ", client.post("/orders/1/cancel/").json())\nprint("second tap:", client.post("/orders/1/cancel/").json())',
      },
      output: `
first tap:  {'refund_cents': 2400}
second tap: {'refund_cents': 0}
`,
      more: [{ title: 'Do I still need tests with a real database?', text: 'Yes, a few. The fake proves that the **rule** is right. It can’t tell you that the adapter reads the right column. So write many quick tests for the rule, and one or two with Django’s `TestCase` that go through the view.' }],
    },
    {
      kind: 'guess',
      title: 'When does this help?',
      questions: [
        { ask: 'You test `cancel(7, FakeBookings(...))` with 20 different numbers of hours. How many database queries does that take?', options: [
          { text: '20, one for each find', why: 'It would be with `DjangoBookings`. The fake reads from memory.' },
          { text: '0, there is no database at all', right: true, why: 'The rule only calls what you plug in. That is why these tests take almost no time, and you can afford to test every odd case.' },
          { text: '40, one to find and one to save', why: 'That is what the real adapter does. The fake only touches a Python dict.' },
        ] },
        { ask: '`FakeBookings` does not say `class FakeBookings(Bookings)`. What does Python do when you pass it in?', options: [
          { text: 'It raises a TypeError, wrong type', why: 'Python does not check type hints while running. And even a type checker would be happy here.' },
          { text: 'It works, because the methods are there', right: true, why: 'A `Protocol` is about shape, like a type in TypeScript. If it has `find` and `mark_cancelled`, it fits.' },
          { text: 'It works, but find() gives None', why: 'It runs the fake’s own `find`. The `...` in the port is never run.' },
        ] },
        { ask: 'A new page lists all published events. An agent adds a port, two adapters and a dataclass for it. What do you say?', options: [
          { text: 'Good, every page should be built this way', why: 'Each layer is one more file to open and to keep in step. It must pay for itself.' },
          { text: 'Too much. A view with one query is fine', right: true, why: 'There is no rule to protect. Use ports where rules are tricky, or money is involved, or several places need them. Not for “read rows, send JSON”.' },
          { text: 'Good, but it needs a third adapter', why: 'More of it does not help. Ask first: which rule are we keeping safe here?' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Write the fake, and test the rule',
      intro: 'No database, no mocks. The checks run your test on the good rule, and then on broken ones.',
      template: `
from cancel import Booking, cancel

class FakeBookings:
    def __init__(self, rows):
        self.rows = rows       # {booking_id: Booking}
        self.done = []         # ids that got cancelled

    def {{1}}(self, booking_id):
        return self.rows[booking_id]

    def mark_cancelled(self, booking_id):
        self.done.{{2}}(booking_id)

def test_late_cancel_gives_half():
    fake = FakeBookings({7: Booking(paid_cents=3000, hours_left=5)})
    refund = cancel(7, {{3}})
    assert refund == {{4}}
    assert fake.done == [7]

test_late_cancel_gives_half()
print("green")
`,
      gaps: [
        { answer: 'find', hint: 'The rule calls two methods on what you plug in. Which one is missing here? Look at the port in the other tab.', wrong: 'get', tips: [[/^get$/, 'The rule asks for another name. Look at `class Bookings` in the other tab.']] },
        { answer: 'append', hint: 'Add one thing to the end of a list.', wrong: 'push', tips: [[/^push$/, 'That is JS. Python lists have another word.'], [/^add$/, 'That is for sets. For a list it is a different word.']] },
        { answer: 'fake', hint: 'Plug something in. You made it one line above.', wrong: 'FakeBookings', tips: [[/^FakeBookings$/, 'That is the class. Hand in the object that has booking 7 in it.'], [/^Bookings/, 'That is the port, only a shape. It has no code to run.']] },
        { answer: '1500', hint: '5 hours are left, so what does the rule give back of 3000?', wrong: '3000', tips: [[/^3000$/, 'That is for people who cancel in good time. Only 5 hours are left.']] },
      ],
      lab: { file: 'test_cancel.py', given: { 'cancel.py': CORE } },
      checks: `
from unittest.mock import patch

def red_with(rule):
    with patch.object(module, "cancel", rule):
        try:
            module.test_late_cancel_gives_half()
        except AssertionError:
            return True
    return False

@check("The test is green with the good rule")
def _():
    module.test_late_cancel_gives_half()

@check("It goes red when everyone gets all the money back")
def _():
    def generous(booking_id, bookings):
        bookings.mark_cancelled(booking_id)
        return bookings.find(booking_id).paid_cents
    ok(red_with(generous), "We gave 3000 back, 5 hours before the show, and your test stayed green.")

@check("It goes red when the booking is never cancelled")
def _():
    def forgets(booking_id, bookings):
        return bookings.find(booking_id).paid_cents // 2
    ok(red_with(forgets), "We paid the money but kept the booking, and your test stayed green.")
`,
      done: 'The fake is a few lines, and the test reads like the rule itself.',
    },
    {
      kind: 'write',
      title: 'Pull a price rule out of Django',
      intro: 'This rule reads orders by itself, so you can’t test it without a database. Let it ask `history` instead. Real and fake can then both be plugged in.',
      starter: `
${PRICING_HEAD}def quote(customer_id, seats, price_cents, history: History):
    # 1. Start with seats * price_cents
    # 2. 4 seats or more: 10% off
    # 3. Then, for 5 or more shows seen: 500 off
    # 4. Never less than 0. Whole cents only.
    from gigs.models import Order  # must go
    seen = Order.objects.filter(customer_id=customer_id).count()
    total = seats * price_cents
    if seen >= 5:
        total -= 500
    return total
`,
      answer: `
${PRICING_HEAD}def quote(customer_id, seats, price_cents, history: History):
    total = seats * price_cents
    if seats >= 4:
        total = total * 90 // 100
    if history.shows_seen(customer_id) >= 5:
        total -= 500
    return max(total, 0)
`,
      hints: ['The two lines with `Order` go away. The port at the top says what you can ask instead.', 'Ask with `history.shows_seen(customer_id)`. It gives you a number. Compare that number with 5.', '10% off in whole cents is `total * 90 // 100`. And `max(total, 0)` never goes below 0.'],
      tips: [[/\bMath\./, 'Python has `max(...)` built in. No `Math.` in front.'], [/=\s*History\(\)/, '`History` is only the shape. Use the `history` argument that you were given.'], [/DjangoHistory/, 'The rule should not pick the adapter. Use the `history` argument that you were given.']],
      lab: {
        file: 'gigs/pricing.py', django: true,
        given: { 'gigs/adapters.py': 'from gigs.models import Order\n\n\nclass DjangoHistory:\n    """The real one. It counts paid orders in the database."""\n\n    def shows_seen(self, customer_id):\n        orders = Order.objects.filter(customer_id=customer_id)\n        return orders.filter(status="paid").count()\n' },
        demo: `
from gigs.adapters import DjangoHistory

class Fake:
    def __init__(self, seen):
        self.seen = seen
    def shows_seen(self, customer_id):
        return self.seen

print("new, 2 seats:     ", quote(1, 2, 1000, Fake(0)))
print("new, 4 seats:     ", quote(1, 4, 1000, Fake(0)))
print("regular, 4 seats: ", quote(1, 4, 1000, Fake(9)))
print("Asha, from the db:", quote(1, 2, 1000, DjangoHistory()))
`,
      },
      checks: `
class Fake:
    def __init__(self, seen):
        self.seen, self.asked = seen, []
    def shows_seen(self, customer_id):
        self.asked.append(customer_id)
        return self.seen

@check("2 seats cost the full price, 4 seats cost 10% less")
def _():
    eq(quote(1, 2, 1000, Fake(0)), 2000)
    eq(quote(1, 3, 1000, Fake(0)), 3000)
    eq(quote(1, 4, 1000, Fake(0)), 3600)

@check("After 5 shows you get 500 off, and the 10% comes first")
def _():
    eq(quote(1, 2, 1000, Fake(4)), 2000)
    eq(quote(1, 2, 1000, Fake(5)), 1500)
    eq(quote(1, 4, 1000, Fake(5)), 3100)

@check("It asks history about the right customer")
def _():
    fake = Fake(0)
    quote(42, 1, 1000, fake)
    ok(fake.asked, "It never asked history. Call history.shows_seen(customer_id).")
    eq(set(fake.asked), {42})

@check("It never goes below 0, and gives whole cents")
def _():
    eq(quote(1, 1, 300, Fake(9)), 0)
    price = quote(1, 5, 333, Fake(0))
    ok(isinstance(price, int), f"Got {price!r}. Money is whole cents, so give back an int.")

@check("The rule does not touch the database")
def _():
    with queries() as q:
        quote(1, 4, 1000, Fake(5))
    ok(len(q) == 0, f"The rule itself made {len(q)} database query. Let history do that.")

@check("The real Django adapter fits too")
def _():
    from gigs.adapters import DjangoHistory
    from gigs.models import Order
    for _ in range(3):
        Order.objects.create(customer_id=1, event_id=1, status="paid")
    eq(quote(1, 2, 1000, DjangoHistory()), 1500)
`,
      wrong: [
        { code: `${PRICING_HEAD}def quote(customer_id, seats, price_cents, history: History):\n    from gigs.adapters import DjangoHistory\n    total = seats * price_cents\n    if seats >= 4:\n        total = total * 90 // 100\n    if DjangoHistory().shows_seen(customer_id) >= 5:\n        total -= 500\n    return max(total, 0)\n`, why: 'picks the adapter itself, so a fake is ignored' },
        { code: `${PRICING_HEAD}def quote(customer_id, seats, price_cents, history: History):\n    total = seats * price_cents\n    if history.shows_seen(customer_id) >= 5:\n        total -= 500\n    if seats >= 4:\n        total = total * 90 // 100\n    return max(total, 0)\n`, why: 'takes the 500 off before the 10%' },
        { code: `${PRICING_HEAD}def quote(customer_id, seats, price_cents, history: History):\n    total = seats * price_cents\n    if seats >= 4:\n        total = total * 90 // 100\n    if history.shows_seen(customer_id) >= 5:\n        total -= 500\n    return total\n`, why: 'a cheap ticket gets a price below 0' },
      ],
      alsoRight: [
        `
from typing import Protocol


class History(Protocol):
    def shows_seen(self, customer_id: int) -> int: ...


def quote(customer_id, seats, price_cents, history: History):
    total = seats * price_cents
    if seats >= 4:
        total = round(total * 0.9)
    seen = history.shows_seen(customer_id)
    if seen >= 5:
        total -= 500
    return total if total > 0 else 0
`,
        `${PRICING_HEAD}GROUP = 4\nREGULAR = 5\n\n\ndef quote(customer_id, seats, price_cents, history: History):\n    percent = 90 if seats >= GROUP else 100\n    off = 500 if history.shows_seen(customer_id) >= REGULAR else 0\n    return max(0, seats * price_cents * percent // 100 - off)\n`,
        'def quote(customer_id, seats, price_cents, history):\n    total = seats * price_cents\n    if seats > 3:\n        total -= total // 10\n    seen = history.shows_seen(customer_id)\n    if seen >= 5:\n        total = total - 500\n    if total < 0:\n        return 0\n    return total\n',
      ],
      done: 'The same rule ran with a fake and with the real database, and you did not change a letter in between.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'If a show is moved to a new date, people get **all** their money back. The app uses this view. The support team’s button in the admin also calls `cancel()`.',
      pr: 'Full refund when a show is moved',
      claim: 'Checks if the show was moved, and then refunds the full price. Tested in the app.',
      file: 'gigs/views.py',
      diff: `
 def cancel_view(request, order_id):
     with transaction.atomic():
         refund = cancel(order_id, DjangoBookings())
+        order = Order.objects.get(pk=order_id)
+        if order.event.extras.get("moved"):
+            refund = order.quantity * order.event.price_cents
     pay_back(order_id, refund)
     return JsonResponse({"refund_cents": refund})
`,
      bug: [5, 6],
      found: 'A new business rule was put in the view. `cancel()` does not know it, so only people who use the app get it. And it overrules the safe answer that `cancel()` gave.',
      miss: 'That line is fine. Which line decides how much money someone gets? Should that be in a view?',
      questions: [
        { ask: 'Ben phones support, one day before a show that was moved. Support presses their button. What does he get?', options: [
          { text: 'All his money, the rule is live now', why: 'It is live in the view. The admin button does not go through the view.' },
          { text: 'Half his money', right: true, why: 'The button calls `cancel()`, and that still says: less than 48 hours, half. The same show, but another answer in the app and on the phone.' },
          { text: 'An error, because extras is missing', why: 'The admin button never looks at `extras`. It has no idea there is a new rule.' },
        ] },
        { ask: 'Asha taps “Cancel” twice in the app, for a moved show. What does she get?', options: [
          { text: 'Her money once, cancel() gives 0 the second time', why: '`cancel()` does say 0. But read on: the new lines put the full price back in `refund`.' },
          { text: 'An error on the second tap', why: 'Nothing stops the second tap. The view goes on and pays.' },
          { text: 'Her money two times', right: true, why: 'The second time, `cancel()` answers 0, and the new `if` writes the full price over it.' },
        ] },
        { ask: 'Where does the new rule belong?', options: [
          { text: 'In `cancel()`, with `moved` as a new field of Booking', right: true, why: 'The adapter reads `moved` from the row, and the rule decides. Then the app and support agree, a second tap still gives 0, and the test needs no database.' },
          { text: 'In the view and also in the admin button', why: 'Two copies of a money rule. One day only one of them gets changed.' },
          { text: 'In `DjangoBookings.find()`', why: 'An adapter should only fetch and translate. A rule in there is hidden, and tests with a fake would never see it.' },
        ] },
      ],
      ask: 'If this rule is used from somewhere else tomorrow, will it still be followed?',
    },
  ],
  sources: [
    { label: 'Python 3.12: typing.Protocol', url: 'https://docs.python.org/3.12/library/typing.html#typing.Protocol' },
    { label: 'Python 3.12: dataclasses', url: 'https://docs.python.org/3.12/library/dataclasses.html' },
    { label: 'Django 5.2: select_for_update', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update' },
    { label: 'AWS: hexagonal architecture (ports and adapters)', url: 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/hexagonal-architecture.html' },
  ],
} satisfies Lesson;
