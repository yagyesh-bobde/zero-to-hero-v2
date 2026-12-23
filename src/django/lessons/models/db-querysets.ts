import type { Block, Lesson } from '../../types';

const trips = (note: string, tone?: 'good' | 'bad', label?: string): Block => ({ t: 'flow', nodes: [{ name: 'Django', icon: 'server' }, { name: 'Database', icon: 'db', note, tone }], ...(label ? { move: { from: 1, to: 0, label } } : {}) });
const code = (text: string, on: number | [number, number]): Block => ({ t: 'code', text, on });
const all = 'events = Event.objects.all()\nevents = events.filter(is_published=True)\nevents = events.order_by("price_cents")\nfor event in events:\n    print(event.title)\nfor event in events:\n    print(event.price_cents)\nfree = events.filter(price_cents=0)';

export default {
  id: 'db-querysets',
  steps: [
    {
      kind: 'watch',
      title: 'Write the shopping list, then go to the shop',
      intro: 'You would think each line below asks the database something. Most of them don’t. Watch the counter.',
      words: [
        ['QuerySet', 'What `Event.objects.all()` and `.filter()` give you. It is a question for the database, and later also the answer.'],
        ['Lazy', 'It waits. It does no work until somebody needs the result.'],
      ],
      scenes: [
        { say: 'Line 1 makes a QuerySet. It is like a shopping list: you wrote down what you want, but nobody has left the house.', view: [code(all, 1), trips('0 queries')] },
        { button: 'Add a filter', say: 'The list gets more exact. Still nobody has gone to the shop.', view: [code(all, 2), trips('0 queries')] },
        { button: 'Add an order', say: 'Three lines of code, and the database has heard nothing. You can keep adding to the question for free.', view: [code(all, 3), trips('0 queries')] },
        { button: 'Start the loop', say: 'The loop needs real events. Now Django writes **one** SELECT, with the filter and the order in it, and sends it.', view: [code(all, [4, 5]), trips('1 query', 'good', '7 events')] },
        { button: 'Loop again', say: 'The QuerySet kept its answer. The second loop reads from memory. No new trip.', view: [code(all, [6, 7]), trips('1 query', 'good')] },
        { button: 'Filter the old one', say: '`filter` makes a **new** QuerySet, with an empty memory. When you use `free`, there will be a second query.', view: [code(all, 8), trips('1 query, and 1 more when you use free')] },
      ],
      moral: 'Building a question costs nothing. **Using** the answer runs the SQL. The same QuerySet remembers its answer, a new one does not.',
    },
    {
      kind: 'code',
      title: 'Count the trips yourself',
      intro: '`trips()` tells how many queries have run so far. Guess each number before you go to the next line.',
      file: 'gigs/lazy.py',
      code: `
from django.db import connection
from gigs.models import Event


def trips():
    return len(connection.queries)


events = Event.objects.filter(is_published=True)
events = events.order_by("starts_at")
print("made the question:", trips())

titles = [event.title for event in events]
print("after a loop:", trips())
print(len(events), "events:", trips())

free = events.filter(price_cents=0)
print("a new question:", trips())
print("any free ones?", free.exists())
print("now:", trips())
`,
      js: `
// JS is the other way around.
// This line already sends the request:
const answer = fetch("/api/events");

// A QuerySet is more like a function
// that you have not called yet:
const ask = () => fetch("/api/events");
`,
      jsTitle: 'Not like a promise',
      stops: [
        { line: [9, 11], js: 7, say: 'Two lines of building. Nothing was sent.', show: 'trips() = 0' },
        { line: 13, say: 'The loop needs the rows, so the SQL runs here. Not up there on line 9. When a query is slow, the line that **uses** it is the one that waits.', show: 'trips() = 1' },
        { line: 15, say: '`len()` needs the rows too. But this QuerySet already has them, so it counts them in memory.', show: 'trips() = 1' },
        { line: [17, 18], say: 'A new question, made from the old one. Not sent yet.', show: 'trips() = 1' },
        { line: [19, 20], say: '`exists()` asks “is there at least one?”. It runs right away, and brings back a yes or no, not the rows.', show: 'SELECT 1 ... WHERE price_cents = 0 LIMIT 1' },
      ],
      lab: { file: 'gigs/lazy.py', django: true },
      output: 'made the question: 0\nafter a loop: 1\n7 events: 1\na new question: 1\nany free ones? True\nnow: 2',
      more: [
        { title: 'Everything that runs the SQL', text: 'A `for` loop, `list(...)`, `len(...)`, `if events:`, `print(events)`, and a slice with a step like `events[:10:2]`. Also the methods that need an answer now: `get`, `first`, `count`, `exists`, `create`, `update` and `delete`. A plain slice like `events[:3]` does not run. It only adds a LIMIT.' },
        { title: 'You need only two columns', text: '`values()` gives dicts with only the fields you name. The SQL then asks for just those columns. It is lazy too. The dicts are plain, so `event.venue` and your own methods don’t work on them.', code: 'Event.objects.values("title", "price_cents")\n# {"title": "Folk Night", "price_cents": 1200}\n# {"title": "Loud Fridays", "price_cents": 2500}' },
      ],
    },
    {
      kind: 'guess',
      title: 'How many queries?',
      questions: [
        { ask: 'Count the trips to the database.', code: 'events = Event.objects.all()\nif events:\n    for event in events:\n        print(event.title)', options: [
          { text: '1', right: true, why: 'The `if` needs to know if there are rows, so it loads them all. The loop uses the same rows again.' },
          { text: '2: one for the if, one for the loop', why: 'It is the same QuerySet, and it remembers. It would be 2 with `if events.exists():`, because that asks a separate question.' },
          { text: '9: one for the if, one for each event', why: 'The loop does not go to the database for each row. The rows come together.' },
        ] },
        { ask: 'And here?', code: 'orders = Order.objects.all()\nprint(orders.count())\nfor order in orders:\n    print(order.status)', options: [
          { text: '1, because it is the same QuerySet', why: '`count()` ran when the memory was still empty. It asked for a number, and no rows came with it.' },
          { text: '2', right: true, why: 'First `SELECT COUNT(*)`, then the rows. If you need the rows anyway, loop first and use `len(orders)`.' },
          { text: '0, a QuerySet is lazy', why: 'Lazy means “not yet”. A print needs the number now.' },
        ] },
        { ask: 'Which line does **not** go to the database?', options: [
          { text: '`few = Event.objects.all()[:3]`', right: true, why: 'It adds `LIMIT 3` to the question, and waits. It runs when you use `few`.' },
          { text: '`few = list(Event.objects.all())`', why: '`list()` needs every row right now.' },
          { text: '`first = Event.objects.first()`', why: 'You asked for one real event, so it has to go and get it.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Ask for exactly what you need',
      intro: 'A small status page needs a number, a yes or no, and one event. For each, there is a method that lets the database do the work. Look at the SQL tab after.',
      template: `
from gigs.models import Event, Order


def status_page():
    paid = Order.objects.filter(status="paid")
    full = Event.objects.filter(seats_left=0)
    dates = Event.objects.order_by("starts_at")
    return {
        "paid_orders": paid.{{1}}(),
        "any_sold_out": full.{{2}}(),
        "earliest": dates.{{3}}().title,
    }
`,
      gaps: [
        { answer: 'count', hint: 'How many rows? The database can count without sending them.', wrong: 'len', tips: [[/^(len|length|size)$/, 'A QuerySet has its own method for this. `len(paid)` would load every order first.']] },
        { answer: 'exists', hint: 'Is there at least one row? The answer is True or False.', wrong: 'first', tips: [[/^(any|has|exist)$/, 'Nearly. The method name ends with an s: “it exists”.'], [/^count$/, 'That gives a number. We want True or False.']] },
        { answer: 'first', hint: 'Only the row at the top of the list.', wrong: 'get', tips: [[/^get$/, '`get` wants exactly one row, but there are 8 events.'], [/^(one|earliest|top)$/, 'Think of the position in the list: number one is the...']] },
      ],
      lab: { file: 'gigs/status.py', django: true, demo: 'show([status_page()], "status_page()")' },
      checks: `
@check("There are 5 paid orders")
def _():
    eq(status_page()["paid_orders"], 5)

@check("It says True when an event is sold out, and False when none is")
def _():
    from gigs.models import Event
    ok(status_page()["any_sold_out"] is True, "Loud Fridays is sold out, so this should be True.")
    Event.objects.filter(seats_left=0).update(seats_left=1)
    ok(status_page()["any_sold_out"] is False, "Now no event is sold out, so this should be False.")

@check("The earliest event is Winter Warmup")
def _():
    eq(status_page()["earliest"], "Winter Warmup")
`,
      done: 'Three small answers. The database never sent a full list.',
    },
    {
      kind: 'write',
      title: 'From 4 queries to 1',
      intro: 'This page shows one customer’s orders. It asks the database the same thing four times. Get it down to **1** query, and keep the answer the same.',
      starter: `
from gigs.models import Order


def order_page(customer_id):
    orders = Order.objects.filter(customer_id=customer_id)
    if not orders.exists():
        return {"count": 0, "tickets": 0, "lines": []}
    lines = []
    for order in orders.order_by("id"):
        lines.append(f"Order {order.id}: {order.status}")
    tickets = 0
    for order in orders.order_by("id"):
        tickets += order.quantity
    return {
        "count": orders.count(),
        "tickets": tickets,
        "lines": lines,
    }
`,
      answer: `
from gigs.models import Order


def order_page(customer_id):
    orders = Order.objects.filter(
        customer_id=customer_id
    ).order_by("id")
    lines = []
    tickets = 0
    for order in orders:
        lines.append(f"Order {order.id}: {order.status}")
        tickets += order.quantity
    return {
        "count": len(orders),
        "tickets": tickets,
        "lines": lines,
    }
`,
      hints: ['Find the four trips: `exists()`, two loops, and `count()`. Each `order_by` makes a new QuerySet, so the loops share nothing.', 'Put `.order_by("id")` on the first line. Then every later line can use the same `orders`.', 'After the loop the rows are in memory, so `len(orders)` is free. With no orders, the loop does nothing, and you don’t need the `if`.'],
      lab: { file: 'gigs/orders.py', django: true, demo: 'page = order_page(2)\nprint("Ben:", page["count"], "orders,", page["tickets"], "tickets")\nfor line in page["lines"]:\n    print(line)' },
      checks: `
@check("Ben has 3 orders with 7 tickets")
def _():
    page = order_page(2)
    eq(page["count"], 3)
    eq(page["tickets"], 7)
    eq(page["lines"], ["Order 3: pending", "Order 4: paid", "Order 7: paid"])

@check("Dev has no orders, and still gets a page")
def _():
    eq(order_page(4), {"count": 0, "tickets": 0, "lines": []})

@check("It uses 1 query")
def _():
    with queries() as q:
        order_page(2)
    ok(len(q) == 1, f"It used {len(q)} queries. Open the SQL tab and find the line that causes each one.")
`,
      wrong: [
        { code: 'from gigs.models import Order\n\n\ndef order_page(customer_id):\n    orders = Order.objects.filter(customer_id=customer_id).order_by("id")\n    lines = [f"Order {o.id}: {o.status}" for o in orders]\n    tickets = sum(o.quantity for o in orders)\n    return {"count": Order.objects.filter(customer_id=customer_id).count(), "tickets": tickets, "lines": lines}\n', why: 'the count is a new question' },
        { code: 'from gigs.models import Order\n\n\ndef order_page(customer_id):\n    orders = Order.objects.filter(customer_id=customer_id).order_by("id")\n    if not orders.exists():\n        return {"count": 0, "tickets": 0, "lines": []}\n    lines = [f"Order {o.id}: {o.status}" for o in orders]\n    return {"count": len(orders), "tickets": sum(o.quantity for o in orders), "lines": lines}\n', why: 'exists() is an extra trip when you load the rows anyway' },
      ],
      alsoRight: [
        'from gigs.models import Order\n\n\ndef order_page(customer_id):\n    orders = Order.objects.filter(customer_id=customer_id).order_by("id")\n    if not orders:\n        return {"count": 0, "tickets": 0, "lines": []}\n    lines = [f"Order {o.id}: {o.status}" for o in orders]\n    return {"count": orders.count(), "tickets": sum(o.quantity for o in orders), "lines": lines}\n',
        'from gigs.models import Order\n\n\ndef order_page(customer_id):\n    rows = list(Order.objects.filter(customer_id=customer_id).order_by("id").values("id", "status", "quantity"))\n    return {\n        "count": len(rows),\n        "tickets": sum(r["quantity"] for r in rows),\n        "lines": [f"Order {r[\'id\']}: {r[\'status\']}" for r in rows],\n    }\n',
      ],
      done: 'One question, one answer, used three times. The page is faster, and all its numbers come from the same moment.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The staff page gets a new number at the top. The live site has 2 million orders.',
      pr: 'Show the number of paid orders',
      claim: 'Adds `paid_orders` to the staff page. One extra query, checked in the SQL log.',
      file: 'gigs/views.py',
      diff: `
 @require_GET
 def staff_page(request):
+    paid = Order.objects.filter(status="paid")
     return JsonResponse({
         "open_events": Event.objects.filter(
             is_published=True
         ).count(),
+        "paid_orders": len(paid),
     })
`,
      bug: [8],
      found: '`len()` loads **every** paid order into Python, only to count them. The number is right, so no test complains.',
      miss: 'That line does not bring any rows to Python. Which line makes the QuerySet run, and what comes back?',
      questions: [
        { ask: 'What does the staff notice on the live site?', options: [
          { text: 'The page takes many seconds, or the server runs out of memory', right: true, why: 'Python builds an object for each of up to 2 million rows, counts them, and throws them all away.' },
          { text: 'Nothing. It is one query, like the PR says', why: 'One query, yes. But count what comes **back**: one number, or 2 million rows?' },
          { text: 'The number is wrong', why: 'The number is right. That is why nobody sees it in a test with 5 orders.' },
        ] },
        { ask: 'What is the fix?', options: [
          { text: '`paid.count()`', right: true, why: 'The SQL becomes `SELECT COUNT(*)`. The database counts, and sends one number.' },
          { text: '`len(list(paid))`', why: 'This also loads every row first.' },
          { text: '`paid.exists()`', why: 'That says whether there is any. The page needs how many.' },
        ] },
      ],
      ask: 'Do we need the rows, or only a fact about them? For a fact, ask for `count()` or `exists()`.',
    },
  ],
  sources: [
    { label: 'Django 5.2: QuerySets are lazy', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#querysets-are-lazy' },
    { label: 'Django 5.2: when QuerySets are evaluated', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#when-querysets-are-evaluated' },
    { label: 'Django 5.2: caching and QuerySets', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#caching-and-querysets' },
    { label: 'Django 5.2: exists', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#exists' },
  ],
} satisfies Lesson;
