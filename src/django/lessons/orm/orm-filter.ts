import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];
type Tone = Row['tone'];

/** Five of the events. Give the tone of each row, in this order. */
const events = (tones: Tone[] = []): Block => ({
  t: 'table', name: 'gigs_event (5 of them)', cols: ['title', 'price_cents', 'venue_id'],
  rows: [['Folk Night', '1200', '1'], ['Loud Fridays', '2500', '2'], ['Paper Boats Live', '1800', '2'], ['Attic Jazz', '900', '3'], ['Open Mic', '0', '1']].map((cells, i) => ({ cells, tone: tones[i] })),
});
const code = (text: string): Block => ({ t: 'code', text });
const chloe = (tones: Tone[] = []): Block => ({
  t: 'table', name: 'Chloe’s orders', cols: ['id', 'event', 'status'],
  rows: [['5', 'Loud Fridays', 'cancelled'], ['6', 'Paper Boats Live', 'paid']].map((cells, i) => ({ cells, tone: tones[i] })),
});

export default {
  id: 'orm-filter',
  steps: [
    {
      kind: 'watch',
      title: 'Keep the rows that pass the test',
      intro: 'You know `WHERE` from SQL. In Django you write the same tests as named arguments. Rows that fail are crossed out.',
      words: [['Lookup', 'The part after two underscores that says **how** to compare, like `__lte` in `price_cents__lte=1000`.']],
      scenes: [
        { say: 'Five concerts. The venue is only a number here. Venue 1 is Blue Room, in Pune.', view: [events()] },
        { button: 'Cheap ones', say: 'Python has no way to pass `price <= 1000` into a function. So Django puts the comparison in the name: `lte` means “less than or equal”.', view: [code('Event.objects.filter(price_cents__lte=1000)'), events(['drop', 'drop', 'drop', 'keep', 'keep'])] },
        { button: 'Two tests at once', say: 'A comma means **and**. `gt` is “greater than”. So: more than 0, and at most 1000.', view: [code('Event.objects.filter(\n    price_cents__lte=1000,\n    price_cents__gt=0,\n)'), events(['drop', 'drop', 'drop', 'keep', 'drop'])] },
        { button: 'Turn it around', say: '`exclude` is the opposite. It throws out the rows that pass the test, and keeps the rest.', view: [code('Event.objects.exclude(price_cents=0)'), events(['keep', 'keep', 'keep', 'keep', 'drop'])] },
        { button: 'Test a column next door', say: 'The city is in the venue table. Two underscores also mean “follow this link”. Django writes the JOIN for you.', view: [code('Event.objects.filter(venue__city="Goa")'), { t: 'code', lang: 'sql', text: "SELECT ... FROM gigs_event\nJOIN gigs_venue\n  ON gigs_event.venue_id\n  = gigs_venue.id\nWHERE gigs_venue.city = 'Goa'" }, events(['drop', 'keep', 'keep', 'drop', 'drop'])] },
      ],
      moral: 'Read it from left to right: **field, then `__`, then either the next table or the way to compare**. `venue__city__in=[...]` does both.',
    },
    {
      kind: 'code',
      title: 'The lookups you will meet every week',
      intro: 'Each function call prints the titles that are left. Try to guess the list before you step to the next line.',
      file: 'gigs/search.py',
      code: `
from datetime import date
from gigs.models import Event


def titles(**tests):
    events = Event.objects.filter(**tests)
    print([e.title for e in events.order_by("id")])


titles(title__icontains="night")
titles(price_cents__range=(900, 1200))
titles(venue__city__in=["Goa", "Leeds"])
titles(starts_at__date=date(2030, 5, 3))
titles(starts_at__year=2024)
titles(artists__isnull=True)
`,
      stops: [
        { line: [5, 7], say: 'A tiny helper. `**tests` takes any named arguments and hands them on to `filter`, so each line below is one filter.' },
        { line: 10, say: '`contains` looks for a piece of text. The `i` in front means “ignore big and small letters”. A plain `title="folk night"` would find nothing, because of the capitals.', show: "WHERE title LIKE '%night%'  (SQLite. Postgres writes it differently)" },
        { line: 11, say: 'Between two values. Both ends count, so 900 and 1200 are in.', show: 'WHERE price_cents BETWEEN 900 AND 1200' },
        { line: 12, say: 'One of these. First it follows the link to the venue, then it compares the city.', show: "WHERE venue.city IN ('Goa', 'Leeds')" },
        { line: [13, 14], say: '`starts_at` holds a day **and** a time. `__date` compares only the day, `__year` only the year. Without `__date` you would have to match the exact second.' },
        { line: 15, say: '`isnull=True` finds “nothing there”. Here: events with no artist linked yet.', show: 'WHERE artist_id IS NULL' },
      ],
      lab: { file: 'gigs/search.py', django: true },
      output: "['Folk Night']\n['Folk Night', 'Attic Jazz', 'Winter Warmup']\n['Loud Fridays', 'Paper Boats Live', 'Mill Sessions', 'Winter Warmup']\n['Folk Night']\n['Winter Warmup']\n['Open Mic']",
      more: [{ title: 'Which day is it, and where?', text: '`__date` uses the time zone of your site, from `TIME_ZONE` in the settings. A show at 11 in the evening in Pune can be a different day in London. If a “today” list is off by one day, look there first.' }],
    },
    {
      kind: 'fill',
      title: 'Find a night out in one city',
      intro: 'The app asks for events in a city, up to a price, and not sold out. An event that costs exactly the top price is fine.',
      template: `
from gigs.models import Event


def night_out(city, max_price):
    return (
        Event.objects
        .filter(price_cents__{{1}}=max_price)
        .filter({{2}}=city)
        .{{3}}(seats_left=0)
        .order_by("starts_at")
    )
`,
      gaps: [
        { answer: 'lte', hint: 'Less than, or equal. Three letters.', wrong: 'lt', tips: [[/^lt$/, 'Almost. Then an event that costs exactly the top price is missing.'], [/[<=]/, 'Django writes the comparison in letters.'], [/^gte?$/, 'That is “greater than”. We want the cheaper ones.']] },
        { answer: 'venue__city', hint: 'The city is not in the event. Go to the venue first, with two underscores.', wrong: 'city', tips: [[/^city$/, 'An event has no city. Its venue does.'], [/\./, 'In JS you would use a dot. Here it is two underscores.'], [/^venue_city$/, 'Two underscores, not one.']] },
        { answer: 'exclude', hint: 'The opposite of `filter`: leave these rows out.', wrong: 'filter', tips: [[/^filter$/, 'That keeps **only** the sold-out ones.'], [/^(not|remove|without)$/, 'Django has one word for this. You saw it in the first step.']] },
      ],
      lab: { file: 'gigs/search.py', django: true, demo: 'show([{"title": e.title, "price": e.price_cents, "seats": e.seats_left} for e in night_out("Pune", 1200)], "Pune, up to 1200")\nshow([{"title": e.title, "price": e.price_cents, "seats": e.seats_left} for e in night_out("Goa", 3000)], "Goa, up to 3000")' },
      checks: `
@check("Pune, up to 1200: also the event that costs exactly 1200")
def _():
    eq([e.title for e in night_out("Pune", 1200)], ["Folk Night", "Attic Jazz", "Open Mic"])

@check("Goa: the sold-out Loud Fridays is left out")
def _():
    eq([e.title for e in night_out("Goa", 3000)], ["Paper Boats Live"])

@check("A city with no events gives an empty list")
def _():
    eq(list(night_out("Oslo", 3000)), [])
`,
      done: 'You can chain `filter` and `exclude` as long as you like. It is still one query. Check the SQL tab.',
    },
    {
      kind: 'watch',
      title: 'When one row has many partners',
      intro: 'So far each event had **one** venue. Artists and orders are different: there can be many. Two things can surprise you there.',
      scenes: [
        { say: 'Which published events have an indie or a folk artist? The join makes one row for each matching artist. Mill Sessions has two, so it is there twice.', view: [code('Event.objects.filter(\n    is_published=True,\n    artists__genre__in=["indie", "folk"],\n)'), { t: 'table', name: 'after the join', cols: ['event', 'artist', 'genre'], rows: [{ cells: ['Folk Night', 'Nila', 'folk'] }, { cells: ['Paper Boats Live', 'The Paper Boats', 'indie'] }, { cells: ['Mill Sessions', 'The Paper Boats', 'indie'], tone: 'changed' }, { cells: ['Mill Sessions', 'Nila', 'folk'], tone: 'changed' }] }] },
        { button: 'Look at the app', say: 'People see the same concert two times. `.distinct()` tells the database: drop rows that are the same.', view: [{ t: 'compare', sides: [{ title: 'Without distinct', tone: 'bad', blocks: [{ t: 'screen', title: 'Folk and indie', lines: ['Folk Night', 'Paper Boats Live', 'Mill Sessions', 'Mill Sessions'] }] }, { title: 'With .distinct()', tone: 'good', blocks: [{ t: 'screen', title: 'Folk and indie', lines: ['Folk Night', 'Paper Boats Live', 'Mill Sessions'] }] }] }] },
        { button: 'A new question', say: 'Second surprise. Who **cancelled** an order for **Paper Boats Live**? Look at Chloe. She cancelled Loud Fridays, and paid for Paper Boats Live. The right answer is: not Chloe.', view: [chloe()] },
        { button: 'Two filters', say: 'With two `filter` calls, each one looks through her orders again. Is there **an** order for Paper Boats? Yes, 6. Is there **a** cancelled order? Yes, 5. So Chloe is found. Wrong!', view: [code('Customer.objects.filter(\n    orders__event__title="Paper Boats Live"\n).filter(\n    orders__status="cancelled"\n)'), chloe(['changed', 'changed']), { t: 'out', title: 'Found', tone: 'bad', text: 'Chloe' }] },
        { button: 'One filter', say: 'Put both tests in **one** `filter`, and the same order must pass both. No order of Chloe does. Nobody is found, and that is right.', view: [code('Customer.objects.filter(\n    orders__event__title="Paper Boats Live",\n    orders__status="cancelled",\n)'), chloe(['drop', 'drop']), { t: 'out', title: 'Found', tone: 'good', text: '(nobody)' }] },
      ],
      moral: 'Across a link to many rows: add `.distinct()` when things show up twice, and put tests about **the same** partner in **one** `filter`.',
    },
    {
      kind: 'guess',
      title: 'Which rows come back?',
      questions: [
        { ask: 'There is a typing slip in the field name. What happens?', code: 'list(Event.objects.filter(titel__icontains="jazz"))', options: [
          { text: 'An empty list, no event has a `titel`', why: 'That is how JS would act, with `undefined`. Django is stricter.' },
          { text: 'A `FieldError` that lists the names you can use', right: true, why: 'Django checks the names. The error says “Choices are: artists, extras, id...”. Read it, the right name is in there.' },
          { text: 'All events, the unknown test is skipped', why: 'That would be dangerous, and Django does not do it.' },
        ] },
        { ask: 'You want events that cost more than 1000, and you write this. What happens?', code: 'Event.objects.filter(price_cents > 1000)', options: [
          { text: 'It works like in SQL', why: 'Python works out `price_cents > 1000` first, before Django sees anything.' },
          { text: 'A NameError, Python does not know `price_cents`', right: true, why: 'There is no variable with that name. The test has to be a named argument: `price_cents__gt=1000`.' },
          { text: 'It gives the events that cost exactly 1000', why: 'It never gets as far as the database.' },
        ] },
        { ask: 'Remember Chloe: she cancelled Loud Fridays and paid for Paper Boats Live. Is she in this list?', code: 'Customer.objects.exclude(\n    orders__event__title="Paper Boats Live",\n    orders__status="cancelled",\n)', options: [
          { text: 'Yes, no order of hers fits both tests', why: 'That is how one `filter` would think. `exclude` does **not** work the same way here.' },
          { text: 'No, she is left out', right: true, why: 'In `exclude`, each test may match a different order. The Django docs warn about this. First find the bad orders in their own query, then exclude those.' },
          { text: 'It raises an error, two tests are not allowed', why: 'It runs without a word. That is why it is worth knowing.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Search by genre',
      intro: 'Write `find_events(genres, max_price)`. People tick a few genres and pick a top price. Each event shows up once, and secret shows stay secret.',
      starter: `
from gigs.models import Event


def find_events(genres, max_price):
    # genres is a list, like ["folk", "indie"]
    # - only published events
    # - at least one artist has one of the genres
    # - costs max_price or less
    # - each event only once, the soonest first
    return Event.objects.all()
`,
      answer: `
from gigs.models import Event


def find_events(genres, max_price):
    return (
        Event.objects
        .filter(
            is_published=True,
            artists__genre__in=genres,
            price_cents__lte=max_price,
        )
        .distinct()
        .order_by("starts_at")
    )
`,
      hints: ['Three tests go into `filter`. The genre is a column of the artist, so follow the link first.', '“One of these” is the lookup `in`: `artists__genre__in=genres`. “Or less” is `lte`.', 'An event with two matching artists comes back twice. Add `.distinct()`, and end with `.order_by("starts_at")`.'],
      tips: [[/genre__in\s*=\s*\[\s*genres\s*\]/, '`genres` is already a list. No extra brackets.'], [/filter\([^)]*(<=|>=|<|>)/, 'Python can’t pass `<=` into `filter`. Write it as a name: `price_cents__lte=max_price`.']],
      lab: { file: 'gigs/search.py', django: true, demo: 'def small(events):\n    return [{"title": e.title, "starts_at": e.starts_at, "price": e.price_cents} for e in events]\n\nshow(small(find_events(["folk", "indie"], 2000)), "folk or indie, up to 2000")\nshow(small(find_events(["jazz"], 900)), "jazz, up to 900")' },
      checks: `
def titles(*args):
    return [e.title for e in find_events(*args)]

@check("Folk or indie: three events")
def _():
    eq(sorted(set(titles(["folk", "indie"], 2000))), ["Folk Night", "Mill Sessions", "Paper Boats Live"])

@check("Mill Sessions has two matching artists, but is listed once")
def _():
    count = titles(["folk", "indie"], 2000).count("Mill Sessions")
    ok(count == 1, f"Mill Sessions is in the list {count} times.")

@check("The Secret Show stays secret")
def _():
    ok("Secret Show" not in titles(["folk", "jazz"], 5000), "The Secret Show is not published yet, but people can find it.")

@check("An event that costs exactly the top price is in")
def _():
    ok("Attic Jazz" in titles(["jazz"], 900), "Attic Jazz costs 900 and the top price is 900. It should be in the list.")
    ok("Attic Jazz" not in titles(["jazz"], 899), "Attic Jazz costs 900, but the top price was 899.")

@check("The soonest event comes first")
def _():
    eq(titles(["folk", "indie", "electronic"], 3000), ["Folk Night", "Loud Fridays", "Paper Boats Live", "Mill Sessions"])
`,
      wrong: [
        { code: 'from gigs.models import Event\n\n\ndef find_events(genres, max_price):\n    return Event.objects.filter(\n        is_published=True,\n        artists__genre__in=genres,\n        price_cents__lte=max_price,\n    ).order_by("starts_at")\n', why: 'no distinct, so Mill Sessions is there twice' },
        { code: 'from gigs.models import Event\n\n\ndef find_events(genres, max_price):\n    return Event.objects.filter(\n        artists__genre__in=genres,\n        price_cents__lte=max_price,\n    ).distinct().order_by("starts_at")\n', why: 'shows events that are not published' },
        { code: 'from gigs.models import Event\n\n\ndef find_events(genres, max_price):\n    return Event.objects.filter(\n        is_published=True,\n        artists__genre__in=genres,\n        price_cents__lt=max_price,\n    ).distinct().order_by("starts_at")\n', why: 'the event at exactly the top price is missing' },
      ],
      alsoRight: [
        'from gigs.models import Artist, Event\n\n\ndef find_events(genres, max_price):\n    artists = Artist.objects.filter(genre__in=genres)\n    events = Event.objects.filter(is_published=True).exclude(price_cents__gt=max_price)\n    return events.filter(artists__in=artists).order_by("starts_at", "id").distinct()\n',
        'from gigs.models import Event\n\n\ndef find_events(genres, max_price):\n    ids = set(Event.objects.filter(artists__genre__in=genres).values_list("id", flat=True))\n    return Event.objects.filter(id__in=ids, is_published=True, price_cents__lte=max_price).order_by("starts_at")\n',
      ],
      done: 'A real search, across three tables, in one query. The word to remember is `distinct`.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Paper Boats Live had a problem, and the people who cancelled get a letter about their refund. The page used to list orders. Now it needs customers.',
      pr: 'Refund letter: list customers instead of orders',
      claim: 'Returns the customers who cancelled an order for this event. Each customer once.',
      file: 'gigs/refunds.py',
      diff: `
 def refund_letter_list(event_id):
-    return Order.objects.filter(
-        event_id=event_id,
-        status="cancelled",
-    )
+    return (
+        Customer.objects
+        .filter(orders__event_id=event_id)
+        .filter(orders__status="cancelled")
+        .distinct()
+    )
`,
      bug: [9, 8],
      found: 'Two separate filters. It finds people who have **an** order for this event, and **some** cancelled order, maybe for another event.',
      miss: 'That line is fine by itself. Think of a customer with two orders. Does the same order have to pass both tests?',
      questions: [
        { ask: 'Chloe cancelled Loud Fridays, and has a paid ticket for Paper Boats Live. What does she get?', options: [
          { text: 'A refund letter for a show she is still going to', right: true, why: 'One of her orders passes the first filter, and another one passes the second.' },
          { text: 'Nothing, her Paper Boats order is paid', why: 'It should be so. But the second filter looks at **all** her orders again, and finds the cancelled one.' },
          { text: 'Two letters, because she has two orders', why: '`distinct()` takes care of that. The trouble is that she is in the list at all.' },
        ] },
        { ask: 'What is the fix?', options: [
          { text: 'Put both tests in one `filter(...)`', right: true, why: 'Inside one `filter`, the same order must pass both tests.' },
          { text: 'Swap the two filters', why: 'The order does not matter. Each still looks for its own order.' },
          { text: 'Remove `.distinct()`', why: 'Then some people are listed twice, and Chloe is still there.' },
        ] },
      ],
      ask: 'Do these tests have to be true for the **same** related row? Then they belong in one `filter`.',
    },
  ],
  sources: [
    { label: 'Django 5.2: field lookups', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#field-lookups' },
    { label: 'Django 5.2: all lookups, one by one', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#field-lookups' },
    { label: 'Django 5.2: tests on links to many rows', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#spanning-multi-valued-relationships' },
    { label: 'Django 5.2: distinct', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#distinct' },
  ],
} satisfies Lesson;
