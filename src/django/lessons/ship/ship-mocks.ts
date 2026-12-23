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

const PAY = `
class CardDeclined(Exception):
    pass


class PaymentError(Exception):
    pass


def charge(amount_cents, card_token):
    """Talks to the payment company over the internet."""
    raise RuntimeError("This would take real money!")


def send_refund(order_id, amount_cents):
    """Also talks to the payment company."""
    raise RuntimeError("This would send real money!")
`;

const CHECKOUT = `
from gigs.models import Order
from gigs.pay import CardDeclined, charge


def pay_order(order, card_token):
    total = order.quantity * order.event.price_cents
    try:
        payment_id = charge(total, card_token)
    except CardDeclined:
        return None
    order.status = Order.Status.PAID
    order.save(update_fields=["status"])
    return payment_id
`;

const TESTING = `
from gigs.models import Customer, Event, Order, Venue


def make_order(seats, price_cents, status="pending"):
    shed = Venue.objects.create(name="Shed", city="Pune", capacity=9)
    show = Event.objects.create(
        title="Shed Songs", venue=shed, seats_left=9,
        price_cents=price_cents, starts_at="2030-01-05T19:00Z")
    asha = Customer.objects.create(name="Asha", email="asha@example.com")
    return Order.objects.create(
        customer=asha, event=show, quantity=seats, status=status)
`;

const DEMO = 'from config.lab import empty, quiet, report\nempty()\nreport(quiet(run_tests))';

