import type { Lesson } from '../../types';

export default {
  id: 'py-types',
  steps: [
    {
      kind: 'watch',
      title: 'Python reads your types, and ignores them',
      intro: 'Python can have types, a bit like TypeScript. But there is one big surprise. Here a function doubles a number of seats.',
      words: [['Type hint', 'A note in the code that says what kind of value belongs here, like `seats: int`.'], ['Type checker', 'A separate tool that reads the hints and warns you about mistakes. Two well-known ones are mypy and Pyright.']],
      scenes: [
        { say: 'Read it like TypeScript: `seats` should be an `int` (a whole number), and the arrow says the answer is an `int` too.', view: [{ t: 'code', file: 'main.py', text: 'def double(seats: int) -> int:\n    return seats * 2\n\nprint(double(3))' }, { t: 'out', text: '6' }] },
        { button: 'Pass text by mistake', say: 'The value came from a form, so it is text: `"3"`. The hint says `int`. What will Python do?', view: [{ t: 'code', file: 'main.py', text: 'def double(seats: int) -> int:\n    return seats * 2\n\nprint(double("3"))', on: 4 }] },
        { button: 'Run it', say: 'No error! Python does not check hints when it runs. Text times 2 is the text twice, so 3 seats became 33.', view: [{ t: 'out', text: '33', tone: 'bad' }, { t: 'screen', title: 'Your order', kind: 'message', lines: ['33 seats', 'Folk Night'] }] },
        { button: 'Ask a type checker', say: 'A checker reads the code without running it, like `tsc`. It finds the mistake on line 4. Teams run it in the editor, and before each merge.', view: [{ t: 'out', title: 'mypy main.py', tone: 'bad', text: 'main.py:4: error: Argument 1 to "double"\nhas incompatible type "str";\nexpected "int"' }] },
        { button: 'Compare with TypeScript', say: 'TypeScript has the same gap: its types are gone when the code runs. In both languages, data from outside must be checked by **real code**.', view: [{ t: 'compare', sides: [{ title: 'Types help with', tone: 'good', blocks: [{ t: 'stack', name: 'Before it runs', items: [{ text: 'Reading the code' }, { text: 'Help in the editor' }, { text: 'Finding slips early' }] }] }, { title: 'Types don’t help with', tone: 'bad', blocks: [{ t: 'stack', name: 'While it runs', items: [{ text: 'Forms and requests' }, { text: 'Files' }, { text: 'Answers from other sites' }] }] }] }] },
      ],
      moral: 'Hints are for people and tools. **Python itself never checks them.** A hint is a promise, not a guard at the door.',
    },
    {
      kind: 'code',
      title: 'Read the common hints',
      intro: 'You know most of this from TypeScript. The words are a little different.',
      code: `
def seats_of(
    name: str,
    orders: dict[str, int],
) -> int | None:
    return orders.get(name)

def total(
    prices: list[int],
    off: int = 0,
) -> int:
    return sum(prices) - off

best: tuple[str, int] = ("Asha", 2)

print(seats_of("Asha", {"Asha": 2}))
print(seats_of("Ben", {"Asha": 2}))
print(total([12, 9], off=1))
`,
      js: `
function seatsOf(
  name: string,
  orders: Record<string, number>,
): number | null {
  return orders[name] ?? null;
}
function total(
  prices: number[],
  off: number = 0,
): number {
  return prices.reduce((a, b) => a + b, 0) - off;
}
const best: [string, number] = ["Asha", 2];

console.log(seatsOf("Asha", { Asha: 2 }));
console.log(seatsOf("Ben", { Asha: 2 }));
console.log(total([12, 9], 1));
`,
      jsTitle: 'The same thing in TypeScript',
      stops: [
        { line: 2, js: 2, say: 'Text is `str`, short for string. The others are `int` for whole numbers, `float` for numbers with a point, and `bool` for True and False.' },
        { line: 3, js: 3, say: 'A dict with text as keys and whole numbers as values. The square brackets do the job of `< >` in TypeScript.', show: '{"Asha": 2}' },
        { line: 4, js: 4, say: 'After the arrow comes what you get back: a number **or** None. When you see `| None`, ask at once: does the caller handle the None?', show: '2 for Asha, None for Ben' },
        { line: [8, 9], js: [8, 9], say: 'A list of whole numbers. And `off: int = 0` has a hint and a default. First the type, then the equals sign.', show: 'prices = [12, 9], off = 1' },
        { line: 13, js: 13, say: 'A tuple with exactly two values: text, then a number. Variables can have hints too, but most people leave them out when the value makes it clear.' },
        { line: 16, js: 16, say: 'Ben has no order, so we get `None`. `None + 1` would be an error, and a type checker warns you about that before it happens.', show: 'None' },
      ],
      lab: {},
      output: '2\nNone\n20',
      more: [
        { title: 'Other spellings you will meet', text: '`Optional[int]` is the older way to write `int | None`. `List[int]` and `Dict[str, int]` with a capital letter are old too. They mean the same as the small ones. `Any` means “anything goes”, like `any` in TypeScript.' },
        { title: 'What about interfaces?', text: 'Python has `Protocol` for that: it says which methods an object must have, like an `interface` in TypeScript. It comes back near the end of the course, in “Ports and adapters”.' },
      ],
    },
    {
      kind: 'code',
      title: 'A dataclass writes the boring part',
      intro: 'Many classes only hold a few values. With `@dataclass`, you list the values with their types, and Python writes `__init__` for you.',
      words: [['Dataclass', 'A class made to hold data. Python writes its `__init__`, its printed text and its `==`.']],
      code: `
from dataclasses import dataclass, field

@dataclass
class Cart:
    owner: str
    seats: int = 1
    notes: list[str] = field(
        default_factory=list
    )

@dataclass(frozen=True)
class Seat:
    row: str
    number: int

cart = Cart("Asha", seats=2)
cart.notes.append("aisle")
print(cart)
print(Cart("Ben").notes)
print(Seat("A", 4) == Seat("A", 4))
`,
      stops: [
        { line: 3, say: 'A decorator on a **class**. It reads the lines below and adds the missing methods. Here the hints matter: a line without a hint is not seen as a field.' },
        { line: [5, 6], say: 'Two fields. `owner` must be given. `seats` has a default. You never write `self.owner = owner` yourself.', show: 'like def __init__(self, owner, seats=1, ...)' },
        { line: [7, 9], say: 'You know this trap: one list shared by everyone. A dataclass refuses to accept `= []` here. `default_factory=list` means “call `list()` for each new cart”.', show: 'a new empty list for each cart' },
        { line: 11, say: '`frozen=True` means it can’t be changed after it is made. `seat.number = 5` gives a FrozenInstanceError. Good for things that should stay as they are.' },
        { line: 18, say: 'The printed text is made for you. Very handy when you are looking for a bug.', show: "Cart(owner='Asha', seats=2, notes=['aisle'])" },
        { line: 19, say: 'Ben has his own list. Asha’s note is not in it.', show: '[]' },
        { line: 20, say: 'Two dataclass objects are equal when all their values are equal. In JS, `{a: 1} === {a: 1}` is false. Here you get what you would expect.', show: 'True' },
      ],
      lab: {},
      output: `
Cart(owner='Asha', seats=2, notes=['aisle'])
[]
True
`,
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'The hint promises an `int`. What does this print?', code: 'def half(seats: int) -> int:\n    return seats / 2\n\nprint(half(5))', options: [
          { text: '2, because the hint says int', why: 'A hint never changes a value. It is only a note.' },
          { text: '2.5, and the hint is wrong', right: true, why: 'Python does not compare the answer with the hint. A type checker would tell you: `/` gives a `float`. For a whole number, use `seats // 2`.' },
          { text: 'A TypeError, 2.5 is not an int', why: 'Python never checks hints while it runs.' },
        ] },
        { ask: '`Seat` is a frozen dataclass. What happens here?', code: 'seat = Seat("A", 4)\nseat.number = 5\nprint(seat.number)', options: [
          { text: 'An error, a frozen seat can’t change', right: true, why: 'You get a FrozenInstanceError. This one is checked for real, because `@dataclass` adds code that guards it. To change something, make a new `Seat`.' },
          { text: 'It prints 5', why: 'It would, without `frozen=True`.' },
          { text: 'It prints 4, the change is ignored', why: 'Python does not ignore it quietly. It stops and tells you.' },
        ] },
        { ask: 'You read this in a PR. What should you look for?', code: 'def find_phone(name: str) -> str | None:\n    ...\n\ntext = "Call " + find_phone("Ben")', options: [
          { text: 'Nothing, the answer is always text', why: 'Look again after the arrow. It says text **or** None.' },
          { text: 'What happens when there is no phone', right: true, why: 'Then it gives back `None`, and `"Call " + None` is a TypeError. The hint told you so. Someone has to check for None first.' },
          { text: 'If Python turns None into text', why: 'It does not. JS would make “Call null” from it. Python stops with an error.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Discounts in a cart',
      intro: 'A discount should never change once it exists. Its last day can be a number or nothing. And every cart needs a list of its own.',
      template: `
from dataclasses import dataclass, field

@dataclass({{1}})
class Discount:
    code: str
    percent: int = 10
    last_day: {{2}} = None

@dataclass
class Cart:
    owner: str
    discounts: list[Discount] = field(
        default_factory={{3}}
    )

early = Discount("EARLY")
cart = Cart("Asha")
cart.discounts.append(early)
print(cart)
print(Cart("Ben"))
`,
      gaps: [
        { answer: 'frozen=True', hint: 'The setting that makes it impossible to change. Mind the capital letter.', wrong: 'frozen=False', tips: [[/true/, 'Python writes `True` with a capital T.'], [/^frozen$/, 'It is a named argument, so it needs a value: `frozen=...`.']] },
        { answer: 'int | None', hint: 'A whole number **or** nothing. TypeScript would say `number | null`.', wrong: 'int', tips: [[/number/i, 'Python calls it `int`.'], [/null|undefined/, 'Python calls it `None`.'], [/Optional/, 'That is the older way, and it needs an import. Use `|` here.'], [/^int$/, 'The default is `None`, so the hint should say that `None` is allowed.']] },
        { answer: 'list', hint: 'What should Python call to make a **new** list for each cart?', wrong: '[]', tips: [[/^\[\]$/, 'That is one finished list. Python needs something it can **call** for each new cart.'], [/^list\(\)$/, 'Give the function away, don’t call it: no brackets.']] },
      ],
      lab: {},
      checks: `
@check("A discount can’t be changed after it is made")
def _():
    from dataclasses import FrozenInstanceError
    discount = Discount("EARLY")
    def change():
        discount.percent = 90
    raises(FrozenInstanceError, change, "Someone changed EARLY from 10 to 90 percent. Freeze the class.")

@check("The hint says: the last day is a number or None")
def _():
    from typing import get_type_hints
    hint = get_type_hints(Discount)["last_day"]
    ok(hint == (int | None), "The hint for last_day should allow a whole number and None.")

@check("Asha’s discount is not in Ben’s cart")
def _():
    asha = Cart("Asha")
    asha.discounts.append(Discount("EARLY"))
    eq(Cart("Ben").discounts, [])
`,
      done: 'Three short settings, and each one prevents a real bug.',
    },
    {
      kind: 'write',
      title: 'Turn loose dicts into a dataclass',
      intro: 'Bookings were plain dicts, and people kept misspelling the keys. Make a dataclass `Booking`, and a function that finds the biggest booking, or `None` if there are none.',
      starter: `
from dataclasses import dataclass, field

# Booking("Asha")
#   -> name "Asha", seats 1, extras is a new empty list
# Booking("Asha", 3).total(12) -> 36


def biggest(bookings):
    # Give back the Booking with the most seats.
    # No bookings? Give back None.
    pass
`,
      answer: `
from dataclasses import dataclass, field


@dataclass
class Booking:
    name: str
    seats: int = 1
    extras: list[str] = field(default_factory=list)

    def total(self, price: int) -> int:
        return self.seats * price


def biggest(bookings: list[Booking]) -> Booking | None:
    best = None
    for booking in bookings:
        if best is None or booking.seats > best.seats:
            best = booking
    return best
`,
      hints: ['Start with `@dataclass` and `class Booking:`. Then one line for each field: `name: str`, `seats: int = 1`.', 'The list needs `extras: list[str] = field(default_factory=list)`. And `total` is a normal method with `self`.', 'For `biggest`: start with `best = None`, loop over the bookings, and keep the one with more seats. An empty list then gives `None` by itself.'],
      tips: [[/:\s*(string|number|boolean)\b/, 'Those are the TypeScript names. Python says `str`, `int` and `bool`.'], [/extras[^=\n]*=\s*\[\]/, 'A dataclass refuses `= []`. Use `field(default_factory=list)`.'], [/default_factory\s*=\s*list\(\)/, 'No brackets after `list` here. Python calls it for you, once for each booking.']],
      lab: { demo: 'rows = [Booking("Asha", 2), Booking("Ben", 4), Booking("Chloe")]\nfor row in rows:\n    print(row, "costs", row.total(12))\nprint("biggest:", biggest(rows))\nprint("no bookings:", biggest([]))' },
      checks: `
@check("Booking(“Asha”) has 1 seat and no extras")
def _():
    booking = need("Booking")("Asha")
    eq(booking.name, "Asha")
    eq(booking.seats, 1)
    eq(booking.extras, [])

@check("3 seats at 12 cost 36")
def _():
    eq(need("Booking")("Asha", 3).total(12), 36)

@check("Asha’s extras don’t show up in Ben’s booking")
def _():
    Booking = need("Booking")
    Booking("Asha").extras.append("parking")
    got = Booking("Ben").extras
    ok(got == [], f"Ben’s new booking already has {got}. Each booking needs its own list.")

@check("Two bookings with the same values are equal")
def _():
    Booking = need("Booking")
    ok(Booking("Asha", 2) == Booking("Asha", 2), "They are not equal yet. Put @dataclass above the class.")

@check("biggest finds the booking with the most seats")
def _():
    Booking = need("Booking")
    got = biggest([Booking("Asha", 2), Booking("Ben", 4), Booking("Chloe", 1)])
    ok(got is not None, "Ben has 4 seats, but you gave back None.")
    eq(got.name, "Ben")

@check("No bookings gives None, not an error")
def _():
    eq(biggest([]), None)
`,
      wrong: [
        { code: 'from dataclasses import dataclass, field\n\n\n@dataclass\nclass Booking:\n    name: str\n    seats = 1\n    extras: list[str] = field(default_factory=list)\n\n    def total(self, price):\n        return self.seats * price\n\n\ndef biggest(bookings):\n    best = None\n    for b in bookings:\n        if best is None or b.seats > best.seats:\n            best = b\n    return best\n', why: 'seats has no hint, so it is not a field' },
        { code: 'class Booking:\n    def __init__(self, name, seats=1):\n        self.name = name\n        self.seats = seats\n        self.extras = []\n\n    def total(self, price):\n        return self.seats * price\n\n\ndef biggest(bookings):\n    best = None\n    for b in bookings:\n        if best is None or b.seats > best.seats:\n            best = b\n    return best\n', why: 'a plain class: equal values are not equal' },
        { code: 'from dataclasses import dataclass, field\n\n\n@dataclass\nclass Booking:\n    name: str\n    seats: int = 1\n    extras: list[str] = field(default_factory=list)\n\n    def total(self, price: int) -> int:\n        return self.seats * price\n\n\ndef biggest(bookings: list[Booking]) -> Booking | None:\n    best = bookings[0]\n    for b in bookings:\n        if b.seats > best.seats:\n            best = b\n    return best\n', why: 'IndexError when there are no bookings' },
      ],
      alsoRight: [
        'from dataclasses import dataclass, field\n\n\n@dataclass\nclass Booking:\n    name: str\n    seats: int = 1\n    extras: list = field(default_factory=list)\n\n    def total(self, price):\n        return self.seats * price\n\n\ndef biggest(bookings):\n    if not bookings:\n        return None\n    return max(bookings, key=lambda b: b.seats)\n',
        'from dataclasses import dataclass, field\nfrom typing import Optional\n\n\n@dataclass(frozen=True)\nclass Booking:\n    name: str\n    seats: int = 1\n    extras: list[str] = field(default_factory=lambda: [])\n\n    def total(self, price: int) -> int:\n        return price * self.seats\n\n\ndef biggest(bookings: list[Booking]) -> Optional[Booking]:\n    return max(bookings, key=lambda b: b.seats, default=None)\n',
      ],
      done: 'Now `Booking("Asha", seets=3)` is an error right away, and the editor can help you type. That is why people like dataclasses.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent was asked to add type hints to old code. It also “cleaned up” a bit. The count comes straight from a web form.',
      pr: 'Add type hints to the price code',
      claim: 'Adds hints. The hints now make sure that `count` is a whole number, so the old check is not needed any more.',
      file: 'prices.py',
      diff: `
-def line_total(price, count):
-    if not isinstance(count, int):
-        raise TypeError("count must be a number")
+def line_total(price: int, count: int) -> int:
     return price * count
`,
      bug: [2, 3],
      found: 'The check that really ran is gone. The hint looks like a check, but Python never looks at it while the code runs.',
      miss: 'That line is fine. The hints themselves are good. What did the old code do that nobody does now?',
      questions: [
        { ask: 'A form sends the text `"3"` for a ticket of 12. What does `line_total(12, "3")` give?', options: [
          { text: '36, the hint turns “3” into a number', why: 'A hint never changes a value. Only `int("3")` does that.' },
          { text: 'A TypeError, because of the hint', why: 'That is what the **old** check did. The hint does nothing at this moment.' },
          { text: '`"333333333333"`, the text 12 times', right: true, why: 'A number times a text repeats the text. The customer sees a price of 333 billion, and there is no error anywhere.' },
        ] },
        { ask: 'What would you ask the agent to do?', options: [
          { text: 'Take the hints out again', why: 'The hints are useful for readers and tools. They are not the problem.' },
          { text: 'Keep the hints, and bring the check back', right: true, why: 'They do two different jobs. The hint helps before the code runs. The check guards while it runs.' },
          { text: 'Add more hints, also inside the function', why: 'More notes that Python does not read. The text would still get through.' },
        ] },
      ],
      ask: 'Where does this value come from? If it comes from outside, which line really checks it?',
    },
  ],
  sources: [
    { label: 'Python: typing (hints are not enforced)', url: 'https://docs.python.org/3.12/library/typing.html' },
    { label: 'Python: int | None', url: 'https://docs.python.org/3.12/library/stdtypes.html#types-union' },
    { label: 'Python: dataclasses', url: 'https://docs.python.org/3.12/library/dataclasses.html' },
    { label: 'Python: dataclasses and default lists', url: 'https://docs.python.org/3.12/library/dataclasses.html#mutable-default-values' },
    { label: 'Python: frozen dataclasses', url: 'https://docs.python.org/3.12/library/dataclasses.html#frozen-instances' },
  ],
} satisfies Lesson;
