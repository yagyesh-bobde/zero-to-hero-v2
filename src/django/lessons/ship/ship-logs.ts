import type { Lesson } from '../../types';

const TRACE = `Traceback (most recent call last):
  File ".../django/core/handlers/exception.py", line 55
    response = get_response(request)
  File ".../django/core/handlers/base.py", line 197
    response = wrapped_callback(request, ...)
  File "gigs/views.py", line 8, in event_detail
    return JsonResponse(event_card(event))
  File "gigs/cards.py", line 4, in event_card
    "age": event.extras["age"],
KeyError: 'age'`;

const PAYMENTS = `
def charge(card_number, amount_cents):
    """A pretend payment company. Big amounts take too long."""
    if amount_cents > 50000:
        raise TimeoutError("no answer in 10 seconds")
    return "pay_1"
`;

/** Catches every log line that is written inside the block. */
const LOGGED = `
import contextlib
import logging
import payments

@contextlib.contextmanager
def logged():
    lines = []
    class Keep(logging.Handler):
        def emit(self, record):
            try:
                record.text = record.getMessage()
            except (TypeError, ValueError, KeyError):
                fail(f"This line can't be filled in: {record.msg!r}. Is there one %s for each value?")
            lines.append(record)
    root, keep = logging.getLogger(), Keep()
    old = root.level
    root.addHandler(keep)
    root.setLevel(logging.DEBUG)
    try:
        yield lines
    finally:
        root.removeHandler(keep)
        root.setLevel(old)
`;

const SHOW_LOGS = `
import logging
root = logging.getLogger()
logging.basicConfig(level=logging.INFO, force=True, format="%(levelname)s %(message)s")
`;

