import type { Lesson } from '../../types';

export default {
  id: 'orm-exists',
  steps: [
    {
      kind: 'watch',
      title: 'Which shows have sold a ticket?',
      intro: 'The home page wants a “Selling now” badge on every show with at least one paid order. That is a yes or no question, for each show.',
      words: [['Subquery', 'A small query inside a bigger one. The database works out its answer for each row of the big one.']],
      scenes: [
        { say: 'Three shows, and their paid orders. Paper Boats Live has two of them.', view: [{ t: 'row', blocks: [{ t: 'table', name: 'event', cols: ['id', 'title'], rows: [{ cells: ['1', 'Folk Night'] }, { cells: ['3', 'Paper Boats Live'] }, { cells: ['7', 'Open Mic'] }] }, { t: 'table', name: 'paid orders', cols: ['id', 'event_id'], rows: [{ cells: ['1', '1'] }, { cells: ['4', '3'] }, { cells: ['6', '3'] }] }] }] },
        { button: 'Try a normal filter', say: '`filter(orders__status="paid")` joins the two tables. Paper Boats Live matches twice, so it is in the list twice. And Open Mic is gone.', view: [{ t: 'table', name: 'the joined list', cols: ['title', 'order'], rows: [{ cells: ['Folk Night', '1'] }, { cells: ['Paper Boats Live', '4'] }, { cells: ['Paper Boats Live', '6'], tone: 'changed' }] }] },
        { button: 'Ask it another way', say: 'Now go show by show and ask: “is there **any** paid order for you?” For Folk Night the first look finds one. Yes. Stop looking.', view: [{ t: 'flow', nodes: [{ name: 'Folk Night', icon: 'file', note: 'id 1' }, { name: 'paid orders', icon: 'db', note: 'found order 1' }], move: { from: 0, to: 1, label: 'any for event 1?', tone: 'good' } }] },
        { button: 'Next show', say: 'Paper Boats Live has two. The database stops at the first one. It does not care how many there are.', view: [{ t: 'flow', nodes: [{ name: 'Paper Boats Live', icon: 'file', note: 'id 3' }, { name: 'paid orders', icon: 'db', note: 'found order 4, stop' }], move: { from: 0, to: 1, label: 'any for event 3?', tone: 'good' } }] },
        { button: 'Finish the list', say: 'Open Mic has none, so the answer is no. Each show is there once, with a clear yes or no.', view: [{ t: 'table', name: 'event', cols: ['title', 'has_paid'], rows: [{ cells: ['Folk Night', 'True'], tone: 'new' }, { cells: ['Paper Boats Live', 'True'], tone: 'new' }, { cells: ['Open Mic', 'False'], tone: 'new' }] }] },
      ],
      moral: 'A join **mixes** the rows. A subquery only **looks** at them and answers. Need a yes or no about related rows? Use `Exists`.',
    },
    {
      kind: 'code',
      title: 'Exists and Subquery',
      intro: 'Two tools in one query: a yes or no for each show, and one value from its newest order.',
      words: [
        ['OuterRef', 'Points from the small query to the row the big query is looking at right now.'],
        ['Exists', 'Is there at least one matching row? Gives `True` or `False`.'],
      ],
      file: 'gigs/home.py',
      code: `
from django.db.models import Exists, OuterRef, Subquery
from gigs.models import Event, Order

paid = Order.objects.filter(
    event=OuterRef("pk"), status="paid",
)
newest = Order.objects.filter(
    event=OuterRef("pk"),
).order_by("-created_at")

events = Event.objects.annotate(
    has_paid=Exists(paid),
    last_buyer=Subquery(
        newest.values("customer__name")[:1]
    ),
).order_by("id")

for event in events[:5]:
    print(event.title, event.has_paid, event.last_buyer)
`,
      js: `
const rows = events.map((event) => ({
  title: event.title,

  // Exists: stops at the first match
  hasPaid: orders.some(
    (o) => o.eventId === event.id
      && o.status === "paid",
  ),

  // Subquery: one value from one order
  lastBuyer: newestFirst.find(
    (o) => o.eventId === event.id,
  )?.customerName ?? null,
}));
`,
      stops: [
        { line: [4, 6], js: [5, 8], say: 'This is the small query. `OuterRef("pk")` means “the id of the show we are looking at now”. It is like `event.id` inside the JS callback.' },
        { line: [7, 9], js: 11, say: 'A second small query: the orders of this show, newest first. Nothing has run yet.' },
        { line: 12, js: [5, 8], say: '`Exists(paid)` is like `some()` in JS. It gives True or False, and the database can stop at the first match.', show: 'EXISTS(SELECT 1 FROM order WHERE event_id = event.id ...)' },
        { line: [13, 15], js: [10, 13], say: '`Subquery` brings back **one value**. So pick one column with `values(...)`, and one row with `[:1]`.', show: 'Folk Night: last_buyer = "Ben"' },
        { line: [18, 19], say: 'One query for the whole list, however long it is. A show with no orders gets `None` for the buyer.', show: 'Secret Show: has_paid = False, last_buyer = None' },
      ],
      lab: { file: 'gigs/home.py', django: true },
      output: `
Folk Night True Ben
Loud Fridays True Ben
Paper Boats Live True Chloe
Attic Jazz True Asha
Secret Show False None
`,
      more: [
        { title: 'Don’t forget the [:1]', text: 'Without `[:1]` this still works on this page, because SQLite takes the first row and stays quiet. Postgres does not: as soon as one show has two orders, it stops with an error. Always write it.' },
        { title: 'The fix for sums that multiply', text: 'In the last lesson, two joins doubled Asha’s balance. A subquery keeps the sum away from the other join. It makes one pile per customer, adds it up, and hands back one number. For a customer with no lines that is `None`.', code: `from django.db.models import Count, OuterRef, Subquery, Sum

total = (
    GiftCardEntry.objects
    .filter(customer=OuterRef("pk"))
    .values("customer")
    .annotate(total=Sum("amount_cents"))
    .values("total")
)
Customer.objects.annotate(
    order_count=Count("orders"),
    balance=Subquery(total),
)` },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'In these questions `paid` is the small query from the step before.',
      questions: [
        { ask: 'You want only the shows with **no** paid order. Which one is right?', options: [
          { text: '`Event.objects.filter(~Exists(paid))`', right: true, why: '`~` means “not”, the same as with `Q`. It keeps shows where nothing was found, so a show with no orders at all is in the list too.' },
          { text: '`Event.objects.exclude(orders=paid)`', why: 'That compares an order with a whole query. The question here is only “is there one?”.' },
          { text: '`Event.objects.filter(orders__status="unpaid")`', why: 'There is no such status. And a show with no orders at all would never match a join.' },
        ] },
        { ask: 'You try `print(list(paid))` to look at the small query alone. What happens?', options: [
          { text: 'It prints the paid orders of all shows', why: 'It can’t. The small query says “for **this** show”, and there is no show yet.' },
          { text: 'It prints an empty list', why: 'Django does not guess here. It tells you loudly.' },
          { text: 'Django raises a ValueError', right: true, why: '“This queryset contains a reference to an outer query and may only be used in a subquery.” It has a hole in it that only the big query can fill.' },
        ] },
        { ask: 'You only need to know if one customer has any order. Which is best?', options: [
          { text: '`len(customer.orders.all()) > 0`', why: 'Right answer, but it loads every order into Python only to count them.' },
          { text: '`customer.orders.exists()`', right: true, why: 'For **one** customer, the small `.exists()` method is enough. `Exists(...)` with a capital E is for asking it for many rows in one query.' },
          { text: '`Exists(customer.orders)`', why: '`Exists(...)` is a piece of a bigger query. On its own it does not run or give you True or False.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Who never used a gift card?',
      intro: 'Marketing wants to write to customers who have **no** gift card line at all. Fill in the small query.',
      template: `
from django.db.models import Exists, OuterRef
from gigs.models import Customer, GiftCardEntry

def never_had_a_gift_card():
    lines = GiftCardEntry.objects.filter(
        {{1}}=OuterRef("{{2}}"),
    )
    return Customer.objects.filter(
        {{3}}Exists(lines),
    ).order_by("id")
`,
      gaps: [
        { answer: 'customer', hint: 'We are inside the gift card query now. Which field of a line says whose it is?', wrong: 'reference', tips: [[/^(pk|id)$/, 'That is the id of the gift card **line**. You need the field that points to a person.']] },
        { answer: 'pk', hint: 'And now the big query. Which value of the customer does that field hold?', wrong: 'name', tips: [[/^customer/, 'We are already on the customer here. You need its own id.'], [/^["']/, 'The quotes are already there.']] },
        { answer: '~', hint: 'One sign that means “not”.', wrong: 'not ', tips: [[/^!/, 'That is “not” in JS. In a Django query it is the wavy line, `~`.'], [/^not/, 'Python’s `not` can’t be used on a piece of a query. Use the sign `~`.']] },
      ],
      lab: { file: 'gigs/marketing.py', django: true, demo: 'show(never_had_a_gift_card())' },
      checks: `
@check("Only Chloe and Dev are in the list")
def _():
    eq([c.name for c in never_had_a_gift_card()], ["Chloe", "Dev"])

@check("After a gift, Dev is off the list")
def _():
    GiftCardEntry.objects.create(customer_id=4, amount_cents=500, reason="gift", reference="gift-9")
    eq([c.name for c in never_had_a_gift_card()], ["Chloe"])
`,
      done: 'Read it out loud: “customers where not exists a line that belongs to this customer”.',
    },
    {
      kind: 'write',
      title: 'The last show each person paid for',
      intro: 'The support team wants to see, next to each customer, the title of the show in their **newest paid** order. Keep everyone in the list.',
      starter: `
from django.db.models import OuterRef, Subquery
from gigs.models import Customer, Order


def last_shows():
    # Give back all customers, ordered by id. Each one has:
    #   .last_show   title of the show in the newest paid
    #                order, or None
    return Customer.objects.order_by("id")
`,
      answer: `
from django.db.models import OuterRef, Subquery
from gigs.models import Customer, Order


def last_shows():
    newest = Order.objects.filter(
        customer=OuterRef("pk"), status="paid",
    ).order_by("-created_at")
    return Customer.objects.annotate(
        last_show=Subquery(newest.values("event__title")[:1]),
    ).order_by("id")
`,
      hints: ['First write the small query: paid orders, for **this** customer, newest first.', '“This customer” is `customer=OuterRef("pk")`. Newest first is `.order_by("-created_at")`.', 'The title is one step away from the order: `newest.values("event__title")[:1]`. Wrap that in `Subquery(...)`.', 'Put it on each customer with `annotate(last_show=...)`.'],
      tips: [[/OuterRef[\s\S]*(\.first\(\)|\[0\])/, '`first()` and `[0]` run the query right away, but the small query can’t run alone. Use the slice `[:1]`.']],
      lab: { file: 'gigs/support.py', django: true, demo: 'show([{"name": c.name, "last_show": getattr(c, "last_show", "?")} for c in last_shows()], "last_shows()")' },
      checks: `
def shown():
    rows = list(last_shows())
    ok(rows and hasattr(rows[0], "last_show"), "The customers have no last_show yet. Add it with annotate(last_show=...).")
    return {c.name: c.last_show for c in rows}

@check("Asha’s last paid show is Attic Jazz, Ben’s is Loud Fridays")
def _():
    rows = shown()
    eq((rows.get("Asha"), rows.get("Ben")), ("Attic Jazz", "Loud Fridays"))

@check("Dev has never paid, but he is still in the list")
def _():
    rows = shown()
    eq(list(rows), ["Asha", "Ben", "Chloe", "Dev"])
    eq(rows["Dev"], None)

@check("A newer order that was cancelled does not count")
def _():
    from gigs.models import Order
    order = Order.objects.create(customer_id=1, event_id=7, status="cancelled")
    Order.objects.filter(pk=order.pk).update(created_at=at(2030, 4, 20))
    ok(shown()["Asha"] == "Attic Jazz", f"Asha cancelled Open Mic, but you show {shown()['Asha']!r}.")

@check("It takes one row from the small query, and few queries in total")
def _():
    with queries() as q:
        shown()
    ok(len(q) <= 2, f"It used {len(q)} queries.")
    for sql in q.sql:
        if sql.count("SELECT") > 1:
            ok("LIMIT 1" in sql or "MAX(" in sql, "The small query can bring back many rows. Postgres would stop with an error. Add [:1].")
`,
      wrong: [
        { code: 'from django.db.models import OuterRef, Subquery\nfrom gigs.models import Customer, Order\n\n\ndef last_shows():\n    newest = Order.objects.filter(customer=OuterRef("pk")).order_by("-created_at")\n    return Customer.objects.annotate(last_show=Subquery(newest.values("event__title")[:1])).order_by("id")\n', why: 'forgets that the order must be paid' },
        { code: 'from django.db.models import OuterRef, Subquery\nfrom gigs.models import Customer, Order\n\n\ndef last_shows():\n    newest = Order.objects.filter(customer=OuterRef("pk"), status="paid")\n    return Customer.objects.annotate(last_show=Subquery(newest.values("event__title")[:1])).order_by("id")\n', why: 'no order_by, so it takes any order' },
        { code: 'from django.db.models import OuterRef, Subquery\nfrom gigs.models import Customer, Order\n\n\ndef last_shows():\n    newest = Order.objects.filter(customer=OuterRef("pk"), status="paid").order_by("-created_at")\n    return Customer.objects.annotate(last_show=Subquery(newest.values("event__title"))).order_by("id")\n', why: 'no [:1], which breaks on Postgres' },
        { code: 'from gigs.models import Customer, Order\n\n\ndef last_shows():\n    rows = list(Customer.objects.order_by("id"))\n    for c in rows:\n        order = c.orders.filter(status="paid").order_by("-created_at").first()\n        c.last_show = order.event.title if order else None\n    return rows\n', why: 'right answer, but N+1 queries' },
      ],
      alsoRight: [
        'from django.db.models import Prefetch\nfrom gigs.models import Customer, Order\n\n\ndef last_shows():\n    paid = Order.objects.filter(status="paid").select_related("event").order_by("-created_at")\n    rows = list(Customer.objects.order_by("id").prefetch_related(Prefetch("orders", queryset=paid)))\n    for customer in rows:\n        orders = customer.orders.all()\n        customer.last_show = orders[0].event.title if orders else None\n    return rows\n',
        'from django.db.models import OuterRef\nfrom gigs.models import Customer, Order\n\n\ndef last_shows():\n    newest = Order.objects.filter(customer_id=OuterRef("id"), status="paid").order_by("-created_at", "-id")\n    return Customer.objects.order_by("id").annotate(last_show=newest.values("event__title")[:1])\n',
        'from django.db.models import OuterRef, Subquery\nfrom gigs.models import Customer, Event\n\n\ndef last_shows():\n    shows = Event.objects.filter(\n        orders__customer=OuterRef("pk"), orders__status="paid",\n    ).order_by("-orders__created_at")\n    return Customer.objects.order_by("id").annotate(last_show=Subquery(shows.values("title")[:1]))\n',
        'from gigs.models import Customer, Order\n\n\ndef last_shows():\n    last = {}\n    for order in Order.objects.filter(status="paid").select_related("event").order_by("created_at"):\n        last[order.customer_id] = order.event.title\n    rows = list(Customer.objects.order_by("id"))\n    for customer in rows:\n        customer.last_show = last.get(customer.id)\n    return rows\n',
      ],
      done: 'One query, one value per person, nobody lost. “The newest X for each Y” is a question you will meet every month.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The door staff want a small star next to people who have paid for a show before. An agent added it to the order list.',
      pr: 'Mark returning customers in the order list',
      claim: 'Adds `is_regular` with one `Exists`, so no extra queries. Tested with one customer and one order: no star, as it should be.',
      file: 'gigs/door.py',
      diff: `
 def order_rows():
+    earlier = Order.objects.filter(
+        customer=OuterRef("pk"),
+        status="paid",
+        created_at__lt=OuterRef("created_at"),
+    )
     return (
         Order.objects.select_related("customer")
+        .annotate(is_regular=Exists(earlier))
         .order_by("id")
     )
`,
      bug: [3],
      found: 'The big query is about **orders**, so `OuterRef("pk")` is the id of the order. This line compares a customer id with an order id.',
      miss: 'That part is fine. For each `OuterRef`, ask: which table is the big query about?',
      questions: [
        { ask: 'What do the door staff see on order 7, which belongs to Ben?', options: [
          { text: 'An error page', why: 'Both are plain numbers, so the database compares them happily.' },
          { text: 'No star, though Ben paid before', right: true, why: 'It looks for customer number 7, who does not exist here. On a busy site there is a customer 7, and then a stranger decides if Ben gets a star.' },
          { text: 'A star, because Ben is a regular', why: 'He is one. But the query never looks at Ben.' },
        ] },
        { ask: 'What is the fix?', options: [
          { text: '`customer=OuterRef("customer")`', right: true, why: 'Take the customer **of the order** we are looking at. Then both sides are customer ids.' },
          { text: '`pk=OuterRef("pk")`', why: 'Then the order looks for itself. It was not made before itself, so nobody ever gets a star.' },
          { text: 'Use `Subquery` in place of `Exists`', why: 'The tool is right. The link between the two queries is wrong.' },
        ] },
      ],
      ask: '`OuterRef("pk")` is the id of what? And do the test ids differ, or are they all 1?',
    },
  ],
  sources: [
    { label: 'Django 5.2: Subquery and OuterRef', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#subquery-expressions' },
    { label: 'Django 5.2: Exists', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#exists-subqueries' },
    { label: 'Django 5.2: aggregates inside a Subquery', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#using-aggregates-within-a-subquery-expression' },
    { label: 'Django 5.2: the exists() method', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#exists' },
  ],
} satisfies Lesson;
