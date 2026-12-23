import type { Lesson } from '../../types';

export default {
  id: 'py-exceptions',
  steps: [
    {
      kind: 'watch',
      title: 'An error climbs until someone catches it',
      intro: 'A form asks how many seats you want. Asha types the word “two”. Watch where that error goes.',
      words: [['Exception', 'An error that stops the normal flow, until some code catches it. JS uses the same idea with `throw` and `catch`.'], ['Traceback', 'The report Python prints when nobody caught the error. It shows the path to the broken line.']],
      scenes: [
        { say: 'The page calls `total`, and `total` calls `int`, which turns text into a number. With "2" all is well.', view: [{ t: 'code', file: 'main.py', text: 'def total(text):\n    seats = int(text)\n    return seats * 12\n\nprint(total("2"))\nprint(total("two"))', on: 5 }, { t: 'out', text: '24' }] },
        { button: 'Asha types “two”', say: '`int` can’t make a number from that word. It **raises** a ValueError. That means: stop here, and tell whoever called me.', view: [{ t: 'flow', nodes: [{ name: 'main.py', icon: 'file' }, { name: 'total', icon: 'code' }, { name: 'int("two")', icon: 'code', note: 'ValueError!', tone: 'bad' }] }] },
        { button: 'Does total catch it?', say: '`total` has no `try`, so it stops as well. The line with `return` never runs. The error climbs one step up.', view: [{ t: 'flow', nodes: [{ name: 'main.py', icon: 'file' }, { name: 'total', icon: 'code', note: 'stopped', tone: 'bad' }, { name: 'int("two")', icon: 'code', note: 'stopped', tone: 'dim' }], move: { from: 2, to: 1, label: 'ValueError', tone: 'bad' } }] },
        { button: 'Does main.py catch it?', say: 'Nobody there either. The error reaches the top, and the whole program ends.', view: [{ t: 'flow', nodes: [{ name: 'main.py', icon: 'file', note: 'program ends', tone: 'bad' }, { name: 'total', icon: 'code', note: 'stopped', tone: 'dim' }, { name: 'int("two")', icon: 'code', note: 'stopped', tone: 'dim' }], move: { from: 1, to: 0, label: 'ValueError', tone: 'bad' } }] },
        { button: 'Read the report', say: 'This is the traceback. Start at the **bottom**: the last line says what went wrong. The lines above say where: line 2, in `total`. The `^^^` point at the exact spot. `<module>` means “not inside a function”.', view: [{ t: 'out', title: 'Traceback', tone: 'bad', text: 'Traceback (most recent call last):\n  File "main.py", line 6, in <module>\n    print(total("two"))\n          ^^^^^^^^^^^^\n  File "main.py", line 2, in total\n    seats = int(text)\n            ^^^^^^^^^\nValueError: invalid literal for int()\nwith base 10: \'two\'' }] },
        { button: 'Now catch it', say: 'With `try` and `except`, the climb ends here. Asha gets a kind sentence, and the program goes on.', view: [{ t: 'code', text: 'try:\n    print(total("two"))\nexcept ValueError:\n    print("Please type a number")', on: [3, 4] }, { t: 'out', text: 'Please type a number' }] },
      ],
      moral: 'An error climbs from function to function until an `except` catches it. If nobody does, you get a **traceback**. Read it from the bottom.',
    },
    {
      kind: 'code',
      title: 'Make your own error, and catch it by name',
      intro: 'Two things can go wrong here: the text is not a number, or there are too few seats. Each one gets its own answer.',
      code: `
class SoldOut(Exception):
    pass

def take(event, count):
    if count > event["seats"]:
        raise SoldOut("Not enough seats")
    event["seats"] -= count

def buy(event, text):
    try:
        count = int(text)
        take(event, count)
    except ValueError:
        return "Type a number"
    except SoldOut as error:
        return str(error)
    else:
        return f"Booked {count}"

jazz = {"seats": 3}
print(buy(jazz, "two"))
print(buy(jazz, "9"))
print(buy(jazz, "2"))
`,
      js: `
class SoldOut extends Error {}

function take(event, count) {
  if (count > event.seats) {
    throw new SoldOut("Not enough seats");
  }
  event.seats -= count;
}
function buy(event, text) {
  try {
    const count = toNumber(text); // may throw
    take(event, count);
    return \`Booked \${count}\`;
  } catch (error) {
    if (error instanceof BadNumber) {
      return "Type a number";
    }
    if (error instanceof SoldOut) {
      return error.message;
    }
    throw error;
  }
}
`,
      stops: [
        { line: [1, 2], js: 1, say: 'Your own error is a class that inherits from `Exception`. It needs nothing inside. The **name** is the useful part.' },
        { line: 6, js: 5, say: '`raise` is `throw` in JS. The function stops at once. So the line below, which takes the seats, does not run.', show: 'count = 9, but only 3 seats' },
        { line: [10, 12], js: [10, 12], say: 'Put only the lines that may fail into the `try`. The shorter it is, the clearer it is what you are catching.' },
        { line: 13, js: 15, say: 'In JS, `catch` gets every error, and you sort them out yourself. In Python you name the one you want. This part runs only for a ValueError.', show: 'for "two": "Type a number"' },
        { line: [15, 16], js: [18, 20], say: '`as error` gives the error a name, so you can read its message.', show: 'for "9": "Not enough seats"' },
        { line: [17, 18], js: 13, say: '`else` runs only when nothing went wrong. JS has no such thing.', show: 'for "2": "Booked 2"' },
        { line: [13, 16], js: 21, say: 'And any other error, for example a KeyError? Nobody named it, so it keeps climbing. That is good. You **want** to hear about surprises.' },
      ],
      lab: {},
      output: 'Type a number\nNot enough seats\nBooked 2',
      more: [{ title: 'What does “raise ... from error” mean?', text: 'Sometimes you catch one error and raise a clearer one. Add `from error`, and Python keeps the first error attached. The traceback then shows both, with the line “The above exception was the direct cause of the following exception”.', code: 'try:\n    seats = int(text)\nexcept ValueError as error:\n    raise BadOrder("seats is wrong") from error' }],
    },
    {
      kind: 'code',
      title: 'Always clean up: finally and with',
      intro: 'Some things must happen even when it all goes wrong: close the file, give the lock back, shut the door.',
      words: [['Context manager', 'An object you use with `with`. It does something at the start, and always cleans up at the end.']],
      code: `
class Door:
    def __enter__(self):
        print("door opens")

    def __exit__(self, kind, error, trace):
        print("door closes")

try:
    with Door():
        print("inside")
        int("two")
        print("never printed")
except ValueError:
    print("caught it")
finally:
    print("lights off")
`,
      js: `
try {
  openDoor();
  try {
    console.log("inside");
    mayFail();
    console.log("never printed");
  } finally {
    closeDoor();
  }
} catch {
  console.log("caught it");
} finally {
  console.log("lights off");
}
`,
      jsTitle: 'In JavaScript you close the door yourself',
      stops: [
        { line: 9, js: 2, say: '`with` starts a block that cleans up after itself. First Python calls `__enter__`.', show: 'prints: door opens' },
        { line: [10, 11], js: [4, 5], say: 'The block runs. The second line raises a ValueError, so the block stops right there.', show: 'prints: inside' },
        { line: [5, 6], js: [7, 8], say: 'Before the error climbs on, Python calls `__exit__`. It does this **every time**, with or without an error. The three extra values describe the error, if there is one.', show: 'prints: door closes' },
        { line: [13, 14], js: [10, 11], say: 'Now the error goes on its way, and is caught here. The door was already closed.', show: 'prints: caught it' },
        { line: [15, 16], js: [12, 13], say: '`finally` is the same as in JS: it runs at the end, whatever happened.', show: 'prints: lights off' },
      ],
      lab: {},
      output: `
door opens
inside
door closes
caught it
lights off
`,
      more: [{ title: 'Which ones will I use?', text: 'Mostly ones that others wrote. `with open("guests.txt") as file:` closes the file for you. In Django, `with transaction.atomic():` saves all database changes in the block, or none of them if an error comes out. You will use that one a lot.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'What does this print?', code: 'try:\n    print("a")\n    int("x")\n    print("b")\nexcept ValueError:\n    print("c")\nprint("d")', options: [
          { text: 'a, b, c, d', why: 'After an error, the rest of the `try` is skipped. `b` comes after the broken line.' },
          { text: 'a, c, d', right: true, why: 'It stops at `int("x")`, jumps to the `except`, and then goes on below as if nothing had happened.' },
          { text: 'a, c', why: 'The error was caught, so the program is healthy again and goes on to `d`.' },
        ] },
        { ask: 'This order has no `seats` key. What happens?', code: 'order = {"name": "Ben"}\ntry:\n    print(order["seats"])\nexcept ValueError:\n    print("bad number")', options: [
          { text: 'It prints `bad number`', why: 'That part is only for a ValueError. A missing key is a KeyError.' },
          { text: 'It prints nothing and goes on', why: 'An error is never dropped by itself. Someone has to catch it.' },
          { text: 'It ends with a KeyError', right: true, why: 'The `except` has another name on it, so it does not match. The KeyError keeps climbing.' },
        ] },
        { ask: 'There is a typo in this code. Do you see it? What happens?', code: 'price = 12\ntry:\n    total = prise * 2\nexcept:\n    total = 0\nprint(total)', options: [
          { text: 'It prints 0, and nobody hears about the typo', right: true, why: 'An `except` with no name catches **everything**, even a misspelled word. Every customer pays 0. Always name the error you expect.' },
          { text: 'It ends with a NameError about `prise`', why: 'It would, without the `try`. This `except` swallows it.' },
          { text: 'It prints 24, Python fixes the name', why: 'Python never guesses a name for you.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'One clear error for a bad order',
      intro: 'An order can have no `seats`, or a word where a number should be. We turn both into one `BadOrder`. Use `(A, B)` to catch two kinds at once, and `from error` to keep the first error attached. You can read it later as `error.__cause__`.',
      template: `
class BadOrder(Exception):
    pass

def read_seats(order):
    {{1}}:
        return int(order["seats"])
    except (KeyError, {{2}}) as error:
        {{3}} BadOrder("Check the seats") from error

print(read_seats({"seats": "2"}))
for order in [{}, {"seats": "two"}]:
    try:
        read_seats(order)
    except BadOrder as error:
        cause = type(error.__cause__)
        print(error, "from", cause.__name__)
`,
      gaps: [
        { answer: 'try', hint: 'The word that opens the part that may fail. It is the same in JS.', wrong: 'with', tips: [[/[:{]/, 'Only the word. The colon is already there.']] },
        { answer: 'ValueError', hint: 'Which error comes from `int("two")`? You saw it in the traceback.', wrong: 'TypeError', tips: [[/^Exception$/, 'That catches everything, also bugs you want to hear about. Name the exact one.'], [/^TypeError$/, 'The text has the right type, but a wrong **value**.']] },
        { answer: 'raise', hint: 'Send your own error on its way. JS says `throw`.', wrong: 'return', tips: [[/^throw/, 'That is the JS word. Python has another one.'], [/^return$/, 'Then nobody would notice that something went wrong.']] },
      ],
      lab: {},
      checks: `
@check("A good order gives the number of seats")
def _():
    eq(read_seats({"seats": "2"}), 2)

@check("An order without seats is a BadOrder")
def _():
    error = raises(BadOrder, lambda: read_seats({}))
    ok(isinstance(error.__cause__, KeyError), "The first error got lost. Keep it with: from error.")

@check("The word “two” is a BadOrder too")
def _():
    error = raises(BadOrder, lambda: read_seats({"seats": "two"}))
    ok(isinstance(error.__cause__, ValueError), "The first error got lost. Keep it with: from error.")
`,
      done: 'The caller has one error to catch, and you can still see the real reason behind it.',
    },
    {
      kind: 'write',
      title: 'Pay with a gift card',
      intro: 'Write three things: your own error `NotEnoughMoney`, a function `pay` that raises it, and a function `checkout` that catches it. Any **other** error must not be hidden.',
      starter: `
# 1. Your own error: NotEnoughMoney


def pay(card, price):
    # card looks like {"balance": 20}
    # 2. Too little money? Raise NotEnoughMoney.
    #    Otherwise take the price off the balance.
    pass


def checkout(card, price):
    # 3. Call pay. Give back "Paid" if it worked,
    #    or "Not enough money" if it did not.
    pass
`,
      answer: `
class NotEnoughMoney(Exception):
    pass


def pay(card, price):
    if price > card["balance"]:
        raise NotEnoughMoney("The card is too low")
    card["balance"] -= price


def checkout(card, price):
    try:
        pay(card, price)
    except NotEnoughMoney:
        return "Not enough money"
    return "Paid"
`,
      hints: ['Your own error is two lines: `class NotEnoughMoney(Exception):` and then `pass`.', 'In `pay`, check first: `if price > card["balance"]:` and then `raise NotEnoughMoney("...")`. Take the money off after that.', 'In `checkout`: `try:` with `pay(card, price)` inside, then `except NotEnoughMoney:` with `return "Not enough money"`. At the end `return "Paid"`.'],
      tips: [[/\bthrow\b/, 'Python says `raise`, not `throw`.'], [/\bcatch\b/, 'Python says `except`, not `catch`.'], [/except\s*:/, 'An `except` with no name hides every bug. Write `except NotEnoughMoney:`.']],
      lab: { demo: 'card = {"balance": 20}\nfor price in [12, 12, 8]:\n    print("price", price, "->", checkout(card, price), card)' },
      checks: `
@check("20 on the card, price 12: paid, and 8 is left")
def _():
    card = {"balance": 20}
    eq(checkout(card, 12), "Paid")
    eq(card["balance"], 8)

@check("Paying with the last bit of money works")
def _():
    card = {"balance": 8}
    eq(checkout(card, 8), "Paid")
    eq(card["balance"], 0)

@check("Too little money: pay raises NotEnoughMoney")
def _():
    kind = need("NotEnoughMoney")
    raises(kind, lambda: pay({"balance": 5}, 12), "pay({\\"balance\\": 5}, 12) went through without an error. Raise NotEnoughMoney there.")

@check("Too little money: checkout says so, and the card stays the same")
def _():
    card = {"balance": 5}
    eq(checkout(card, 12), "Not enough money")
    ok(card["balance"] == 5, f"The payment failed, but the card went from 5 to {card['balance']}. Check before you take the money.")

@check("A broken card is not hidden behind “Not enough money”")
def _():
    try:
        got = checkout({}, 12)
    except KeyError:
        return
    fail(f"This card has no balance at all. That is a bug, but checkout said {got!r}. Read it with card[\\"balance\\"], and catch only NotEnoughMoney.")
`,
      wrong: [
        { code: 'class NotEnoughMoney(Exception):\n    pass\n\n\ndef pay(card, price):\n    if price > card["balance"]:\n        raise NotEnoughMoney("low")\n    card["balance"] -= price\n\n\ndef checkout(card, price):\n    try:\n        pay(card, price)\n    except Exception:\n        return "Not enough money"\n    return "Paid"\n', why: 'catches every error, so bugs are hidden' },
        { code: 'class NotEnoughMoney(Exception):\n    pass\n\n\ndef pay(card, price):\n    card["balance"] -= price\n    if card["balance"] < 0:\n        raise NotEnoughMoney("low")\n\n\ndef checkout(card, price):\n    try:\n        pay(card, price)\n    except NotEnoughMoney:\n        return "Not enough money"\n    return "Paid"\n', why: 'takes the money, then raises' },
        { code: 'class NotEnoughMoney(Exception):\n    pass\n\n\ndef pay(card, price):\n    if price > card["balance"]:\n        return NotEnoughMoney("low")\n    card["balance"] -= price\n\n\ndef checkout(card, price):\n    try:\n        pay(card, price)\n    except NotEnoughMoney:\n        return "Not enough money"\n    return "Paid"\n', why: 'returns the error instead of raising it' },
      ],
      alsoRight: [
        'class NotEnoughMoney(Exception):\n    """The card has too little money on it."""\n\n\ndef pay(card, price):\n    left = card["balance"] - price\n    if left < 0:\n        raise NotEnoughMoney\n    card["balance"] = left\n\n\ndef checkout(card, price):\n    try:\n        pay(card, price)\n    except NotEnoughMoney:\n        return "Not enough money"\n    else:\n        return "Paid"\n',
        'class NotEnoughMoney(ValueError):\n    def __init__(self, missing):\n        super().__init__(f"{missing} missing")\n        self.missing = missing\n\n\ndef pay(card, price):\n    if card["balance"] >= price:\n        card["balance"] -= price\n    else:\n        raise NotEnoughMoney(price - card["balance"])\n\n\ndef checkout(card, price):\n    result = "Paid"\n    try:\n        pay(card, price)\n    except NotEnoughMoney:\n        result = "Not enough money"\n    return result\n',
      ],
      done: 'The expected problem gets a kind answer. A real bug still shows up as an error. You want both.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The refund page crashed for a few customers whose gift card was deleted. The task says: “make the crash go away”.',
      pr: 'Stop the refund page from crashing',
      claim: 'Wraps the refund in `try` and `except`. The page no longer crashes for anyone.',
      file: 'refunds.py',
      diff: `
 def refund(order):
-    card = find_card(order["card"])
-    card["balance"] += order["price"]
+    try:
+        card = find_card(order["card"])
+        card["balance"] += order["price"]
+    except Exception:
+        pass
     return "Your money is back"
`,
      bug: [7, 8],
      found: '`except Exception: pass` catches every error and does nothing with it. Then the function goes on and says “Your money is back”, even when it is not.',
      miss: 'That line is needed for the refund. What does the function say when that line **fails**?',
      questions: [
        { ask: 'A customer’s card was deleted. What do they see now?', options: [
          { text: '“Your money is back”, but they get nothing', right: true, why: 'The crash was honest. This is worse: the page tells them a lie, and no one on the team hears about it.' },
          { text: 'An error page, like before', why: 'The error is swallowed, so the page looks fine. That is the trouble.' },
          { text: 'An empty page', why: '`pass` does nothing, and the last line still runs. It gives back the happy text.' },
        ] },
        { ask: 'What should the agent do instead?', options: [
          { text: 'Use `except:` with no name', why: 'That catches even more, and still says nothing.' },
          { text: 'Move the `return` line into the `try`', why: 'Then the function gives back `None` for them. The customer still doesn’t know what happened.' },
          { text: 'Catch only the “no card” error, and tell the truth', right: true, why: 'Name the one problem you know, and give an honest answer: “Your card is gone, please write to us”. All other errors should still be seen.' },
        ] },
      ],
      ask: 'What happens after this `except`? Who finds out that something went wrong?',
    },
  ],
  sources: [
    { label: 'Python tutorial: handling exceptions', url: 'https://docs.python.org/3.12/tutorial/errors.html#handling-exceptions' },
    { label: 'Python tutorial: raise ... from', url: 'https://docs.python.org/3.12/tutorial/errors.html#exception-chaining' },
    { label: 'Python tutorial: finally and with', url: 'https://docs.python.org/3.12/tutorial/errors.html#defining-clean-up-actions' },
    { label: 'Python: context managers', url: 'https://docs.python.org/3.12/reference/datamodel.html#context-managers' },
    { label: 'PEP 8: why a bare except is risky', url: 'https://peps.python.org/pep-0008/#programming-recommendations' },
  ],
} satisfies Lesson;
