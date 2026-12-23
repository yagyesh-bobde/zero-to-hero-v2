import type { Lesson } from '../../types';

export default {
  id: 'py-functions',
  steps: [
    {
      kind: 'watch',
      title: 'Say which value is which',
      intro: 'This function books seats for a show. Watch which value lands in which name.',
      words: [['Default value', 'What a function uses when the caller does not give that value.'], ['Keyword argument', 'A value you pass by its name, like `gift=True`. Django code is full of them.'], ['Positional argument', 'A value you pass by its place: first, second, third. This is what you do in JS.']],
      scenes: [
        { say: 'Three names in the brackets. `event` must be given. The other two have a default value, so you may leave them out. (The `...` stands for code we don’t show.)', view: [{ t: 'code', text: 'def book(event, seats=1, gift=False):\n    ...' }, { t: 'vars', title: 'Inside the function', items: [{ name: 'event', value: '?' }, { name: 'seats', value: '1' }, { name: 'gift', value: 'False' }] }] },
        { button: 'Give one value', say: 'The value goes to the first name. The other two keep their defaults.', view: [{ t: 'code', text: 'book("Open Mic")' }, { t: 'vars', title: 'Inside the function', items: [{ name: 'event', value: '"Open Mic"', tone: 'good' }, { name: 'seats', value: '1' }, { name: 'gift', value: 'False' }] }] },
        { button: 'Give two values', say: 'Without names, Python goes by place. The second value goes to the second name. This works like JS.', view: [{ t: 'code', text: 'book("Open Mic", 3)' }, { t: 'vars', title: 'Inside the function', items: [{ name: 'event', value: '"Open Mic"', tone: 'good' }, { name: 'seats', value: '3', tone: 'good' }, { name: 'gift', value: 'False' }] }] },
        { button: 'Use a name', say: 'Now the new part. With `gift=True` you jump straight to that name, and `seats` stays 1. In JS you would have to write `undefined` in the middle.', view: [{ t: 'code', text: 'book("Open Mic", gift=True)' }, { t: 'vars', title: 'Inside the function', items: [{ name: 'event', value: '"Open Mic"', tone: 'good' }, { name: 'seats', value: '1' }, { name: 'gift', value: 'True', tone: 'good' }] }] },
        { button: 'Mix up the order', say: 'When every value has a name, the order does not matter. You can also read this line without looking at the function.', view: [{ t: 'code', text: 'book(seats=2, event="Open Mic")' }, { t: 'vars', title: 'Inside the function', items: [{ name: 'event', value: '"Open Mic"', tone: 'good' }, { name: 'seats', value: '2', tone: 'good' }, { name: 'gift', value: 'False' }] }] },
        { button: 'Forget the event', say: 'JS would run the function with `undefined`. Python refuses to start it, and tells you what is missing.', view: [{ t: 'code', text: 'book(seats=2)' }, { t: 'out', tone: 'bad', text: "TypeError: book() missing 1 required\npositional argument: 'event'" }] },
      ],
      moral: 'You can pass a value by its place or by its **name**. Names make a call easy to read, and let you skip the values you don’t care about.',
    },
    {
      kind: 'code',
      title: 'What the stars mean',
      intro: 'You will see `*` and `**` in a lot of Django code. They look strange, but there are three uses to know. Here they are.',
      words: [['*args and **kwargs', '`*args` collects all extra values passed by place. `**kwargs` collects all extra values passed by name.']],
      code: `
def buy(event, *, seats=1, gift=False):
    return [event, seats, gift]

print(buy("Jazz", seats=2))

def note(*args, **kwargs):
    print(args)
    print(kwargs)

note("paid", 12, event="Jazz")

order = {"seats": 4, "gift": True}
print(buy("Open Mic", **order))
`,
      js: `
function buy(event, { seats = 1, gift = false } = {}) {
  return [event, seats, gift];
}
console.log(buy("Jazz", { seats: 2 }));

function note(...args) {
  console.log(args);
}

note("paid", 12, { event: "Jazz" });

const order = { seats: 4, gift: true };
console.log(buy("Open Mic", { ...order }));
`,
      stops: [
        { line: 1, js: 1, say: 'A star alone means: everything after it **must** be passed by name. In JS you would take an object with options for that.' },
        { line: 4, js: 4, say: 'So this works, but `buy("Jazz", 2)` is a TypeError. That is on purpose. Nobody has to wonder what the 2 means.', show: 'event = "Jazz", seats = 2, gift = False' },
        { line: 6, js: 6, say: 'A star **with a name** collects. This function takes anything. `*args` is like `...args` in JS. `**kwargs` does the same for values with names, and JS has nothing like it.' },
        { line: [7, 8], js: 7, say: '`args` is a tuple with the values that came by place. `kwargs` is a dict with the ones that came by name. The short names mean “arguments” and “keyword arguments”.', show: 'args = ("paid", 12)\nkwargs = {"event": "Jazz"}' },
        { line: [12, 13], js: [12, 13], say: 'In a **call**, two stars do the opposite. They unpack a dict, and each key becomes a name. It is a bit like `{ ...order }` in JS.', show: 'the same as buy("Open Mic", seats=4, gift=True)' },
      ],
      lab: {},
      output: `
['Jazz', 2, False]
('paid', 12)
{'event': 'Jazz'}
['Open Mic', 4, True]
`,
    },
    {
      kind: 'watch',
      title: 'The trap: Ben gets Asha’s ticket',
      intro: 'This small function puts a ticket in a cart. If you give it no cart, it should start an empty one. JS code like this works fine.',
      scenes: [
        { say: 'Python reads the `def` line **once**, when the file loads. In that moment it makes one list, and keeps it as the default for all calls to come.', view: [{ t: 'row', blocks: [{ t: 'code', text: 'def add(ticket, cart=[]):\n    cart.append(ticket)\n    return cart', on: 1 }, { t: 'stack', name: 'The one default list', items: [] }] }] },
        { button: 'Asha adds a ticket', say: 'No cart was given, so Python uses the default list. Asha’s ticket goes in. Her cart looks right.', view: [{ t: 'row', blocks: [{ t: 'code', text: 'asha = add("Folk Night")\nprint(asha)' }, { t: 'stack', name: 'The one default list', items: [{ text: 'Folk Night (Asha)' }] }] }, { t: 'out', text: "['Folk Night']" }] },
        { button: 'Ben adds a ticket', say: 'Ben gives no cart either. Python takes **the same list** again, and Asha’s ticket is still in it.', view: [{ t: 'row', blocks: [{ t: 'code', text: 'ben = add("Open Mic")\nprint(ben)' }, { t: 'stack', name: 'The one default list', items: [{ text: 'Folk Night (Asha)', tone: 'bad' }, { text: 'Open Mic (Ben)' }] }] }, { t: 'out', tone: 'bad', text: "['Folk Night', 'Open Mic']" }] },
        { button: 'See Ben’s phone', say: 'Ben sees a ticket he never picked, and has to pay for it. JS makes a new default for every call, so this can’t happen there.', view: [{ t: 'screen', title: 'Ben’s cart', lines: ['Folk Night', 'Open Mic', 'Pay for 2 tickets'] }] },
        { button: 'Fix it', say: 'Use `None` as the default, and make the list **inside** the function. The lines inside run on every call, so everyone gets a new list.', view: [{ t: 'code', text: 'def add(ticket, cart=None):\n    if cart is None:\n        cart = []\n    cart.append(ticket)\n    return cart', on: [1, 3] }, { t: 'row', blocks: [{ t: 'stack', name: 'Asha', items: [{ text: 'Folk Night', tone: 'good' }] }, { t: 'stack', name: 'Ben', items: [{ text: 'Open Mic', tone: 'good' }] }] }] },
      ],
      moral: 'A default value is made **once** and shared by all calls. So never use `[]` or `{}` as a default. Use `None`, and make the list inside. Numbers, text, True and None are safe.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'What does this print?', code: 'def greet(name):\n    print("Hi", name)\n\nanswer = greet("Asha")\nprint(answer)', options: [
          { text: '`Hi Asha`, and then `None`', right: true, why: 'The function prints, but it has no `return`. Then Python gives back `None`. In JS you would get `undefined`.' },
          { text: '`Hi Asha`, and then `Hi Asha`', why: 'Printing and returning are two different things. `answer` only gets what comes after `return`.' },
          { text: '`Hi Asha`, and then an error', why: 'A function without `return` is fine. It quietly gives back `None`.' },
        ] },
        { ask: 'What does this print?', code: 'def total(price, count=2):\n    return price * count\n\nprint(total(count=3, price=10))', options: [
          { text: '20', why: 'The default 2 is only used when you don’t give a `count`. Here you do.' },
          { text: '30', right: true, why: 'Both values have a name, so the order does not matter. 10 times 3.' },
          { text: 'An error, the order is wrong', why: 'With names, any order is fine.' },
        ] },
        { ask: 'And what happens with this call?', code: 'book(seats=2, "Open Mic")', options: [
          { text: 'It works, the text goes to `event`', why: 'You might think so, because `event` is the only name left. But Python has a rule about the order here.' },
          { text: 'It runs, and `seats` becomes “Open Mic”', why: 'A name never loses its value like that.' },
          { text: 'A SyntaxError, nothing runs', right: true, why: 'Values without a name must come first. Write `book("Open Mic", seats=2)`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Print a receipt',
      intro: 'Most people buy one ticket and pay in EUR, so those should be the defaults. Then make two calls that change them.',
      template: `
def receipt(name, price, count{{1}}, money="EUR"):
    return [name, price * count, money]

asha = receipt("Asha", 12)
ben = receipt("Ben", 12, {{2}}="INR")

extra = {"count": 3, "money": "USD"}
chloe = receipt("Chloe", 12, {{3}}extra)

print(asha)
print(ben)
print(chloe)
`,
      gaps: [
        { answer: '=1', hint: 'Give `count` a default of one ticket. Look at how `money` does it.', wrong: '=0', tips: [[/^1$/, 'Almost. The default needs an equals sign too.'], [/^:\s*\d/, 'A default uses an equals sign.']] },
        { answer: 'money', hint: 'Ben wants one ticket, but in INR. Which name do you jump to?', wrong: 'count', tips: [[/["']/, 'A name in a call has no quotes.']] },
        { answer: '**', hint: 'Unpack a dict into names. How many stars?', wrong: '*', tips: [[/^\.\.\.$/, 'That is the JS way. Python uses stars.'], [/^\*$/, 'One star unpacks a list by place. For a dict with names you need one more.']] },
      ],
      lab: {},
      checks: `
@check("Asha gets 1 ticket and pays 12 EUR")
def _():
    eq(asha, ["Asha", 12, "EUR"])

@check("Ben gets 1 ticket and pays 12 INR")
def _():
    eq(ben, ["Ben", 12, "INR"])

@check("Chloe gets 3 tickets and pays 36 USD")
def _():
    eq(chloe, ["Chloe", 36, "USD"])
`,
      done: 'Now each call says only what is special about it. The defaults do the rest.',
    },
    {
      kind: 'write',
      title: 'Write make_order',
      intro: 'Other people on your team will call this function. Make it hard to use in a wrong way: `seats` and `extras` can only be passed **by name**, and two orders never share a list.',
      starter: `
def make_order(event):
    # make_order("Jazz")
    #   -> {"event": "Jazz", "seats": 1, "extras": []}
    # make_order("Jazz", seats=2, extras=["parking"])
    #   -> {"event": "Jazz", "seats": 2, "extras": ["parking"]}
    # make_order("Jazz", 2) must be a TypeError
    return {"event": event}
`,
      answer: `
def make_order(event, *, seats=1, extras=None):
    if extras is None:
        extras = []
    return {"event": event, "seats": seats, "extras": extras}
`,
      hints: ['You need two more names in the first line, each with a default. A lonely `*` before them means “only by name”.', 'Don’t use `extras=[]`. Remember Ben and Asha. Use `extras=None`.', 'The first line is `def make_order(event, *, seats=1, extras=None):`. Then make a new list `if extras is None:`.'],
      tips: [[/extras\s*=\s*(\[\]|list\(\))\s*[,)]/, 'That default list is made once and shared by every order. Use `None`, and make the list inside.'], [/===/, 'Python has no `===`. For None, write `is None`.']],
      lab: { demo: 'print(make_order("Jazz"))\nprint(make_order("Jazz", seats=2, extras=["parking"]))' },
      checks: `
@check("Only an event: 1 seat and no extras")
def _():
    eq(make_order("Jazz"), {"event": "Jazz", "seats": 1, "extras": []})

@check("Seats and extras can be passed by name")
def _():
    eq(make_order("Jazz", seats=2, extras=["parking"]), {"event": "Jazz", "seats": 2, "extras": ["parking"]})

@check("A lonely 2 without a name is refused")
def _():
    raises(TypeError, lambda: make_order("Jazz", 2), "make_order(\\"Jazz\\", 2) worked, but nobody can tell what the 2 means. Put a * before seats.")

@check("Asha’s extras don’t show up in Ben’s order")
def _():
    asha = make_order("Jazz")
    asha["extras"].append("parking")
    ben = make_order("Open Mic")
    ok(ben["extras"] == [], f"Asha added parking, and now Ben’s new order has {ben['extras']}. Make a new list on every call.")
`,
      wrong: [
        { code: 'def make_order(event, *, seats=1, extras=[]):\n    return {"event": event, "seats": seats, "extras": extras}\n', why: 'all orders share one list' },
        { code: 'def make_order(event, seats=1, extras=None):\n    if extras is None:\n        extras = []\n    return {"event": event, "seats": seats, "extras": extras}\n', why: 'seats can still be passed without a name' },
        { code: 'def make_order(event, *, seats=1, extras=None):\n    return {"event": event, "seats": seats, "extras": extras}\n', why: 'extras stays None' },
      ],
      alsoRight: [
        'def make_order(event, *, seats=1, extras=None):\n    return {"event": event, "seats": seats, "extras": extras or []}\n',
        'def make_order(event, *, extras=None, seats=1):\n    order = {"event": event, "seats": seats, "extras": []}\n    if extras is not None:\n        order["extras"] = extras\n    return order\n',
        'def make_order(event, *, seats=1, extras=()):\n    return {"event": event, "seats": seats, "extras": list(extras)}\n',
      ],
      done: 'A clear function: easy to call right, hard to call wrong. Many Django functions are built like this.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The code “EARLY” takes 3 off the price. For very cheap tickets the price went below zero. An agent fixed that.',
      pr: 'Never let the EARLY code go below 0',
      claim: 'If the price drops under 0, we now charge 0. Tested with the EARLY code on tickets of 2 and 12.',
      file: 'prices.py',
      diff: `
 def final_price(price, code=None):
     if code == "EARLY":
         price = price - 3
-    return price
+        if price < 0:
+            price = 0
+        return price
`,
      bug: [4, 7],
      found: 'The `return` moved **into** the `if`. Without the code, the function now ends with no `return`, so it gives back `None`.',
      miss: 'That line is fine. Now follow a customer who has **no** code. Which lines run for them?',
      questions: [
        { ask: 'A customer without a code buys 2 tickets. What is `final_price(12) * 2`?', options: [
          { text: '24, as before', why: 'That needs a `return` that runs when there is no code. There is none now.' },
          { text: '0, because the price is empty', why: '`None` is not 0. Python won’t do maths with it.' },
          { text: 'A TypeError, so they can’t buy', right: true, why: '`None * 2` is not possible. Most customers have no code, so for most people the shop is broken.' },
        ] },
        { ask: 'The agent says it tested this. Why did the tests not catch it?', options: [
          { text: 'Both tests used the EARLY code', right: true, why: 'The new path was tested. The old, normal path was not. Always ask about the case that did **not** change.' },
          { text: 'Tests can’t find a `None`', why: 'They can. One test with `final_price(12)` would have failed at once.' },
          { text: 'Python hides the missing `return` in tests', why: 'Python acts the same in tests. Nobody called the function without a code.' },
        ] },
      ],
      ask: 'Does **every** path through this function reach a `return`?',
    },
  ],
  sources: [
    { label: 'Python tutorial: default values, and the warning about lists', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#default-argument-values' },
    { label: 'Python tutorial: keyword arguments', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#keyword-arguments' },
    { label: 'Python tutorial: the lonely * and /', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#special-parameters' },
    { label: 'Python tutorial: unpacking with * and **', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#unpacking-argument-lists' },
    { label: 'MDN: defaults in JavaScript are made on each call', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters' },
  ],
} satisfies Lesson;
