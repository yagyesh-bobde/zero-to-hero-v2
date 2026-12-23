import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];
type Tone = Row['tone'];

/** Five of the events. Give the tone of each row, in this order. */
const events = (tones: Tone[] = []): Block => ({
  t: 'table', name: 'events and their city (5 of them)', cols: ['title', 'price_cents', 'city'],
  rows: [['Folk Night', '1200', 'Pune'], ['Loud Fridays', '2500', 'Goa'], ['Mill Sessions', '1500', 'Leeds'], ['Open Mic', '0', 'Pune'], ['Winter Warmup', '1000', 'Leeds']].map((cells, i) => ({ cells, tone: tones[i] })),
});
const code = (text: string): Block => ({ t: 'code', text });
const lanes = ['Worker A (2 back)', 'Worker B (1 back)'];

export default {
  id: 'orm-q-f',
  steps: [
    {
      kind: 'watch',
      title: 'How do you say “or”?',
      intro: 'Kim wants to see events that are free, **or** that are in Leeds. Either one is fine.',
      words: [['Q object', 'A test in a box. You can join boxes with “and”, “or” and “not”, and give the result to `filter`.']],
      scenes: [
        { say: 'By eye it is easy: Open Mic is free, and two events are in Leeds. Three rows should stay.', view: [events()] },
        { button: 'Try a comma', say: 'A comma means **and**. No event is free and also in Leeds. Kim gets an empty page.', view: [code('Event.objects.filter(\n    price_cents=0,\n    venue__city="Leeds",\n)'), events(['drop', 'drop', 'drop', 'drop', 'drop'])] },
        { button: 'Use Q and |', say: 'Put each test in its own `Q(...)`. The line `|` between them means **or**. Now all three stay.', view: [code('Event.objects.filter(\n    Q(price_cents=0)\n    | Q(venue__city="Leeds")\n)'), events(['drop', 'drop', 'keep', 'keep', 'keep'])] },
        { button: 'Say not', say: '`~` in front turns a test around. This one means: free, or **not** in Leeds.', view: [code('Event.objects.filter(\n    Q(price_cents=0)\n    | ~Q(venue__city="Leeds")\n)'), events(['keep', 'keep', 'drop', 'keep', 'drop'])] },
      ],
      moral: '`|` is or, `&` is and, `~` is not. **One** sign each, not two like `||` in JS.',
    },
    {
      kind: 'code',
      title: 'Build a search step by step',
      intro: 'A search box that looks in the title and in the names of the artists. The city is optional.',
      file: 'gigs/search.py',
      code: `
from django.db.models import Q
from gigs.models import Event


def search(text, city=None):
    wanted = (
        Q(title__icontains=text)
        | Q(artists__name__icontains=text)
    )
    if city:
        wanted = wanted & Q(venue__city=city)
    events = Event.objects.filter(
        wanted, is_published=True
    )
    return events.distinct().order_by("id")


print([e.title for e in search("nil")])
print([e.title for e in search("sam")])
print([e.title for e in search("sam", city="Leeds")])
`,
      js: `
// In JS you would test each item yourself
const wanted = (e) =>
  e.title.includes(text)
  || e.artists.some((a) => a.name.includes(text));

const found = events.filter(
  (e) => wanted(e) && (!city || e.city === city)
);
`,
      stops: [
        { line: [6, 9], js: [2, 4], say: 'The words are in the title, or in the name of an artist. A `Q` is a normal Python value, so you can keep it in a variable.' },
        { line: [10, 11], js: 7, say: 'Only add the city if somebody chose one. `&` means and. This is the big win of `Q`: you can build the question piece by piece.' },
        { line: [12, 14], js: [6, 8], say: 'You can mix a `Q` with normal named tests. The comma is still “and”. The `Q` has to come first.', show: "WHERE (title LIKE '%nil%' OR artist.name LIKE '%nil%')\n  AND is_published" },
        { line: 15, say: 'An event can match through two artists, so `distinct()` is needed again.' },
        { line: [18, 20], say: '“nil” finds the shows of Nila. “sam” finds Sam Rao, and with a city only the show in Leeds.' },
      ],
      lab: { file: 'gigs/search.py', django: true },
      output: "['Folk Night', 'Mill Sessions']\n['Attic Jazz', 'Winter Warmup']\n['Winter Warmup']",
      more: [{ title: 'Why not write “or”, like in the rest of Python?', text: 'Python’s `or` does not join two things. It picks one of them: the first one that counts as true. A `Q` with a test in it always counts as true, so `Q(a=1) or Q(b=2)` is only `Q(a=1)`. The second test is gone, and there is no error.' }],
    },
    {
      kind: 'fill',
      title: 'Which events need a look?',
      intro: 'Every morning, staff check events that are nearly full (5 seats or fewer) **or** not published yet. The Leeds team does its own, so leave those out.',
      template: `
from django.db.models import Q
from gigs.models import Event


def needs_a_look():
    return Event.objects.filter(
        Q(seats_left__lte=5)
        {{1}} Q(is_published=False),
        {{2}}Q(venue__city="Leeds"),
    ).order_by("id")
`,
      gaps: [
        { answer: '|', hint: 'One sign for “or”.', wrong: '&', tips: [[/^\|\|$/, 'That is JS. Here it is one line, not two.'], [/^or$/, 'Python’s `or` would keep only the first `Q`. Use the sign.'], [/^&$/, 'That means “and”: nearly full, and also not published.']] },
        { answer: '~', hint: 'One sign for “not”. It looks like a little wave.', wrong: '!', tips: [[/^!$/, 'That is JS. Python’s sign for this is a wave.'], [/^not$/, 'The word does not work on a `Q`. Use the sign.'], [/^-$/, 'Close in shape! Look for the wavy one.']] },
      ],
      lab: { file: 'gigs/staff.py', django: true, demo: 'show([{"title": e.title, "seats": e.seats_left, "published": e.is_published, "city": e.venue.city} for e in needs_a_look().select_related("venue")], "needs_a_look()")' },
      checks: `
@check("Nearly full, or not published: 3 events")
def _():
    eq([e.title for e in needs_a_look()], ["Loud Fridays", "Attic Jazz", "Secret Show"])

@check("Winter Warmup has 5 seats, but it is in Leeds, so it is left out")
def _():
    ok("Winter Warmup" not in [e.title for e in needs_a_look()], "Winter Warmup is in the list. The Leeds team does its own.")

@check("An event that is not published shows up, even with many free seats")
def _():
    from gigs.models import Event
    Event.objects.filter(title="Open Mic").update(is_published=False)
    ok("Open Mic" in [e.title for e in needs_a_look()], "Open Mic has 40 seats and is not published now. One of the two is enough.")
`,
      done: 'One list, three rules, one query. Look at the OR and the NOT in the SQL tab.',
    },
    {
      kind: 'watch',
      title: 'The old number problem',
      intro: 'Now the other letter, `F`. Folk Night has 12 seats left. In the same second, two people cancel: one gives back 2 seats, the other 1. It should become 15.',
      words: [['F expression', '`F("seats_left")` means “the value in this column, in the row, right now”. The database fills it in, not Python.']],
      scenes: [
        { say: 'Two workers, one row. Both want to add seats.', view: [{ t: 'timeline', lanes, shared: 'Row', rows: [{ lane: 0, text: 'Got a request', value: '12' }, { lane: 1, text: 'Got a request', value: '12' }] }] },
        { button: 'Both read', say: 'Each one loads the event into Python. Both now hold their own copy of the number 12.', view: [{ t: 'timeline', lanes, shared: 'Row', rows: [{ lane: 0, text: 'Read 12', value: '12' }, { lane: 1, text: 'Read 12', value: '12' }] }] },
        { button: 'Both add and save', say: 'A saves 14. B adds 1 to its **old** 12, and saves 13 on top. Two seats are gone. No error. Those seats stay empty all evening.', view: [{ t: 'timeline', lanes, shared: 'Row', rows: [{ lane: 0, text: 'Read 12', value: '12' }, { lane: 1, text: 'Read 12', value: '12' }, { lane: 0, text: 'Save 12 + 2', value: '14', tone: 'good' }, { lane: 1, text: 'Save 12 + 1', value: '13', tone: 'bad' }] }] },
        { button: 'Now with F', say: 'With `F`, Python does not send a number. It sends the sum: “whatever is in there, plus 2”. The row itself is the only place with the number.', view: [{ t: 'code', lang: 'sql', text: 'UPDATE gigs_event\nSET seats_left = seats_left + 2\nWHERE id = 1' }, { t: 'timeline', lanes, shared: 'Row', rows: [{ lane: 0, text: 'Add 2', value: '14', tone: 'good' }, { lane: 1, text: 'Add 1', value: '15', tone: 'good' }] }] },
      ],
      moral: 'Don’t read a number, change it in Python and write it back. **Let the database do the sum**, with `F`.',
    },
    {
      kind: 'code',
      title: 'F, when you save and when you filter',
      intro: '`F` works in three places: on one object, inside a filter, and on many rows at once.',
      file: 'gigs/seats.py',
      code: `
from django.db.models import F
from gigs.models import Event

folk = Event.objects.get(title="Folk Night")
folk.seats_left = F("seats_left") + 2
folk.save(update_fields=["seats_left"])

folk.refresh_from_db()
print(folk.seats_left)

quiet = Event.objects.filter(
    seats_left__gt=F("venue__capacity") / 2
)
print([e.title for e in quiet.order_by("id")])

changed = quiet.update(
    price_cents=F("price_cents") + 100
)
print("changed", changed, "events")
`,
      stops: [
        { line: 5, say: 'This is not a number. It is a little recipe: “the column, plus 2”.' },
        { line: 6, say: 'The recipe goes into the UPDATE. `update_fields` writes only this column, so old copies of the other fields don’t overwrite anything.', show: 'UPDATE ... SET seats_left = seats_left + 2 WHERE id = 1' },
        { line: [8, 9], say: 'Python still holds the recipe, not the answer. A second `save()` would add 2 **again**. So read the row again with `refresh_from_db()`. Since Django 6.0, `save()` does this for you on SQLite and Postgres.', show: 'folk.seats_left = 14' },
        { line: [11, 13], say: '`F` in a filter compares two columns: more seats left than half of what the venue can hold. A plain `filter` only compares with a value from Python.', show: 'WHERE seats_left > capacity / 2' },
        { line: [16, 18], say: '`update` changes all matching rows in one query. Each row uses **its own** price. It gives back how many rows it matched.', show: 'Open Mic: 0 becomes 100\nMill Sessions: 1500 becomes 1600' },
      ],
      lab: { file: 'gigs/seats.py', django: true },
      output: "14\n['Secret Show', 'Mill Sessions', 'Open Mic']\nchanged 3 events",
      more: [{ title: 'Two limits of update()', text: '`update()` goes straight to the database. It does not call your own `save()` method, and it does not touch `auto_now` fields. And in an update, `F` can only use columns of the same table. `F("venue__capacity")` works in a filter, but not as a new value.' }],
    },
    {
      kind: 'guess',
      title: 'Look closely at the signs',
      questions: [
        { ask: 'You want free events or events in Leeds. What does this find?', code: 'Event.objects.filter(\n    Q(price_cents=0)\n    or Q(venue__city="Leeds")\n)', options: [
          { text: 'Free events and events in Leeds', why: 'That needs `|`. The word `or` does something else in Python.' },
          { text: 'Only the free events', right: true, why: 'Python’s `or` gives back the first `Q` and forgets the second one. There is no error, the list is only too short.' },
          { text: 'Nothing, it raises a SyntaxError', why: '`or` is allowed between any two values, so Python does not complain.' },
        ] },
        { ask: 'Which events still have every seat free? Somebody forgot something here.', code: 'list(Event.objects.filter(\n    seats_left="venue__capacity"\n))', options: [
          { text: 'It works, Django sees that this is a column', why: 'A text is only a text. Django can’t know that you mean a column.' },
          { text: 'An error: it wanted a number and got text', right: true, why: 'Django tries to compare `seats_left` with the words “venue__capacity”. Wrap it: `F("venue__capacity")`.' },
          { text: 'It gives all events', why: 'The test is not skipped. It fails with a ValueError.' },
        ] },
        { ask: 'How many queries does this need for 500 events?', code: 'Event.objects.update(\n    price_cents=F("price_cents") + 100\n)', options: [
          { text: '1', right: true, why: 'One UPDATE for the whole table. With a loop and `save()` it would be 501.' },
          { text: '500, one for each event', why: 'That is what a loop with `save()` does. `update` sends one sentence for all rows.' },
          { text: '2: read the prices, then write them', why: 'With `F`, nobody needs to read. The database already has the prices.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Raise the prices in one city',
      intro: 'Venues in one city now cost more. Write `raise_prices(city, extra_cents)`. Add the extra to every event there, but keep free events free. Do it in **one** query.',
      starter: `
from django.db.models import F
from gigs.models import Event


def raise_prices(city, extra_cents):
    # Return how many events got a new price.
    changed = 0
    for event in Event.objects.filter(venue__city=city):
        event.price_cents = event.price_cents + extra_cents
        event.save()
        changed += 1
    return changed
`,
      answer: `
from django.db.models import F
from gigs.models import Event


def raise_prices(city, extra_cents):
    return (
        Event.objects
        .filter(venue__city=city, price_cents__gt=0)
        .update(price_cents=F("price_cents") + extra_cents)
    )
`,
      hints: ['No loop. First choose the rows with `filter`, then change them all with `update`.', 'Free events have a price of 0. Keep only events with `price_cents__gt=0`.', '`update` gives back the number of rows, so you can return it: `return Event.objects.filter(...).update(price_cents=F("price_cents") + extra_cents)`.'],
      tips: [[/F\(\s*price_cents\s*\)/, 'The name of the column goes in quotes: `F("price_cents")`.'], [/price_cents\s*\+=/, 'You can’t use `+=` inside `update`. Write `price_cents=F("price_cents") + extra_cents`.']],
      lab: { file: 'gigs/prices.py', django: true, demo: 'def prices():\n    return [{"title": e.title, "price_cents": e.price_cents} for e in Event.objects.filter(venue__city="Pune").order_by("id")]\n\nshow(prices(), "Pune, before")\nprint("changed:", raise_prices("Pune", 200))\nshow(prices(), "Pune, after")' },
      checks: `
from gigs.models import Event

def price(title):
    return Event.objects.get(title=title).price_cents

@check("Prices in Pune go up by 200")
def _():
    raise_prices("Pune", 200)
    eq([price("Folk Night"), price("Attic Jazz"), price("Secret Show")], [1400, 1100, 3200])

@check("Open Mic was free, and still is")
def _():
    raise_prices("Pune", 200)
    ok(price("Open Mic") == 0, f"Open Mic costs {price('Open Mic')} now. Free events should stay free.")

@check("Other cities keep their prices")
def _():
    raise_prices("Pune", 200)
    eq([price("Loud Fridays"), price("Mill Sessions")], [2500, 1500])

@check("It says how many events changed")
def _():
    eq(raise_prices("Pune", 200), 3)
    eq(raise_prices("Oslo", 200), 0)

@check("It uses one query")
def _():
    with queries() as q:
        raise_prices("Pune", 200)
    ok(len(q) == 1, f"It used {len(q)} queries. Let one update() do all the rows.")
`,
      wrong: [
        { code: 'from django.db.models import F\nfrom gigs.models import Event\n\n\ndef raise_prices(city, extra_cents):\n    return Event.objects.filter(venue__city=city).update(price_cents=F("price_cents") + extra_cents)\n', why: 'free events are not free any more' },
        { code: 'from django.db.models import F\nfrom gigs.models import Event\n\n\ndef raise_prices(city, extra_cents):\n    changed = 0\n    for event in Event.objects.filter(venue__city=city, price_cents__gt=0):\n        event.price_cents = F("price_cents") + extra_cents\n        event.save()\n        changed += 1\n    return changed\n', why: 'one query for each event' },
        { code: 'from django.db.models import F\nfrom gigs.models import Event\n\n\ndef raise_prices(city, extra_cents):\n    Event.objects.filter(venue__city=city, price_cents__gt=0).update(price_cents=F("price_cents") + extra_cents)\n', why: 'does not return the number' },
      ],
      alsoRight: [
        'from django.db.models import F\nfrom gigs.models import Event\n\n\ndef raise_prices(city, extra_cents):\n    events = Event.objects.filter(venue__city=city).exclude(price_cents=0)\n    changed = events.update(price_cents=extra_cents + F("price_cents"))\n    return changed\n',
        'from django.db.models import F, Q\nfrom gigs.models import Event\n\n\ndef raise_prices(city, extra_cents):\n    paid = Q(venue__city=city) & ~Q(price_cents=0)\n    return Event.objects.filter(paid).update(price_cents=F("price_cents") + extra_cents)\n',
      ],
      done: 'One sentence to the database, and every row does its own sum. Nobody can slip in between a read and a save, because there is no read.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'People asked to search by city too. The site has a Secret Show in Pune that is not published yet.',
      pr: 'Search also by city',
      claim: 'Typing a city in the search box now finds the events there. Only published events are shown, as before.',
      file: 'gigs/search.py',
      diff: `
 def search(text):
     return Event.objects.filter(
         Q(is_published=True)
         & Q(title__icontains=text)
+        | Q(venue__city__icontains=text)
     ).order_by("starts_at")
`,
      bug: [5],
      found: '`&` binds tighter than `|`, like times before plus. So this means: (published **and** title fits) **or** city fits. The city part skips the check for published.',
      miss: 'That line was fine on its own. Put brackets around the parts that belong together. Which test is outside?',
      questions: [
        { ask: 'Somebody types “pune”. What do they see?', options: [
          { text: 'All published events in Pune', why: 'That is what the PR says. But the test for “published” belongs only to the title part.' },
          { text: 'All events in Pune, also the Secret Show', right: true, why: 'The surprise is out before the band could announce it.' },
          { text: 'Nothing, no title has “pune” in it', why: 'The city part is enough to let an event in.' },
        ] },
        { ask: 'What is the clearest fix?', options: [
          { text: 'Brackets around the two parts joined with `|`', right: true, why: '`Q(is_published=True) & (Q(title...) | Q(venue...))`. Now “published” counts for both.' },
          { text: 'Change `|` to `&`', why: 'Then the word must be in the title and in the city. Almost nothing fits.' },
          { text: 'Move the new line to the top', why: 'The order does not matter. `&` still goes first.' },
        ] },
      ],
      ask: 'When I see `&` and `|` together: where are the brackets, and which rule could be skipped?',
    },
  ],
  simulated: 'The two workers in “The old number problem” are a drawing. All the code you run here is real Django with a real SQLite database.',
  sources: [
    { label: 'Django 5.2: Q objects', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#complex-lookups-with-q-objects' },
    { label: 'Django 5.2: F() expressions', url: 'https://docs.djangoproject.com/en/5.2/ref/models/expressions/#f-expressions' },
    { label: 'Django 5.2: update many rows at once', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#updating-multiple-objects-at-once' },
    { label: 'Django 5.2: refresh_from_db', url: 'https://docs.djangoproject.com/en/5.2/ref/models/instances/#refreshing-objects-from-database' },
    { label: 'Django 6.0 release notes: refresh after save', url: 'https://docs.djangoproject.com/en/6.0/releases/6.0/#models' },
  ],
} satisfies Lesson;
