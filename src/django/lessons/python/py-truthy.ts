import type { Lesson } from '../../types';

export default {
  id: 'py-truthy',
  steps: [
    {
      kind: 'watch',
      title: 'An empty list: true in JS, false in Python',
      intro: 'Asha searches for shows in Oslo. There are none, so the result is an empty list. Now the page asks: did we find anything?',
      words: [['Truthy and falsy', 'What a value counts as inside an `if`. Truthy values count as true, falsy ones as false.'], ['None', 'Python’s value for “nothing here”. Like `null` in JS. Python has no `undefined`.']],
      scenes: [
        { say: 'The same question in both languages. Both have an empty list, and both put it straight into an `if`.', view: [{ t: 'compare', sides: [{ title: 'JavaScript', blocks: [{ t: 'code', lang: 'js', text: 'const shows = [];\nif (shows) {\n  console.log("Here you go");\n} else {\n  console.log("No shows found");\n}' }] }, { title: 'Python', blocks: [{ t: 'code', text: 'shows = []\nif shows:\n    print("Here you go")\nelse:\n    print("No shows found")' }] }] }] },
        { button: 'Run both', say: 'In JS, every array counts as true, even an empty one. In Python, an **empty** list counts as false. So Python gives the answer Asha needs.', view: [{ t: 'compare', sides: [{ title: 'JavaScript', tone: 'bad', blocks: [{ t: 'out', text: 'Here you go' }, { t: 'screen', title: 'Shows in Oslo', kind: 'message', lines: ['Here you go'] }] }, { title: 'Python', tone: 'good', blocks: [{ t: 'out', text: 'No shows found' }, { t: 'screen', title: 'Shows in Oslo', kind: 'message', lines: ['No shows found'] }] }] }] },
        { button: 'See the whole list', say: 'Zero, empty things and `None` are falsy in Python. Everything else you meet for now is truthy. The two marked rows are where JS is different.', view: [{ t: 'table', name: 'What counts as true?', cols: ['value', 'in JS', 'in Python'], rows: [{ cells: ['0', 'false', 'false'] }, { cells: ['"" (empty text)', 'false', 'false'] }, { cells: ['None (null)', 'false', 'false'] }, { cells: ['[] (empty list)', 'true', 'false'], tone: 'changed' }, { cells: ['{} (empty dict)', 'true', 'false'], tone: 'changed' }, { cells: ['"no" (any text)', 'true', 'true'] }] }] },
        { button: 'Three kinds of “nothing”', say: 'Now one level deeper. Each customer can have a note. Asha’s key is **missing**, Ben’s note is **None**, and Chloe’s is **empty** text.', view: [{ t: 'code', text: 'asha = {}\nben = {"note": None}\nchloe = {"note": ""}' }, { t: 'table', name: 'customers', cols: ['who', 'the note is', 'it can mean'], rows: [{ cells: ['Asha', 'missing', 'we never saved one'] }, { cells: ['Ben', 'None', 'saved as “nothing”'] }, { cells: ['Chloe', '""', 'she left it empty'] }] }] },
        { button: 'Ask each with .get()', say: '`.get("note", "?")` uses the `"?"` only when the key is **missing**. Ben has the key, so you get his `None`. This surprises many people.', view: [{ t: 'code', text: 'print(asha.get("note", "?"))\nprint(ben.get("note", "?"))\nprint(chloe.get("note", "?") == "")' }, { t: 'out', text: '?\nNone\nTrue' }] },
      ],
      moral: '`if shows:` asks “is there anything in it?” That is great for lists. But 0, empty, `None` and missing all look the same to an `if`. **When the difference matters, ask a sharper question.**',
    },
    {
      kind: 'code',
      title: 'Ask the exact question',
      intro: 'A show can have a discount. `None` means nobody set one. `0` means someone set it to zero. We want to tell them apart.',
      code: `
def discount_text(discount):
    if discount is None:
        return "nobody set it"
    if not discount:
        return "set to zero"
    return "set to " + str(discount)

print(discount_text(None))
print(discount_text(0))
print(discount_text(5))

print(None == 0)
print(bool(0), bool(None), bool("no"))
`,
      js: `
function discountText(discount) {
  if (discount === null) {
    return "nobody set it";
  }
  if (!discount) {
    return "set to zero";
  }
  return "set to " + discount;
}

console.log(discountText(null));
console.log(discountText(0));
console.log(discountText(5));

console.log(null === 0);
console.log(Boolean(0), Boolean(null), Boolean("no"));
`,
      stops: [
        { line: 2, js: 2, say: '`is None` is the exact question “is this None, and nothing else?” It is like `=== null`. Python people write `is None`, not `== None`.', show: 'only None gets in here. 0 does not' },
        { line: 4, js: 5, say: '`not` turns true and false around, like `!`. `None` has already left the function, so for a number this can only be 0.', show: 'discount = 0, so "not discount" is True' },
        { line: 6, js: 8, say: 'Everything else ends here. `str()` makes text out of the number, so we can join it to the other text.', show: 'discount = 5' },
        { line: 12, js: 15, say: 'Both are falsy, but they are **not** equal. Falsy is about how a value acts in an `if`. It does not make them the same.', show: 'False' },
        { line: 13, js: 16, say: '`bool()` shows you what an `if` would think. It is `Boolean()` or `!!` in JS. Look at the last one: any text that is not empty is truthy, even the word “no”.', show: 'False False True' },
      ],
      lab: {},
      output: 'nobody set it\nset to zero\nset to 5\nFalse\nFalse False True',
      more: [{ title: 'Why “is None” and not “== None”?', text: '`==` asks “are these two equal?”, and an object may bring its own idea of equal. `is` asks “is this the very same thing?” There is only one `None` in all of Python, so `is None` can’t be fooled. Use `is` for `None` only. For numbers and text, always use `==`.' }],
    },
    {
      kind: 'code',
      title: 'The “or” shortcut, and its trap',
      intro: '`and` and `or` don’t always give True or False. They give you **one of the two values**. JS does this too, with `&&` and `||`.',
      code: `
print("" or "no name")
print("Asha" or "no name")
print("Asha" and "found")

seats = 0
print(seats or 10)

shown = 10 if seats is None else seats
print(shown)
`,
      js: `
console.log("" || "no name");
console.log("Asha" || "no name");
console.log("Asha" && "found");

const seats = 0;
console.log(seats || 10);

const shown = seats === null ? 10 : seats;
console.log(shown);
`,
      stops: [
        { line: 1, js: 1, say: '`or` gives you the first value if it is truthy. Empty text is falsy, so you get the second one. It is a short way to say “use this if there is nothing”.', show: '"no name"' },
        { line: 2, js: 2, say: 'The first value is fine, so `or` stops there and never looks at the second.', show: '"Asha"' },
        { line: 3, js: 3, say: '`and` is the other way round. If the first value is truthy, you get the second one.', show: '"found"' },
        { line: [5, 6], js: [5, 6], say: 'Here is the trap. The show is sold out, so 0 is a real answer. But 0 is falsy, so `or` throws it away. The page now says 10 seats are left.', show: '10, and that is wrong' },
        { line: 8, js: 8, say: 'The safe way. Read it like a sentence: 10 if seats is None, else seats. It is `? :` from JS with the test in the middle. Python has no `??`, so this is what you write.', show: 'shown = 0, and that is right' },
      ],
      lab: {},
      output: 'no name\nAsha\nfound\n10\n0',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Your JS habits will pull you the wrong way in at least one of these.',
      questions: [
        { ask: 'What does this print?', code: 'cart = {}\nif cart:\n    print("Go and pay")\nelse:\n    print("Your cart is empty")', options: [
          { text: 'Go and pay', why: 'In JS yes, because every object is truthy. In Python an empty dict is falsy.' },
          { text: 'Your cart is empty', right: true, why: 'An empty dict is falsy, like an empty list.' },
          { text: 'Nothing, it stops with an error', why: 'Python lets you put any value in an `if`. It asks if there is something in it.' },
        ] },
        { ask: 'A form sends text. Someone picked “no” for the newsletter. What happens?', code: 'newsletter = "no"\nif newsletter:\n    print("Signed up")', options: [
          { text: 'It prints nothing, because the answer is no', why: 'Python does not read the meaning of the word. It only sees text with something in it.' },
          { text: 'It stops, because “no” is not True or False', why: 'An `if` takes any value, not only True and False.' },
          { text: 'It prints “Signed up”', right: true, why: 'Any text that is not empty is truthy. Ask the exact question: `if newsletter == "yes":`.' },
        ] },
        { ask: 'Ben’s phone was saved as `None`. What does this print?', code: 'ben = {"phone": None}\nprint(ben.get("phone", "no phone"))', options: [
          { text: '`None`', right: true, why: 'The key is there, so `.get()` gives you what is in it. The second value is only for a **missing** key.' },
          { text: '`no phone`', why: 'That would happen if the key was missing. Here it exists, and it holds `None`.' },
          { text: 'A KeyError', why: '`.get()` never gives a KeyError. And the key is there.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Can we call this person?',
      intro: 'A phone number can be `None` (we never asked), empty (they left it out) or a real number. We call only if there is a number **and** calls are allowed.',
      template: `
def phone_text(phone):
    if phone {{1}} None:
        return "Never asked"
    if {{2}} phone:
        return "Left it empty"
    return "Call " + phone

def can_call(phone, allowed):
    return allowed {{3}} bool(phone)

for phone in [None, "", "555-0101"]:
    print(phone_text(phone), can_call(phone, True))
`,
      gaps: [
        { answer: 'is', hint: 'The exact question for `None`. One short word.', wrong: 'is not', tips: [[/===/, 'Python has no `===`. For None it has a word.'], [/^is not$/, 'That lets in everything **except** None.'], [/^=$/, 'One `=` stores a value. You want to ask a question.']] },
        { answer: 'not', hint: 'True when the text is empty. In JS you would write `!`.', wrong: 'bool', tips: [[/!/, 'Python writes the word instead of the sign.']] },
        { answer: 'and', hint: 'Both must be true. In JS you would write `&&`.', wrong: 'or', tips: [[/&/, 'Python writes the word instead of the signs.'], [/^or$/, 'With `or`, one of the two is enough. We need both.']] },
      ],
      lab: {},
      checks: `
@check("None gives “Never asked”")
def _():
    eq(phone_text(None), "Never asked")

@check("Empty text gives “Left it empty”")
def _():
    eq(phone_text(""), "Left it empty")

@check("A real number gives “Call 555-0101”")
def _():
    eq(phone_text("555-0101"), "Call 555-0101")

@check("We call only with a number and when it is allowed")
def _():
    eq(can_call("555-0101", True), True)
    eq(can_call("555-0101", False), False)
    eq(can_call("", True), False)
`,
      done: 'First `is None`, then `not`. In that order, each kind of “nothing” gets its own answer.',
    },
    {
      kind: 'write',
      title: 'What does this ticket cost?',
      intro: 'Some shows have a special price. It can be missing, or `None`, and then the normal price counts. But a special price of `0` is real: that show is **free**.',
      starter: `
def ticket_price(event):
    # {"price": 12}                   -> 12
    # {"price": 12, "special": None}  -> 12
    # {"price": 12, "special": 9}     -> 9
    # {"price": 12, "special": 0}     -> 0
    return event["price"]
`,
      answer: `
def ticket_price(event):
    special = event.get("special")
    if special is None:
        return event["price"]
    return special
`,
      hints: ['First get the special price in the soft way, so a missing key is no problem: `special = event.get("special")`.', 'Now missing and `None` look the same: both are `None`. That is good here, because both mean “normal price”.', 'Ask the exact question: `if special is None:` and give back `event["price"]`. After that, `return special`.'],
      tips: [[/\?\?/, 'Python has no `??`. Use `is None` in an `if`.'], [/===|!==/, 'Python has no `===`. For None, write `is None`.'], [/\bnull\b|\bundefined\b/, 'Python calls it `None`.']],
      lab: { demo: 'for event in [{"price": 12}, {"price": 12, "special": None}, {"price": 12, "special": 9}, {"price": 12, "special": 0}]:\n    print(event, "costs", ticket_price(event))' },
      checks: `
@check("No special price: people pay the normal price")
def _():
    eq(ticket_price({"price": 12}), 12)

@check("A special price saved as None: still the normal price")
def _():
    got = ticket_price({"price": 12, "special": None})
    ok(got is not None, "You gave back None. The key is there, but there is nothing in it. Use the normal price then.")
    eq(got, 12)

@check("A special price of 9: people pay 9")
def _():
    eq(ticket_price({"price": 12, "special": 9}), 9)

@check("A special price of 0: the show is free")
def _():
    got = ticket_price({"price": 12, "special": 0})
    ok(got == 0, f"This show is free, but your code asks for {got}. Remember that 0 is falsy.")
`,
      wrong: [
        { code: 'def ticket_price(event):\n    return event.get("special") or event["price"]\n', why: 'the free show costs 12' },
        { code: 'def ticket_price(event):\n    return event.get("special", event["price"])\n', why: 'gives None when the key is there but holds None' },
        { code: 'def ticket_price(event):\n    if event["special"] is None:\n        return event["price"]\n    return event["special"]\n', why: 'KeyError when the key is missing' },
      ],
      alsoRight: [
        'def ticket_price(event):\n    special = event.get("special")\n    return event["price"] if special is None else special\n',
        'def ticket_price(event):\n    if "special" in event and event["special"] is not None:\n        return event["special"]\n    return event["price"]\n',
        'def ticket_price(event):\n    special = event.get("special")\n    if special or special == 0:\n        return special\n    return event["price"]\n',
      ],
      done: 'Missing, None and 0 each get the right price. This tiny question saves real money.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Organisers asked for a limit on how many tickets one person can buy. An agent built it.',
      pr: 'Let organisers set a ticket limit',
      claim: 'Organisers can set a `limit`. If they set nothing, the limit is 10. If they set 0, sales are paused.',
      file: 'limits.py',
      diff: `
 def tickets_left(event, bought):
-    limit = 10
+    limit = event.get("limit") or 10
     left = limit - bought
     if left < 0:
         return 0
     return left
`,
      bug: [3],
      found: '0 is falsy, so `0 or 10` gives 10. The one setting that should stop all sales is thrown away.',
      miss: 'That line does its job. Try the line with a `limit` for each value in the claim: nothing, 4 and 0.',
      questions: [
        { ask: 'An organiser finds a mistake in a show and sets the limit to 0. What happens?', options: [
          { text: 'Everyone can still buy 10 tickets', right: true, why: 'The organiser thinks sales are paused. They keep going, and nobody gets an error.' },
          { text: 'Sales stop, as the claim says', why: 'That needs a limit of 0. But `0 or 10` is 10.' },
          { text: 'People can buy as many as they like', why: 'There still is a limit. It is only the wrong one.' },
        ] },
        { ask: 'Which change makes all three cases right?', options: [
          { text: 'Use `and` in place of `or`', why: 'Then a limit of 4 turns into 10. And with nothing set you get `None`, so the next line stops with an error.' },
          { text: 'Read the value first, then use 10 only `if limit is None`', right: true, why: 'Nothing set gives `None`, so 10. A 4 stays 4, and a 0 stays 0.' },
          { text: 'Turn it around: `10 or event.get("limit")`', why: '10 is always truthy, so you would always get 10.' },
        ] },
      ],
      ask: 'Can this value be 0 or empty **on purpose**? Then what does `or` do to it?',
    },
  ],
  sources: [
    { label: 'Python: what counts as true or false', url: 'https://docs.python.org/3.12/library/stdtypes.html#truth-value-testing' },
    { label: 'Python: and, or, not', url: 'https://docs.python.org/3.12/reference/expressions.html#boolean-operations' },
    { label: 'Python: x if test else y', url: 'https://docs.python.org/3.12/reference/expressions.html#conditional-expressions' },
    { label: 'PEP 8: compare to None with “is”', url: 'https://peps.python.org/pep-0008/#programming-recommendations' },
    { label: 'MDN: falsy values in JavaScript', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Falsy' },
  ],
} satisfies Lesson;
