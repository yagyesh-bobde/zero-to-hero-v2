import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];

/** An old, empty models file. With it, the lab makes the learner's tables with a migration. */
const nothingYet = 'from django.db import models';

const customers = (rows: Row[]): Block => ({ t: 'table', name: 'gigs_customer', cols: ['id', 'name'], rows });
const orders = (rows: Row[]): Block => ({ t: 'table', name: 'gigs_order', cols: ['id', 'customer_id', 'quantity'], rows });
const pairs = (rows: Row[]): Block => ({ t: 'table', name: 'gigs_event_artists', cols: ['id', 'event_id', 'artist_id'], rows });

export default {
  id: 'db-relations',
  steps: [
    {
      kind: 'watch',
      title: 'How one row points at another',
      intro: 'Asha buys tickets twice. How does the database know that both orders are hers?',
      words: [
        ['Foreign key', 'A column that holds the `id` of a row in another table. It works like an arrow.'],
        ['One-to-many', 'One customer has many orders. Each order has one customer.'],
        ['Many-to-many', 'One artist plays at many events, and one event has many artists.'],
      ],
      scenes: [
        { say: 'First idea: write her email in every order. Then she gets a new email. Now you must find and fix every row, and it is easy to miss one.', view: [{ t: 'table', name: 'orders, the clumsy way', cols: ['id', 'email', 'quantity'], rows: [{ cells: ['1', 'asha@new.example', '2'], tone: 'changed' }, { cells: ['2', 'asha@old.example', '1'], tone: 'drop' }] }] },
        { button: 'Use a number', say: 'Better: Asha has one row, in her own table. Each order stores only her `id`. That column is a **foreign key**.', view: [{ t: 'row', blocks: [customers([{ cells: ['1', 'Asha'], tone: 'keep' }, { cells: ['2', 'Ben'] }]), orders([{ cells: ['1', '1', '2'], tone: 'keep' }, { cells: ['2', '1', '1'], tone: 'keep' }, { cells: ['3', '2', '1'] }])] }] },
        { button: 'Read it both ways', say: 'From an order you find **one** customer. From Asha you find **many** orders: all rows that say `customer_id` 1. One arrow, two directions.', view: [{ t: 'flow', nodes: [{ name: 'Order 1', icon: 'card' }, { name: 'Asha', icon: 'user', note: 'orders 1 and 2' }], move: { from: 0, to: 1, label: 'customer_id = 1' } }] },
        { button: 'Now artists and events', say: 'Mill Sessions has two artists. One column holds one number, so `artist_id` in the event table is not enough.', view: [{ t: 'table', name: 'gigs_event', cols: ['id', 'title', 'artist_id ?'], rows: [{ cells: ['6', 'Mill Sessions', '3 and 1 ??'], tone: 'drop' }] }] },
        { button: 'Add a table in between', say: 'So we use a third table. Each row is one pair: this event, this artist. Event 6 is in two pairs. Artist 1, Nila, is in two of these pairs as well.', view: [pairs([{ cells: ['1', '1', '1'] }, { cells: ['3', '3', '3'] }, { cells: ['7', '6', '3'], tone: 'keep' }, { cells: ['8', '6', '1'], tone: 'keep' }]), { t: 'note', text: 'These are 4 of the 9 pairs. Event 1 is Folk Night, event 6 is Mill Sessions.' }] },
      ],
      moral: 'One column with an `id` gives you **one-to-many**. A table full of pairs gives you **many-to-many**. That is all there is.',
    },
    {
      kind: 'code',
      title: 'Three kinds of links in a model',
      intro: 'Posters, seat plans and sponsors all belong to an event, each in a different way.',
      words: [['Cascade', 'Delete one row, and the rows that point at it are deleted too. Like dominoes.']],
      file: 'shop/models.py',
      code: `
from django.db import models


class Poster(models.Model):
    title = models.CharField(max_length=80)
    event = models.ForeignKey(
        "gigs.Event",
        on_delete=models.CASCADE,
        related_name="posters",
    )

class SeatPlan(models.Model):
    row_count = models.PositiveIntegerField()
    event = models.OneToOneField(
        "gigs.Event",
        on_delete=models.CASCADE,
        related_name="seat_plan",
    )

class Sponsor(models.Model):
    name = models.CharField(max_length=80)
    events = models.ManyToManyField(
        "gigs.Event"
    )
`,
      stops: [
        { line: 6, say: 'Many posters can point at one event. You write `event`, and Django makes the column `event_id`.', show: 'table shop_poster: id, title, event_id' },
        { line: 7, say: 'Which model it points at: app `gigs`, model `Event`. As text, you don’t need an import.' },
        { line: 8, say: 'What happens to this poster when its event is **deleted**? You must choose. `CASCADE` deletes the poster too. `PROTECT` refuses to delete the event. `SET_NULL` keeps the poster, with an empty link.' },
        { line: 9, say: 'The name for the way back. With this you can write `event.posters.all()`.' },
        { line: [14, 18], say: '`OneToOneField` is a foreign key that is also unique. An event has at most one seat plan, so the way back gives **one** object: `event.seat_plan`. No `.all()`. If there is no plan yet, you get an error.' },
        { line: [22, 24], say: 'Django makes the table with pairs for you. There is no `related_name` here, so the way back gets a standard name: `event.sponsor_set`.', show: 'table shop_sponsor_events: id, sponsor_id, event_id' },
      ],
      lab: {
        file: 'shop/models.py', django: true, before: nothingYet,
        demo: 'from gigs.models import Event\nfolk = Event.objects.get(title="Folk Night")\nPoster.objects.create(event=folk, title="Blue guitar")\nPoster.objects.create(event=folk, title="Red moon")\nSeatPlan.objects.create(event=folk, row_count=5)\ntea = Sponsor.objects.create(name="Tea Shop")\ntea.events.add(folk)\nshow(folk.posters.all(), "folk.posters.all()")\nshow(folk.seat_plan, "folk.seat_plan")\nshow(folk.sponsor_set.all(), "folk.sponsor_set.all()")\nshow(Sponsor.events.through.objects.all(), "shop_sponsor_events, the pairs")',
      },
      more: [
        { title: 'What if the pair needs its own data?', text: 'Say you want to know how many minutes each artist plays. Then write the table in between yourself, with two foreign keys and the extra field, and name it with `through`.', code: 'class Slot(models.Model):\n    artist = models.ForeignKey(\n        Artist, on_delete=models.CASCADE\n    )\n    event = models.ForeignKey(\n        Event, on_delete=models.CASCADE\n    )\n    minutes = models.PositiveIntegerField()\n\n# and in Event:\nartists = models.ManyToManyField(\n    Artist, through="Slot"\n)' },
        { title: 'Who does the deleting?', text: 'Django does. It looks for the rows that point here, and deletes or changes them. The rule is not in the table itself, so a `DELETE` typed straight into the database does not cascade. It gives an error if other rows still point there. Django 6.1 added `DB_CASCADE`, which does put the rule in the database.' },
      ],
    },
    {
      kind: 'code',
      title: 'Walk from one table to the other',
      intro: 'Back to the practice site. `trips()` counts how many queries have run so far. Django keeps that list only when DEBUG is on. Watch the number.',
      file: 'gigs/walk.py',
      code: `
from django.db import connection
from gigs.models import Artist, Event, Venue


def trips():
    return len(connection.queries)


event = Event.objects.get(title="Folk Night")
print(event.venue_id, "after", trips(), "query")
print(event.venue.name, "after", trips(), "queries")
print(event.venue.city, "after", trips(), "queries")

mill = Venue.objects.get(name="Old Mill")
shows = mill.events.all()
print([event.title for event in shows])

sam = Artist.objects.get(name="Sam Rao")
event.artists.add(sam)
print([artist.name for artist in event.artists.all()])
`,
      stops: [
        { line: 9, say: 'This one query brings the event row, and the number in its `venue_id` column.' },
        { line: 10, say: '`event.venue_id` is that number. We already have it, so no new query.', show: 'event.venue_id = 1' },
        { line: 11, say: '`event.venue` is the whole venue object. Django does not have it yet, so it goes and gets it. A dot can cost a query!', show: 'SELECT ... FROM gigs_venue WHERE id = 1' },
        { line: 12, say: 'Now the event remembers its venue. The count stays at 2.' },
        { line: [14, 16], say: 'The other way. `events` is the `related_name` in the model. A venue has many events, so you say `.all()`.' },
        { line: [18, 19], say: '`add` puts one new pair in the table in between. The event row and the artist row don’t change. `remove` takes a pair away.', show: 'INSERT INTO gigs_event_artists (event_id, artist_id) VALUES (1, 4)' },
      ],
      lab: { file: 'gigs/walk.py', django: true },
      output: "1 after 1 query\nBlue Room after 2 queries\nPune after 2 queries\n['Mill Sessions', 'Winter Warmup']\n['Nila', 'Sam Rao']",
    },
    {
      kind: 'guess',
      title: 'Follow the arrows',
      questions: [
        { ask: 'An order points at its customer with `on_delete=models.CASCADE`. Asha has 2 paid orders. What does `asha.delete()` do?', options: [
          { text: 'It deletes Asha and keeps her orders', why: 'Then two orders would point at nobody. The database does not allow that.' },
          { text: 'It deletes Asha **and** her 2 orders', right: true, why: 'CASCADE means the rows that point at her go too. For orders that were paid, you may want `PROTECT`.' },
          { text: 'It gives an error, she still has orders', why: 'That is what `PROTECT` does.' },
        ] },
        { ask: 'Nila already plays at event 1. What does this do?', code: 'event.artists.add(nila)', options: [
          { text: 'Nothing. The pair is already there', right: true, why: '`add` skips pairs that are already there, and adds only the ones that are missing.' },
          { text: 'It adds a second pair, so she is listed twice', why: 'The table in between has a rule: each pair only once. So she can’t be in it twice for the same event.' },
          { text: 'It raises an error about a double pair', why: 'No error. You can safely call `add` twice.' },
        ] },
        { ask: 'You need only the **number** of the venue. Which one never costs an extra query?', options: [
          { text: '`event.venue.id`', why: 'It gives the same number, but Django first loads the whole venue to find it.' },
          { text: '`event.venue_id`', right: true, why: 'The number is a column in the event row itself. You already have it.' },
          { text: 'Both are the same', why: 'Same answer, different cost. In a list of 500 events, that can be 500 extra queries.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Reviews that outlive their writer',
      intro: 'People write reviews of events. If the event is deleted, its reviews can go. If a **customer** is deleted, keep the review, without a name.',
      template: `
from django.db import models


class Review(models.Model):
    stars = models.PositiveIntegerField()
    event = models.{{1}}(
        "gigs.Event",
        on_delete=models.CASCADE,
        {{2}}="reviews",
    )
    writer = models.ForeignKey(
        "gigs.Customer",
        on_delete=models.{{3}},
        {{4}}=True,
        related_name="reviews",
    )
`,
      gaps: [
        { answer: 'ForeignKey', hint: 'Many reviews can point at one event.', wrong: 'OneToOneField', tips: [[/^OneToOne/, 'Then an event could have only one review.'], [/^ManyToMany/, 'A review is about one event, not many.'], [/^foreign/, 'Mind the capital letters: every field class starts with one.']] },
        { answer: 'related_name', hint: 'The name for the way back, so `event.reviews.all()` works.', wrong: 'reverse_name', tips: [[/^relatedName$/, 'Python uses an underscore, not a capital in the middle.']] },
        { answer: 'SET_NULL', hint: 'Keep the review, but empty the link. All capital letters.', wrong: 'CASCADE', tips: [[/^CASCADE$/, 'Then the review disappears with the customer.'], [/^PROTECT$/, 'Then a customer with a review can never be deleted.'], [/^set_null$/, 'Right idea. It is written in capitals.']] },
        { answer: 'null', hint: 'An empty link is only possible if the column may be empty.', wrong: 'blank', tips: [[/^blank$/, 'That is for forms. The **table** has to allow it.']] },
      ],
      lab: { file: 'shop/models.py', django: true, before: nothingYet, demo: 'from gigs.models import Customer, Event\nfolk = Event.objects.get(title="Folk Night")\ndev = Customer.objects.get(name="Dev")\nReview.objects.create(event=folk, writer=dev, stars=5)\nReview.objects.create(event=folk, writer=dev, stars=4)\nshow(Review.objects.all(), "Before")\ndev.delete()\nshow(Review.objects.all(), "After Dev is deleted")' },
      checks: `
from gigs.models import Customer, Event

@check("One event can have two reviews")
def _():
    folk, dev = Event.objects.get(pk=1), Customer.objects.get(name="Dev")
    Review.objects.create(event=folk, writer=dev, stars=5)
    Review.objects.create(event=folk, writer=dev, stars=4)
    eq(sorted(r.stars for r in folk.reviews.all()), [4, 5])

@check("Dev is deleted, and his review stays without a name")
def _():
    dev = Customer.objects.get(name="Dev")
    Review.objects.create(event_id=1, writer=dev, stars=5)
    dev.delete()
    eq([(r.stars, r.writer_id) for r in Review.objects.all()], [(5, None)])

@check("The event is deleted, and its reviews go too")
def _():
    Review.objects.create(event_id=7, writer_id=1, stars=3)
    Event.objects.get(pk=7).delete()
    eq(Review.objects.count(), 0)
`,
      done: 'Two arrows in one model, and each has its own answer to “what if the other end is deleted?”',
    },
    {
      kind: 'write',
      title: 'Plan the helpers',
      intro: 'Friends help out at concerts. One friend can help at many events, and one event has many friends, each with a job like “door”. You need two models. The notes say what each must do.',
      starter: `
from django.db import models


class Helper(models.Model):
    # name: text, up to 80 letters
    pass


class Shift(models.Model):
    # helper: points at a Helper
    # event:  points at "gigs.Event"
    # job:    text, up to 40 letters
    #
    # helper.shifts.all() and event.shifts.all() should work.
    # Delete an event: its shifts go too.
    # Delete a helper who has shifts: not allowed.
    pass
`,
      answer: `
from django.db import models


class Helper(models.Model):
    name = models.CharField(max_length=80)


class Shift(models.Model):
    helper = models.ForeignKey(
        Helper,
        on_delete=models.PROTECT,
        related_name="shifts",
    )
    event = models.ForeignKey(
        "gigs.Event",
        on_delete=models.CASCADE,
        related_name="shifts",
    )
    job = models.CharField(max_length=40)
`,
      hints: ['`Shift` is the table in between. It has two foreign keys, and one extra field for the job.', 'Each foreign key needs its own `on_delete`. `CASCADE` for one, `PROTECT` for the other. Which is which?', 'The first one is `helper = models.ForeignKey(Helper, on_delete=models.PROTECT, related_name="shifts")`.'],
      tips: [[/helper_id\s*=\s*models|event_id\s*=\s*models/, 'Name the field `helper` or `event`. Django adds `_id` to the column by itself.'], [/ForeignKey\((?![^)]*on_delete)(?![^)]*(CASCADE|PROTECT|RESTRICT))/, 'Every `ForeignKey` needs an `on_delete`. Django does not choose for you.']],
      lab: { file: 'shop/models.py', django: true, before: nothingYet, demo: 'from gigs.models import Event\nzoe = Helper.objects.create(name="Zoe")\nmax_ = Helper.objects.create(name="Max")\nShift.objects.create(helper=zoe, event_id=1, job="door")\nShift.objects.create(helper=zoe, event_id=7, job="sound")\nShift.objects.create(helper=max_, event_id=1, job="tickets")\nshow(Helper.objects.all())\nshow(Shift.objects.all())\nprint("Helpers at Folk Night:", [s.helper.name for s in Event.objects.get(pk=1).shifts.all()])' },
      checks: `
from django.db import IntegrityError
from gigs.models import Event

@check("Zoe can help at two events, and Folk Night can have two helpers")
def _():
    zoe, max_ = Helper.objects.create(name="Zoe"), Helper.objects.create(name="Max")
    Shift.objects.create(helper=zoe, event_id=1, job="door")
    Shift.objects.create(helper=zoe, event_id=7, job="sound")
    Shift.objects.create(helper=max_, event_id=1, job="tickets")
    eq(sorted(s.job for s in zoe.shifts.all()), ["door", "sound"], "Zoe's jobs, from zoe.shifts.all():")
    eq(sorted(s.job for s in Event.objects.get(pk=1).shifts.all()), ["door", "tickets"], "Jobs at Folk Night, from event.shifts.all():")

@check("Delete an event, and its shifts go too")
def _():
    zoe = Helper.objects.create(name="Zoe")
    Shift.objects.create(helper=zoe, event_id=7, job="sound")
    try:
        Event.objects.get(pk=7).delete()
    except IntegrityError:
        fail("The event could not be deleted, because a shift points at it. Which on_delete lets the shifts go too?")
    eq(Shift.objects.count(), 0)
    eq(Helper.objects.count(), 1)

@check("A helper who still has a shift can’t be deleted")
def _():
    zoe = Helper.objects.create(name="Zoe")
    Shift.objects.create(helper=zoe, event_id=1, job="door")
    raises(IntegrityError, zoe.delete, "Zoe was deleted, and now nobody is at the door of Folk Night. Protect her while she has shifts.")

@check("A helper with no shifts can be deleted")
def _():
    Helper.objects.create(name="Zoe").delete()
    eq(Helper.objects.count(), 0)
`,
      wrong: [
        { code: 'from django.db import models\n\n\nclass Helper(models.Model):\n    name = models.CharField(max_length=80)\n\n\nclass Shift(models.Model):\n    helper = models.ForeignKey(Helper, on_delete=models.CASCADE, related_name="shifts")\n    event = models.ForeignKey("gigs.Event", on_delete=models.CASCADE, related_name="shifts")\n    job = models.CharField(max_length=40)\n', why: 'deleting a helper leaves the door empty' },
        { code: 'from django.db import models\n\n\nclass Helper(models.Model):\n    name = models.CharField(max_length=80)\n\n\nclass Shift(models.Model):\n    helper = models.ForeignKey(Helper, on_delete=models.PROTECT)\n    event = models.ForeignKey("gigs.Event", on_delete=models.CASCADE)\n    job = models.CharField(max_length=40)\n', why: 'no related_name, so the way back is shift_set' },
        { code: 'from django.db import models\n\n\nclass Helper(models.Model):\n    name = models.CharField(max_length=80)\n\n\nclass Shift(models.Model):\n    helper = models.OneToOneField(Helper, on_delete=models.PROTECT, related_name="shifts")\n    event = models.ForeignKey("gigs.Event", on_delete=models.CASCADE, related_name="shifts")\n    job = models.CharField(max_length=40)\n', why: 'a helper could only ever have one shift' },
      ],
      alsoRight: [
        'from django.db import models\nfrom gigs.models import Event\n\n\nclass Helper(models.Model):\n    name = models.CharField(max_length=80)\n\n\nclass Shift(models.Model):\n    event = models.ForeignKey(Event, models.CASCADE, related_name="shifts")\n    helper = models.ForeignKey("Helper", models.RESTRICT, related_name="shifts")\n    job = models.CharField(max_length=40)\n',
        'from django.db import models\n\n\nclass Helper(models.Model):\n    name = models.CharField(max_length=80)\n    events = models.ManyToManyField("gigs.Event", through="Shift", related_name="helpers")\n\n\nclass Shift(models.Model):\n    helper = models.ForeignKey(Helper, on_delete=models.PROTECT, related_name="shifts")\n    event = models.ForeignKey("gigs.Event", on_delete=models.CASCADE, related_name="shifts")\n    job = models.CharField(max_length=40, blank=True)\n',
      ],
      done: 'You built a many-to-many link by hand, with room for the job. And you decided what may disappear, and what may not.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Staff want to sort events into categories like Folk and Jazz, and tidy the list in the admin now and then.',
      pr: 'Add categories to events',
      claim: 'New `Category` model. Each event can have one. Staff can add and delete categories in the admin.',
      file: 'gigs/models.py',
      diff: `
+class Category(models.Model):
+    name = models.CharField(max_length=40)
+
+
 class Event(models.Model):
     title = models.CharField(max_length=120)
+    category = models.ForeignKey(
+        Category,
+        on_delete=models.CASCADE,
+        null=True,
+        blank=True,
+        related_name="events",
+    )
     price_cents = models.PositiveIntegerField()
`,
      bug: [9],
      found: 'Delete a category, and every event in it is deleted too. Then every **order** for those events goes as well, one domino after the other.',
      miss: 'That line is fine. Think about the day somebody deletes a category. What happens to the rows that point at it?',
      questions: [
        { ask: 'A staff member deletes the category “Folk” to tidy up. What do people with folk tickets see?', options: [
          { text: 'Their events have no category any more', why: 'That is what everybody expects. But this code says CASCADE.' },
          { text: 'Their orders are gone', right: true, why: 'Category, then events, then orders. The admin does show a list of what will go, but people in a hurry press Yes.' },
          { text: 'Nothing, a category in use can’t be deleted', why: 'That would be `PROTECT`.' },
        ] },
        { ask: 'What is the smallest good fix?', options: [
          { text: '`on_delete=models.SET_NULL`', right: true, why: 'The event stays and has no category. The column already allows empty, because of `null=True`.' },
          { text: 'Remove `null=True`', why: 'Then every event must have a category. Deleting one still deletes the events.' },
          { text: 'Use a `OneToOneField`', why: 'Then each category could hold only one event, and it would still cascade.' },
        ] },
      ],
      ask: 'If somebody deletes the row on the other end, what else disappears? Follow the CASCADE all the way.',
    },
  ],
  sources: [
    { label: 'Django 5.2: relationships in models', url: 'https://docs.djangoproject.com/en/5.2/topics/db/models/#relationships' },
    { label: 'Django 5.2: on_delete and its choices', url: 'https://docs.djangoproject.com/en/5.2/ref/models/fields/#django.db.models.ForeignKey.on_delete' },
    { label: 'Django 5.2: following links backward', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#following-relationships-backward' },
    { label: 'Django 5.2: many-to-many examples', url: 'https://docs.djangoproject.com/en/5.2/topics/db/examples/many_to_many/' },
    { label: 'Django 6.1 release notes: DB_CASCADE', url: 'https://docs.djangoproject.com/en/6.1/releases/6.1/#database-level-delete-options-for-foreignkey-on-delete' },
  ],
} satisfies Lesson;
