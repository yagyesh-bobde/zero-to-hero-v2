import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];

/** An old, empty models file. With it, the lab makes the learner's tables with a migration. */
const nothingYet = 'from django.db import models';

const model: Block = { t: 'code', file: 'shop/models.py', text: 'class Poster(models.Model):\n    name = models.CharField(max_length=80)\n    price_cents = models.PositiveIntegerField()' };
const table = (rows: Row[]): Block => ({ t: 'table', name: 'shop_poster', cols: ['id', 'name', 'price_cents'], rows });
const inPython = (id: string, price: string, tone?: 'good' | 'warn'): Block => ({ t: 'vars', title: 'poster, in Python', items: [{ name: 'poster.id', value: id }, { name: 'poster.name', value: '"Folk Night"' }, { name: 'poster.price_cents', value: price, tone }] });

export default {
  id: 'db-models',
  steps: [
    {
      kind: 'watch',
      title: 'A class that stands for a table',
      intro: 'Our ticket site wants to sell posters too. Follow one poster from Python into the database and back.',
      words: [
        ['Model', 'A Python class that stands for one table.'],
        ['Field', 'One line in a model. It stands for one column.'],
        ['ORM', 'The part of Django that turns your Python into SQL, and rows into Python objects. Short for object-relational mapper.'],
      ],
      scenes: [
        { say: 'The class is the plan. Each field becomes a column. You did not write `id`, but Django adds it for you as the primary key.', view: [model, table([])] },
        { button: 'Make a poster', say: 'This makes an object in Python’s memory, like `new Poster()` in JS. The table is still empty. It has no `id` yet.', view: [{ t: 'code', text: 'poster = Poster(name="Folk Night", price_cents=500)' }, inPython('None', '500'), table([])] },
        { button: 'Save it', say: '`save()` sends an INSERT. Now there is a row, and the database gave it number 1.', view: [{ t: 'code', text: 'poster.save()' }, { t: 'code', lang: 'sql', text: "INSERT INTO shop_poster (name, price_cents)\nVALUES ('Folk Night', 500)" }, table([{ cells: ['1', 'Folk Night', '500'], tone: 'new' }])] },
        { button: 'Change the price', say: 'You change the object. Look at the table: still 500. Everyone else on the site still sees 500 too.', view: [{ t: 'code', text: 'poster.price_cents = 700' }, inPython('1', '700', 'warn'), table([{ cells: ['1', 'Folk Night', '500'] }])] },
        { button: 'Save again', say: 'The object has an `id` now, so this time Django sends an UPDATE for that row.', view: [{ t: 'code', text: 'poster.save()' }, { t: 'code', lang: 'sql', text: "UPDATE shop_poster\nSET name = 'Folk Night', price_cents = 700\nWHERE id = 1" }, table([{ cells: ['1', 'Folk Night', '700'], tone: 'changed' }])] },
        { button: 'Get it back later', say: 'Another request, another day. `get` sends a SELECT and builds a Python object from the row.', view: [{ t: 'code', text: 'poster = Poster.objects.get(id=1)' }, { t: 'code', lang: 'sql', text: 'SELECT id, name, price_cents\nFROM shop_poster\nWHERE id = 1' }, inPython('1', '700')] },
      ],
      moral: 'Class = table, object = row, attribute = column. **Python and the table are two different places.** What you change on an object reaches the table when you call `save()`.',
    },
    {
      kind: 'code',
      title: 'Read a model line by line',
      intro: 'This is what a real model looks like. Each field says what kind of data goes in, and what is allowed.',
      file: 'shop/models.py',
      code: `
from django.db import models


class Poster(models.Model):
    class Size(models.TextChoices):
        SMALL = "S", "Small"
        LARGE = "L", "Large"

    name = models.CharField(max_length=80)
    price_cents = models.PositiveIntegerField(
        default=500
    )
    size = models.CharField(
        choices=Size.choices, max_length=1
    )
    is_signed = models.BooleanField(default=False)
    note = models.CharField(
        max_length=200, blank=True
    )
    sold_out_at = models.DateTimeField(
        null=True, blank=True
    )
    added_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
`,
      js: `
// A type only helps the editor.
// A model also makes the table.
type Poster = {
  id: number;
  name: string;
  priceCents: number;
  size: "S" | "L";
  isSigned: boolean;
  note: string;
  soldOutAt: Date | null;
  addedAt: Date;
};
`,
      jsTitle: 'The nearest thing in TypeScript',
      stops: [
        { line: 4, js: 3, say: '`models.Model` is the parent class. It brings `save()`, `delete()` and `Poster.objects`, the door to the table.' },
        { line: [5, 7], js: 7, say: 'A short list of allowed values. `"S"` goes in the database, and `Small` is what people read. In code you write `Poster.Size.SMALL`, so a typing slip gives an error.' },
        { line: 9, js: 5, say: '`CharField` is short text. `max_length` is the longest it may be. For long text there is `TextField`.' },
        { line: [10, 12], js: 6, say: '`default` is used when you give no value. `PositiveIntegerField` is a whole number, 0 or more.' },
        { line: [13, 15], js: 7, say: '`choices` points at the short list above. In the database this is one letter, so `max_length=1` is enough.' },
        { line: [16, 19], js: [8, 9], say: '`BooleanField` is yes or no. For the note, `blank=True` means a form may leave it empty. Empty text is saved as `""`. For text, that is all you need. Don’t add `null=True`, or you get two kinds of “nothing”.' },
        { line: [20, 22], js: 10, say: 'A date can’t be `""`. So “not yet” is `NULL` in the database and `None` in Python. `null=True` allows that in the **table**. `blank=True` allows it in **forms**.' },
        { line: [23, 25], js: 11, say: '`auto_now_add=True` fills in the time once, when the row is made. You don’t set it yourself.' },
        { line: [27, 28], say: '`class Meta` holds settings about the whole table. `ordering` is the order you get when you don’t ask for one.' },
        { line: [30, 31], say: 'What you see when you print a poster, or look at it in the admin. Without it you get “Poster object (1)”.' },
      ],
      lab: { file: 'shop/models.py', django: true, before: nothingYet, demo: 'Poster.objects.create(name="Folk Night", size="S")\nPoster.objects.create(name="Attic Jazz", size="L", price_cents=900)\nshow([{"name": p.name, "price_cents": p.price_cents, "size": p.size, "note": p.note, "sold_out_at": p.sold_out_at} for p in Poster.objects.all()], "Two new posters")' },
      more: [{ title: 'What does “choices” really stop?', text: 'Less than you think. The admin and Django forms check it. But a plain `save()` does **not**. If you want the checks in your own code, call `poster.full_clean()` before `poster.save()`. It raises a `ValidationError` when something is wrong.' }],
    },
    {
      kind: 'code',
      title: 'Make one, find one, and find none',
      intro: '`get` wants exactly one row. Not zero, and not two. Here are all three cases, with customers and orders from the practice site.',
      file: 'gigs/find.py',
      code: `
from gigs.models import Customer, Order

eve = Customer.objects.create(
    name="Eve",
    email="eve@example.com",
)
print("made", eve.name, "with id", eve.id)

ben = Customer.objects.get(email="ben@example.com")
print("found", ben.name)

try:
    Customer.objects.get(email="zoe@example.com")
except Customer.DoesNotExist:
    print("there is no Zoe")

try:
    Order.objects.get(status="paid")
except Order.MultipleObjectsReturned:
    print("more than one paid order")
`,
      stops: [
        { line: [3, 6], say: '`create` is “make the object” and “save it” in one line. After it, the row exists.', show: "INSERT INTO gigs_customer (name, email) VALUES ('Eve', 'eve@example.com')" },
        { line: 7, say: 'There were 4 customers, so Eve gets number 5.', show: 'eve.id = 5' },
        { line: 9, say: '`get` finds the one row that fits. The email is marked `unique=True` in the model, so there can never be two.' },
        { line: [12, 15], say: 'No row fits. In JS, `find` would give you `undefined`. Django raises an error instead: `DoesNotExist`. Each model has its own.' },
        { line: [17, 20], say: 'Five orders are paid. `get` will not pick one for you, so it raises `MultipleObjectsReturned`. This often means you searched by something that is not unique.' },
      ],
      lab: { file: 'gigs/find.py', django: true },
      output: 'made Eve with id 5\nfound Ben\nthere is no Zoe\nmore than one paid order',
    },
    {
      kind: 'guess',
      title: 'What ends up in the table?',
      questions: [
        { ask: 'The allowed statuses are `pending`, `paid` and `cancelled`. What happens here?', code: 'order = Order.objects.get(id=1)\norder.status = "lost"\norder.save()', options: [
          { text: 'Django raises an error, because of `choices`', why: 'You would think so. But `save()` does not run those checks. `full_clean()`, the admin and forms do.' },
          { text: 'The table now says “lost”', right: true, why: 'Nobody checked. An order with a status that no code knows about can hide from every list on the site.' },
          { text: 'It quietly goes back to “pending”', why: 'A default is only for a new object when you give no value. It never replaces a value you gave.' },
        ] },
        { ask: 'What does the next visitor see as the price of event 1? It was 1200.', code: 'event = Event.objects.get(id=1)\nevent.price_cents = 900\nprint(event.price_cents)', options: [
          { text: '900, because the print shows 900', why: 'The print reads the object in Python’s memory. The visitor gets the row from the table.' },
          { text: '1200', right: true, why: 'There is no `save()`. The change lives in this one Python object, and is gone when the request ends.' },
          { text: 'An error, the row is being edited', why: 'The database does not know that you changed anything in Python.' },
        ] },
        { ask: 'A field is `note = CharField(max_length=200, blank=True)`. You save a poster and give no note. What is in the column?', options: [
          { text: 'Empty text, `""`', right: true, why: 'For text fields, Django’s habit is to use `""` for “nothing”. Then there is only one kind of empty to test for.' },
          { text: '`NULL`', why: 'That needs `null=True`. Without it the column does not accept NULL.' },
          { text: 'Nothing, the save fails', why: 'It works. `""` is a normal text, only a very short one.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Build a gift voucher',
      intro: 'A voucher has a code that no other voucher has, a start time, and the time it was used. A new voucher is not used yet.',
      words: [['unique', 'With `unique=True`, the database refuses a second row with the same value.']],
      template: `
from django.db import models
from django.utils import timezone


class Voucher(models.Model):
    code = models.CharField(
        max_length=12, {{1}}=True
    )
    starts_at = models.DateTimeField(
        default={{2}}
    )
    used_at = models.DateTimeField(
        {{3}}=True, blank=True
    )

    def {{4}}(self):
        return self.code
`,
      gaps: [
        { answer: 'unique', hint: 'No two vouchers may have the same code. The word is explained at the top.', wrong: 'blank', tips: [[/^(primary|id)/, 'The `id` stays the primary key. This is only a rule: no doubles.']] },
        { answer: 'timezone.now', hint: 'Give Django the **function**, so it can call it for each new voucher. Not the answer of the function.', wrong: 'timezone.now()', tips: [[/\(\)$/, 'With `()` you call it right here, once, when the server starts. Every voucher would get that same time.'], [/^now$/, 'The import gives you `timezone`. Start from there.'], [/^datetime/, 'Use Django’s own `timezone`, which is imported at the top.']] },
        { answer: 'null', hint: 'A date can’t be empty text. Which word lets the table store “no value”?', wrong: 'unique', tips: [[/^blank$/, '`blank` is already there, for forms. The table needs its own word.'], [/^none$/i, 'That is the value in Python. The option has the SQL name.']] },
        { answer: '__str__', hint: 'The method that says how the object looks when you print it. Two underscores on each side.', wrong: 'to_string', tips: [[/^_?str_?$/, 'Two underscores before, and two after.'], [/^toString$/, 'That is the JS name. Python has its own.']] },
      ],
      lab: { file: 'shop/models.py', django: true, before: nothingYet, demo: 'print(Voucher.objects.create(code="FOLK-10"))\nVoucher.objects.create(code="JAZZ-25")\nshow(Voucher.objects.all())' },
      checks: `
from django.db import IntegrityError

@check("A new voucher prints as its code")
def _():
    eq(str(Voucher.objects.create(code="FOLK-10")), "FOLK-10")

@check("A second voucher with the same code is refused")
def _():
    Voucher.objects.create(code="FOLK-10")
    raises(IntegrityError, lambda: Voucher.objects.create(code="FOLK-10"), "Two vouchers have the code FOLK-10 now. Two people could use it.")

@check("Each voucher gets its own start time")
def _():
    start = Voucher._meta.get_field("starts_at").default
    ok(callable(start), "The time was read once, when the file was loaded. Give Django the function, without ().")

@check("A new voucher is not used yet")
def _():
    eq(Voucher.objects.create(code="FOLK-10").used_at, None)
`,
      done: 'Four small words, four rules. The database itself now keeps the codes unique, whatever code comes later.',
    },
    {
      kind: 'write',
      title: 'Write the lost and found',
      intro: 'After each concert, people leave things behind. Write a model for the box of lost things. The notes say what each field needs.',
      starter: `
from django.db import models


class LostItem(models.Model):
    # tag        text, up to 10 letters, never the same twice
    # what       text, up to 100 letters
    # color      text, up to 30 letters, a form may leave it empty
    # returned   yes or no. A new item is not returned yet
    # found_at   the time the row is made. Django fills it in
    #
    # Listing them gives the newest found_at first.
    # print(item) shows what it is, like: Umbrella
    pass
`,
      answer: `
from django.db import models


class LostItem(models.Model):
    tag = models.CharField(max_length=10, unique=True)
    what = models.CharField(max_length=100)
    color = models.CharField(max_length=30, blank=True)
    returned = models.BooleanField(default=False)
    found_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-found_at"]

    def __str__(self):
        return self.what
`,
      hints: ['One line for each field: `name = models.SomethingField(...)`. Short text is a `CharField`, yes or no is a `BooleanField`.', 'A minus sign turns the order around: `ordering = ["-found_at"]`, inside `class Meta:`.', 'Start with `tag = models.CharField(max_length=10, unique=True)`. For the time, use `auto_now_add=True`.'],
      tips: [[/^\s+\w+\s*:\s*(str|int|bool)\b/m, 'That is a type hint. Django needs a field, like `tag = models.CharField(...)`.'], [/default\s*=\s*(false|true)\b/, 'Python writes `False` and `True` with a capital letter.']],
      lab: { file: 'shop/models.py', django: true, before: nothingYet, demo: 'from django.utils import timezone\n\nitem = LostItem.objects.create(tag="A1", what="Umbrella", color="red")\n# Wait for the next tick, so the phone is really newer\nstart = timezone.now()\nwhile timezone.now() == start:\n    pass\nLostItem.objects.create(tag="A2", what="Phone")\nprint(item)\nshow(LostItem.objects.all())' },
      checks: `
from django.core.exceptions import ValidationError
from django.db import IntegrityError

@check("You can add an umbrella with only a tag and a name")
def _():
    item = LostItem.objects.create(tag="A1", what="Umbrella")
    item.refresh_from_db()
    ok(item.returned is False, "A new item should have returned = False.")
    ok(item.found_at is not None, "found_at is empty. Let Django fill it in.")

@check("The same tag can’t be used twice")
def _():
    LostItem.objects.create(tag="A1", what="Umbrella")
    raises(IntegrityError, lambda: LostItem.objects.create(tag="A1", what="Phone"), "The umbrella and the phone both have tag A1 now. Make the tag unique.")

@check("A form may leave the color empty, but not the name")
def _():
    LostItem(tag="A1", what="Umbrella", color="").full_clean()
    raises(ValidationError, lambda: LostItem(tag="A2", what="").full_clean(), "An item with no name was accepted. Only color may be empty.")

@check("Text that is too long is not valid")
def _():
    raises(ValidationError, lambda: LostItem(tag="A" * 11, what="Umbrella", color="red").full_clean(), "A tag of 11 letters was accepted. The most is 10.")
    raises(ValidationError, lambda: LostItem(tag="A1", what="x" * 101, color="red").full_clean(), "A name of 101 letters was accepted. The most is 100.")

@check("The newest item comes first")
def _():
    for day, what in [(2, "Phone"), (3, "Scarf"), (1, "Umbrella")]:
        item = LostItem.objects.create(tag=str(day), what=what)
        LostItem.objects.filter(pk=item.pk).update(found_at=at(2030, 5, day))
    eq([item.what for item in LostItem.objects.all()], ["Scarf", "Phone", "Umbrella"])

@check("Each item gets its own time")
def _():
    field = LostItem._meta.get_field("found_at")
    ok(field.auto_now_add or callable(field.default), "Every item would get the same time. Use auto_now_add=True.")

@check("Give the umbrella back, and found_at stays the same")
def _():
    item = LostItem.objects.create(tag="A1", what="Umbrella")
    LostItem.objects.update(found_at=at(2030, 5, 2))
    item = LostItem.objects.get(tag="A1")
    item.returned = True
    item.save()
    item.refresh_from_db()
    ok(item.found_at == at(2030, 5, 2), "found_at moved when the item was saved again. auto_now does that. Use auto_now_add.")

@check("Printing an item shows what it is")
def _():
    eq(str(LostItem(tag="A1", what="Umbrella")), "Umbrella")
`,
      wrong: [
        { code: 'from django.db import models\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, blank=True)\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(auto_now_add=True)\n\n    class Meta:\n        ordering = ["-found_at"]\n\n    def __str__(self):\n        return self.what\n', why: 'two things can have the same tag' },
        { code: 'from django.db import models\nfrom django.utils import timezone\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10, unique=True)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, blank=True)\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(default=timezone.now())\n\n    class Meta:\n        ordering = ["-found_at"]\n\n    def __str__(self):\n        return self.what\n', why: 'the time is read once, when the server starts' },
        { code: 'from django.db import models\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10, unique=True)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, blank=True)\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(auto_now=True)\n\n    class Meta:\n        ordering = ["-found_at"]\n\n    def __str__(self):\n        return self.what\n', why: 'auto_now changes the time on every save' },
        { code: 'from django.db import models\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10, unique=True)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, null=True)\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(auto_now_add=True)\n\n    class Meta:\n        ordering = ["-found_at"]\n\n    def __str__(self):\n        return self.what\n', why: 'null is for the table, a form still says the color is required' },
        { code: 'from django.db import models\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10, unique=True)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, blank=True)\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(auto_now_add=True)\n\n    class Meta:\n        ordering = ["found_at"]\n\n    def __str__(self):\n        return self.what\n', why: 'oldest first' },
      ],
      alsoRight: [
        'from django.db import models\nfrom django.utils import timezone\n\n\nclass LostItem(models.Model):\n    tag = models.CharField(max_length=10, unique=True)\n    what = models.CharField(max_length=100)\n    color = models.CharField(max_length=30, blank=True, default="")\n    returned = models.BooleanField(default=False)\n    found_at = models.DateTimeField(default=timezone.now)\n\n    class Meta:\n        ordering = ["-found_at", "-id"]\n\n    def __str__(self):\n        return f"{self.what}"\n',
        'from django.db.models import BooleanField, CharField, DateTimeField, Model\n\n\nclass LostItem(Model):\n    tag = CharField("Tag", max_length=10, unique=True)\n    what = CharField(max_length=100)\n    color = CharField(max_length=30, blank=True)\n    returned = BooleanField(default=False)\n    found_at = DateTimeField(auto_now_add=True)\n\n    def __str__(self):\n        return self.what\n\n    class Meta:\n        ordering = ("-found_at",)\n',
      ],
      done: 'That is a complete model. Look at the SQL tab: you wrote no SQL, but Django sent each `INSERT`, and an `ORDER BY` for the newest first.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Gift codes should stop working after 30 days. An agent added a field for that.',
      pr: 'Let gift codes expire after 30 days',
      claim: 'Adds `expires_at`. A new code is good for 30 days. Tested: a fresh code expires 30 days from now.',
      file: 'shop/models.py',
      diff: `
+from datetime import timedelta
+
 from django.db import models
+from django.utils import timezone
 
 
 class GiftCode(models.Model):
     code = models.CharField(max_length=20, unique=True)
     amount_cents = models.PositiveIntegerField()
+    expires_at = models.DateTimeField(
+        default=timezone.now() + timedelta(days=30)
+    )
`,
      bug: [11],
      found: 'The brackets in `timezone.now()` call it **once**, when the server starts. Every code gets that same end date.',
      miss: 'That line is fine. Think about **when** each line runs. A class body runs one time, when Python loads the file.',
      questions: [
        { ask: 'The server started 20 days ago. Asha buys a gift code today. How long does it work?', options: [
          { text: '30 days', why: 'That is what the PR says, and what the test saw. The test ran right after the start.' },
          { text: '10 days', right: true, why: 'The end date was worked out 20 days ago. After 30 days without a restart, new codes are dead when you buy them.' },
          { text: 'For ever', why: 'There is an end date in every row. It is only the wrong one.' },
        ] },
        { ask: 'What is a good fix?', options: [
          { text: 'Write a small function, and use `default=in_30_days` with no brackets', right: true, why: 'Django calls it for each new row. A named function is right here. A `lambda` can’t be written into a migration, which is the next lesson.' },
          { text: 'Add `auto_now_add=True` next to the default', why: 'That would set the time to **now**, not to 30 days from now. Django also refuses to mix the two.' },
          { text: 'Restart the server every night', why: 'Then the date is wrong by up to a day, and one missed restart brings the bug back.' },
        ] },
      ],
      ask: 'Is anything after `default=` called with `()`? Then it runs once, not once for each row.',
    },
  ],
  sources: [
    { label: 'Django 5.2: models', url: 'https://docs.djangoproject.com/en/5.2/topics/db/models/' },
    { label: 'Django 5.2: null, blank, choices and default', url: 'https://docs.djangoproject.com/en/5.2/ref/models/fields/#field-options' },
    { label: 'Django 5.2: checking objects with full_clean', url: 'https://docs.djangoproject.com/en/5.2/ref/models/instances/#validating-objects' },
    { label: 'Django 5.2: getting one object with get()', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#retrieving-a-single-object-with-get' },
  ],
} satisfies Lesson;
