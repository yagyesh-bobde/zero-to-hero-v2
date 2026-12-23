import type { Lesson } from '../../types';

export default {
  id: 'py-comprehensions',
  steps: [
    {
      kind: 'watch',
      title: 'Fold a loop into one line',
      intro: 'We want the titles of all shows that still have seats. Watch the parts of a normal loop move into a single line.',
      words: [['Comprehension', 'A loop inside brackets that builds a new list, dict or set.']],
      scenes: [
        { say: 'This loop you know: start with an empty list, look at each show, keep some, add their titles.', view: [{ t: 'code', text: 'titles = []\nfor show in shows:\n    if show["seats"] > 0:\n        titles.append(show["title"])' }, { t: 'table', name: 'shows', cols: ['title', 'seats'], rows: [{ cells: ['Folk Night', '12'] }, { cells: ['Loud Fridays', '0'] }, { cells: ['Attic Jazz', '3'] }] }] },
        { button: 'Take what we add', say: 'What goes into the list? The title. That part moves to the **front**, inside square brackets.', view: [{ t: 'code', text: 'titles = []\nfor show in shows:\n    if show["seats"] > 0:\n        titles.append(show["title"])', on: 4 }, { t: 'code', text: 'titles = [\n    show["title"]\n]', on: 2 }] },
        { button: 'Take the loop', say: 'Next comes the `for` line. It is the same as before, only without the colon.', view: [{ t: 'code', text: 'titles = []\nfor show in shows:\n    if show["seats"] > 0:\n        titles.append(show["title"])', on: 2 }, { t: 'code', text: 'titles = [\n    show["title"]\n    for show in shows\n]', on: 3 }] },
        { button: 'Take the if', say: 'The `if` goes last. Shows that don’t pass are left out. You may write it all in one line, or in three like here.', view: [{ t: 'code', text: 'titles = []\nfor show in shows:\n    if show["seats"] > 0:\n        titles.append(show["title"])', on: 3 }, { t: 'code', text: 'titles = [\n    show["title"]\n    for show in shows\n    if show["seats"] > 0\n]', on: 4 }] },
        { button: 'Run it', say: 'Loud Fridays has no seats, so it is left out. The other two give their title.', view: [{ t: 'table', name: 'shows', cols: ['title', 'seats'], rows: [{ cells: ['Folk Night', '12'] }, { cells: ['Loud Fridays', '0'], tone: 'drop' }, { cells: ['Attic Jazz', '3'] }] }, { t: 'out', text: "['Folk Night', 'Attic Jazz']" }] },
        { button: 'Next to JS', say: 'It is `filter` and `map` in one. Read the Python line like a sentence: the title, for each show in shows, if it has seats.', view: [{ t: 'compare', sides: [{ title: 'JavaScript', blocks: [{ t: 'code', lang: 'js', text: 'shows\n  .filter((s) => s.seats > 0)\n  .map((s) => s.title)' }] }, { title: 'Python', blocks: [{ t: 'code', text: '[s["title"]\n for s in shows\n if s["seats"] > 0]' }] }] }] },
      ],
      moral: 'A comprehension has three parts: **what you want**, **where it comes from**, and maybe **which ones**. The result comes first, the filter last. In JS it is the other way round.',
    },
    {
      kind: 'code',
      title: 'Lists, sets, dicts, and quick questions',
      intro: 'The kind of bracket decides what you build. And with `sum`, `any` and `all` you don’t need to build anything.',
      words: [['Generator', 'Something that hands out values one at a time, when asked. It never holds the full list, and it can be used only once.']],
      code: `
orders = [
    {"name": "Asha", "seats": 2},
    {"name": "Ben", "seats": 4},
    {"name": "Asha", "seats": 1},
]

print([o["seats"] for o in orders])

names = {o["name"] for o in orders}
print(len(names))

prices = {"Jazz": 9, "Folk": 12}
print({k: v * 2 for k, v in prices.items()})

print(sum(o["seats"] for o in orders))
print(any(o["seats"] > 3 for o in orders))
print(all(o["seats"] > 3 for o in orders))
`,
      js: `
const orders = [
  { name: "Asha", seats: 2 },
  { name: "Ben", seats: 4 },
  { name: "Asha", seats: 1 },
];

console.log(orders.map((o) => o.seats));

const names = new Set(orders.map((o) => o.name));
console.log(names.size);

const prices = { Jazz: 9, Folk: 12 };
console.log(Object.fromEntries(
  Object.entries(prices).map(([k, v]) => [k, v * 2])));

console.log(orders.reduce((t, o) => t + o.seats, 0));
console.log(orders.some((o) => o.seats > 3));
console.log(orders.every((o) => o.seats > 3));
`,
      stops: [
        { line: 7, js: 7, say: 'Square brackets build a **list**. This is a plain `map`. Short names like `o` are normal here, because the line is so short.', show: '[2, 4, 1]' },
        { line: 9, js: 9, say: 'Curly brackets with one value build a **set**, so doubles go away. Asha has two orders, but she is in here once.', show: 'names has "Asha" and "Ben"' },
        { line: 13, js: [13, 14], say: 'Curly brackets with `key: value` build a **dict**. Here every price is doubled. In JS this takes a lot more typing.', show: "{'Jazz': 18, 'Folk': 24}" },
        { line: 15, js: 16, say: 'No brackets of its own, only those of `sum`. This is a **generator**. It gives `sum` one number, then the next, and never makes a list. With a million orders that saves a lot of memory.', show: '2, then 4, then 1. Together 7' },
        { line: 16, js: 17, say: '`any` asks “is it true for at least one?” It stops as soon as it finds one. That is `some` in JS.', show: 'Ben has 4, so True' },
        { line: 17, js: 18, say: '`all` asks “is it true for every one?” It stops at the first no. That is `every` in JS.', show: 'Asha has 2, so False' },
      ],
      lab: {},
      output: `
[2, 4, 1]
2
{'Jazz': 18, 'Folk': 24}
7
True
False
`,
      more: [
        { title: 'When is a normal loop better?', text: 'When you do more than build one thing: print, save, send an email, or handle several cases. Also when the line gets so long that you have to read it twice. A clear loop of 5 lines beats a clever line that nobody wants to touch.', code: 'for order in orders:\n    if order["seats"] > 3:\n        print("Big group:", order["name"])\n    send_ticket(order)' },
        { title: 'Does Python have map and filter too?', text: 'Yes, `map(...)` and `filter(...)` exist, but they are used less. They also hand out values one at a time, like a generator. You need `list(map(...))` to get a real list.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what comes out',
      questions: [
        { ask: 'What does this give?', code: '[n * 2 for n in [1, 2, 3] if n > 1]', options: [
          { text: '`[2, 4, 6]`', why: 'The `if` leaves some out. 1 is not more than 1, so it never gets doubled.' },
          { text: '`[4, 6]`', right: true, why: 'First the `if` looks at the **old** number: 2 and 3 pass. Then they are doubled.' },
          { text: '`[2, 3]`', why: 'These are the numbers that pass. But the front says `n * 2`.' },
        ] },
        { ask: 'Asha has two orders. What ends up in the dict?', code: 'orders = [("Asha", 2), ("Ben", 4),\n          ("Asha", 1)]\nprint({\n    name: seats\n    for name, seats in orders\n})', options: [
          { text: '`{"Asha": 1, "Ben": 4}`', right: true, why: 'A dict has each key only once. The later order replaces the first one, and nobody tells you. To add them up, use a loop.' },
          { text: '`{"Asha": 3, "Ben": 4}`', why: 'A dict comprehension does not add. It stores, and a second store replaces the first.' },
          { text: 'An error, “Asha” is in there twice', why: 'Python does not complain. It quietly keeps the last one.' },
        ] },
        { ask: 'There are no orders at all. What does this print?', code: 'orders = []\nprint(all(o["paid"] for o in orders))', options: [
          { text: 'True', right: true, why: 'Nobody has **not** paid, so `all` says True. `every` in JS does the same. Watch out for this before you write “Everyone has paid!”' },
          { text: 'False', why: 'That is what `any` says for an empty list. `all` looks for a single “no”, and finds none.' },
          { text: 'None', why: '`all` and `any` always answer True or False.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Shows for a small budget',
      intro: 'A page lists the shows someone can pay for, and a small price table next to it.',
      template: `
def titles_up_to(shows, most):
    return [
        {{1}}
        for show in shows
        {{2}} show["price"] <= most
    ]

def price_table(shows):
    return {
        show["title"]{{3}} show["price"]
        for show in shows
    }

shows = [
    {"title": "Attic Jazz", "price": 9},
    {"title": "Loud Fridays", "price": 25},
    {"title": "Open Mic", "price": 0},
]
print(titles_up_to(shows, 10))
print(price_table(shows))
`,
      gaps: [
        { answer: 'show["title"]', hint: 'What should be in the new list? This part comes first.', wrong: 'show', tips: [[/^show\.title$/, 'A dict has no dot for keys. Use square brackets and quotes.'], [/^show$/, 'That puts the whole dict in the list. We only want its title.'], [/append/, 'No `append` in here. Only write the value you want.']] },
        { answer: 'if', hint: 'Which ones do you want to keep? It is the same word as in a loop.', wrong: 'for', tips: [[/where|filter/i, 'Python uses the small word you already know from questions.']] },
        { answer: ':', hint: 'One sign between a key and its value. Without it, this would not be a dict.', wrong: ',', tips: [[/=/, 'In a dict, key and value are split by a colon.']] },
      ],
      lab: {},
      checks: `
@check("With a budget of 10 you see Attic Jazz and Open Mic")
def _():
    eq(titles_up_to(shows, 10), ["Attic Jazz", "Open Mic"])

@check("A show that costs exactly 25 fits a budget of 25")
def _():
    eq(titles_up_to(shows, 25), ["Attic Jazz", "Loud Fridays", "Open Mic"])

@check("The price table has each title with its price")
def _():
    eq(price_table(shows), {"Attic Jazz": 9, "Loud Fridays": 25, "Open Mic": 0})
`,
      done: 'What you want, where it comes from, which ones. The same three parts, in every kind of bracket.',
    },
    {
      kind: 'write',
      title: 'Who gets the newsletter?',
      intro: 'Write two small functions. `"ASHA@example.com".lower()` gives `"asha@example.com"`, like `toLowerCase` in JS. You will need it, so that nobody gets the same mail twice.',
      starter: `
def newsletter(people):
    # A set of emails in small letters,
    # only from people with "news": True
    return set()


def seats_sold(orders):
    # Add up "seats" of all orders with "paid": True
    return 0
`,
      answer: `
def newsletter(people):
    return {p["email"].lower() for p in people if p["news"]}


def seats_sold(orders):
    return sum(o["seats"] for o in orders if o["paid"])
`,
      hints: ['Both have the same three parts: what you want, `for ... in ...`, and an `if` at the end.', 'A set has curly brackets and one value: `{p["email"].lower() for p in people if p["news"]}`.', 'For the second one, put the same shape inside `sum(...)`: `sum(o["seats"] for o in orders if o["paid"])`.'],
      tips: [[/=>/, 'No arrow functions here. Start with the value you want, then `for ... in ...`.'], [/toLowerCase/, 'Python calls it `.lower()`.'], [/\.(map|filter|reduce)\(/, 'Python lists don’t have that method. Use a comprehension.']],
      lab: { demo: 'people = [\n    {"email": "ASHA@example.com", "news": True},\n    {"email": "asha@example.com", "news": True},\n    {"email": "ben@example.com", "news": False},\n]\nprint(newsletter(people))\nprint(seats_sold([{"seats": 2, "paid": True}, {"seats": 4, "paid": False}]))' },
      checks: `
@check("Only people who said yes get the newsletter")
def _():
    people = [{"email": "asha@example.com", "news": True}, {"email": "ben@example.com", "news": False}]
    got = newsletter(people)
    ok("ben@example.com" not in got, "Ben said no to the newsletter, but he is in your set.")
    eq(got, {"asha@example.com"})

@check("Asha signed up twice, with big and small letters. She gets one mail")
def _():
    people = [{"email": "ASHA@example.com", "news": True}, {"email": "asha@example.com", "news": True}]
    got = newsletter(people)
    ok(len(got) == 1, f"Asha would get {len(got)} mails. Make the letters small, and build a set.")
    eq(got, {"asha@example.com"})

@check("Only paid seats are counted")
def _():
    orders = [{"seats": 2, "paid": True}, {"seats": 4, "paid": False}, {"seats": 1, "paid": True}]
    got = seats_sold(orders)
    ok(got != 7, "You got 7. Ben’s 4 seats are not paid, so leave them out.")
    eq(got, 3)

@check("No orders means 0 seats sold")
def _():
    eq(seats_sold([]), 0)
`,
      wrong: [
        { code: 'def newsletter(people):\n    return [p["email"].lower() for p in people if p["news"]]\n\n\ndef seats_sold(orders):\n    return sum(o["seats"] for o in orders if o["paid"])\n', why: 'a list keeps the doubles' },
        { code: 'def newsletter(people):\n    return {p["email"] for p in people if p["news"]}\n\n\ndef seats_sold(orders):\n    return sum(o["seats"] for o in orders if o["paid"])\n', why: 'big and small letters count as two people' },
        { code: 'def newsletter(people):\n    return {p["email"].lower() for p in people if p["news"]}\n\n\ndef seats_sold(orders):\n    return len([o for o in orders if o["paid"]])\n', why: 'counts orders, not seats' },
      ],
      alsoRight: [
        'def newsletter(people):\n    emails = set()\n    for person in people:\n        if person["news"]:\n            emails.add(person["email"].lower())\n    return emails\n\n\ndef seats_sold(orders):\n    total = 0\n    for order in orders:\n        if order["paid"]:\n            total += order["seats"]\n    return total\n',
        'def newsletter(people):\n    return set(p["email"].lower() for p in people if p["news"])\n\n\ndef seats_sold(orders):\n    return sum([o["seats"] if o["paid"] else 0 for o in orders])\n',
      ],
      done: 'Two small jobs, one line each. You will read lines like these in almost every Django file.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The sales report got slow and used a lot of memory. An agent changed the brackets, so that no big list is made. A generator has no `len`, so it now counts by adding a 1 for each order.',
      pr: 'Use less memory in the sales report',
      claim: 'Swaps the list for a generator. Same numbers, but we no longer keep all orders in memory.',
      file: 'report.py',
      diff: `
 def report(orders):
-    paid = [o for o in orders if o["paid"]]
+    paid = (o for o in orders if o["paid"])
     money = sum(o["price"] for o in paid)
-    count = len(paid)
+    count = sum(1 for o in paid)
     return {"money": money, "count": count}
`,
      bug: [3, 6],
      found: 'A generator can be used only **once**. The line with `money` takes all the orders out. When `count` asks, nothing is left.',
      miss: 'That line is right. Look for something that is used two times. Is it still full the second time?',
      questions: [
        { ask: 'Two orders are paid, 12 and 9. What does the report say?', options: [
          { text: 'money 21, count 2', why: 'That is what the old list gave. A list can be read as often as you like.' },
          { text: 'money 21, count 0', right: true, why: 'The first `sum` empties the generator. The second one gets nothing, and the sum of nothing is 0. No error at all.' },
          { text: 'It stops, the generator is empty', why: 'An empty generator is not an error. It gives no values, and the sum goes on as if all is well.' },
        ] },
        { ask: 'What would you tell the agent?', options: [
          { text: 'Swap the two lines, count first', why: 'Then `count` is right, and `money` is 0. Even worse.' },
          { text: 'Use curly brackets for `paid`', why: 'That tries to build a set, and Python can’t put dicts in a set.' },
          { text: 'Keep the list, or do both sums in one loop', right: true, why: 'A list is fine when you need the values twice. If memory really is a problem, one loop can add up both numbers.' },
        ] },
      ],
      ask: 'Is this a list or a generator, and does anyone read it a second time?',
    },
  ],
  sources: [
    { label: 'Python tutorial: list comprehensions', url: 'https://docs.python.org/3.12/tutorial/datastructures.html#list-comprehensions' },
    { label: 'Python tutorial: generator expressions', url: 'https://docs.python.org/3.12/tutorial/classes.html#generator-expressions' },
    { label: 'Python how-to: generators and list comprehensions', url: 'https://docs.python.org/3.12/howto/functional.html#generator-expressions-and-list-comprehensions' },
    { label: 'Python: all', url: 'https://docs.python.org/3.12/library/functions.html#all' },
  ],
} satisfies Lesson;