export default {
  id: 'ship-logs',
  steps: [
    {
      kind: 'watch',
      title: 'Read an error from the bottom up',
      intro: 'One event page is broken on the live site. All you have is this wall of text. Reading it is easy, once you know where to start.',
      words: [['Stack frame', 'One “File …, line …” entry in a traceback. It is one function that was in the middle of its work when the error came.']],
      scenes: [
        { say: 'A person taps an event and sees an error page. The server wrote down this traceback. Most people start at the top, and get lost.', view: [{ t: 'row', blocks: [{ t: 'screen', title: 'Mill Sessions', kind: 'error', lines: ['Server error (500)'] }, { t: 'code', lang: 'text', file: 'traceback', text: TRACE }] }] },
        { button: 'Go to the last line', say: 'Start here. It says **what** went wrong: some dict has no key called `age`.', view: [{ t: 'code', lang: 'text', file: 'traceback', text: TRACE, on: 10 }] },
        { button: 'One step up', say: 'The frame right above says **where**: file `gigs/cards.py`, line 4, in the function `event_card`. It even shows the line of code.', view: [{ t: 'code', lang: 'text', file: 'traceback', text: TRACE, on: [8, 9] }] },
        { button: 'And who called that?', say: 'Go up again. The view `event_detail` called `event_card`. Both files are in your project. This is the part you can fix.', view: [{ t: 'code', lang: 'text', file: 'traceback', text: TRACE, on: [6, 7] }] },
        { button: 'What about the top?', say: 'These frames are inside Django. Your code runs because Django called it, so they are in **every** traceback. Skip them.', view: [{ t: 'code', lang: 'text', file: 'traceback', text: TRACE, on: [2, 5] }] },
        { button: 'Now look at the data', say: 'You know the line. So look at the row it was working on. Most events have an `age` in `extras`. This one does not.', view: [{ t: 'table', name: 'event', cols: ['title', 'extras'], rows: [{ cells: ['Folk Night', '{"age": "all", …}'] }, { cells: ['Mill Sessions', '{"tags": …, "seated": false}'], tone: 'changed' }] }, { t: 'code', file: 'gigs/cards.py', text: '"age": event.extras.get("age", "all"),' }] },
      ],
      moral: '**Last line: what. Lowest frame in your own files: where.** Then find the data that was different. Do that before you ask an agent, and you can check its answer.',
    },
    {
      kind: 'code',
      title: 'Write logs that help you at 3 in the morning',
      intro: 'You can’t stop a live site and look inside. So the code must leave notes as it works. Here are good ones.',
      words: [['Log', 'Notes that a running program writes, line by line, so you can read later what happened.'], ['Log level', 'How serious a line is: DEBUG, INFO, WARNING, ERROR, CRITICAL. A site can choose to drop the small ones.']],
      file: 'checkout.py',
      code: `
import logging
from payments import charge
import log_setup

logger = logging.getLogger(__name__)

def pay(order_id, amount_cents):
    logger.debug("pay() starts")
    logger.info("order %s: charging %s", order_id, amount_cents)
    try:
        charge("card_a", amount_cents)
    except TimeoutError:
        logger.exception("order %s: payment failed", order_id)
        return False
    logger.info("order %s: paid", order_id)
    return True

pay(7, 1200)
pay(8, 99000)
`,
      js: `
const logger = pino({ name: 'checkout' });

async function pay(orderId, amountCents) {
  logger.debug('pay() starts');
  logger.info({ orderId, amountCents }, 'charging');
  try {
    await charge('card_a', amountCents);
  } catch (err) {
    logger.error({ err, orderId }, 'payment failed');
    return false;
  }
  logger.info({ orderId }, 'paid');
  return true;
}
`,
      jsTitle: 'The same with a JS log library (pino)',
      stops: [
        { line: 3, say: 'This small file says how lines look, and from which level we keep them. In a Django project, that lives in `settings.py`, under `LOGGING`.' },
        { line: 5, js: 1, say: 'Each file gets its own logger. `__name__` is the name of the file, so every line says where it came from. You will see this same line at the top of most Django files.', show: '__name__ = "checkout"' },
        { line: 8, js: 4, say: 'DEBUG is for tiny details. Here we keep INFO and up, so this line is dropped. You could turn it on while you hunt a bug, without touching the code.' },
        { line: 9, js: 5, say: 'INFO is for normal steps. The values come **after** the text, and fill the `%s` spots in order. The logger only does that work if the line is kept. The order id is what you will search for later.', show: 'INFO checkout: order 7: charging 1200' },
        { line: 13, js: 9, say: '`logger.exception` writes an ERROR line **and** the whole traceback. Use it inside `except`. Without it, the `except` would swallow the error, and nobody would ever know why it failed.', show: 'ERROR checkout: order 8: payment failed' },
        { line: 15, js: 12, say: 'After a good payment there is a line too. So when someone asks “was order 7 paid?”, you can answer from the log.', show: 'INFO checkout: order 7: paid' },
      ],
      lab: {
        file: 'checkout.py',
        given: { 'log_setup.py': 'import logging\n\nlogging.basicConfig(\n    level=logging.INFO, force=True,\n    format="%(levelname)s %(name)s: %(message)s")\n', 'payments.py': PAYMENTS },
        demo: 'import logging\nlogging.getLogger().handlers.clear()',
      },
      output: `
INFO checkout: order 7: charging 1200
INFO checkout: order 7: paid
INFO checkout: order 8: charging 99000
ERROR checkout: order 8: payment failed
Traceback (most recent call last):
  File "/work/checkout.py", line 11, in pay
    charge("card_a", amount_cents)
  File "/work/payments.py", line 4, in charge
    raise TimeoutError("no answer in 10 seconds")
TimeoutError: no answer in 10 seconds
`,
      more: [
        { title: 'Many people at once: give each request an id', text: 'On a busy site, the lines of many requests are mixed together. So a middleware makes one random id for each request, and a small filter adds it to every log line. Then you search for one id and see one person’s whole story. A `ContextVar` is a global variable that has its own value for each request.', code: 'request_id = ContextVar("request_id", default="-")\n\nclass AddRequestId(logging.Filter):\n    def filter(self, record):\n        record.request_id = request_id.get()\n        return True\n\n# In the middleware, before get_response(request):\nrequest_id.set(uuid4().hex)\n\n# In LOGGING, the format:\n"%(levelname)s [%(request_id)s] %(message)s"' },
        { title: 'What if I don’t catch the error at all?', text: 'That is often best. Django catches it, sends the person a 500 page, and writes the traceback to its own logger, `django.request`, at level ERROR. Only catch an error yourself when you can do something useful about it.' },
      ],
    },
    {
      kind: 'guess',
      title: 'What does the log tell you?',
      questions: [
        { ask: 'A traceback can have two parts. Which error came **first**, and started the trouble?', code: 'Traceback (most recent call last):\n  File "gigs/pay.py", line 8, in find_card\n    return cards[name]\nKeyError: \'card_9\'\n\nDuring handling of the above exception,\nanother exception occurred:\n\nTraceback (most recent call last):\n  File "gigs/views.py", line 21, in pay_view\n    logger.error("no card for " + order.id)\nTypeError: can only concatenate str (not "int") to str', lang: 'text', options: [
          { text: 'The KeyError at the top', right: true, why: 'The card was missing. Then the code that wanted to report that broke too. With two parts, the oldest error is on top. Here there are two bugs to fix.' },
          { text: 'The TypeError at the bottom', why: 'That one made the page crash in the end. But it only happened while Python was dealing with the KeyError.' },
          { text: 'They came at the same time', why: 'One line runs after the other. “During handling of the above” tells you the order.' },
        ] },
        { ask: 'At night, payments fail. The log is full of this line. What can you find out from it?', code: 'try:\n    charge(card, amount)\nexcept Exception:\n    logger.error("payment failed")', options: [
          { text: 'Which orders failed, by searching for the line', why: 'There is no order id in the text. 300 lines, all the same.' },
          { text: 'The reason, because ERROR adds a traceback', why: '`logger.error` only writes your text. `logger.exception` adds the traceback.' },
          { text: 'Only that something failed, not what or why', right: true, why: 'No order id and no traceback. Use `logger.exception("order %s: payment failed", order_id)` and you have both.' },
        ] },
        { ask: 'Two people pay in the same second. Their lines are mixed in the log. What helps you follow one of them?', options: [
          { text: 'A request id in every line', right: true, why: 'All lines from one request carry the same id. Search for it, and the other person’s lines are gone.' },
          { text: 'More exact times in every line', why: 'It tells you the order of the lines, but not which person each one belongs to.' },
          { text: 'Writing every line at level ERROR', why: 'Then real errors get lost between normal lines, and they are still mixed.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Pick the right level',
      intro: 'A small program checks tickets at the door. Give each line the right level and fill in its value.',
      template: `
import logging

logger = logging.getLogger({{1}})
seen = set()

def check_in(ticket):
    if ticket in seen:
        # Strange, but the program still works fine.
        logger.{{2}}("ticket %s was used twice", ticket)
        return False
    seen.add(ticket)
    logger.info("ticket {{3}} is in", ticket)
    return True

def how_full(people, seats):
    try:
        return people / seats
    except ZeroDivisionError:
        logger.{{4}}("a room with %s seats", seats)
        return None
`,
      gaps: [
        { answer: '__name__', hint: 'The name of this file. Python has it ready, with two underscores on each side.', wrong: 'name', tips: [[/^_name_$/, 'Two underscores on each side.'], [/^["']__name__["']$/, 'Without the quotes. It is a variable, not a text.']] },
        { answer: 'warning', hint: 'INFO is for normal things, ERROR is for “it failed”. What is in between?', wrong: 'info', tips: [[/^WARNING/, 'The method is written in small letters.'], [/^error$/, 'Nothing failed here. The program did its job, and saw something odd.']] },
        { answer: '%s', hint: 'The spot where the logger puts the value.', wrong: '{ticket}', tips: [[/[{}]/, 'Curly brackets need an f-string. The logger fills in `%s`.']] },
        { answer: 'exception', hint: 'We are inside an `except`. Which one also writes the traceback?', wrong: 'error', tips: [[/^error$/, 'Right level, but without the traceback you don’t see which line broke.'], [/^traceback$/, 'Close. The method has the name of the thing you caught.']] },
      ],
      lab: { file: 'door.py', demo: `${SHOW_LOGS}check_in("A1")\ncheck_in("A1")\nhow_full(40, 0)\nroot.handlers.clear()` },
      checks: `
${LOGGED.replace('import payments\n', '')}
@check("The logger has the name of the file")
def _():
    eq(logger.name, "door")

@check("A normal check-in is an INFO line with the ticket")
def _():
    with logged() as lines:
        eq(check_in("B7"), True)
    eq([(r.levelname, r.text) for r in lines], [("INFO", "ticket B7 is in")])

@check("The same ticket twice gives a WARNING")
def _():
    check_in("C3")
    with logged() as lines:
        eq(check_in("C3"), False)
    eq([(r.levelname, r.text) for r in lines], [("WARNING", "ticket C3 was used twice")])

@check("A room with 0 seats gives an ERROR with its traceback")
def _():
    with logged() as lines:
        eq(how_full(40, 0), None)
    ok(lines and lines[-1].levelname == "ERROR", "This one did fail, so it should be at level ERROR.")
    ok(lines[-1].exc_info, "The line is there, but the traceback is not. You can't see which line broke.")
`,
      done: 'INFO for normal, WARNING for strange, ERROR for failed. Now a person can filter the log and trust it.',
    },
    {
      kind: 'write',
      title: 'Fix the notes an agent left behind',
      intro: 'This function works, but its notes are bad: `print`, no order id, no reason, and a full card number for all to read. Give it proper log lines.',
      starter: `
import logging
from payments import charge

logger = logging.getLogger(__name__)


def pay_order(order_id, card_number, amount_cents):
    # Use the logger, and put the order id in every line:
    #   INFO  when it starts, with the amount
    #   INFO  when it is paid
    #   ERROR when it fails, with the traceback
    # The card number must never be in the log.
    print("paying with card", card_number)
    try:
        payment_id = charge(card_number, amount_cents)
    except TimeoutError:
        print("something went wrong")
        return None
    print("ok")
    return payment_id
`,
      answer: `
import logging
from payments import charge

logger = logging.getLogger(__name__)


def pay_order(order_id, card_number, amount_cents):
    logger.info("order %s: charging %s", order_id, amount_cents)
    try:
        payment_id = charge(card_number, amount_cents)
    except TimeoutError:
        logger.exception("order %s: payment failed", order_id)
        return None
    logger.info("order %s: paid, %s", order_id, payment_id)
    return payment_id
`,
      hints: ['There are three `print` lines. Each one becomes one `logger` line. Which two are normal, and which one is a failure?', 'The start can be `logger.info("order %s: charging %s", order_id, amount_cents)`. Leave the card number out.', 'Inside the `except`, use `logger.exception("order %s: payment failed", order_id)`. It adds the traceback for you.'],
      tips: [[/console\./, 'Python has no `console`. Use `logger.info(...)`.'], [/logger\.\w+\((?=[^)\n]*\bcard_number\b(?!\[))/, 'The card number is still in a log line. Anyone who can read the log can now shop with it.']],
      lab: { file: 'checkout.py', given: { 'payments.py': PAYMENTS }, demo: `${SHOW_LOGS}pay_order(7, "4000 1234 5678 9010", 1200)\npay_order(8, "4000 1234 5678 9010", 99000)\nroot.handlers.clear()` },
      checks: `
${LOGGED}
CARD = "4000 1234 5678 9010"

@check("It still pays, and still gives None when it fails")
def _():
    with logged():
        eq(pay_order(7, CARD, 1200), "pay_1")
        eq(pay_order(8, CARD, 99000), None)

@check("A good payment leaves two INFO lines with the order id")
def _():
    with logged() as lines:
        pay_order(7431, CARD, 1200)
    info = [r.text for r in lines if r.levelname == "INFO"]
    ok(len(info) >= 2, f"I found {len(info)} INFO lines for one good payment. Write one at the start and one when it is paid.")
    ok(all("7431" in text for text in info), f"Someone asks about order 7431. This line would not be found: {[t for t in info if '7431' not in t][:1]}")
    ok(any("1200" in text for text in info), "Put the amount in the first line, so you can see what was charged.")

@check("A failed payment leaves an ERROR with order id and traceback")
def _():
    with logged() as lines:
        pay_order(7431, CARD, 99000)
    errors = [r for r in lines if r.levelname == "ERROR"]
    ok(errors, "The payment failed, but there is no ERROR line.")
    ok(any("7431" in r.text for r in errors), "The ERROR line does not say which order failed.")
    ok(any(r.exc_info for r in errors), "The ERROR line has no traceback, so you can't see why it failed.")

@check("The card number is nowhere, and print is gone")
def _():
    with logged() as lines, printed() as out:
        pay_order(1, CARD, 1200)
        pay_order(2, CARD, 99000)
    ok(not any(CARD in r.text for r in lines), "The full card number is in the log.")
    ok(not out.getvalue(), f"This was printed, not logged: {out.getvalue().strip()[:60]!r}")
`,
      wrong: [
        { code: 'import logging\nfrom payments import charge\n\nlogger = logging.getLogger(__name__)\n\n\ndef pay_order(order_id, card_number, amount_cents):\n    logger.info("order %s: charging %s", order_id, amount_cents)\n    try:\n        payment_id = charge(card_number, amount_cents)\n    except TimeoutError:\n        logger.error("order %s: payment failed", order_id)\n        return None\n    logger.info("order %s: paid", order_id)\n    return payment_id\n', why: 'error() leaves out the traceback' },
        { code: 'import logging\nfrom payments import charge\n\nlogger = logging.getLogger(__name__)\n\n\ndef pay_order(order_id, card_number, amount_cents):\n    logger.info("order %s: charging %s to %s", order_id, amount_cents, card_number)\n    try:\n        payment_id = charge(card_number, amount_cents)\n    except TimeoutError:\n        logger.exception("order %s: payment failed", order_id)\n        return None\n    logger.info("order %s: paid", order_id)\n    return payment_id\n', why: 'the card number is in the log' },
        { code: 'import logging\nfrom payments import charge\n\nlogger = logging.getLogger(__name__)\n\n\ndef pay_order(order_id, card_number, amount_cents):\n    logger.info("charging %s", amount_cents)\n    try:\n        payment_id = charge(card_number, amount_cents)\n    except TimeoutError:\n        logger.exception("payment failed")\n        return None\n    logger.info("paid")\n    return payment_id\n', why: 'no order id, so you can’t search' },
      ],
      alsoRight: [
        `
import logging
from payments import charge

logger = logging.getLogger(__name__)


def pay_order(order_id, card_number, amount_cents):
    logger.info(f"order {order_id}: start, amount {amount_cents}")
    try:
        payment_id = charge(card_number, amount_cents)
        logger.info(f"order {order_id}: paid")
        return payment_id
    except TimeoutError:
        logger.exception(f"order {order_id}: failed")
        return None
`,
        'import logging\nfrom payments import charge\n\nlogger = logging.getLogger(__name__)\n\n\ndef pay_order(order_id, card_number, amount_cents):\n    logger.info(f"order={order_id} amount={amount_cents} card ends in {card_number[-4:]}")\n    try:\n        payment_id = charge(card_number, amount_cents)\n    except TimeoutError:\n        logger.error("order %s failed", order_id, exc_info=True)\n        return None\n    logger.info("order=%d done", order_id)\n    return payment_id\n',
        'import logging\nfrom payments import charge\n\nlogger = logging.getLogger(__name__)\n\n\ndef pay_order(order_id, card_number, amount_cents):\n    logger.info("order %(id)s: charging %(amount)s", {"id": order_id, "amount": amount_cents})\n    try:\n        payment_id = charge(card_number, amount_cents)\n    except TimeoutError as error:\n        logger.exception("order %s: %s", order_id, error)\n    else:\n        logger.info("order %s: paid", order_id)\n        return payment_id\n',
      ],
      done: 'Now anyone can search for an order, see what happened and why it failed, and nobody’s card is in the file.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Support can’t see what the phone apps send. An agent adds a log line for every request.',
      pr: 'Log every API request',
      claim: 'Makes problems easier to find. Logs the method, path, status and headers of each request.',
      file: 'gigs/middleware.py',
      diff: `
 class LogRequests:
     def __init__(self, get_response):
         self.get_response = get_response
 
     def __call__(self, request):
         response = self.get_response(request)
+        logger.info(
+            "%s %s gave %s, headers: %s",
+            request.method,
+            request.path,
+            response.status_code,
+            dict(request.headers),
+        )
         return response
`,
      bug: [8, 12],
      found: 'The headers hold the login token: `Authorization: Bearer …`, or the session cookie. Now every token is written into the log.',
      miss: 'That part is safe to log. Think about what a phone app sends with each request to prove who it is.',
      questions: [
        { ask: 'What can go wrong for a real customer?', options: [
          { text: 'Their page gets a lot slower', why: 'One more log line is quick. The problem is what is in it.' },
          { text: 'Anyone who can read the log can act as them', right: true, why: 'A token works like a key. Logs are copied to other tools and kept for weeks, and many people can read them. Now all of them hold the keys.' },
          { text: 'Nothing, because logs are private', why: 'They are less private than you think: teammates, outside log services, backups, screenshots in chat.' },
        ] },
        { ask: 'What should the line hold instead of the headers?', options: [
          { text: 'The headers, but at level DEBUG', why: 'One day somebody turns DEBUG on to find a bug, and the tokens are back.' },
          { text: 'Only the `Authorization` header, to find the user', why: 'That is the one header that must never be there.' },
          { text: 'The user’s id and the app version', right: true, why: 'Pick the few safe values you need, one by one. Never log “everything” from a request.' },
        ] },
      ],
      ask: 'If a stranger read this log line, what could they do with it?',
    },
  ],
  simulated: 'The payment company here is a small made-up function. The logging and the tracebacks are real. In the first step, some Django file paths are cut short so they fit.',
  sources: [
    { label: 'Python 3.12: logging, Logger.exception', url: 'https://docs.python.org/3.12/library/logging.html#logging.Logger.exception' },
    { label: 'Python 3.12: logging how-to', url: 'https://docs.python.org/3.12/howto/logging.html' },
    { label: 'Python 3.12: errors that follow errors', url: 'https://docs.python.org/3.12/tutorial/errors.html#exception-chaining' },
    { label: 'Django 5.2: logging, security implications', url: 'https://docs.djangoproject.com/en/5.2/topics/logging/#security-implications' },
    { label: 'Django 5.2: the django.request logger', url: 'https://docs.djangoproject.com/en/5.2/ref/logging/#django-request-logger' },
  ],
} satisfies Lesson;
