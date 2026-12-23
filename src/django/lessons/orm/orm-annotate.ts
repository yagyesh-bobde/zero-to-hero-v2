import type { Lesson } from '../../types';

export default {
  id: 'orm-annotate',
  steps: [
    {
      kind: 'watch',
      title: 'One number for all, or one number per row',
      intro: 'You want to count orders. You could load them all and count in Python. But the database can count for you and send back only the answer.',
      words: [
        ['Aggregate', 'Turn many rows into one answer, like a count or a sum.'],
        ['Annotate', 'Keep the rows, and add one worked-out value to each of them.'],
        ['Group', 'A pile of rows that belong together, like all orders of one customer.'],
      ],
      scenes: [
        { say: 'Here are the orders of Asha and Ben. Five rows.', view: [{ t: 'table', name: 'order', cols: ['id', 'customer', 'quantity'], rows: [{ cells: ['1', 'Asha', '2'] }, { cells: ['2', 'Asha', '1'] }, { cells: ['3', 'Ben', '1'] }, { cells: ['4', 'Ben', '4'] }, { cells: ['7', 'Ben', '2'] }] }] },
        { button: 'Ask for one number', say: '`aggregate` squeezes all the rows into one answer. You get a dict back, and the rows are gone.', view: [{ t: 'code', text: 'orders.aggregate(\n    orders=Count("id"),\n    tickets=Sum("quantity"),\n)' }, { t: 'out', title: 'You get', text: '{"orders": 5, "tickets": 10}' }] },
        { button: 'Make a pile per person', say: 'Often you want a number **for each customer**. So the database first sorts the orders into piles.', view: [{ t: 'row', blocks: [{ t: 'stack', name: 'Asha', items: [{ text: 'order 1: 2 tickets' }, { text: 'order 2: 1 ticket' }] }, { t: 'stack', name: 'Ben', items: [{ text: 'order 3: 1 ticket' }, { text: 'order 4: 4 tickets' }, { text: 'order 7: 2 tickets' }] }] }] },
        { button: 'Count each pile', say: '`annotate` keeps the customers and writes the count next to each one. You still have real customer rows.', view: [{ t: 'code', text: 'Customer.objects.annotate(\n    order_count=Count("orders"),\n)' }, { t: 'table', name: 'customer', cols: ['name', 'order_count'], rows: [{ cells: ['Asha', '2'], tone: 'new' }, { cells: ['Ben', '3'], tone: 'new' }] }] },
        { button: 'And with no orders?', say: 'Dev never bought anything. He is still a customer, so he stays in the list, with a 0.', view: [{ t: 'table', name: 'customer', cols: ['name', 'order_count'], rows: [{ cells: ['Asha', '2'] }, { cells: ['Ben', '3'] }, { cells: ['Dev', '0'], tone: 'new' }] }] },
      ],
      moral: '`aggregate` gives **one dict** for everything. `annotate` gives **your rows back**, each with an extra value.',
    },
    {
      kind: 'code',
      title: 'A customer report in one query',
      intro: 'In JS you would loop over all orders and add things up. Here the database does the adding.',
      file: 'gigs/report.py',
      code: `
from django.db.models import Count, Q, Sum
from gigs.models import Customer, Order

customers = Customer.objects.annotate(
    order_count=Count("orders"),
    paid_count=Count(
        "orders", filter=Q(orders__status="paid"),
    ),
    tickets=Sum("orders__quantity", default=0),
).order_by("id")

for c in customers:
    print(c.name, c.order_count, c.paid_count, c.tickets)

by_status = (
    Order.objects.values("status")
    .annotate(how_many=Count("id"))
    .order_by("status")
)
for row in by_status:
    print(row["status"], row["how_many"])
`,
      js: `
// JS: load every order, then count by hand
const count = {};
for (const order of orders) {
  const name = order.customer;
  count[name] = (count[name] ?? 0) + 1;
}

// Newer JS can make the piles for you
const piles = Object.groupBy(
  orders, (o) => o.status,
);
`,
      stops: [
        { line: 5, js: [2, 6], say: '`Count("orders")` counts the orders of each customer. The name on the left, `order_count`, is yours to choose. It becomes an attribute on each customer.', show: 'Ben: order_count = 3' },
        { line: [6, 8], say: 'Count only **some** of them. `filter=Q(...)` goes inside `Count`, so it changes this one number and nothing else.', show: 'Ben: paid_count = 2 (one order is still pending)' },
        { line: 9, say: '`Sum` adds up a column. A sum over **no rows** is `None`, not 0. `default=0` fixes that for people like Dev.', show: 'Dev: tickets = 0' },
        { line: [12, 13], say: 'The loop starts, and one query runs. The new values are there like normal fields.' },
        { line: [16, 17], js: [9, 11], say: 'The other shape. `values("status")` **before** `annotate` means “make one pile per status”. SQL calls it `GROUP BY`. You get dicts back, not orders.', show: 'SELECT status, COUNT(id) ... GROUP BY status' },
      ],
      lab: { file: 'gigs/report.py', django: true },
      output: `
Asha 2 2 3
Ben 3 2 7
Chloe 2 1 3
Dev 0 0 0
cancelled 1
paid 5
pending 1
`,
      more: [
        { title: 'You may also see Coalesce', text: '`default=0` is short for a SQL function called `Coalesce`, which means “the first value that is not empty”. Older code writes it out.', code: 'from django.db.models.functions import Coalesce\n\ntickets=Coalesce(Sum("orders__quantity"), 0)' },
        { title: 'Order matters: filter, then annotate', text: 'A `filter` **before** `annotate` changes which rows get counted. A `filter` **after** it can use the new number, for example to keep only people with 2 or more orders.', code: 'Customer.objects.annotate(\n    order_count=Count("orders"),\n).filter(order_count__gte=2)' },
      ],
    },
    {
      kind: 'watch',
      title: 'The trap: two counts that multiply',
      intro: 'Now count two different things at once: orders **and** gift card lines. Each works alone. Together they lie.',
      scenes: [
        { say: 'Asha has 2 orders. She also has 2 gift card lines. They have nothing to do with each other.', view: [{ t: 'row', blocks: [{ t: 'table', name: 'orders of Asha', cols: ['order'], rows: [{ cells: ['1'] }, { cells: ['2'] }] }, { t: 'table', name: 'gift card lines of Asha', cols: ['line'], rows: [{ cells: ['+50.00'] }, { cells: ['-24.00'] }] }] }] },
        { button: 'Join both tables', say: 'One query must join both tables. So the database pairs **every** order with **every** line. 2 x 2 = 4 rows.', view: [{ t: 'table', name: 'joined rows for Asha', cols: ['order', 'line'], rows: [{ cells: ['1', '+50.00'] }, { cells: ['1', '-24.00'] }, { cells: ['2', '+50.00'], tone: 'new' }, { cells: ['2', '-24.00'], tone: 'new' }] }] },
        { button: 'Count them', say: '`Count` counts those joined rows. It says 4 orders and 4 lines. Both are wrong, and there is no error.', view: [{ t: 'vars', items: [{ name: 'Count("orders")', value: '4', tone: 'bad' }, { name: 'Count("gift_card_entries")', value: '4', tone: 'bad' }] }] },
        { button: 'Add distinct=True', say: 'With `distinct=True` it counts each order id once. Now both counts are right.', view: [{ t: 'code', text: 'Count("orders", distinct=True)\nCount(\n    "gift_card_entries",\n    distinct=True,\n)' }, { t: 'vars', items: [{ name: 'orders', value: '2', tone: 'good' }, { name: 'gift card lines', value: '2', tone: 'good' }] }] },
      ],
      moral: 'Two “many” links in one query multiply each other. For **counts**, add `distinct=True`. For **sums** that is not enough, so do the sum in its own query.',
    },
    {
      kind: 'guess',
      title: 'Guess the number',
      intro: 'Dev has no orders. Ben has 3 orders and 1 gift card line.',
      questions: [
        { ask: 'What does this give for Dev, who has no orders?', code: 'Order.objects.filter(\n    customer__name="Dev",\n).aggregate(total=Sum("quantity"))', options: [
          { text: '`{"total": 0}`', why: 'That feels right, but SQL says the sum of nothing is empty. You get 0 only with `default=0`.' },
          { text: '`{"total": None}`', right: true, why: 'Then `total + 1` or `total / 100` crashes later, far from here. Write `Sum("quantity", default=0)`.' },
          { text: 'A `DoesNotExist` error', why: 'Only `get()` complains about finding no row. `aggregate` always gives you a dict.' },
        ] },
        { ask: 'What are the two numbers for Ben?', code: 'Customer.objects.annotate(\n    a=Count("orders"),\n    b=Count("gift_card_entries"),\n)', options: [
          { text: 'a = 3 and b = 1', why: 'That is the truth, but not what you get. The two joins make 3 x 1 = 3 rows.' },
          { text: 'a = 4 and b = 4', why: 'The rows are multiplied, not added: 3 x 1.' },
          { text: 'a = 3 and b = 3', right: true, why: '3 x 1 = 3 rows, and both counts see all 3. One number is right by luck, so this bug hides well.' },
        ] },
        { ask: 'Who is missing from this list?', code: 'Customer.objects.filter(\n    orders__status="paid",\n).annotate(paid=Count("orders"))', options: [
          { text: 'Nobody, Dev is there with 0', why: 'The `filter` runs first and keeps only customers who **have** a paid order.' },
          { text: 'Dev, because he has no paid order', right: true, why: 'The `filter` drops him before anything is counted. To keep him with a 0, put the filter inside: `Count("orders", filter=Q(...))`.' },
          { text: 'Everyone with two paid orders', why: 'They are there once each. `annotate` makes one row per customer.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Tickets sold per show',
      intro: 'The boss wants to know how many tickets each show sold. Make one pile per show title, and add up `quantity` in each pile.',
      template: `
from django.db.models import Sum
from gigs.models import Order

def tickets_per_show():
    return list(
        Order.objects.filter(status="paid")
        .{{1}}("event__title")
        .{{2}}(tickets={{3}}("quantity"))
        .order_by("event__title")
    )
`,
      gaps: [
        { answer: 'values', hint: 'Which method says “one pile per ...”? It comes before the counting, and gives you dicts.', wrong: 'only', tips: [[/group/i, 'SQL says GROUP BY. In Django you name the column with `values(...)`.'], [/^values_list$/, 'That gives tuples. This report wants dicts with names.']] },
        { answer: 'annotate', hint: 'Add one number to each pile.', wrong: 'aggregate', tips: [[/^aggregate$/, 'That would squeeze all the shows into one single dict.']] },
        { answer: 'Sum', hint: 'One order can hold 4 tickets. So don’t count the orders, add up the quantity.', wrong: 'Count', tips: [[/^count$/i, 'That counts orders. Ben’s order of 4 tickets would count as 1.'], [/^sum$/, 'Capital S. The small `sum` is Python’s own, and it can’t run in the database.']] },
      ],
      lab: { file: 'gigs/report.py', django: true, demo: 'show(tickets_per_show(), "tickets_per_show()")' },
      checks: `
@check("Paper Boats Live sold 5 tickets")
def _():
    rows = {r["event__title"]: r["tickets"] for r in tickets_per_show()}
    eq(rows.get("Paper Boats Live"), 5)

@check("Each show with paid orders is listed once")
def _():
    titles = [r["event__title"] for r in tickets_per_show()]
    eq(titles, ["Attic Jazz", "Folk Night", "Loud Fridays", "Paper Boats Live"])

@check("The database does the adding, in one query")
def _():
    with queries() as q:
        tickets_per_show()
    ok(len(q) == 1, f"It used {len(q)} queries.")
`,
      done: '`values`, then `annotate`. When you read those two together, think “one pile per ...”.',
    },
    {
      kind: 'write',
      title: 'A report for the venue owners',
      intro: 'Each venue owner asks two things: how many events do I have, and how many **paid** tickets did they sell? A venue with no sales should show 0.',
      starter: `
from django.db.models import Count, Q, Sum
from gigs.models import Venue


def venue_report():
    # Give back all venues, ordered by id. Each one has:
    #   .event_count   how many events
    #   .sold          tickets in paid orders, or 0
    return Venue.objects.order_by("id")
`,
      answer: `
from django.db.models import Count, Q, Sum
from gigs.models import Venue


def venue_report():
    return Venue.objects.annotate(
        event_count=Count("events", distinct=True),
        sold=Sum(
            "events__orders__quantity",
            filter=Q(events__orders__status="paid"),
            default=0,
        ),
    ).order_by("id")
`,
      hints: ['Use `annotate` with two names: `event_count=...` and `sold=...`.', 'From a venue to its events is `events`. One step further, to the tickets, is `events__orders__quantity`.', 'An event with 2 orders shows up twice once orders are joined. Count each event once: `Count("events", distinct=True)`.', 'The sum needs `filter=Q(events__orders__status="paid")` and `default=0`.'],
      tips: [[/\.aggregate\(/, '`aggregate` gives one dict for all venues. You want a number on **each** venue.'], [/events\.orders/, 'JS would use a dot. In a query name, Django uses two underscores.']],
      lab: { file: 'gigs/report.py', django: true, demo: 'show([{"venue": v.name, "event_count": getattr(v, "event_count", "?"), "sold": getattr(v, "sold", "?")} for v in venue_report()], "venue_report()")' },
      checks: `
@check("Every venue is there, with 2 events each")
def _():
    rows = list(venue_report())
    eq([v.name for v in rows], ["Blue Room", "Harbour Hall", "The Attic", "Old Mill"])
    for v in rows:
        ok(hasattr(v, "event_count"), "The venues have no event_count yet.")
        ok(v.event_count == 2, f"{v.name} has 2 events, but you counted {v.event_count}. Did the orders multiply them?")

@check("Harbour Hall sold 7 paid tickets")
def _():
    sold = {v.name: v.sold for v in venue_report()}
    ok(sold["Harbour Hall"] == 7, f"You got {sold['Harbour Hall']}. Paid orders there are 4 + 1 + 2 tickets. The cancelled one does not count.")

@check("Old Mill sold nothing, so it shows 0")
def _():
    sold = {v.name: v.sold for v in venue_report()}
    ok(sold["Old Mill"] == 0, f"You got {sold['Old Mill']!r}. The owner wants to see 0.")

@check("Two orders of the same size both count")
def _():
    from gigs.models import Order
    Order.objects.create(customer_id=4, event_id=2, quantity=2, status="paid")
    sold = {v.name: v.sold for v in venue_report()}
    ok(sold["Harbour Hall"] == 9, f"Dev bought 2 more, so 9 in total. You got {sold['Harbour Hall']}.")

@check("It uses at most 2 queries")
def _():
    with queries() as q:
        list(venue_report())
    ok(len(q) <= 2, f"It used {len(q)} queries. Let the database count.")
`,
      wrong: [
        { code: 'from django.db.models import Count, Q, Sum\nfrom gigs.models import Venue\n\n\ndef venue_report():\n    return Venue.objects.annotate(\n        event_count=Count("events"),\n        sold=Sum("events__orders__quantity", filter=Q(events__orders__status="paid"), default=0),\n    ).order_by("id")\n', why: 'an event with two orders is counted twice' },
        { code: 'from django.db.models import Count, Q, Sum\nfrom gigs.models import Venue\n\n\ndef venue_report():\n    return Venue.objects.annotate(\n        event_count=Count("events", distinct=True),\n        sold=Sum("events__orders__quantity", filter=Q(events__orders__status="paid")),\n    ).order_by("id")\n', why: 'no sales gives None' },
        { code: 'from django.db.models import Count, Q, Sum\nfrom gigs.models import Venue\n\n\ndef venue_report():\n    return Venue.objects.annotate(\n        event_count=Count("events", distinct=True),\n        sold=Sum("events__orders__quantity", filter=Q(events__orders__status="paid"), default=0, distinct=True),\n    ).order_by("id")\n', why: 'distinct in a sum drops equal amounts' },
        { code: 'from django.db.models import Count, Q, Sum\nfrom gigs.models import Venue\n\n\ndef venue_report():\n    return Venue.objects.filter(events__orders__status="paid").annotate(\n        event_count=Count("events", distinct=True),\n        sold=Sum("events__orders__quantity", default=0),\n    ).order_by("id")\n', why: 'the filter drops venues without sales' },
      ],
      alsoRight: [
        'from django.db.models import Count, Q, Sum\nfrom django.db.models.functions import Coalesce\nfrom gigs.models import Venue\n\n\ndef venue_report():\n    paid = Q(events__orders__status="paid")\n    return Venue.objects.order_by("id").annotate(\n        event_count=Count("events__id", distinct=True),\n        sold=Coalesce(Sum("events__orders__quantity", filter=paid), 0),\n    )\n',
        'from django.db.models import Count, Sum\nfrom gigs.models import Order, Venue\n\n\ndef venue_report():\n    rows = (\n        Order.objects.filter(status="paid")\n        .values("event__venue")\n        .annotate(n=Sum("quantity"))\n    )\n    sold = {row["event__venue"]: row["n"] for row in rows}\n    venues = list(Venue.objects.annotate(event_count=Count("events")).order_by("id"))\n    for venue in venues:\n        venue.sold = sold.get(venue.id, 0)\n    return venues\n',
      ],
      done: 'Two true numbers from one query. The sum is safe here because each order shows up only once: there is one path from venue to event to order.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The staff page shows how much is left on each customer’s gift card. An agent added the number of orders next to it.',
      pr: 'Show order count next to gift card balance',
      claim: 'Adds `order_count`. Uses `distinct=True`, so joins can’t inflate it. New test: Asha has 2 orders. It passes.',
      file: 'gigs/staff.py',
      diff: `
 def customer_list():
     return Customer.objects.annotate(
         balance=Sum(
             "gift_card_entries__amount_cents",
             default=0,
         ),
+        order_count=Count("orders", distinct=True),
     ).order_by("id")
`,
      bug: [7],
      found: 'The new count is right. But its join repeats every gift card line, once per order. So `balance`, a line nobody touched, is now wrong.',
      miss: 'That line did not change. Think about what a second join does to the rows that are already there.',
      questions: [
        { ask: 'Asha has 26.00 on her card and 2 orders. What does the staff page show now?', options: [
          { text: 'Still 26.00', why: 'It was 26.00 before this PR. Now each of her lines is there twice, once for each order.' },
          { text: '52.00', right: true, why: 'Double, because she has 2 orders. Ben has 3 orders, so his 20.00 turns into 60.00. Staff would tell people they have money that is not there.' },
          { text: '0.00', why: 'Nothing gets lost in a join like this. Rows get repeated.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Put `distinct=True` in the `Sum` too', why: 'Then two gifts of 20.00 would count as one. It adds each different **amount** once, not each line once.' },
          { text: 'Divide the balance by `order_count`', why: 'It breaks for people with 0 orders, and nobody will understand it next year.' },
          { text: 'Get one of the numbers in its own query', right: true, why: 'Then the joins never meet. The next lesson shows how to do it inside the same query, with a subquery.' },
        ] },
      ],
      ask: 'Does this query join two “many” links? Then which numbers get multiplied?',
    },
  ],
  sources: [
    { label: 'Django 5.2: aggregation', url: 'https://docs.djangoproject.com/en/5.2/topics/db/aggregation/' },
    { label: 'Django 5.2: combining multiple aggregations', url: 'https://docs.djangoproject.com/en/5.2/topics/db/aggregation/#combining-multiple-aggregations' },
    { label: 'Django 5.2: the default argument', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#aggregate-default' },
    { label: 'Django 5.2: order of annotate() and filter()', url: 'https://docs.djangoproject.com/en/5.2/topics/db/aggregation/#order-of-annotate-and-filter-clauses' },
  ],
} satisfies Lesson;
