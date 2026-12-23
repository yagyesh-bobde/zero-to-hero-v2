import type { Lesson } from '../../types';

export default {
  id: 'orm-n1',
  steps: [
    {
      kind: 'watch',
      title: 'One page, far too many trips to the database',
      intro: 'A page lists events and the name of each venue. Each query is one trip to the database and back. Count the trips.',
      words: [['N+1', 'One query to get a list, then one more query for **each** of the N rows in it.']],
      scenes: [
        { say: 'The page needs 7 events. Each event has a venue in another table.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server' }, { name: 'Database', icon: 'db', note: '0 queries' }] }] },
        { button: 'Get the events', say: 'The first trip brings the 7 events. But for the venue it only brings a number, `venue_id`. No name yet.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'has 7 events' }, { name: 'Database', icon: 'db', note: '1 query' }], move: { from: 1, to: 0, label: '7 events' } }, { t: 'table', name: 'event', cols: ['title', 'venue_id'], rows: [{ cells: ['Folk Night', '1'] }, { cells: ['Loud Fridays', '2'] }, { cells: ['Attic Jazz', '3'] }] }] },
        { button: 'Print the first venue', say: 'The code says `event.venue.name`. Django does not have it, so it quietly goes back to the database.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'asks for venue 1' }, { name: 'Database', icon: 'db', note: '2 queries' }], move: { from: 0, to: 1, label: 'venue 1?', tone: 'bad' } }] },
        { button: 'Print the rest', say: 'And again for every other event. 1 + 7 = 8 trips. With 500 events it would be 501.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'asks, waits, asks, waits' }, { name: 'Database', icon: 'db', note: '8 queries', tone: 'bad' }], move: { from: 0, to: 1, label: 'venue 2? venue 2? venue 3?', tone: 'bad' } }] },
        { button: 'Now the fixed way', say: 'Tell Django up front that you need the venues. It asks once, and gets both together.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'has events and venues' }, { name: 'Database', icon: 'db', note: '1 query', tone: 'good' }], move: { from: 1, to: 0, label: '7 events with venues' } }] },
      ],
      moral: 'Django fetches related rows only when you touch them. In a loop, that means one trip per row. **Say what you need before the loop.**',
    },
    {
      kind: 'code',
      title: 'Two tools fix it',
      intro: 'Which one you need depends on one thing: does each row have **one** related row, or **many**?',
      words: [['select_related', 'Gets one related row in the same query. Uses a SQL JOIN.'], ['prefetch_related', 'Gets many related rows with one extra query, then matches them up in Python.']],
      file: 'gigs/report.py',
      code: `
from gigs.models import Event

events = (
    Event.objects
    .filter(is_published=True)
    .select_related("venue")
    .prefetch_related("artists")
    .order_by("starts_at")
)

for event in events:
    names = [artist.name for artist in event.artists.all()]
    print(event.title, "|", event.venue.name, "|", names)
`,
      js: `
// The same problem in JS: an await inside a loop.
const events = await getEvents();

for (const event of events) {
  // one request per event. Slow!
  event.venue = await getVenue(event.venueId);
}

// The fix: collect the ids, ask once.
const ids = events.map((e) => e.venueId);
const venues = await getVenues(ids);
`,
      jsTitle: 'You may know this problem from JavaScript',
      stops: [
        { line: [3, 5], js: 2, say: 'This only describes the question. A QuerySet is lazy, so no query has run yet.' },
        { line: 6, js: [9, 11], say: 'Each event has **one** venue, through a foreign key. `select_related` joins the venue table into the same query. Still one trip.', show: 'SELECT ... FROM event JOIN venue ...' },
        { line: 7, js: [9, 11], say: 'Each event can have **many** artists. A JOIN would repeat the event for each artist. So this makes one extra query for all the artists at once.', show: 'SELECT ... FROM artist ... WHERE event_id IN (1, 2, 3, ...)' },
        { line: 11, js: 4, say: 'Here the loop starts, and now the queries run. Two in total, however many events there are.' },
        { line: 12, say: '`event.artists.all()` looks like a query. But the answer was fetched before, so it comes from memory.' },
        { line: 13, say: '`event.venue.name` is in memory too. No trip.' },
      ],
      lab: { file: 'gigs/report.py', django: true },
      output: `
Winter Warmup | Old Mill | ['Sam Rao']
Folk Night | Blue Room | ['Nila']
Attic Jazz | The Attic | ['Sam Rao']
Loud Fridays | Harbour Hall | ['Zero Kelvin']
Paper Boats Live | Harbour Hall | ['The Paper Boats']
Open Mic | Blue Room | []
Mill Sessions | Old Mill | ['Nila', 'The Paper Boats']
`,
      more: [{ title: 'A trap: filtering what you prefetched', text: '`event.artists.all()` uses the fetched rows. But `event.artists.filter(genre="folk")` is a **new** question, so it goes back to the database for each event. Filter in Python, or use a `Prefetch` object with its own queryset.', code: `from django.db.models import Prefetch

folk = Artist.objects.filter(genre="folk")
Event.objects.prefetch_related(
    Prefetch("artists", queryset=folk, to_attr="folk_artists")
)` }],
    },
    {
      kind: 'guess',
      title: 'Count the queries',
      intro: 'There are 8 events, 4 venues and 7 orders in the practice data.',
      questions: [
        { ask: 'How many queries does this run?', code: 'for event in Event.objects.all():\n    print(event.venue.name)', options: [
          { text: '1', why: 'Only if you add `select_related("venue")`. Here nobody told Django you need the venue.' },
          { text: '5: one for events, one for each venue', why: 'Django does not remember venue 1 from the last event. It asks again each time.' },
          { text: '9: one for the events, one for each event', right: true, why: '1 + 8. That is N+1, with N = 8.' },
        ] },
        { ask: 'And this one?', code: 'for event in Event.objects.prefetch_related("orders"):\n    print(len(event.orders.all()))', options: [
          { text: '2', right: true, why: 'One for the events, one for all their orders. It stays 2 with a million events.' },
          { text: '1', why: '`prefetch_related` always uses its own extra query. It does not join.' },
          { text: '9', why: 'That would be the version without `prefetch_related`.' },
        ] },
        { ask: 'You want each **order** with the name of its customer. Which tool?', options: [
          { text: '`select_related("customer")`', right: true, why: 'An order has exactly one customer, so a JOIN is the right fit.' },
          { text: '`prefetch_related("customer")`', why: 'It works, but costs a second query. For a single related row, a JOIN is simpler.' },
          { text: '`filter(customer=True)`', why: '`filter` chooses rows. It does not load related ones.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Bring it down to 2 queries',
      intro: 'This page shows each order, its customer, and all the artists of its event. Open the SQL tab and count.',
      template: `
from gigs.models import Order

def order_lines():
    orders = (
        Order.objects
        .{{1}}("customer", "event")
        .prefetch_related("{{2}}")
        .order_by("id")
    )
    lines = []
    for order in orders:
        artists = order.event.artists.all()
        lines.append((order.customer.name, len(artists)))
    return lines
`,
      gaps: [
        { answer: 'select_related', hint: 'An order has one customer and one event. Which tool uses a JOIN?', wrong: 'prefetch_related', tips: [[/^prefetch/, 'That works, but it makes one extra query for each name. An order has just **one** customer.'], [/^select$/, 'The full name is longer. What are you selecting?']] },
        { answer: 'event__artists', hint: 'From the order, go to the event, then to its artists. Django joins the two names with two underscores.', wrong: 'event_artists', tips: [[/^artists$/, 'An order has no artists of its own. Go through the event first.'], [/\./, 'JS would use a dot. Django uses two underscores.'], [/^event_artists$/, 'Two underscores, not one.']] },
      ],
      lab: { file: 'gigs/report.py', django: true, demo: 'show([{"customer": c, "artists": n} for c, n in order_lines()], "order_lines()")' },
      checks: `
@check("It lists all 7 orders")
def _():
    eq(len(order_lines()), 7)

@check("It uses only 2 queries")
def _():
    with queries() as q:
        order_lines()
    ok(len(q) == 2, f"It used {len(q)} queries.")
`,
      done: 'Two queries, for 7 orders or for 7 million.',
    },
    {
      kind: 'write',
      title: 'Fix a slow page yourself',
      intro: 'This function works, but it makes 9 queries. Get it down to **2**, and keep the answer the same.',
      starter: `
from gigs.models import Venue


def venue_report():
    report = []
    for venue in Venue.objects.order_by("id"):
        titles = [event.title for event in venue.events.all()]
        count = 0
        for event in venue.events.all():
            count += 1
        report.append({
            "venue": venue.name,
            "events": titles,
            "count": count,
        })
    return report
`,
      answer: `
from gigs.models import Venue


def venue_report():
    report = []
    venues = Venue.objects.prefetch_related("events")
    for venue in venues.order_by("id"):
        titles = [event.title for event in venue.events.all()]
        report.append({
            "venue": venue.name,
            "events": titles,
            "count": len(titles),
        })
    return report
`,
      hints: ['Does a venue have one event or many? That tells you which tool to use.', '`venue.events` is the way back from a venue to its events. The name `events` comes from `related_name` in the model.', 'Change the loop line to `Venue.objects.prefetch_related("events").order_by("id")`.'],
      tips: [[/select_related\(/, '`select_related` follows a link to **one** row. A venue has many events, so you need the other tool.'], [/prefetch_related\((?!\s*["'P])/, 'The name goes in quotes: `prefetch_related("events")`.']],
      lab: { file: 'gigs/report.py', django: true, demo: 'show(venue_report(), "venue_report()")' },
      checks: `
@check("It still lists every venue with its events")
def _():
    report = venue_report()
    eq([r["venue"] for r in report], ["Blue Room", "Harbour Hall", "The Attic", "Old Mill"])
    eq(report[0]["events"], ["Folk Night", "Open Mic"])
    eq(report[0]["count"], 2)

@check("It uses at most 2 queries")
def _():
    with queries() as q:
        venue_report()
    ok(len(q) <= 2, f"It used {len(q)} queries. Look at the SQL tab.")

@check("A new venue does not add a query")
def _():
    from gigs.models import Venue
    Venue.objects.create(name="Shed", city="Pune", capacity=5)
    with queries() as q:
        eq(len(venue_report()), 5)
    ok(len(q) <= 2, f"With one more venue it used {len(q)} queries.")
`,
      wrong: [
        { code: 'from gigs.models import Venue\n\n\ndef venue_report():\n    report = []\n    for venue in Venue.objects.order_by("id"):\n        titles = [event.title for event in venue.events.all()]\n        report.append({"venue": venue.name, "events": titles, "count": len(titles)})\n    return report\n', why: 'fewer queries, still N+1' },
        { code: 'from gigs.models import Venue\n\n\ndef venue_report():\n    report = []\n    for venue in Venue.objects.prefetch_related("events").order_by("id"):\n        titles = [event.title for event in venue.events.order_by("id")]\n        report.append({"venue": venue.name, "events": titles, "count": len(titles)})\n    return report\n', why: 'order_by asks the database again for each venue' },
      ],
      alsoRight: ['from django.db.models import Prefetch\nfrom gigs.models import Event, Venue\n\n\ndef venue_report():\n    events = Event.objects.order_by("id")\n    venues = Venue.objects.order_by("id").prefetch_related(\n        Prefetch("events", queryset=events)\n    )\n    return [\n        {"venue": v.name, "events": [e.title for e in v.events.all()], "count": v.events.count()}\n        for v in venues\n    ]\n', 'from gigs.models import Event, Venue\n\n\ndef venue_report():\n    by_venue = {}\n    for event in Event.objects.order_by("id"):\n        by_venue.setdefault(event.venue_id, []).append(event.title)\n    return [\n        {"venue": v.name, "events": by_venue.get(v.id, []), "count": len(by_venue.get(v.id, []))}\n        for v in Venue.objects.order_by("id")\n    ]\n'],
      done: 'From 9 queries to 2, and it stays at 2 as the site grows.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent added the city to an endpoint. All the tests pass.',
      pr: 'Show the venue city in the order list',
      claim: 'Adds `city` to each order. Only a small change to the output.',
      file: 'gigs/views.py',
      diff: `
 def order_list(request):
     orders = Order.objects.select_related("event").order_by("-id")[:50]
     data = [
         {
             "id": order.id,
             "event": order.event.title,
+            "city": order.event.venue.city,
         }
         for order in orders
     ]
     return JsonResponse({"orders": data})
`,
      bug: [7],
      found: 'The event is loaded, but its venue is not. So this line makes one more query for each order.',
      miss: 'That line was fine before, and it still is. Follow the dots on each line. Was every step loaded before the loop?',
      questions: [
        { ask: 'What happens on the live site?', options: [
          { text: 'The page goes from 1 query to 51', right: true, why: '50 orders, one extra trip each. It is still quick on a laptop with 3 orders, so nobody notices until it is live.' },
          { text: 'It crashes, because venue is not loaded', why: 'Django loads it for you, quietly. That is why this is easy to miss.' },
          { text: 'Nothing, `select_related` is already there', why: 'It only names `event`. The venue is one step further.' },
        ] },
        { ask: 'What is the smallest fix?', options: [
          { text: '`select_related("event__venue")`', right: true, why: 'Two underscores mean “go one step further”. It loads the event and its venue in the same query.' },
          { text: '`prefetch_related("city")`', why: '`city` is a plain field on the venue, not a related table.' },
          { text: 'Show 10 orders instead of 50', why: 'Fewer extra trips, but the same problem.' },
        ] },
      ],
      ask: 'Inside this loop, does any dot go to a row that was not loaded before?',
    },
  ],
  sources: [
    { label: 'Django 5.2: select_related', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-related' },
    { label: 'Django 5.2: prefetch_related', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#prefetch-related' },
    { label: 'Django 5.2: database access optimization', url: 'https://docs.djangoproject.com/en/5.2/topics/db/optimization/' },
  ],
} satisfies Lesson;
