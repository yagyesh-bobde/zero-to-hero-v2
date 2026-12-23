import type { Lesson } from '../../types';

export default {
  id: 'orm-json',
  steps: [
    {
      kind: 'watch',
      title: 'A column that holds loose labels',
      intro: 'Every show has a date and a price. But some also have an age limit, some have tags, one has seats. Where do you put things that only a few rows have?',
      words: [['JSONField', 'A column that holds a whole piece of JSON: a dict or a list, with anything JSON allows inside.']],
      scenes: [
        { say: 'One way: a column for each label. Most boxes stay empty, and every new label needs a migration.', view: [{ t: 'table', name: 'event', cols: ['title', 'age', 'seated', 'tags'], rows: [{ cells: ['Attic Jazz', 'all', 'yes', 'jazz'] }, { cells: ['Open Mic', 'all', '', ''] }, { cells: ['Secret Show', '', '', ''] }] }] },
        { button: 'Use one JSON column', say: 'Our events have a JSONField called `extras`. Each row keeps only the labels it needs.', view: [{ t: 'table', name: 'event', cols: ['title', 'extras'], rows: [{ cells: ['Attic Jazz', '{"age": "all", "seated": true, "tags": ["jazz"]}'] }, { cells: ['Open Mic', '{"age": "all"}'] }, { cells: ['Secret Show', '{}'] }] }] },
        { button: 'Read one in Python', say: 'In Python it is a normal dict. Django turns the JSON into Python data when it loads the row.', view: [{ t: 'code', text: 'event.extras["age"]\nevent.extras.get("parking")' }, { t: 'out', title: 'You get', text: '"all"\nNone' }] },
        { button: 'Someone makes a typo', say: 'Here is the price of that freedom. Nobody checks the labels. `"agee"` gets saved, and the 18+ sign is missing at the door.', view: [{ t: 'compare', sides: [{ title: 'Real column', tone: 'good', blocks: [{ t: 'code', text: 'Event(agee="18+")' }, { t: 'out', title: 'Python says', text: 'TypeError', tone: 'bad' }] }, { title: 'JSONField', tone: 'bad', blocks: [{ t: 'code', text: 'event.extras["agee"] = "18+"' }, { t: 'out', title: 'Python says', text: 'nothing. Saved.' }] }] }] },
      ],
      moral: 'JSON is good for **loose labels that differ from row to row**. If every row has it, or money or safety depends on it, use a real column.',
    },
    {
      kind: 'code',
      title: 'Search inside the JSON',
      intro: 'You can filter on a key inside the JSON. You already know the sign for it: two underscores.',
      file: 'gigs/labels.py',
      code: `
from gigs.models import Event

jazz = Event.objects.get(title="Attic Jazz")
print(jazz.extras["tags"][0], jazz.extras.get("parking"))


def titles(**lookup):
    rows = Event.objects.filter(**lookup).order_by("id")
    return [event.title for event in rows]


print(titles(extras__age="18+"))
print(titles(extras__seated=True))
print(titles(extras__tags__0="indie"))
print(titles(extras__has_key="seated"))

jazz.extras["parking"] = "street"
jazz.save(update_fields=["extras"])
print(titles(extras__parking="street"))
`,
      js: `
const extras = event.extras;
extras.tags[0];
extras.parking;       // undefined

events.filter(
  (e) => e.extras.age === "18+",
);
events.filter(
  (e) => e.extras.tags?.[0] === "indie",
);
events.filter((e) => "seated" in e.extras);

extras.parking = "street";
await save(event);
`,
      stops: [
        { line: [3, 4], js: [1, 3], say: 'A plain dict. So the rules for dicts count: `["parking"]` would raise a `KeyError`, and `.get("parking")` gives `None`.', show: 'jazz.extras["tags"] = ["jazz", "acoustic"]' },
        { line: [7, 9], say: 'A small helper, so we can try many filters. `**lookup` takes any named arguments and hands them on to `filter`.' },
        { line: 12, js: [5, 7], say: '`extras__age` means “the key `age` inside `extras`”. The database looks inside the JSON for you.' },
        { line: 13, say: '`True` finds the JSON `true`. Use the real type, not the text `"true"`. SQLite mixes those two up, but Postgres does not, and there you would find nothing.' },
        { line: 14, js: [8, 10], say: 'A number is a place in a list. This is `extras["tags"][0]`: the first tag.' },
        { line: 15, js: 11, say: '`has_key` asks if the key is there at all, whatever its value. Mill Sessions has `"seated": false`, and it is found too.' },
        { line: [17, 18], js: [13, 14], say: 'Change the dict, then save. Careful: Django writes the **whole** JSON back, not only the new key. That matters later in this lesson.' },
      ],
      lab: { file: 'gigs/labels.py', django: true },
      output: `
jazz None
['Loud Fridays']
['Attic Jazz']
['Paper Boats Live', 'Mill Sessions']
['Attic Jazz', 'Mill Sessions']
['Attic Jazz']
`,
      more: [
        { title: 'contains works on Postgres, not here', text: 'On Postgres you can ask `extras__contains={"age": "all"}`, or “does the list of tags have jazz?”. SQLite, which runs in this page, can’t do that: Django raises a `NotSupportedError`. If your tests run on SQLite and the live site on Postgres, you will meet this one.', code: 'Event.objects.filter(extras__tags__contains=["jazz"])' },
        { title: 'A typo in a filter is silent too', text: '`extras__agee="18+"` is a fine question to Django: “the key agee”. No row has it, so you get an empty list, not an error.' },
      ],
    },
    {
      kind: 'watch',
      title: 'Three kinds of “nothing”',
      intro: 'Someone asks: which shows have no age label? With JSON, “no label” can look three different ways.',
      scenes: [
        { say: 'Say three shows look like this. None of them tells the door staff an age. But look at the JSON.', view: [{ t: 'table', name: 'event', cols: ['title', 'extras'], rows: [{ cells: ['Secret Show', '{}'] }, { cells: ['Open Mic', '{"age": null}'] }, { cells: ['Mill Sessions', '{"age": ""}'] }] }] },
        { button: 'Python looks', say: 'In Python they feel almost the same. `.get("age")` gives `None`, `None` and `""`. All three are falsy.', view: [{ t: 'vars', items: [{ name: 'Secret Show', value: 'None' }, { name: 'Open Mic', value: 'None' }, { name: 'Mill Sessions', value: '""' }] }] },
        { button: 'Ask: is the key missing?', say: 'The database sees a difference. `extras__age__isnull=True` finds only rows where the key is **not there**.', view: [{ t: 'code', text: 'filter(extras__age__isnull=True)' }, { t: 'stack', name: 'found', items: [{ text: 'Secret Show', tone: 'good' }] }] },
        { button: 'Ask: is it null?', say: '`extras__age=None` finds only rows where the key is there and holds JSON `null`.', view: [{ t: 'code', text: 'filter(extras__age=None)' }, { t: 'stack', name: 'found', items: [{ text: 'Open Mic', tone: 'good' }] }] },
        { button: 'Ask: is it empty text?', say: 'And the empty text is a third thing. To catch all of them, you must ask for all three.', view: [{ t: 'code', text: 'filter(extras__age="")' }, { t: 'stack', name: 'found', items: [{ text: 'Mill Sessions', tone: 'good' }] }] },
      ],
      moral: 'Missing, `null` and `""` are three different things to the database. **Decide on one way to say “nothing”**. Leaving the key out is a good one.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Back to our real data. Loud Fridays is 18+. Mill Sessions and Secret Show have no `age` key at all.',
      questions: [
        { ask: 'The family page should hide 18+ shows. What about Mill Sessions?', code: 'Event.objects.exclude(\n    extras__age="18+",\n)', options: [
          { text: 'It is shown, because it is not 18+', why: 'That is how JS would see it. But to SQL, a missing value compared with “18+” is not true and not false. It is “unknown”.' },
          { text: 'It is hidden too', right: true, why: 'Unknown rows are left out, also by `exclude`. The Django docs warn about this for JSON keys. To keep them, write `filter(~Q(extras__age="18+") | Q(extras__age__isnull=True))`.' },
          { text: 'You get a KeyError', why: 'Only a Python dict raises that. The database quietly leaves the row out.' },
        ] },
        { ask: 'A model has `labels = models.JSONField(default={})`. What is wrong with it?', options: [
          { text: 'Nothing, a new row starts empty', why: 'The first one does. But look at who else gets that same dict.' },
          { text: 'JSONField can’t have a default', why: 'It can. It only has to be a function that makes a new value each time.' },
          { text: 'All new objects share one dict', right: true, why: 'It is the “mutable default” trap from Python functions. A label you add to one show appears on the next new one. Write `default=dict`, without brackets.' },
        ] },
        { ask: 'Which of these belongs in a JSONField?', options: [
          { text: 'The price of the ticket', why: 'Every show has one, you add prices up, and a typo costs money. Real column.' },
          { text: 'Odd notes from the venue, like “bring a coat”', right: true, why: 'Few rows have them, they differ each time, and nothing breaks if one is missing.' },
          { text: 'How many seats are left', why: 'Two buyers change it at the same moment. A real column can count safely with `F()`. A key in a JSON dict that you load and save can’t.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Notes from the venue',
      intro: 'Each venue fills in a small form with different answers. Store the answers as JSON, and find the venues a wheelchair can enter.',
      template: `
from django.db import models

class VenueForm(models.Model):
    venue = models.ForeignKey("gigs.Venue", models.CASCADE)
    answers = models.JSONField(default={{1}})


def with_ramp():
    return VenueForm.objects.filter(answers__{{2}}={{3}})


def told_us_about_parking():
    return VenueForm.objects.filter(answers__{{4}}="parking")
`,
      gaps: [
        { answer: 'dict', hint: 'A function that makes a new empty dict each time. Give the function itself, don’t call it.', wrong: '{}', tips: [[/^\{\s*\}$/, 'That is one dict, shared by all new rows. Give Django something it can call.'], [/^dict\(\)$/, 'With the brackets you call it right now, once. Leave them off.']] },
        { answer: 'ramp', hint: 'The answers look like `{"ramp": true}`. Which key do we look at?', wrong: 'has_ramp', tips: [[/["']/, 'No quotes here. The key is part of the name.']] },
        { answer: 'True', hint: 'The JSON says `true`. What is that in Python?', wrong: 'False', tips: [[/^true$/, 'Capital T in Python.'], [/^["']/, 'With quotes it is text, and on Postgres the text “true” is not the same as `true`.']] },
        { answer: 'has_key', hint: 'We want everyone who gave **any** answer about parking, even “no”.', wrong: 'contains', tips: [[/^contains$/, 'That one asks about values, and it does not work on SQLite.'], [/^isnull$/, 'Close, but here the name of the key stands on the right side.']] },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: '# no models yet',
        demo: 'VenueForm.objects.create(venue_id=1, answers={"ramp": True, "parking": "street"})\nVenueForm.objects.create(venue_id=2, answers={"ramp": False, "parking": None})\nVenueForm.objects.create(venue_id=3)\nprint("ramp:", [f.venue.name for f in with_ramp()])\nprint("parking:", [f.venue.name for f in told_us_about_parking()])',
      },
      checks: `
def fill():
    VenueForm.objects.create(venue_id=1, answers={"ramp": True, "parking": "street"})
    VenueForm.objects.create(venue_id=2, answers={"ramp": False, "parking": None})
    VenueForm.objects.create(venue_id=3, answers={"parking_fee": 5})

@check("Two new forms don’t share their answers")
def _():
    first, second = VenueForm(venue_id=1), VenueForm(venue_id=2)
    eq(first.answers, {})
    first.answers["ramp"] = True
    ok(second.answers == {}, "You wrote on the first form, and the second one changed too.")

@check("Only Blue Room has a ramp")
def _():
    fill()
    eq([f.venue.name for f in with_ramp()], ["Blue Room"])

@check("Blue Room and Harbour Hall said something about parking")
def _():
    fill()
    eq(sorted(f.venue.name for f in told_us_about_parking()), ["Blue Room", "Harbour Hall"])
`,
      done: 'A fresh dict for each row, and filters that look inside. That is most of what you need from a JSONField.',
    },
    {
      kind: 'write',
      title: 'Shows the door staff must ask about',
      intro: 'The door staff want a list of published shows with **no usable age label**. The key can be missing, `null`, or an empty text. All three count.',
      starter: `
from django.db.models import Q
from gigs.models import Event


def needs_age_label():
    # Give back a list of titles, ordered by id.
    # Only published shows. "No label" means:
    #   the key is missing, or it is null, or it is ""
    return []
`,
      answer: `
from django.db.models import Q
from gigs.models import Event


def needs_age_label():
    no_label = (
        Q(extras__age__isnull=True)
        | Q(extras__age=None)
        | Q(extras__age="")
    )
    rows = Event.objects.filter(no_label, is_published=True)
    return [event.title for event in rows.order_by("id")]
`,
      hints: ['Three questions, joined with `|`, which means “or”. Look back at “Three kinds of nothing”.', 'Missing is `Q(extras__age__isnull=True)`. JSON null is `Q(extras__age=None)`. Empty text is `Q(extras__age="")`.', 'Put brackets around the three, then add `is_published=True` as the last thing in `filter`.'],
      tips: [[/is_published\s*==/, 'Inside `filter` you use one `=`: `is_published=True`.'], [/\|\|/, 'One `|` in Django queries, not two.']],
      lab: { file: 'gigs/door.py', django: true, demo: 'Event.objects.filter(title="Open Mic").update(extras={"age": None})\nEvent.objects.filter(title="Winter Warmup").update(extras={"age": ""})\nprint(needs_age_label())' },
      checks: `
from gigs.models import Event

@check("Mill Sessions has no age key, so it is in the list")
def _():
    eq(needs_age_label(), ["Mill Sessions"])

@check("A show with age null is in the list")
def _():
    Event.objects.filter(title="Open Mic").update(extras={"age": None})
    ok("Open Mic" in needs_age_label(), "Open Mic has {\\"age\\": null}, but it is not in your list.")

@check("A show with an empty age is in the list")
def _():
    Event.objects.filter(title="Winter Warmup").update(extras={"age": ""})
    ok("Winter Warmup" in needs_age_label(), "Winter Warmup has {\\"age\\": \\"\\"}, but it is not in your list.")

@check("Shows with a label, and hidden shows, are not")
def _():
    titles = needs_age_label()
    ok("Loud Fridays" not in titles, "Loud Fridays says 18+. It has a label.")
    ok("Secret Show" not in titles, "Secret Show is not published yet. Leave it out.")
`,
      wrong: [
        { code: 'from gigs.models import Event\n\n\ndef needs_age_label():\n    rows = Event.objects.filter(is_published=True, extras__age=None)\n    return [e.title for e in rows.order_by("id")]\n', why: 'finds null, not a missing key' },
        { code: 'from gigs.models import Event\n\n\ndef needs_age_label():\n    rows = Event.objects.filter(is_published=True).exclude(extras__has_key="age")\n    return [e.title for e in rows.order_by("id")]\n', why: 'finds a missing key, not null or empty' },
        { code: 'from django.db.models import Q\nfrom gigs.models import Event\n\n\ndef needs_age_label():\n    rows = Event.objects.filter(Q(extras__age__isnull=True) | Q(extras__age=None) | Q(extras__age=""))\n    return [e.title for e in rows.order_by("id")]\n', why: 'shows events that are not published' },
      ],
      alsoRight: [
        'from gigs.models import Event\n\n\ndef needs_age_label():\n    rows = Event.objects.filter(is_published=True).order_by("id")\n    return [event.title for event in rows if not event.extras.get("age")]\n',
        'from django.db.models import Q\nfrom gigs.models import Event\n\n\ndef needs_age_label():\n    rows = Event.objects.filter(\n        ~Q(extras__has_key="age") | Q(extras__age=None) | Q(extras__age=""),\n        is_published=True,\n    )\n    return list(rows.order_by("id").values_list("title", flat=True))\n',
      ],
      done: 'All three kinds of nothing, caught. With a real `age` column and one agreed empty value, this would be a single short filter. Think of that when you design a table.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The boss wants to know how often each show page is opened. An agent found a way without a migration.',
      pr: 'Count page views without a migration',
      claim: 'Stores the number in `extras`, so the table does not change. Tested: open the page 3 times, and `views` is 3.',
      file: 'gigs/views.py',
      diff: `
 def event_page(request, event_id):
     event = get_object_or_404(Event, pk=event_id)
+    views = event.extras.get("views", 0)
+    event.extras["views"] = views + 1
+    event.save(update_fields=["extras"])
     return JsonResponse({"title": event.title})
`,
      bug: [3, 4, 5],
      found: 'It loads the whole dict, changes one key in Python, and writes the **whole** dict back. Anything another person saved in between is wiped out.',
      miss: 'That line was there before and does no harm. What exactly gets written to the database here, and how old is it?',
      questions: [
        { ask: 'A staff member changes the age label to 18+ while visitors keep opening the page. What can happen?', options: [
          { text: 'The label goes back to what it was', right: true, why: 'A visitor’s request loaded the old dict a moment earlier, and then saves all of it, old label included. Nobody sees an error. Kids get in.' },
          { text: 'Both changes are kept', why: 'Only if the database changed one key. Here it gets a complete new value for the column.' },
          { text: 'The staff member sees an error', why: 'Their save worked fine. It was overwritten a moment later, in silence.' },
        ] },
        { ask: 'What is the best fix?', options: [
          { text: 'Save with `event.save()`, without `update_fields`', why: 'Worse. Then it also writes back an old price and an old number of seats.' },
          { text: 'A real `views` column, and `update(views=F("views") + 1)`', right: true, why: 'Then the database adds 1 by itself, and nothing else in the row is touched. The migration is worth it.' },
          { text: 'Read the event again just before saving', why: 'The gap gets smaller, but it is still there. On a busy page someone will hit it.' },
        ] },
      ],
      ask: 'Can two requests change different keys of this JSON at the same time?',
    },
  ],
  sources: [
    { label: 'Django 5.2: JSONField', url: 'https://docs.djangoproject.com/en/5.2/ref/models/fields/#jsonfield' },
    { label: 'Django 5.2: querying JSONField', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#querying-jsonfield' },
    { label: 'Django 5.2: storing and querying for None', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#storing-and-querying-for-none' },
  ],
} satisfies Lesson;
