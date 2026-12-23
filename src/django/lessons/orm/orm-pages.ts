import type { Block, Lesson } from '../../types';

const phone = (title: string, lines: string[]): Block => ({ t: 'screen', title, lines });
const line = (ids: number[], tones: Record<number, 'good' | 'bad' | 'dim' | 'warn'> = {}): Block => ({ t: 'stack', name: 'Orders in the database, newest first', items: ids.map((id) => ({ text: `Order ${id}`, tone: tones[id] })) });
const sql = (text: string): Block => ({ t: 'code', lang: 'sql', text });

export default {
  id: 'orm-pages',
  steps: [
    {
      kind: 'watch',
      title: 'Why did I see that one already?',
      intro: 'You scroll through a list, and the same thing shows up twice. You have seen this in real apps. Here is how it happens.',
      words: [
        ['Pagination', 'Giving a long list in small pieces, called pages.'],
        ['Offset', 'How many rows to skip before the page starts.'],
        ['Cursor', 'A bookmark: “I have seen everything up to this row”.'],
      ],
      scenes: [
        { say: 'Seven orders, newest first. Page 1 is three rows. `OFFSET 0` means: skip nothing.', view: [sql('SELECT * FROM gigs_order\nORDER BY id DESC\nLIMIT 3 OFFSET 0'), { t: 'row', blocks: [line([7, 6, 5, 4, 3, 2, 1], { 7: 'good', 6: 'good', 5: 'good' }), phone('Page 1', ['Order 7', 'Order 6', 'Order 5'])] }] },
        { button: 'A new order comes in', say: 'While you read page 1, somebody buys a ticket. Order 8 goes to the top. Every other row moves down one place.', view: [{ t: 'row', blocks: [line([8, 7, 6, 5, 4, 3, 2, 1], { 8: 'warn' }), phone('Page 1', ['Order 7', 'Order 6', 'Order 5'])] }] },
        { button: 'Scroll to page 2', say: 'Page 2 skips three rows. Those are 8, 7 and 6 now. So it starts with order 5, and you have seen that one already.', view: [sql('SELECT * FROM gigs_order\nORDER BY id DESC\nLIMIT 3 OFFSET 3'), { t: 'row', blocks: [line([8, 7, 6, 5, 4, 3, 2, 1], { 8: 'dim', 7: 'dim', 6: 'dim', 5: 'bad', 4: 'good', 3: 'good' }), phone('Page 2', ['Order 5 (again!)', 'Order 4', 'Order 3'])] }] },
        { button: 'The other way around', say: 'If a row is **deleted** while you read, everything moves up. Then page 2 skips one that you never saw. That is worse, because nobody notices.', view: [{ t: 'row', blocks: [line([7, 5, 4, 3, 2, 1], { 7: 'dim', 5: 'dim', 4: 'bad', 3: 'good', 2: 'good', 1: 'good' }), phone('Page 2', ['Order 3', 'Order 2', 'Order 1'])] }, { t: 'note', tone: 'bad', text: 'Order 6 was deleted. Order 4 was never shown.' }] },
        { button: 'Use a bookmark', say: 'Don’t say “skip 3 rows”. Say “the ones after order 5”. It does not matter what is added on top. The next page always starts at order 4.', view: [sql('SELECT * FROM gigs_order\nWHERE id < 5\nORDER BY id DESC\nLIMIT 3'), { t: 'row', blocks: [line([8, 7, 6, 5, 4, 3, 2, 1], { 4: 'good', 3: 'good', 2: 'good' }), phone('Page 2', ['Order 4', 'Order 3', 'Order 2'])] }] },
      ],
      moral: 'An offset counts places, and places move. **A cursor remembers a row**, and rows stay put.',
    },
    {
      kind: 'code',
      title: 'Order, slice, and the Paginator',
      intro: 'Page numbers are still fine for a staff page, or a list that hardly changes. Django has a helper for them.',
      file: 'gigs/pages.py',
      code: `
from django.core.paginator import Paginator
from gigs.models import Event

events = Event.objects.order_by(
    "-price_cents", "id"
)

top = events[:2]
print([event.title for event in top])

pages = Paginator(events, 3)
page = pages.get_page(2)
print([event.title for event in page])
print("page", page.number, "of", pages.num_pages)
print("is there more?", page.has_next())
`,
      js: `
// Close to slice in JS, but in JS
// the whole list is already in memory
const top = events.slice(0, 2);

const size = 3;
const number = 2;
const start = (number - 1) * size;
const page = events.slice(start, start + size);
const hasNext = start + size < events.length;
`,
      stops: [
        { line: [4, 6], say: 'The minus sign means biggest first. The second name, `"id"`, is the **tie-breaker**. Two events with the same price would otherwise come in any order, and could swap places between two pages.', show: 'ORDER BY price_cents DESC, id' },
        { line: [8, 9], js: 3, say: 'A slice becomes a LIMIT. The database sends 2 rows, not all of them. `events[-1]` does not work: turn the order around instead.', show: 'LIMIT 2' },
        { line: 11, js: [5, 6], say: 'Pages of 3 events. Always give it a list with an order. Without one, Django warns you that pages may not fit together.' },
        { line: 12, js: [7, 8], say: '`get_page` is friendly. Page 999 gives the last page, and “abc” gives the first. Its strict sister, `page()`, raises an error for those.', show: 'LIMIT 3 OFFSET 3' },
        { line: [14, 15], js: 9, say: 'To know how many pages there are, Django counts all rows. That is one extra query, and on a very big table it can be slow.', show: 'SELECT COUNT(*) FROM gigs_event' },
      ],
      lab: { file: 'gigs/pages.py', django: true },
      output: "['Secret Show', 'Loud Fridays']\n['Mill Sessions', 'Folk Night', 'Winter Warmup']\npage 2 of 3\nis there more? True",
    },
    {
      kind: 'fill',
      title: 'An endpoint with pages',
      intro: 'The app can ask for `/events/?page=2&size=3`. Put the latest events first, and don’t let anybody ask for more than 5 at once.',
      template: `
from django.core.paginator import Paginator
from django.http import JsonResponse
from gigs.models import Event

MAX_SIZE = 5


def event_list(request):
    asked = int(request.GET.get("size", 3))
    size = {{1}}(asked, MAX_SIZE)
    events = Event.objects.order_by(
        "{{2}}", "id"
    )
    pages = Paginator(events, size)
    number = request.GET.get("page")
    page = pages.{{3}}(number)
    return JsonResponse({
        "events": [event.title for event in page],
        "has_more": page.{{4}}(),
    })
`,
      gaps: [
        { answer: 'min', hint: 'Take the **smaller** of the two numbers. Same name as in JS, without `Math.`', wrong: 'max', tips: [[/^max$/, 'That takes the bigger one, so size=1000 would win.'], [/^Math/, 'Python has it built in. No `Math.` in front.']] },
        { answer: '-starts_at', hint: 'The column is `starts_at`. What do you put in front for “latest first”?', wrong: 'starts_at', tips: [[/^starts_at$/, 'This gives the oldest first. One sign turns it around.'], [/desc/i, 'That is the SQL word. Django uses a minus sign in front.'], [/^["']/, 'The quotes are already there.']] },
        { answer: 'get_page', hint: 'The friendly one. It gives page 1 when the app sends no page.', wrong: 'page', tips: [[/^page$/, 'That one raises an error when no page is sent.'], [/^getPage$/, 'Python writes it with an underscore.']] },
        { answer: 'has_next', hint: 'Is there a page after this one?', wrong: 'has_previous', tips: [[/^hasNext$/, 'Python writes it with an underscore.'], [/^has_more$/, 'That is the name in our JSON. The page object calls it something else.']] },
      ],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("events/", views.event_list),\n]' },
        demo: 'show(client.get("/events/"), "GET /events/")\nshow(client.get("/events/?page=3"), "GET /events/?page=3")\nshow(client.get("/events/?size=1000"), "GET /events/?size=1000")',
      },
      checks: `
def ask(url):
    response = client.get(url)
    eq(response.status_code, 200)
    return response.json()

@check("No page asked: you get the 3 latest events")
def _():
    eq(ask("/events/")["events"], ["Mill Sessions", "Secret Show", "Open Mic"])

@check("The last page has 2 events, and says there is no more")
def _():
    eq(ask("/events/?page=3"), {"events": ["Folk Night", "Winter Warmup"], "has_more": False})

@check("The first page says there is more")
def _():
    eq(ask("/events/")["has_more"], True)

@check("Asking for 1000 gives 5 at most")
def _():
    got = len(ask("/events/?size=1000")["events"])
    ok(got == 5, f"The app asked for 1000 and got {got}. The most should be 5.")
`,
      done: 'The app can turn pages, and nobody can load the whole table with one address. A size like “abc” still crashes here. You will fix that kind of thing in “Check the input”.',
    },
    {
      kind: 'code',
      title: 'A bookmark that survives new rows',
      intro: 'This gives the next events after the last one you saw, in order of date. People also call it **keyset pagination**.',
      file: 'gigs/feed.py',
      code: `
from django.db.models import Q
from gigs.models import Event


def next_events(after=None, size=3):
    events = Event.objects.order_by(
        "starts_at", "id"
    )
    if after:
        later = Q(starts_at__gt=after.starts_at)
        same_time = Q(
            starts_at=after.starts_at,
            id__gt=after.id,
        )
        events = events.filter(later | same_time)
    return list(events[:size])


page = next_events()
while page:
    print([event.title for event in page])
    page = next_events(after=page[-1])
`,
      stops: [
        { line: [6, 8], say: 'First the date, then the `id` as tie-breaker. Now every row has one exact place in the line.' },
        { line: 9, say: 'No bookmark means: start at the beginning.' },
        { line: 10, say: 'Rows that come later than the bookmark.', show: "after = Attic Jazz\nstarts_at > '2030-05-04 19:00'" },
        { line: [11, 14], say: 'Two shows can start at the very same time. Then the higher `id` comes next. Without this part, the second show would be skipped.' },
        { line: [15, 16], say: 'One or the other, and at most `size` rows. There is no OFFSET, so new rows can’t move your place in the list.' },
        { line: [19, 22], say: 'The last row of each page is the next bookmark. A real API sends it to the app as text, and the app sends it back.' },
      ],
      lab: { file: 'gigs/feed.py', django: true },
      output: "['Winter Warmup', 'Folk Night', 'Attic Jazz']\n['Loud Fridays', 'Paper Boats Live', 'Open Mic']\n['Secret Show', 'Mill Sessions']",
      more: [{ title: 'A small extra for a very big table', text: 'Postgres can’t jump to the bookmark when the test has an “or” in it. It still walks past all the earlier rows. Add one more test, “not before the bookmark”. It leaves out nothing you want. With an index on both columns, page 1000 is then as quick as page 1. Indexes come a few lessons later.', code: 'events = events.filter(\n    later | same_time,\n    starts_at__gte=after.starts_at,\n)' }, { title: 'So when are page numbers better?', text: 'A cursor can only say “next”. It can’t jump to page 7, and it does not know how many pages there are. For a staff table with page buttons, use the `Paginator`. For a feed that people scroll through, use a cursor.' }],
    },
    {
      kind: 'guess',
      title: 'What does the reader see?',
      questions: [
        { ask: 'Ten events all cost 1200. You show pages of 5, with `order_by("price_cents")` and no second name. What can happen on Postgres?', options: [
          { text: 'An event is on both pages, and another is on none', right: true, why: 'For equal prices the database may pick any order, and a different one each time. Add `"id"`, and the order is fixed.' },
          { text: 'An error, the order is not clear', why: 'The database does not mind. It picks some order and says nothing.' },
          { text: 'Nothing, equal rows are always sorted by id', why: 'It often looks so on your laptop. But nobody promised it.' },
        ] },
        { ask: 'A list has 2 million rows. Why is page 50,000 slow with an offset?', options: [
          { text: 'It sends all the rows before it to Django', why: 'It sends only one page. The work is inside the database.' },
          { text: 'The database walks past all the skipped rows first', right: true, why: 'To skip a million rows, it has to go through them. A cursor on an indexed column starts at the right place.' },
          { text: 'It is not slow, a LIMIT makes it quick', why: 'LIMIT keeps the **answer** small. The skipping still has to be done.' },
        ] },
        { ask: 'You want the newest order, and write this. What happens?', code: 'orders = Order.objects.order_by("id")\nnewest = orders[-1]', options: [
          { text: 'It gives the last order, like a Python list', why: 'A list knows where it ends. A question to the database does not.' },
          { text: 'An error: negative indexing is not supported', right: true, why: 'Turn the order around: `order_by("-id").first()`. Or use `orders.last()`, which does the same.' },
          { text: 'It gives None', why: 'You get a ValueError, so at least you notice.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Write the order feed',
      intro: 'Staff scroll through all orders, newest first, while new ones keep coming in. Write one page of that feed, with a cursor. The bookmark is the `id` of the last order they saw.',
      starter: `
from gigs.models import Order

MAX_SIZE = 50


def order_feed(before_id=None, size=20):
    # Newest first. The highest id is the newest.
    # before_id: the last order they saw, or None at the start.
    # Never more than MAX_SIZE orders.
    #
    # "orders": the ids on this page
    # "next":   the last id on this page, or None if it is empty
    return {"orders": [], "next": None}
`,
      answer: `
from gigs.models import Order

MAX_SIZE = 50


def order_feed(before_id=None, size=20):
    orders = Order.objects.order_by("-id")
    if before_id is not None:
        orders = orders.filter(id__lt=before_id)
    size = min(size, MAX_SIZE)
    ids = [order.id for order in orders[:size]]
    return {
        "orders": ids,
        "next": ids[-1] if ids else None,
    }
`,
      hints: ['Start with all orders, highest `id` first. If there is a bookmark, keep only the orders that come after it in the list.', 'Newest first means that “after” is a **smaller** id: `orders.filter(id__lt=before_id)`.', 'Slice at the very end: `orders[:min(size, MAX_SIZE)]`. The last id is `ids[-1]`, but only if `ids` is not empty.'],
      tips: [[/\[\s*before_id\s*:/, 'That skips a number of rows. The bookmark is an id, so use it in a `filter`.'], [/Math\.min/, 'Python has `min(...)` built in.']],
      lab: { file: 'gigs/feed.py', django: true, demo: 'page = order_feed(size=3)\nprint("page 1:", page)\nOrder.objects.create(customer_id=4, event_id=7)\nprint("order 8 comes in")\npage = order_feed(before_id=page["next"], size=3)\nprint("page 2:", page)\npage = order_feed(before_id=page["next"], size=3)\nprint("page 3:", page)' },
      checks: `
from gigs.models import Order

@check("Page 1 has the 3 newest orders")
def _():
    eq(order_feed(size=3), {"orders": [7, 6, 5], "next": 5})

@check("A new order comes in, and page 2 still goes on at order 4")
def _():
    first = order_feed(size=3)
    Order.objects.create(customer_id=4, event_id=7)
    second = order_feed(before_id=first["next"], size=3)
    eq(second["orders"], [4, 3, 2])

@check("If you scroll to the end, you see each order once")
def _():
    seen, bookmark = [], None
    for _ in range(10):
        page = order_feed(before_id=bookmark, size=2)
        seen += page["orders"]
        bookmark = page["next"]
        if bookmark is None:
            break
    eq(seen, [7, 6, 5, 4, 3, 2, 1])

@check("After the last order comes an empty page")
def _():
    eq(order_feed(before_id=1), {"orders": [], "next": None})

@check("Asking for 1000 gives 50 at most")
def _():
    Order.objects.bulk_create([Order(customer_id=4, event_id=7) for _ in range(60)])
    got = len(order_feed(size=1000)["orders"])
    ok(got == 50, f"There are 67 orders. You asked for 1000 and got {got}. The most should be 50.")
`,
      wrong: [
        { code: 'from gigs.models import Order\n\nMAX_SIZE = 50\n\n\ndef order_feed(before_id=None, size=20):\n    orders = Order.objects.order_by("-id")\n    if before_id is not None:\n        orders = orders.filter(id__lte=before_id)\n    ids = [o.id for o in orders[:min(size, MAX_SIZE)]]\n    return {"orders": ids, "next": ids[-1] if ids else None}\n', why: 'lte shows the bookmark row again' },
        { code: 'from gigs.models import Order\n\nMAX_SIZE = 50\n\n\ndef order_feed(before_id=None, size=20):\n    orders = Order.objects.order_by("-id")\n    if before_id is not None:\n        orders = orders.filter(id__lt=before_id)\n    ids = [o.id for o in orders[:size]]\n    return {"orders": ids, "next": ids[-1] if ids else None}\n', why: 'no limit on the size' },
        { code: 'from gigs.models import Order\n\nMAX_SIZE = 50\n\n\ndef order_feed(before_id=None, size=20):\n    start = before_id or 0\n    size = min(size, MAX_SIZE)\n    ids = [o.id for o in Order.objects.order_by("-id")[start:start + size]]\n    return {"orders": ids, "next": start + size if ids else None}\n', why: 'an offset with another name' },
      ],
      alsoRight: [
        'from gigs.models import Order\n\nMAX_SIZE = 50\n\n\ndef order_feed(before_id=None, size=20):\n    orders = Order.objects.all()\n    if before_id:\n        orders = orders.exclude(id__gte=before_id)\n    if size > MAX_SIZE:\n        size = MAX_SIZE\n    ids = list(orders.order_by("-id").values_list("id", flat=True)[:size])\n    last = None\n    if ids:\n        last = ids[-1]\n    return {"orders": ids, "next": last}\n',
        'from django.db.models import Q\nfrom gigs.models import Order\n\nMAX_SIZE = 50\n\n\ndef order_feed(before_id=None, size=20):\n    test = Q() if before_id is None else Q(id__lt=before_id)\n    found = list(Order.objects.filter(test).order_by("-id")[:min(size, MAX_SIZE)])\n    return {"orders": [o.id for o in found], "next": found[-1].id if found else None}\n',
      ],
      done: 'Order 8 came in, and nobody saw a double. This small function is what sits behind most endless lists on your phone.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The event feed used to go by `id`. Now it should go by date. The list in the app looks right.',
      pr: 'Sort the event feed by start time',
      claim: 'The feed is now sorted by `starts_at`, with a cursor, so no doubles when new events are added.',
      file: 'gigs/feed.py',
      diff: `
 def next_events(after, size):
-    events = Event.objects.order_by("id")
-    events = events.filter(id__gt=after.id)
+    events = Event.objects.order_by(
+        "starts_at", "id"
+    )
+    events = events.filter(
+        starts_at__gt=after.starts_at
+    )
     return list(events[:size])
`,
      bug: [8],
      found: 'The order has a tie-breaker, but the bookmark does not. Shows that start at the **same time** as the last one are jumped over.',
      miss: 'That line is fine. Think of two shows that both start on Friday at 19:00, right where one page ends.',
      questions: [
        { ask: 'Two shows start on Friday at 19:00. The first is the last row of page 1. What happens to the second?', options: [
          { text: 'It is the first row of page 2', why: 'It should be. But page 2 asks for shows that start **later** than 19:00.' },
          { text: 'It is never shown', right: true, why: 'It is not on page 1, and page 2 starts after 19:00. The band wonders why nobody buys a ticket.' },
          { text: 'It is shown on both pages', why: 'That would happen with `gte`, “later or the same”.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Also allow “same time, and a higher id”', right: true, why: 'Later, **or** the same time with a higher `id`. The bookmark then uses the same two columns as the order.' },
          { text: 'Use `starts_at__gte` instead', why: 'Then the last show comes back again, on every next page.' },
          { text: 'Make the pages bigger', why: 'Then it happens less often. It still happens.' },
        ] },
      ],
      ask: 'Does the bookmark use **every** column from `order_by`, with the tie-breaker too?',
    },
  ],
  sources: [
    { label: 'Django 5.2: order_by', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#order-by' },
    { label: 'Django 5.2: limiting QuerySets', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#limiting-querysets' },
    { label: 'Django 5.2: Paginator', url: 'https://docs.djangoproject.com/en/5.2/ref/paginator/' },
    { label: 'PostgreSQL: LIMIT and OFFSET', url: 'https://www.postgresql.org/docs/current/queries-limit.html' },
  ],
} satisfies Lesson;
