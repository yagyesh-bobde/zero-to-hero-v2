import type { Lesson } from '../../types';

export default {
  id: 'py-lists-dicts',
  steps: [
    {
      kind: 'watch',
      title: 'A list is Python’s array',
      intro: 'Three people wait in line for tickets. The marked row is the one the code picks.',
      words: [['List', 'Values in a row, in order. Like an array in JS.'], ['Slice', 'A piece cut out of a list, like `line[0:2]`.']],
      scenes: [
        { say: 'A list looks the same as in JS: square brackets and commas. Every person has a place number, counted from the front or from the end.', view: [{ t: 'code', text: 'line = ["Asha", "Ben", "Chloe"]' }, { t: 'table', name: 'line', cols: ['from the front', 'from the end', 'value'], rows: [{ cells: ['0', '-3', 'Asha'] }, { cells: ['1', '-2', 'Ben'] }, { cells: ['2', '-1', 'Chloe'] }] }] },
        { button: 'Take the first one', say: 'Counting starts at 0, so place 0 is the first value. Nothing new here.', view: [{ t: 'code', text: 'print(line[0])' }, { t: 'table', name: 'line', cols: ['from the front', 'from the end', 'value'], rows: [{ cells: ['0', '-3', 'Asha'], tone: 'new' }, { cells: ['1', '-2', 'Ben'] }, { cells: ['2', '-1', 'Chloe'] }] }, { t: 'out', text: 'Asha' }] },
        { button: 'Take the last one', say: 'A minus counts from the end, so `-1` is always the last value. In JS, `line[-1]` gives `undefined`, and you need `line.at(-1)`.', view: [{ t: 'code', text: 'print(line[-1])' }, { t: 'table', name: 'line', cols: ['from the front', 'from the end', 'value'], rows: [{ cells: ['0', '-3', 'Asha'] }, { cells: ['1', '-2', 'Ben'] }, { cells: ['2', '-1', 'Chloe'], tone: 'new' }] }, { t: 'out', text: 'Chloe' }] },
        { button: 'Cut out a piece', say: 'This is a slice. It starts at 0 and stops **before** 2, like `line.slice(0, 2)` in JS. You get a new list. The old one stays as it was. (Python prints text with `\'`. It means the same as `"`.)', view: [{ t: 'code', text: 'print(line[0:2])' }, { t: 'table', name: 'line', cols: ['from the front', 'from the end', 'value'], rows: [{ cells: ['0', '-3', 'Asha'], tone: 'new' }, { cells: ['1', '-2', 'Ben'], tone: 'new' }, { cells: ['2', '-1', 'Chloe'] }] }, { t: 'out', text: "['Asha', 'Ben']" }] },
        { button: 'Dev joins the line', say: '`append` puts a value at the end. It is JS `push`. And `len(line)` counts the values, where JS has `line.length`.', view: [{ t: 'code', text: 'line.append("Dev")\nprint(len(line))' }, { t: 'table', name: 'line', cols: ['from the front', 'from the end', 'value'], rows: [{ cells: ['0', '-4', 'Asha'] }, { cells: ['1', '-3', 'Ben'] }, { cells: ['2', '-2', 'Chloe'] }, { cells: ['3', '-1', 'Dev'], tone: 'new' }] }, { t: 'out', text: '4' }] },
        { button: 'Ask for number 10', say: 'There is no place 10. JS would hand you `undefined` and go on. Python stops right here and tells you.', view: [{ t: 'code', text: 'print(line[10])' }, { t: 'out', tone: 'bad', text: 'IndexError: list index out of range' }] },
      ],
      moral: 'Lists feel like arrays, with a handy `-1` for the last value. The big change: **asking for something that is not there is an error**, not `undefined`.',
    },
    {
      kind: 'code',
      title: 'A dict is Python’s object',
      intro: 'You use an object in JS to give names to values. Python has the **dict** for that.',
      words: [['Dict', 'Short for dictionary. A box of values where each value has a name, called its key.'], ['KeyError', 'The error you get when you ask a dict for a key it does not have.']],
      code: `
event = {"title": "Jazz", "seats": 12}

print(event["title"])
print(event.get("city"))
print(event.get("city", "not set"))
print("city" in event)

event["city"] = "Pune"

for key, value in event.items():
    print(key, "is", value)
`,
      js: `
const event = { title: "Jazz", seats: 12 };

console.log(event.title);
console.log(event.city);
console.log(event.city ?? "not set");
console.log("city" in event);

event.city = "Pune";

for (const [key, value] of Object.entries(event)) {
  console.log(key, "is", value);
}
`,
      stops: [
        { line: 1, js: 1, say: 'It looks like a JS object, but the keys need quotes. Without quotes, Python would look for a variable called `title`.' },
        { line: 3, js: 3, say: 'Read a value with square brackets and the key. The dot does not work: `event.title` is an error. And if the key is missing, `event["..."]` stops with a **KeyError**.', show: '"Jazz"' },
        { line: 4, js: 4, say: '`.get()` is the soft way to ask. If the key is missing you get `None`, and no error.', show: 'event has no "city" yet, so this is None' },
        { line: 5, js: 5, say: 'The second value is what you want to get when the key is missing. It is close to `??` in JS. The next lesson shows a small difference.', show: '"not set"' },
        { line: 6, js: 6, say: '`in` asks “is this key in there?” It works on lists too: `"Ben" in line`. That is `includes` in JS.', show: 'False' },
        { line: 8, js: 8, say: 'Storing works for new keys and for old ones. A new key is added, an old one gets the new value.', show: 'event now has 3 keys' },
        { line: [10, 11], js: [10, 12], say: '`for ... in` goes through things one by one, like `for ... of` in JS. `.items()` gives a key and its value on every turn.', show: 'first turn: key = "title", value = "Jazz"' },
      ],
      lab: {},
      output: `
Jazz
None
not set
False
title is Jazz
seats is 12
city is Pune
`,
      more: [{ title: 'Which one should I use, [ ] or .get()?', text: 'Use `event["title"]` when the key **must** be there. If it is not, you want to hear about it. Use `.get()` when it is fine that the key is missing, for example a phone number that not everyone gives you.' }],
    },
    {
      kind: 'code',
      title: 'Small groups: tuples, and taking them apart',
      intro: 'Each order here is a name and a number of seats. We add up the seats, and count the different people.',
      words: [['Tuple', 'A small group of values in round brackets. Like a list that can’t be changed later.'], ['Set', 'A bag of values with no doubles. Like `Set` in JS, but it does not remember the order.']],
      code: `
orders = [
    ("Asha", 2),
    ("Ben", 4),
    ("Asha", 1),
]

total = 0
people = set()
for name, seats in orders:
    total = total + seats
    people.add(name)

print(total)
print(len(people))

first = orders[0]
print(first[0])
`,
      js: `
const orders = [
  ["Asha", 2],
  ["Ben", 4],
  ["Asha", 1],
];

let total = 0;
const people = new Set();
for (const [name, seats] of orders) {
  total = total + seats;
  people.add(name);
}
console.log(total);
console.log(people.size);

const first = orders[0];
console.log(first[0]);
`,
      stops: [
        { line: [1, 5], js: [1, 5], say: 'A list with three tuples in it. A tuple is good for things that belong together and stay that way, like one order.' },
        { line: 8, js: 8, say: 'An empty set. You can’t write `{}` for it, because that is an empty dict.', show: 'people = set()' },
        { line: 9, js: 9, say: 'Two names before `in`. Python takes each tuple apart: the first value goes into `name`, the second into `seats`. This is called **unpacking**. JS calls it destructuring.', show: 'first turn: name = "Asha", seats = 2' },
        { line: [10, 11], js: [10, 11], say: 'These two lines run once for each order. When Asha comes a second time, the set stays the same. It already has her.', show: 'after the last turn: total = 7' },
        { line: 14, js: 14, say: 'Three orders, but only two different people. `len` works on lists, dicts, tuples, sets and text.', show: '2' },
        { line: [16, 17], js: [16, 17], say: 'You read a tuple by place number, like a list. But `first[1] = 9` is an error, because a tuple can’t be changed.', show: 'first = ("Asha", 2)' },
      ],
      lab: {},
      output: '7\n2\nAsha',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Look at each bit of code first. Then tap.',
      questions: [
        { ask: 'What does this print?', code: 'line = ["Asha", "Ben", "Chloe"]\nprint(line[1:])', options: [
          { text: '`[\'Asha\', \'Ben\', \'Chloe\']`', why: 'The slice starts at place 1, so Asha at place 0 is left out.' },
          { text: '`[\'Ben\', \'Chloe\']`', right: true, why: 'With no number after the `:`, the slice goes on to the end. JS has `line.slice(1)` for this.' },
          { text: '`[\'Ben\']`', why: '`line[1]` would give you Ben alone, as plain text. The `:` means “from here on”.' },
        ] },
        { ask: 'There is no price for kids in this dict. What happens?', code: 'prices = {"adult": 12}\nprint(prices["kid"])\nprint("done")', options: [
          { text: 'It prints `None`, then `done`', why: '`prices.get("kid")` would do that. Square brackets are strict.' },
          { text: 'It prints `undefined`, then `done`', why: 'That is JS. Python has no `undefined` at all.' },
          { text: 'It stops with a KeyError, no `done`', right: true, why: 'The key is missing, so Python stops on that line. The line below never runs.' },
        ] },
        { ask: 'Two names, one list. What does this print?', code: 'monday = ["Folk Night"]\ntuesday = monday\ntuesday.append("Open Mic")\nprint(len(monday))', options: [
          { text: '1, because we only changed `tuesday`', why: '`tuesday = monday` does not copy the list. It gives the same list a second name.' },
          { text: '2, because it is one list with two names', right: true, why: 'Arrays in JS do the same. For a real copy, write `tuesday = monday.copy()`.' },
          { text: 'An error, because the list has two names', why: 'Python is fine with that. There is no error, and that is why this bug is so common.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Find the shows that are nearly full',
      intro: '`stock` holds the seats left for each show. We want the titles with fewer than 5 seats, and then the last one of them.',
      template: `
def nearly_full(stock):
    titles = []
    for title, seats in stock.{{1}}():
        if seats < 5:
            titles.{{2}}(title)
    return titles

def last_nearly_full(stock):
    return nearly_full(stock)[{{3}}]

stock = {"Folk Night": 12, "Loud Fridays": 0, "Attic Jazz": 3}
print(nearly_full(stock))
print(last_nearly_full(stock))
`,
      gaps: [
        { answer: 'items', hint: 'The loop needs a key **and** a value on each turn. Which word gives you both?', wrong: 'keys', tips: [[/entries/i, 'That is the JS name. Python calls it `items`.'], [/\(/, 'The round brackets are already there. Only the word.'], [/^values$/, 'That gives only the seats. You need the title too.'], [/^keys$/, 'That gives only the titles. You need the seats too.']] },
        { answer: 'append', hint: 'Put the title at the end of the list. JS calls it `push`.', wrong: 'add', tips: [[/^push$/, 'JS says `push`. Python says `append`.'], [/^add$/, '`add` is for sets. Lists use another word.']] },
        { answer: '-1', hint: 'One small number that always means “the last one”.', wrong: '0', tips: [[/length|len/, 'That can work, but Python has a shorter way: count from the end with a minus.'], [/^1$/, 'That is the second one. It is only the last one when there are two.']] },
      ],
      lab: {},
      checks: `
@check("It finds the shows with fewer than 5 seats")
def _():
    eq(nearly_full({"Folk Night": 12, "Loud Fridays": 0, "Attic Jazz": 3}), ["Loud Fridays", "Attic Jazz"])

@check("A show with 5 seats is not in the list")
def _():
    eq(nearly_full({"Open Mic": 5}), [])

@check("The last one is right, also with 3 shows")
def _():
    eq(last_nearly_full({"Loud Fridays": 0, "Attic Jazz": 3, "Open Mic": 1}), "Open Mic")
`,
      done: 'Right. `.items()` to walk through a dict, `append` to grow a list, `-1` for the last value.',
    },
    {
      kind: 'write',
      title: 'Add up the seats for each person',
      intro: 'The door staff want one line for each person. Asha has two orders, so her seats must be added together. Write `seats_per_person(orders)`.',
      starter: `
def seats_per_person(orders):
    # orders looks like [("Asha", 2), ("Ben", 4), ("Asha", 1)]
    # Give back a dict like {"Asha": 3, "Ben": 4}
    totals = {}

    return totals
`,
      answer: `
def seats_per_person(orders):
    totals = {}
    for name, seats in orders:
        totals[name] = totals.get(name, 0) + seats
    return totals
`,
      hints: ['Loop over the orders and take each one apart: `for name, seats in orders:`.', 'The first time you see a name, it is not in the dict yet. `totals.get(name, 0)` gives you 0 then.', 'Inside the loop you need one line: `totals[name] = totals.get(name, 0) + seats`.'],
      tips: [[/\bof\s+orders/, 'Python says `in` here: `for name, seats in orders:`.'], [/totals\.\w+\s*=[^=]/, 'A dict has no dot for keys. Use square brackets: `totals[name] = ...`.'], [/\+\+/, 'Python has no `++`. Write `+ seats`.']],
      lab: { demo: 'orders = [("Asha", 2), ("Ben", 4), ("Asha", 1)]\nfor name, seats in seats_per_person(orders).items():\n    print(name, "gets", seats, "seats")' },
      checks: `
@check("One order each gives one line each")
def _():
    eq(seats_per_person([("Chloe", 1), ("Dev", 2)]), {"Chloe": 1, "Dev": 2})

@check("Asha’s two orders are added together")
def _():
    got = seats_per_person([("Asha", 2), ("Ben", 4), ("Asha", 1)])
    ok("Asha" in got, "Asha is not in your dict yet.")
    ok(got["Asha"] == 3, f"Asha ordered 2 seats and then 1 more. Your dict says {got['Asha']}, not 3.")
    eq(got, {"Asha": 3, "Ben": 4})

@check("No orders gives an empty dict")
def _():
    eq(seats_per_person([]), {})
`,
      wrong: [
        { code: 'def seats_per_person(orders):\n    totals = {}\n    for name, seats in orders:\n        totals[name] = seats\n    return totals\n', why: 'the last order replaces the first' },
        { code: 'def seats_per_person(orders):\n    totals = {}\n    for name, seats in orders:\n        totals[name] += seats\n    return totals\n', why: 'KeyError the first time a name shows up' },
        { code: 'def seats_per_person(orders):\n    totals = {}\n    for name, seats in orders:\n        totals[name] = totals.get(name, 0) + seats\n        return totals\n', why: 'returns inside the loop, after one order' },
      ],
      alsoRight: [
        'def seats_per_person(orders):\n    totals = {}\n    for name, seats in orders:\n        if name in totals:\n            totals[name] += seats\n        else:\n            totals[name] = seats\n    return totals\n',
        'def seats_per_person(orders):\n    totals = {}\n    for order in orders:\n        if order[0] not in totals:\n            totals[order[0]] = 0\n        totals[order[0]] = totals[order[0]] + order[1]\n    return totals\n',
        'from collections import defaultdict\n\n\ndef seats_per_person(orders):\n    totals = defaultdict(int)\n    for name, seats in orders:\n        totals[name] += seats\n    return totals\n',
      ],
      done: 'You will meet this shape again and again: an empty dict, a loop, and `.get(name, 0)` for the first time.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'From today, organisers can say when the doors open. An agent put that time on the ticket.',
      pr: 'Show the door time on tickets',
      claim: 'New events have a `doors` value, like “18:30”. This adds it to the ticket text. Tested with a new event.',
      file: 'tickets.py',
      diff: `
 def ticket_text(event):
     text = event["title"]
     if event["seats"] == 0:
         text += " (sold out)"
+    text += ", doors " + event["doors"]
     return text
`,
      bug: [5],
      found: 'Only **new** events have a `doors` key. For every older event, `event["doors"]` stops with a KeyError.',
      miss: 'That line only uses things every event has had from the start. Which key is new?',
      questions: [
        { ask: 'Someone bought a ticket last week and opens it now. What do they see?', options: [
          { text: 'The ticket, with no door time on it', why: 'That would be nice, but nothing in this code says “skip it if it is missing”.' },
          { text: 'An error page and no ticket', right: true, why: 'Their event was made before today. The KeyError stops the whole function, so they get no ticket at all.' },
          { text: 'The ticket, with “doors undefined” on it', why: 'JS might do something like that. Python stops instead.' },
        ] },
        { ask: 'Which fix gives old and new events a good ticket?', options: [
          { text: 'Use `event.get("doors")` on that line', why: 'For old events that gives `None`, and Python will not add `None` to text. So it is still an error, only a different one.' },
          { text: 'Put `if "doors" in event:` before that line', right: true, why: 'New events show the time. Old events show the ticket without it.' },
          { text: 'Move the new line to the top of the function', why: 'Then it stops a little earlier, with the same KeyError.' },
        ] },
      ],
      ask: 'Can this key be missing in **old** data? What happens then?',
    },
  ],
  sources: [
    { label: 'Python tutorial: lists', url: 'https://docs.python.org/3.12/tutorial/introduction.html#lists' },
    { label: 'Python tutorial: dictionaries', url: 'https://docs.python.org/3.12/tutorial/datastructures.html#dictionaries' },
    { label: 'Python tutorial: tuples', url: 'https://docs.python.org/3.12/tutorial/datastructures.html#tuples-and-sequences' },
    { label: 'Python: dict.get', url: 'https://docs.python.org/3.12/library/stdtypes.html#dict.get' },
  ],
} satisfies Lesson;