export default {
  id: 'ship-mocks',
  steps: [
    {
      kind: 'watch',
      title: 'Swap the outside world for a stand-in',
      intro: 'You want to test the code that takes a payment. You do not want to pay each time the tests run.',
      words: [['Mock', 'A stand-in object used in a test. It does no real work. It gives the answer you choose, and remembers how it was called.'], ['Patch', 'To swap one name for a mock while a test runs, and put the real thing back at the end.']],
      scenes: [
        { say: 'A test calls `pay_order`. That calls a payment company over the internet. It is slow, it can fail, and it takes real money.', view: [{ t: 'flow', nodes: [{ name: 'Test', icon: 'code' }, { name: 'pay_order', icon: 'server' }, { name: 'Payment company', icon: 'card', tone: 'bad' }], move: { from: 0, to: 2, label: 'charge 1000', tone: 'bad' } }] },
        { button: 'Use a mock', say: 'So for the test we put a mock in its place. It answers at once, and writes down what it was asked.', view: [{ t: 'flow', nodes: [{ name: 'Test', icon: 'code' }, { name: 'pay_order', icon: 'server' }, { name: 'Mock', icon: 'shield', tone: 'good', note: 'called with 1000' }], move: { from: 0, to: 2, label: 'charge 1000' } }] },
        { button: 'Where does the name live?', say: '`checkout.py` says `from gigs.pay import charge`. That makes a **second name** for the same function. Now each file has its own.', view: [{ t: 'code', file: 'gigs/checkout.py', text: 'from gigs.pay import charge', on: 1 }, { t: 'vars', title: 'Names, and what they point to', items: [{ name: 'gigs.pay.charge', value: 'the real function' }, { name: 'gigs.checkout.charge', value: 'the real function' }] }] },
        { button: 'Patch the wrong name', say: 'Patch the name in `pay.py`, and `checkout.py` does not notice. It uses its own name, which is still the real one. Real money moves!', view: [{ t: 'code', text: 'patch("gigs.pay.charge")' }, { t: 'vars', title: 'Names, and what they point to', items: [{ name: 'gigs.pay.charge', value: 'the mock', tone: 'warn' }, { name: 'gigs.checkout.charge', value: 'the real function', tone: 'bad' }] }] },
        { button: 'Patch the right name', say: 'Patch the name in the file that **uses** it. Now `pay_order` finds the mock.', view: [{ t: 'code', text: 'patch("gigs.checkout.charge")' }, { t: 'vars', title: 'Names, and what they point to', items: [{ name: 'gigs.pay.charge', value: 'the real function' }, { name: 'gigs.checkout.charge', value: 'the mock', tone: 'good' }] }] },
      ],
      moral: 'Mock the outside world, so tests are fast, free and the same every time. And patch the name **where it is used**, not where it was written.',
    },
    {
      kind: 'code',
      title: 'Choose the answer, then check the question',
      intro: 'Two tests: one where the payment works, and one where the card is declined. You can read `pay_order` at the end of this page.',
      file: 'gigs/tests.py',
      code: `
from unittest.mock import patch
from django.test import TestCase
from gigs.checkout import pay_order
from gigs.pay import CardDeclined
from gigs.testing import make_order

CHARGE = "gigs.checkout.charge"


class PayOrderTests(TestCase):
    def test_charges_the_full_price(self):
        order = make_order(seats=2, price_cents=500)
        with patch(CHARGE, autospec=True) as charge:
            charge.return_value = "pay_1"
            self.assertEqual(pay_order(order, "card_a"), "pay_1")
        charge.assert_called_once_with(1000, "card_a")

    def test_declined_card_is_not_paid(self):
        order = make_order(seats=1, price_cents=500)
        with patch(CHARGE, autospec=True) as charge:
            charge.side_effect = CardDeclined
            self.assertIsNone(pay_order(order, "card_a"))
        order.refresh_from_db()
        self.assertEqual(order.status, "pending")
`,
      js: `
vi.mock('./pay');
import { charge } from './pay';

it('charges the full price', async () => {
  charge.mockResolvedValue('pay_1');
  expect(await payOrder(order, 'card_a')).toBe('pay_1');
  expect(charge).toHaveBeenCalledTimes(1);
  expect(charge).toHaveBeenCalledWith(1000, 'card_a');
});

it('does not mark a declined card as paid', async () => {
  charge.mockRejectedValue(new CardDeclined());
  expect(await payOrder(order, 'card_a')).toBe(null);
});
`,
      jsTitle: 'The same in Vitest',
      stops: [
        { line: 7, js: 1, say: 'The name to swap, as text: file first, then the name inside it. Here is the difference with JS. `vi.mock` replaces the whole module for everyone. `patch` changes **one name in one file**.' },
        { line: 13, js: 4, say: 'The swap lasts as long as the `with` block. After it, the real function is back. `autospec=True` makes the mock as strict as the real function, so a call with wrong arguments is an error.', show: 'gigs.checkout.charge is now a mock' },
        { line: 14, js: 5, say: '`return_value` is the answer the mock gives. We choose it, so we know exactly what should come out at the end.' },
        { line: 15, js: 6, say: 'Now run the real `pay_order`. Only `charge` is fake. The sum, the database and the order are all real.', show: 'pay_order(...) gives "pay_1"' },
        { line: 16, js: [7, 8], say: 'The mock remembers its calls. This line goes red if it was called zero times, twice, or with another amount. 2 seats at 500 must be 1000.', show: 'called once, with (1000, "card_a")' },
        { line: 21, js: 12, say: '`side_effect` makes the mock raise an error instead of answering. This is how you test the bad day, which you can’t order from a real payment company.' },
        { line: [22, 24], js: 13, say: 'The card was declined, so there is no payment id. And the order in the database must still be waiting for money.', show: 'order.status = "pending"' },
      ],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: {
          'gigs/checkout.py': CHECKOUT,
          'gigs/pay.py': PAY,
          'gigs/testing.py': TESTING,
        },
        hidden: { 'config/lab.py': LAB },
        demo: DEMO,
      },
      output: 'green test_charges_the_full_price\ngreen test_declined_card_is_not_paid',
      more: [
        { title: 'Show me the code under test', text: '`charge` lives in `gigs/pay.py`. The real one talks to the payment company. `make_order` is a small helper that puts one order with status “pending” in the test database.', code: CHECKOUT },
        { title: 'You will also see patch as a decorator', text: 'It does the same, for the whole test. With two of them, the **lowest** one is the first argument. That order surprises everyone once.', code: '@patch("gigs.checkout.log_sale")\n@patch("gigs.checkout.charge", autospec=True)\ndef test_pay(self, charge, log_sale):\n    ...' },
        { title: 'What should I mock, and what not?', text: 'Mock what is outside your control: other companies, email and text services, sometimes the clock. Keep your own rules and the test database real. Django already swaps email for you in tests: sent mails land in `django.core.mail.outbox`.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Mocks can make a test green for the wrong reason. Can you spot when?',
      questions: [
        { ask: '`checkout.py` has `from gigs.pay import charge`. What happens in this test?', code: 'with patch("gigs.pay.charge") as charge:\n    pay_order(order, "card_a")', options: [
          { text: 'The mock is used, because it is the same function', why: 'It was the same function. But patching moves a **name**, not the function. `checkout.py` has its own name for it.' },
          { text: 'The real charge function runs', right: true, why: 'The name in `gigs.pay` now points to the mock. The name in `gigs.checkout` still points to the real one, and that is the one `pay_order` uses.' },
          { text: 'patch gives an error about the wrong place', why: 'The name exists, so `patch` is happy. That is why this slip is hard to see.' },
        ] },
        { ask: 'pay_order has a bug and charges the card twice. What does this line do?', code: 'charge.assert_called_once', options: [
          { text: 'It goes red, because there were two calls', why: 'It would, with `()` at the end. Look closely.' },
          { text: 'Nothing. The test stays green', right: true, why: 'Without `()` the line only looks at the method and never calls it. The customer pays twice, and no test tells you. Always check for the brackets.' },
          { text: 'It gives a SyntaxError', why: 'Naming a method without calling it is normal Python.' },
        ] },
        { ask: 'The real `charge` now needs a third argument, `currency`. Nobody changed `checkout.py`. Which test notices?', options: [
          { text: 'One with a plain `patch(CHARGE)`', why: 'A plain mock accepts any arguments, right or wrong. The test stays green, and the live site crashes with a TypeError.' },
          { text: 'One with `patch(CHARGE, autospec=True)`', right: true, why: 'It copies the arguments of the real function, so the old call raises a TypeError in the test too.' },
          { text: 'Neither, a mock never looks at the real one', why: 'With `autospec=True` it does. That is its whole job.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Test a text message that times out',
      intro: '`remind` sends a text message. After a timeout it tries one more time. The checks run your tests on good code, then on broken code.',
      template: `
from unittest.mock import patch
from django.test import TestCase
from gigs.reminders import remind

SEND = "{{1}}"

class RemindTests(TestCase):
    def test_sends_one_text(self):
        with patch(SEND, autospec=True) as send_text:
            send_text.{{2}} = "msg_1"
            self.assertEqual(remind("555-0100", "Jazz"), "msg_1")
        send_text.{{3}}("555-0100", "Jazz is today")

    def test_tries_again_after_a_timeout(self):
        with patch(SEND, autospec=True) as send_text:
            # First call: a timeout. Second call: it works.
            send_text.{{4}} = [TimeoutError, "msg_2"]
            self.assertEqual(remind("555-0100", "Jazz"), "msg_2")
`,
      gaps: [
        { answer: 'gigs.reminders.send_text', hint: 'File first, then the name. Which file **uses** `send_text`?', wrong: 'gigs.texts.send_text', tips: [[/^gigs\.texts/, 'That is where it was written. Patch it where it is used.'], [/\//, 'Use dots, not slashes, and leave out `.py`.'], [/^send_text$/, 'Say which file it is in, too: `gigs.something.send_text`.'], [/["']/, 'The quotes are already there.']] },
        { answer: 'return_value', hint: 'The answer that the mock gives back.', wrong: 'returns', tips: [[/^mock/i, 'That is the JS way. In Python you set `return_value`.']] },
        { answer: 'assert_called_once_with', hint: 'Check that there was exactly one call, with these two arguments.', wrong: 'assert_called_with', tips: [[/^assert_called_with$/, 'That only looks at the last call. If people got two texts, it would not notice.'], [/^toHave/, 'That is the Jest name. Python’s name starts with `assert_`.']] },
        { answer: 'side_effect', hint: 'Give it an error to raise it. Give it a **list** and each call takes the next thing in it.', wrong: 'return_value', tips: [[/^return_value$/, 'Then every call gives back the whole list, and nothing is raised.']] },
      ],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: {
          'gigs/reminders.py': 'from gigs.texts import send_text\n\n\ndef remind(phone, show):\n    for _ in range(2):\n        try:\n            return send_text(phone, f"{show} is today")\n        except TimeoutError:\n            pass\n    return None\n',
          'gigs/texts.py': 'def send_text(phone, message):\n    """Talks to the text message company."""\n    raise RuntimeError("This would send a real text!")\n',
        },
        hidden: { 'config/lab.py': LAB },
        demo: DEMO,
      },
      checks: `
from unittest.mock import patch
from config.lab import first_problem, quiet
from gigs import reminders

def with_code(broken):
    first = quiet(run_tests)
    ok(first.ran and first.ok, "First get both tests green on the good code.")
    with patch("gigs.reminders.remind", broken), patch.object(module, "remind", broken):
        return quiet(run_tests)

def twice(phone, text):
    for _ in range(2):
        try:
            return reminders.send_text(phone, text)
        except TimeoutError:
            pass

@check("Both tests are green on the good code")
def _():
    result = quiet(run_tests)
    ok(result.ok, f"The code is fine, but a test is red: {first_problem(result)}")

@check("They go red when the text says the wrong day")
def _():
    ok(not with_code(lambda phone, show: twice(phone, f"{show} is tomorrow")).ok, "We sent “is tomorrow”, and your tests stayed green.")

@check("They go red when people get the text twice")
def _():
    def double(phone, show):
        answer = twice(phone, f"{show} is today")
        try:
            reminders.send_text(phone, f"{show} is today")
        except Exception:
            pass
        return answer
    ok(not with_code(double).ok, "We sent the same text two times, and your tests stayed green.")

@check("They go red when it gives up after one timeout")
def _():
    def once(phone, show):
        try:
            return reminders.send_text(phone, f"{show} is today")
        except TimeoutError:
            return None
    ok(not with_code(once).ok, "We took out the second try, and your tests stayed green.")
`,
      done: 'You tested a timeout without waiting for one, and nobody got a text.',
    },
    {
      kind: 'write',
      title: 'Test a refund, on a good day and a bad day',
      intro: 'Read `refunds.py` first. Then write two tests. The bad day is the important one: if the refund fails, the order must **not** be cancelled.',
      starter: `
from unittest.mock import patch
from django.test import TestCase
from gigs.pay import PaymentError
from gigs.refunds import refund_order
from gigs.testing import make_order


class RefundTests(TestCase):
    # Good day: send_refund gets the order id and the full amount,
    # and the order ends up "cancelled".
    def test_refund(self):
        order = make_order(seats=3, price_cents=500, status="paid")

    # Bad day: send_refund raises PaymentError.
    # The order must stay "paid".
    def test_refund_fails(self):
        order = make_order(seats=3, price_cents=500, status="paid")
`,
      answer: `
from unittest.mock import patch
from django.test import TestCase
from gigs.pay import PaymentError
from gigs.refunds import refund_order
from gigs.testing import make_order


class RefundTests(TestCase):
    def test_refund(self):
        order = make_order(seats=3, price_cents=500, status="paid")
        with patch("gigs.refunds.send_refund", autospec=True) as send:
            refund_order(order)
        send.assert_called_once_with(order.id, 1500)
        order.refresh_from_db()
        self.assertEqual(order.status, "cancelled")

    def test_refund_fails(self):
        order = make_order(seats=3, price_cents=500, status="paid")
        with patch("gigs.refunds.send_refund", side_effect=PaymentError):
            refund_order(order)
        order.refresh_from_db()
        self.assertEqual(order.status, "paid")
`,
      hints: ['Both tests start with `with patch("gigs.refunds.send_refund", autospec=True) as send:` and call `refund_order(order)` inside it.', 'Good day: after the block, `send.assert_called_once_with(order.id, 1500)`. Then read the order again and check its status.', 'Bad day: set `send.side_effect = PaymentError` before you call `refund_order`. After it, `order.refresh_from_db()` and the status must still be `"paid"`.'],
      tips: [[/patch\(\s*["']gigs\.pay\./, 'That is where `send_refund` was written. Patch it in the file that uses it: `gigs.refunds`.'], [/assert_called\w*\s*$/m, 'A check needs brackets at the end, or it never runs.']],
      lab: {
        file: 'gigs/tests.py', django: true,
        given: {
          'gigs/refunds.py': 'from gigs.models import Order\nfrom gigs.pay import PaymentError, send_refund\n\n\ndef refund_order(order):\n    amount = order.quantity * order.event.price_cents\n    try:\n        send_refund(order.id, amount)\n    except PaymentError:\n        return False\n    order.status = Order.Status.CANCELLED\n    order.save(update_fields=["status"])\n    return True\n',
          'gigs/pay.py': PAY,
          'gigs/testing.py': TESTING,
        },
        hidden: { 'config/lab.py': LAB },
        demo: DEMO,
      },
      checks: `
from unittest.mock import patch
from config.lab import empty, first_problem, quiet
from gigs import refunds

def with_code(broken):
    empty()
    first = quiet(run_tests)
    ok(first.ran and first.ok, "First get your tests green on the good code.")
    with patch("gigs.refunds.refund_order", broken), patch.object(module, "refund_order", broken, create=True):
        return quiet(run_tests)

def cancel(order):
    order.status = "cancelled"
    order.save()
    return True

@check("Your tests are green on the good code")
def _():
    empty()
    result = quiet(run_tests)
    ok(result.ran > 0, "No test ran. Its name must start with test_.")
    ok(result.ok, f"The code is fine, but a test is red: {first_problem(result)}")

@check("They go red when only one ticket is refunded")
def _():
    def one_ticket(order):
        try:
            refunds.send_refund(order.id, order.event.price_cents)
        except refunds.PaymentError:
            return False
        return cancel(order)
    ok(not with_code(one_ticket).ok, "We sent back money for 1 ticket, not for all of them, and your tests stayed green. Check what send_refund was called with.")

@check("They go red when the order is not cancelled")
def _():
    def forgets(order):
        try:
            refunds.send_refund(order.id, order.quantity * order.event.price_cents)
        except refunds.PaymentError:
            return False
        return True
    ok(not with_code(forgets).ok, "We sent the money but never cancelled the order, and your tests stayed green. Read the order again and check its status.")

@check("They go red when a failed refund cancels the order")
def _():
    def too_early(order):
        amount = order.quantity * order.event.price_cents
        cancel(order)
        try:
            refunds.send_refund(order.id, amount)
        except refunds.PaymentError:
            return False
        return True
    ok(not with_code(too_early).ok, "We cancelled the order, but the money never went back, and your tests stayed green. Make send_refund raise PaymentError, then check the status.")
`,
      wrong: [
        { code: 'from unittest.mock import patch\nfrom django.test import TestCase\nfrom gigs.pay import PaymentError\nfrom gigs.refunds import refund_order\nfrom gigs.testing import make_order\n\n\nclass RefundTests(TestCase):\n    def test_refund(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        with patch("gigs.pay.send_refund", autospec=True) as send:\n            refund_order(order)\n        send.assert_called_once_with(order.id, 1500)\n', why: 'patched where it was written, so the real one runs' },
        { code: 'from unittest.mock import patch\nfrom django.test import TestCase\nfrom gigs.pay import PaymentError\nfrom gigs.refunds import refund_order\nfrom gigs.testing import make_order\n\n\nclass RefundTests(TestCase):\n    def test_refund(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        with patch("gigs.refunds.send_refund", autospec=True) as send:\n            refund_order(order)\n        send.assert_called_once()\n        order.refresh_from_db()\n        self.assertEqual(order.status, "cancelled")\n\n    def test_refund_fails(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        with patch("gigs.refunds.send_refund", side_effect=PaymentError):\n            refund_order(order)\n        order.refresh_from_db()\n        self.assertEqual(order.status, "paid")\n', why: 'never checks the amount' },
        { code: 'from unittest.mock import patch\nfrom django.test import TestCase\nfrom gigs.pay import PaymentError\nfrom gigs.refunds import refund_order\nfrom gigs.testing import make_order\n\n\nclass RefundTests(TestCase):\n    def test_refund(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        with patch("gigs.refunds.send_refund", autospec=True) as send:\n            refund_order(order)\n        send.assert_called_once_with(order.id, 1500)\n        order.refresh_from_db()\n        self.assertEqual(order.status, "cancelled")\n\n    def test_refund_fails(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        with patch("gigs.refunds.send_refund", side_effect=PaymentError):\n            self.assertFalse(refund_order(order))\n', why: 'checks the answer, but not the order in the database' },
      ],
      alsoRight: [
        `
from unittest.mock import patch
from django.test import TestCase
from gigs.pay import PaymentError
from gigs.refunds import refund_order
from gigs.testing import make_order


class RefundTests(TestCase):
    def test_refund(self):
        order = make_order(seats=3, price_cents=500, status="paid")
        with patch("gigs.refunds.send_refund", autospec=True) as send:
            refund_order(order)
            send.assert_called_with(order.id, 3 * 500)
        order.refresh_from_db()
        self.assertEqual(order.status, order.Status.CANCELLED)

    def test_refund_fails(self):
        order = make_order(seats=3, price_cents=500, status="paid")
        with patch("gigs.refunds.send_refund", autospec=True) as send:
            send.side_effect = PaymentError("no connection")
            self.assertFalse(refund_order(order))
        order.refresh_from_db()
        self.assertEqual(order.status, "paid")
`,
        'from unittest.mock import patch\nfrom django.test import TestCase\nfrom gigs import refunds\nfrom gigs.models import Order\nfrom gigs.pay import PaymentError\nfrom gigs.testing import make_order\n\n\nclass RefundTests(TestCase):\n    def setUp(self):\n        self.order = make_order(seats=2, price_cents=700, status="paid")\n\n    @patch.object(refunds, "send_refund")\n    def test_refund(self, send):\n        self.assertTrue(refunds.refund_order(self.order))\n        self.assertEqual(send.call_args_list, [((self.order.id, 1400),)])\n        self.assertTrue(Order.objects.filter(status="cancelled").exists())\n\n    @patch.object(refunds, "send_refund", side_effect=PaymentError)\n    def test_refund_fails(self, send):\n        refunds.refund_order(self.order)\n        self.assertFalse(Order.objects.filter(status="cancelled").exists())\n',
        'from unittest.mock import patch\nfrom django.test import TestCase\nfrom gigs.models import Order\nfrom gigs.pay import PaymentError\nfrom gigs.refunds import refund_order\nfrom gigs.testing import make_order\n\n\nclass RefundTests(TestCase):\n    def test_both_days(self):\n        order = make_order(seats=3, price_cents=500, status="paid")\n        sent = []\n\n        def broken_line(order_id, amount_cents):\n            raise PaymentError("no connection")\n\n        with patch("gigs.refunds.send_refund", broken_line):\n            refund_order(order)\n        assert Order.objects.get().status == "paid"\n        with patch("gigs.refunds.send_refund", lambda *args: sent.append(args)):\n            refund_order(order)\n        assert sent == [(order.id, 1500)]\n        assert Order.objects.get().status == "cancelled"\n',
      ],
      done: 'Three broken versions, three red tests. The last one would have cancelled tickets and kept people’s money.',
    },
    {
      kind: 'review',
      title: 'Would you merge this test?',
      intro: 'The code already has a group discount: 4 or more seats cost 10% less. An agent adds a test for it.',
      pr: 'Test the group discount',
      claim: '4 seats at 500 are 2000. With 10% off, the card is charged 1800. Mocks keep the test fast.',
      file: 'gigs/tests.py',
      diff: `
 class PayOrderTests(TestCase):
+    @patch("gigs.checkout.order_total", return_value=1800)
+    @patch("gigs.checkout.charge", autospec=True)
+    def test_group_discount(self, charge, order_total):
+        order = make_order(seats=4, price_cents=500)
+        pay_order(order, "card_a")
+        charge.assert_called_once_with(1800, "card_a")
`,
      bug: [2],
      found: 'The discount is worked out in `order_total`, and that is mocked too. The test hands in 1800, and then checks that 1800 comes out.',
      miss: 'That line is fine. Which function works out the discount? And is the real one running in this test?',
      questions: [
        { ask: 'Someone deletes the discount from `order_total`. What do people notice?', options: [
          { text: 'Groups pay full price, and all tests are green', right: true, why: 'The real `order_total` never runs in this test. It could be empty and the test would still pass.' },
          { text: 'Nothing, because this test stops the change', why: 'The test never calls the real function, so it can’t see the change.' },
          { text: 'Payments fail, because 1800 is hard-coded', why: 'That number is only in the test. The live site uses the real function.' },
        ] },
        { ask: 'What is the best fix?', options: [
          { text: 'Remove the `order_total` patch, keep the `charge` one', right: true, why: 'Now the real sum runs, and only the payment company is fake. If the discount breaks, 2000 is charged and the test goes red.' },
          { text: 'Remove both patches', why: 'Then the test would call the real payment company.' },
          { text: 'Add `autospec=True` to the `order_total` patch', why: 'That checks the arguments. The discount itself would still be skipped.' },
        ] },
      ],
      ask: 'Is the thing this test is about still real, or did we mock it away?',
    },
  ],
  simulated: 'The payment and text message functions here are made up, and only raise an error if they really run. The mocks and the tests are the real `unittest.mock` and the real Django `TestCase`. The lab empties the practice tables first, like a real test database.',
  sources: [
    { label: 'Python 3.12: where to patch', url: 'https://docs.python.org/3.12/library/unittest.mock.html#where-to-patch' },
    { label: 'Python 3.12: patch and autospec', url: 'https://docs.python.org/3.12/library/unittest.mock.html#unittest.mock.patch' },
    { label: 'Python 3.12: side_effect', url: 'https://docs.python.org/3.12/library/unittest.mock.html#unittest.mock.Mock.side_effect' },
    { label: 'Django 5.2: email in tests', url: 'https://docs.djangoproject.com/en/5.2/topics/testing/tools/#email-services' },
  ],
} satisfies Lesson;
