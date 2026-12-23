import type { Lesson } from '../../types';

export default {
  id: 'web-json',
  steps: [
    {
      kind: 'watch',
      title: 'Only text travels',
      intro: 'A phone runs JavaScript. The server runs Python. They can’t hand each other an object, so they pass a note.',
      words: [
        ['JSON', 'A way to write data down as text. It looks like a JS object, and nearly every language can read it.'],
        ['Parse', 'Read text and turn it into real data: dicts, lists, numbers.'],
        ['Serialize', 'The way back: turn data into text, so it can be sent or saved.'],
      ],
      scenes: [
        { say: 'Chloe wants 2 tickets. Inside her phone, that wish is a JavaScript object. It lives in the memory of the phone.', view: [{ t: 'flow', nodes: [{ name: 'Chloe’s phone', icon: 'phone', note: 'JavaScript' }, { name: 'Server', icon: 'server', note: 'Python' }] }, { t: 'code', lang: 'js', file: 'On the phone', text: 'const order = { quantity: 2, vip: true };' }] },
        { button: 'Write it down', say: '`JSON.stringify` turns the object into text. Now it is only letters and signs in a row. That can travel.', view: [{ t: 'flow', nodes: [{ name: 'Chloe’s phone', icon: 'phone' }, { name: 'Server', icon: 'server' }], move: { from: 0, to: 1, label: 'text' } }, { t: 'code', lang: 'json', file: 'On the way', text: '{"quantity":2,"vip":true}' }] },
        { button: 'Use it right away', say: 'The server tries to read the quantity. But `body` is only text. Python can’t look up a name in a piece of text.', view: [{ t: 'code', file: 'On the server', text: 'body = \'{"quantity":2,"vip":true}\'\nprint(body["quantity"])', on: 2 }, { t: 'out', tone: 'bad', title: 'It stops', text: "TypeError: string indices must be integers, not 'str'" }] },
        { button: 'Parse it first', say: '`json.loads` reads the text and builds a real dict. Now you can use it.', view: [{ t: 'code', file: 'On the server', text: 'body = \'{"quantity":2,"vip":true}\'\ndata = json.loads(body)\nprint(data["quantity"])', on: 2 }, { t: 'vars', items: [{ name: 'data', value: "{'quantity': 2, 'vip': True}", tone: 'good' }] }, { t: 'out', text: '2' }] },
        { button: 'Send an answer back', say: 'The same trip, the other way. `json.dumps` makes text from a dict, and the phone parses it.', view: [{ t: 'flow', nodes: [{ name: 'Chloe’s phone', icon: 'phone', note: 'await res.json()' }, { name: 'Server', icon: 'server', note: 'json.dumps(...)' }], move: { from: 1, to: 0, label: 'text', tone: 'good' } }, { t: 'code', lang: 'json', file: 'On the way back', text: '{"order_id": 8, "ok": true}' }] },
      ],
      moral: 'Data becomes text at one end, and text becomes data at the other. **Parse on the way in, serialize on the way out.**',
    },
    {
      kind: 'code',
      title: 'loads and dumps',
      intro: 'Two functions do it all. The **s** at the end stands for “string”: load from a string, dump to a string.',
      code: `
import json

body = '{"event_id": 1, "vip": true, "note": null}'
data = json.loads(body)
print(data)
print(data["note"] is None)

answer = {"ok": True, "names": ("Asha", "Ben"), "seat": None}
text = json.dumps(answer)
print(text)

prices = {1: 1200, 2: 2500}
back = json.loads(json.dumps(prices))
print(back)
`,
      js: `
const body = '{"event_id": 1, "vip": true, "note": null}';
const data = JSON.parse(body);
console.log(data);
console.log(data.note === null);

const answer = { ok: true, names: ["Asha", "Ben"], seat: null };
const text = JSON.stringify(answer);
console.log(text);

// JS object keys are always text anyway.
const prices = { 1: 1200, 2: 2500 };
`,
      stops: [
        { line: 1, say: 'JSON comes with Python, but you have to import it. In JS it is always there.' },
        { line: 4, js: 2, say: '`json.loads` is `JSON.parse`. Text in, data out.', show: "data = {'event_id': 1, 'vip': True, 'note': None}" },
        { line: 6, js: 4, say: 'The three small words change on the way: `true` becomes `True`, `false` becomes `False`, `null` becomes `None`.' },
        { line: [8, 10], js: [6, 8], say: '`json.dumps` is `JSON.stringify`. `None` becomes `null` again. And the tuple in round brackets became a list, because JSON has only one kind of list.', show: 'text = \'{"ok": true, "names": ["Asha", "Ben"], ...}\'' },
        { line: [12, 14], js: [10, 11], say: 'Here is a quiet trap. A Python dict can have numbers as keys. JSON can’t. So `1` went out as a number and came back as the text `"1"`.', show: 'back["1"] works, back[1] is a KeyError' },
      ],
      lab: {},
      output: `
{'event_id': 1, 'vip': True, 'note': None}
True
{"ok": true, "names": ["Asha", "Ben"], "seat": null}
{'1': 1200, '2': 2500}
`,
      more: [{ title: 'There are also load and dump, without the s', text: 'Those two work with an open file instead of a piece of text. If you see `json.load(f)`, the `f` is a file. In web code you mostly need `loads` and `dumps`.' }],
    },
    {
      kind: 'code',
      title: 'What JSON can’t hold: dates and exact money',
      intro: 'JSON knows six things: text, numbers, true/false, null, lists and objects. A concert has a start time and a price. Where do those go?',
      code: `
import json
from datetime import datetime, timezone

start = datetime(2030, 5, 3, 19, 0, tzinfo=timezone.utc)

try:
    json.dumps({"start": start})
except TypeError as error:
    print("Stopped:", error)

print(json.dumps({"start": start.isoformat()}))

print(0.1 + 0.2)
print(json.dumps({"price_cents": 1200}))
`,
      js: `
const start = new Date(Date.UTC(2030, 4, 3, 19, 0));

// JS picks a text form for you, without asking.
JSON.stringify({ start });
// '{"start":"2030-05-03T19:00:00.000Z"}'

// You choose when it becomes a Date again.
new Date("2030-05-03T19:00:00+00:00");

console.log(0.1 + 0.2);  // 0.30000000000000004
`,
      stops: [
        { line: 4, js: 1, say: 'A `datetime` is Python’s `Date`. This one is 3 May 2030, 19:00, in UTC, the world’s shared clock. Python counts months from 1, not from 0.' },
        { line: [6, 9], js: [3, 5], say: 'JSON has no date. JS turns a date into text for you. Python stops and asks **you** to decide.', show: 'TypeError: Object of type datetime is not JSON serializable' },
        { line: 11, js: 8, say: '`isoformat()` writes the date in a fixed order: year, month, day, time, zone. `new Date(...)` on the phone reads it. Always send the zone too.', show: '"2030-05-03T19:00:00+00:00"' },
        { line: 13, js: 10, say: 'Numbers with a dot are often not exact, in Python or in JS. For a price that is bad news. Tiny errors add up.' },
        { line: 14, say: 'So send money as **whole cents**: 1200 means 12.00. Whole numbers are exact. The app puts in the dot when it shows the price.' },
      ],
      lab: {},
      output: `
Stopped: Object of type datetime is not JSON serializable
{"start": "2030-05-03T19:00:00+00:00"}
0.30000000000000004
{"price_cents": 1200}
`,
      more: [{ title: 'You may meet Decimal', text: 'Python has a number type made for exact amounts, called `Decimal`. `Decimal("0.10") + Decimal("0.20")` is exactly `Decimal("0.30")`. Many databases give you prices this way. `json.dumps` refuses it, the same as a date. Turn it into whole cents, or send it as text.', code: 'from decimal import Decimal\n\nprice = Decimal("12.50")\ncents = int(price * 100)   # 1250' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Anyone can send anything to your server. Here are three notes that arrive.',
      questions: [
        { ask: 'A script sends this body. What does Python do?', code: `json.loads("{'quantity': 2}")`, options: [
          { text: 'It gives a dict with quantity 2', why: 'It looks like a Python dict, but JSON has stricter rules. Names and texts need **double** quotes.' },
          { text: 'It gives back None', why: 'It would be easy to miss a None. Python raises an error instead.' },
          { text: 'It raises a JSONDecodeError', right: true, why: 'Single quotes are not JSON. `JSON.parse` in JS throws for this too. If you don’t catch the error, the sender gets a 500 for their own mistake.' },
        ] },
        { ask: 'The body is `[1, 2]`. The code below runs. What now?', code: 'data = json.loads("[1, 2]")\nprint(data.get("quantity", 1))', options: [
          { text: 'AttributeError: a list has no .get', right: true, why: 'The text is good JSON, so `loads` is happy. But it holds a list, not a dict. Good JSON is not always the JSON you wanted.' },
          { text: 'It prints 1, the default', why: 'The default helps when a dict has no such key. A list has no `.get` at all.' },
          { text: 'JSONDecodeError', why: 'A list on its own is fine JSON. So is a single number.' },
        ] },
        { ask: 'You save seats as `{7: "Asha"}` with `dumps`, and read them with `loads`. What does `seats[7]` give?', options: [
          { text: '"Asha"', why: 'It was so before the trip. On the way, the number 7 became the text "7".' },
          { text: 'A KeyError', right: true, why: 'JSON keys are always text. Now only `seats["7"]` works. This surprises people who save a dict and load it later.' },
          { text: 'None', why: 'Square brackets never give None for a missing key. That is `.get`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Broken JSON gets a 400',
      intro: 'Someone sends `{"quantity": ` and the rest got lost. Catch that one error and answer politely.',
      template: `
import json

def read_quantity(body):
    try:
        data = json.{{1}}(body)
    except json.{{2}}:
        return {{3}}, "This is not JSON"
    return 200, data.get("quantity")

print(read_quantity('{"quantity": 2}'))
print(read_quantity('{"quantity": '))
`,
      gaps: [
        { answer: 'loads', hint: 'Text comes in, data goes out. Load from a **s**tring.', wrong: 'load', tips: [[/^parse$/, 'That is the JS name. In Python you “load” it.'], [/^load$/, 'Without the s it wants an open file. You have a string.'], [/^dumps?$/, 'That is the other direction: data to text.']] },
        { answer: 'JSONDecodeError', hint: 'The error you met in the last step. To decode is to read.', wrong: 'JSONError', tips: [[/^SyntaxError$/, 'JS uses that name. Python’s json has its own error.'], [/^(JSONError|JSONDecode|DecodeError)$/, 'Close. The full name is JSON + Decode + Error.']] },
        { answer: '400', hint: 'Whose mistake is it? Pick the status code for “fix your request”.', wrong: '500', tips: [[/^500$/, '500 says **we** broke. Here the sender must fix something.']] },
      ],
      lab: {},
      checks: `
@check("Good JSON gives the quantity")
def _():
    eq(read_quantity('{"quantity": 2}'), (200, 2))

@check("Text that was cut off gives a 400")
def _():
    eq(read_quantity('{"quantity": ')[0], 400, "Half of the text is missing.")

@check("An empty body gives a 400 too")
def _():
    eq(read_quantity("")[0], 400, "The body was empty.")
`,
      done: 'The sender learns what is wrong, and your error log stays quiet. Notice that the `try` holds only one line, so it can’t hide other bugs.',
    },
    {
      kind: 'write',
      title: 'Write the answer for an event page',
      intro: 'You get an event with a real `datetime` and a `Decimal` price, like the one in the `events.py` tab. Give back JSON **text** that any phone can read, with the price in whole cents.',
      starter: `
import json


def event_json(event):
    # The event is a dict like the one in events.py.
    # Give back JSON text with three names in it:
    # "title", "starts_at" (as text) and "price_cents" (whole)
    return json.dumps(event)
`,
      answer: `
import json


def event_json(event):
    return json.dumps({
        "title": event["title"],
        "starts_at": event["starts_at"].isoformat(),
        "price_cents": int(event["price"] * 100),
    })
`,
      hints: ['Build a **new** dict with the three names, then give it to `json.dumps`.', 'The time: `event["starts_at"].isoformat()`. That gives a text.', 'The price: a Decimal times 100 is still a Decimal, so wrap it: `int(event["price"] * 100)`.'],
      tips: [[/float\(/, 'Careful. `float` is the kind of number that is not exact. Stay with the Decimal: `event["price"] * 100`.'], [/JSON\.stringify/, 'In Python that is `json.dumps`.'], [/toISOString/, 'That is the JS name. A Python datetime has `isoformat()`.']],
      lab: {
        given: { 'events.py': `
from datetime import datetime, timezone
from decimal import Decimal

folk = {
    "title": "Folk Night",
    "starts_at": datetime(2030, 5, 3, 19, 0, tzinfo=timezone.utc),
    "price": Decimal("19.99"),
}
` },
        demo: 'from events import folk\nprint(event_json(folk))',
      },
      checks: `
import json
from datetime import datetime, timezone
from decimal import Decimal

def answer(title, price):
    when = datetime(2030, 5, 10, 20, 30, tzinfo=timezone.utc)
    text = event_json({"title": title, "starts_at": when, "price": Decimal(price)})
    ok(isinstance(text, str), f"Give back text. You gave back a {type(text).__name__}. Wrap it in json.dumps(...).")
    return json.loads(text), when

@check("It gives back JSON text with the title")
def _():
    data, _ = answer("Loud Fridays", "25.00")
    eq(data.get("title"), "Loud Fridays")

@check("The start time can be read back, zone and all")
def _():
    data, when = answer("Loud Fridays", "25.00")
    ok(isinstance(data.get("starts_at"), str), "I need a text under starts_at. Try .isoformat().")
    eq(datetime.fromisoformat(data["starts_at"]), when)

@check("12.50 becomes 1250, a whole number")
def _():
    data, _ = answer("Attic Jazz", "12.50")
    cents = data.get("price_cents")
    eq(cents, 1250, "The price was 12.50.")
    ok(isinstance(cents, int), f"You sent {cents}. Leave out the dot by using int(...).")

@check("19.99 becomes 1999, and not one cent less")
def _():
    data, _ = answer("Folk Night", "19.99")
    eq(data.get("price_cents"), 1999, "The price was 19.99.")
`,
      wrong: [
        { code: 'import json\n\n\ndef event_json(event):\n    return json.dumps({\n        "title": event["title"],\n        "starts_at": event["starts_at"].isoformat(),\n        "price_cents": int(float(event["price"]) * 100),\n    })\n', why: 'float loses a cent: 19.99 becomes 1998' },
        { code: 'import json\n\n\ndef event_json(event):\n    return {\n        "title": event["title"],\n        "starts_at": event["starts_at"].isoformat(),\n        "price_cents": int(event["price"] * 100),\n    }\n', why: 'gives a dict, not text' },
        { code: 'import json\n\n\ndef event_json(event):\n    return json.dumps({\n        "title": event["title"],\n        "starts_at": event["starts_at"].isoformat(),\n        "price_cents": str(event["price"] * 100),\n    })\n', why: 'the price is a text' },
        { code: 'import json\n\n\ndef event_json(event):\n    return json.dumps({\n        "title": event["title"],\n        "starts_at": event["starts_at"].isoformat(),\n        "price_cents": int(event["price"]) * 100,\n    })\n', why: 'cuts off the cents first: 12.50 becomes 1200' },
      ],
      alsoRight: [
        'import json\n\n\ndef event_json(event):\n    data = {**event, "starts_at": event["starts_at"].isoformat()}\n    data["price_cents"] = round(data.pop("price") * 100)\n    return json.dumps(data)\n',
        'import json\n\n\ndef event_json(event):\n    cents = int(event["price"].scaleb(2))\n    when = str(event["starts_at"])\n    return json.dumps({"title": event["title"], "starts_at": when, "price_cents": cents})\n',
        'import json\n\n\ndef event_json(event):\n    answer = {\n        "title": event["title"],\n        "starts_at": event["starts_at"],\n        "price_cents": int(event["price"] * 100),\n    }\n    return json.dumps(answer, default=str)\n',
      ],
      done: 'With `float` on the way, 19.99 would have become 1998. One cent on every ticket. That is why money stays in whole cents.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The error log was full of JSONDecodeError. An agent made it quiet.',
      pr: 'Handle broken JSON in create_order',
      claim: 'No more crashes when the body is not valid JSON. The log is clean again.',
      file: 'orders.py',
      diff: `
 def create_order(body, event_id, save):
-    data = json.loads(body)
+    try:
+        data = json.loads(body)
+    except json.JSONDecodeError:
+        data = {}
     quantity = data.get("quantity", 1)
     order = save(event_id, quantity)
     return 201, json.dumps({"order_id": order})
`,
      bug: [6],
      found: 'A note nobody could read turns into an empty dict. The next line then fills in quantity 1, and an order is saved.',
      miss: 'That part is fine. Follow what happens **after** the error is caught. What does the rest of the function believe?',
      questions: [
        { ask: 'Chloe has an old app with a bug: it cuts off the end of the body. She orders 4 tickets. What does she get?', options: [
          { text: 'A clear message to try again', why: 'That would need a 400. This code never tells her that anything went wrong.' },
          { text: 'One ticket, and the app says it worked', right: true, why: 'The broken body became `{}`, the default became 1, and the answer was 201. Her three friends stay outside.' },
          { text: 'Four tickets', why: 'The 4 was in the text that could not be read. It is gone.' },
        ] },
        { ask: 'What should the `except` do instead?', options: [
          { text: 'Give back 400 and a short message', right: true, why: '`return 400, "This is not JSON"`. Stop right there. Nothing is saved, and the app can send it again.' },
          { text: 'Give back 500 so we see it in the log', why: 'Then the log fills with mistakes of other people, and you miss your own.' },
          { text: 'Try `json.loads` a second time', why: 'The text will not change by reading it again.' },
        ] },
      ],
      ask: 'When this error is caught, does the code stop, or does it go on with made-up data?',
    },
  ],
  sources: [
    { label: 'Python 3.12: json', url: 'https://docs.python.org/3.12/library/json.html' },
    { label: 'Python 3.12: what becomes what in JSON', url: 'https://docs.python.org/3.12/library/json.html#py-to-json-table' },
    { label: 'Python 3.12: datetime.isoformat', url: 'https://docs.python.org/3.12/library/datetime.html#datetime.datetime.isoformat' },
    { label: 'Python 3.12: decimal', url: 'https://docs.python.org/3.12/library/decimal.html' },
    { label: 'MDN: 400 Bad Request', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/400' },
  ],
} satisfies Lesson;
