import type { Block, Lesson } from '../../types';

type Row = Extract<Block, { t: 'table' }>['rows'][number];

const fields = (extra = '', on?: number): Block => ({ t: 'code', file: 'shop/models.py', text: `class Poster(models.Model):\n    name = models.CharField(max_length=40)\n    price_cents = models.PositiveIntegerField()${extra}`, on });
const stock = '\n    stock = models.PositiveIntegerField(default=0)';
const posters = (cols: string[], rows: Row[]): Block => ({ t: 'table', name: 'shop_poster', cols, rows });
const twoRows: Row[] = [{ cells: ['1', 'Folk Night', '500'] }, { cells: ['2', 'Attic Jazz', '900'] }];

const rowsHelper = `
from django.db import connection


def rows(sql):
    with connection.cursor() as cursor:
        cursor.execute(sql)
        names = [column[0] for column in cursor.description]
        return [dict(zip(names, row)) for row in cursor.fetchall()]
`;

export default {
  id: 'db-migrations',
  steps: [
    {
      kind: 'watch',
      title: 'The class changed. The table did not.',
      intro: 'We want to know how many posters are left, so we add a field called `stock`. Watch both sides: the Python class, and the table.',
      words: [
        ['Schema', 'The shape of the database: which tables there are, and which columns they have.'],
        ['Migration', 'A small Python file that says how to change the schema, one step at a time.'],
      ],
      scenes: [
        { say: 'The class has two fields. The table has the same two columns, plus `id`. They match.', view: [fields(), posters(['id', 'name', 'price_cents'], twoRows)] },
        { button: 'Add a field', say: 'You type one line in `models.py`. The table does not move. It is in another program, and nobody told it.', view: [fields(stock, 4), posters(['id', 'name', 'price_cents'], twoRows)] },
        { button: 'Open the shop page', say: 'Django believes the class. So it asks for a column that is not there, and the page breaks.', view: [{ t: 'code', lang: 'sql', text: 'SELECT id, name, price_cents, stock\nFROM shop_poster' }, { t: 'out', title: 'Error', tone: 'bad', text: 'OperationalError:\nno such column: shop_poster.stock' }] },
        { button: 'Run makemigrations', say: 'Django compares the class with the older migration files, and writes a new file with the difference. This is only a plan. The table is still the same.', view: [{ t: 'out', title: 'Terminal', text: "$ python manage.py makemigrations\nMigrations for 'shop':\n  shop/migrations/0002_poster_stock.py\n    + Add field stock to poster" }, posters(['id', 'name', 'price_cents'], twoRows)] },
        { button: 'Run migrate', say: 'Now the plan runs. The table gets the new column, and the old rows get the default, 0. Both sides match again.', view: [{ t: 'out', title: 'Terminal', text: '$ python manage.py migrate\n  Applying shop.0002_poster_stock... OK' }, posters(['id', 'name', 'price_cents', 'stock'], [{ cells: ['1', 'Folk Night', '500', '0'], tone: 'changed' }, { cells: ['2', 'Attic Jazz', '900', '0'], tone: 'changed' }])] },
        { button: 'See how it remembers', say: 'Each database has a table with the names of the migrations it already ran. Run `migrate` again and Django sees both names there, so it does nothing.', view: [{ t: 'table', name: 'django_migrations', cols: ['app', 'name'], rows: [{ cells: ['shop', '0001_initial'] }, { cells: ['shop', '0002_poster_stock'], tone: 'new' }] }, { t: 'note', text: 'Your laptop, your friend’s laptop and the live site each have their own list.' }] },
      ],
      moral: '`makemigrations` **writes the plan**. `migrate` **does it**, once in each database. You need both, and the plan goes into git with your code.',
    },
    {
      kind: 'code',
      title: 'Read a migration file',
      intro: 'Django wrote this file. You will mostly read them, not write them. It is a class with two lists.',
      file: 'shop/migrations/0002_poster_stock.py',
      code: `
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("shop", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="poster",
            name="stock",
            field=models.PositiveIntegerField(
                default=0
            ),
        ),
    ]
`,
      stops: [
        { line: 4, say: 'Django looks for a class with exactly this name, `Migration`, in every file in the `migrations` folder.' },
        { line: [6, 8], say: '“Run 0001 before me.” The order comes from here, not from the number in the file name. The numbers are there for people.' },
        { line: [10, 11], say: 'The list of changes, from top to bottom. Other ones you will meet are `CreateModel`, `AlterField`, `RemoveField` and `RenameField`.' },
        { line: [12, 13], say: 'Which model, and the name of the new field.' },
        { line: [14, 16], say: 'A copy of the field from your class. The posters that are already there need a value, and `default=0` gives them one.', show: 'Folk Night: stock = 0\nAttic Jazz: stock = 0' },
      ],
      lab: {
        file: 'shop/migrations/0002_poster_stock.py', django: true, hidden: { 'gigs/sql.py': rowsHelper },
        before: 'from django.db import models\n\n\nclass Poster(models.Model):\n    name = models.CharField(max_length=40)\n    price_cents = models.PositiveIntegerField()',
        rows: 'Poster.objects.create(name="Folk Night", price_cents=500)\nPoster.objects.create(name="Attic Jazz", price_cents=900)',
        demo: 'from gigs.sql import rows\nshow(rows("SELECT * FROM shop_poster"), "Before")\napply_migration()\nshow(rows("SELECT id, name, price_cents, stock FROM shop_poster"), "After")',
      },
      more: [
        { title: 'Why does the SQL tab show a whole new table?', text: 'This page uses SQLite, which is not good at changing a table. So Django makes a new table, copies the rows, and swaps the names. On Postgres it is about one line, like the one below. To see the SQL for your own database, run `python manage.py sqlmigrate shop 0002`.', code: 'ALTER TABLE shop_poster\nADD COLUMN stock integer DEFAULT 0 NOT NULL;', lang: 'sql' },
      ],
    },
    {
      kind: 'guess',
      title: 'What goes wrong here?',
      questions: [
        { ask: 'You add a field, run `makemigrations`, and put the new code live. Nobody runs `migrate` there. What do visitors see?', options: [
          { text: 'The old page, until somebody runs migrate', why: 'The new code is already running, and it asks for the new column on every visit.' },
          { text: 'An error on every page that reads this table', right: true, why: 'The new class asks for a column that the live table does not have. The file with the plan is there, but nobody ran it.' },
          { text: 'The page works, and the new field is empty', why: 'Django does not fill the gap for you. The database says “no such column”.' },
        ] },
        { ask: 'The table has 2000 posters. You add `weight = models.PositiveIntegerField()` with no default. What does `makemigrations` do?', options: [
          { text: 'It uses 0 for the old posters', why: 'Django does not guess. For a weight, 0 would be a lie.' },
          { text: 'It stops and asks what the old rows should get', right: true, why: 'The column may not be empty, and 2000 rows have no weight. You type a value for them now, or you stop and add a default or `null=True`.' },
          { text: 'It works, but only new posters have a weight', why: 'That would need a column that may be empty: `null=True`.' },
        ] },
        { ask: 'You rename the field `name` to `title`. Django asks “Was poster.name renamed to poster.title?” You press Enter, which means no. What is in the migration?', options: [
          { text: 'Remove `name`, then add `title`', right: true, why: 'All the names are deleted, and `title` is a new column. Read the file before you run it. For a rename you want to see `RenameField`.' },
          { text: 'Nothing, because you said no', why: 'You only said “it was not a rename”. Django still sees one field gone, and one new.' },
          { text: 'Rename `name` to `title`', why: 'That is what you get if you answer yes.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Add three fields to a table with rows in it',
      intro: 'Two posters are already in the table. Each new field needs an answer for them. The Printed tab shows the migration that Django writes from your class.',
      template: `
from django.db import models


class Poster(models.Model):
    name = models.CharField(max_length=40)

    # Old posters: we have 0 of them.
    stock = models.PositiveIntegerField(
        {{1}}=0
    )
    # Old posters are not signed.
    is_signed = models.BooleanField(
        default={{2}}
    )
    # Old posters: we don't know the day.
    printed_on = models.DateField(
        {{3}}=True, blank=True
    )
`,
      gaps: [
        { answer: 'default', hint: 'The option that says which value to use when nobody gives one.', wrong: 'null', tips: [[/^(null|blank)$/, 'That one is yes or no. Here you give a value, 0.'], [/^(value|initial)$/, 'Close. You used the right word in the last lesson, for the price of a poster.']] },
        { answer: 'False', hint: 'No, in Python. Mind the first letter.', wrong: 'false', tips: [[/^(false|true)$/, 'Python writes it with a capital letter.'], [/^True$/, 'Then every old poster would be sold as signed.'], [/["']/, 'No quotes. Text with letters in it counts as true.']] },
        { answer: 'null', hint: 'Which option lets the **table** hold “we don’t know”?', wrong: 'default', tips: [[/^blank$/, '`blank` is for forms, and it is already there.'], [/^default$/, 'True is not a date.']] },
      ],
      lab: {
        file: 'shop/models.py', django: true,
        before: 'from django.db import models\n\n\nclass Poster(models.Model):\n    name = models.CharField(max_length=40)',
        rows: 'Poster.objects.create(name="Folk Night")\nPoster.objects.create(name="Attic Jazz")',
        demo: 'show(Poster.objects.all(), "shop_poster after migrate")\nfor migration in make_migrations():\n    print(migration_text(migration))',
      },
      checks: `
@check("Both old posters are still there")
def _():
    eq([p.name for p in Poster.objects.order_by("id")], ["Folk Night", "Attic Jazz"])

@check("Old posters have a stock of 0")
def _():
    eq([p.stock for p in Poster.objects.all()], [0, 0])

@check("Old posters are not signed")
def _():
    eq([p.is_signed for p in Poster.objects.all()], [False, False])

@check("The print day of old posters is unknown")
def _():
    eq([p.printed_on for p in Poster.objects.all()], [None, None])
`,
      done: 'Every new field had an answer for the old rows: a default, or “we don’t know”. That is the first thing to check in any migration.',
    },
    {
      kind: 'code',
      title: 'A migration can also change the rows',
      intro: 'The table has a new column, `label`. It is empty for old posters. This migration fills it in. People call this a **data migration**, and you write it yourself.',
      file: 'shop/migrations/0003_fill_labels.py',
      code: `
from django.db import migrations


def fill_labels(apps, schema_editor):
    Poster = apps.get_model("shop", "Poster")
    for poster in Poster.objects.filter(label=""):
        poster.label = poster.name + " poster"
        poster.save()


class Migration(migrations.Migration):

    dependencies = [
        ("shop", "0002_poster_label"),
    ]

    operations = [
        migrations.RunPython(
            fill_labels,
            migrations.RunPython.noop,
        ),
    ]
`,
      stops: [
        { line: 4, say: 'A normal function. Django calls it with two things. `apps` is the one you need.' },
        { line: 5, say: 'Get the model from `apps`, **not** with an import. This gives you the class as it was at this step. The class in `models.py` may have newer fields that this table does not have yet. The one from `apps` does not have your own methods.' },
        { line: [6, 8], say: '`filter(label="")` gives only the posters with an empty label. Change each one and save it. A label that somebody typed by hand stays.', show: '"" becomes "Folk Night poster"\n"Signed by Sam" stays' },
        { line: [13, 15], say: 'The column is made in 0002, so that one has to run first.' },
        { line: [18, 19], say: '`RunPython` runs your function. No brackets after the name: Django calls it later.' },
        { line: 20, say: 'What to do if you go **back**. `noop` means “do nothing”. Leave this out, and going back raises an error.' },
      ],
      lab: {
        file: 'shop/migrations/0003_fill_labels.py', django: true, hidden: { 'gigs/sql.py': rowsHelper },
        before: 'from django.db import models\n\n\nclass Poster(models.Model):\n    name = models.CharField(max_length=40)\n    label = models.CharField(max_length=80, blank=True)',
        rows: 'Poster.objects.create(name="Folk Night")\nPoster.objects.create(name="Attic Jazz", label="Signed by Sam")',
        demo: 'from gigs.sql import rows\nshow(rows("SELECT * FROM shop_poster"), "Before")\napply_migration()\nshow(rows("SELECT * FROM shop_poster"), "After")',
      },
      more: [{ title: 'How do I start such a file?', text: 'Run `python manage.py makemigrations shop --empty`. Django makes a file with the right number and the right `dependencies`. You add the function. To go back to an older step, run `python manage.py migrate shop 0002`.' }],
    },
    {
      kind: 'write',
      title: 'Move the prices to cents',
      intro: 'Old posters have a `price` like 5, which means 5.00. Migration 0002 added `price_cents`, which is 0 for now. Fill it in: 5 becomes 500. Going back should work, and do nothing. Look at `shop/models.py` in the other tab. It is newer than the table!',
      starter: `
from django.db import migrations


def fill_cents(apps, schema_editor):
    # For each poster: price_cents = price * 100
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("shop", "0002_poster_price_cents"),
    ]

    # Run fill_cents here
    operations = []
`,
      answer: `
from django.db import migrations


def fill_cents(apps, schema_editor):
    Poster = apps.get_model("shop", "Poster")
    for poster in Poster.objects.all():
        poster.price_cents = poster.price * 100
        poster.save()


class Migration(migrations.Migration):

    dependencies = [
        ("shop", "0002_poster_price_cents"),
    ]

    operations = [
        migrations.RunPython(
            fill_cents,
            migrations.RunPython.noop,
        ),
    ]
`,
      hints: ['Two parts: a function that changes the rows, and a line in `operations` that runs it.', 'In the function, start with `Poster = apps.get_model("shop", "Poster")`. Then loop over `Poster.objects.all()`.', 'In the list, put `migrations.RunPython(fill_cents, migrations.RunPython.noop)`.'],
      tips: [[/RunPython\(\s*\w+\(/, 'Give Django the function itself, without `()`. It calls the function later.'], [/from shop\.models import|import shop/, 'That is today’s class. It asks for a column that this table does not have yet. Get the model from `apps`.']],
      lab: {
        file: 'shop/migrations/0003_fill_cents.py', django: true, hidden: { 'gigs/sql.py': rowsHelper },
        given: { 'shop/models.py': 'from django.db import models\n\n\nclass Poster(models.Model):\n    name = models.CharField(max_length=40)\n    price = models.PositiveIntegerField()\n    price_cents = models.PositiveIntegerField(default=0)\n    # Comes with migration 0004:\n    stock = models.PositiveIntegerField(default=0)' },
        before: 'from django.db import models\n\n\nclass Poster(models.Model):\n    name = models.CharField(max_length=40)\n    price = models.PositiveIntegerField()\n    price_cents = models.PositiveIntegerField(default=0)',
        rows: 'Poster.objects.create(name="Folk Night", price=5)\nPoster.objects.create(name="Attic Jazz", price=9)\nPoster.objects.create(name="Open Mic", price=0)',
        demo: 'from gigs.sql import rows\nshow(rows("SELECT * FROM shop_poster"), "Before")\napply_migration()\nshow(rows("SELECT * FROM shop_poster"), "After")',
      },
      checks: `
from gigs.sql import rows

@check("5 becomes 500, 9 becomes 900, and 0 stays 0")
def _():
    apply_migration()
    got = {r["name"]: r["price_cents"] for r in rows("SELECT name, price_cents FROM shop_poster")}
    eq(got, {"Folk Night": 500, "Attic Jazz": 900, "Open Mic": 0})

@check("The old names and prices are not touched")
def _():
    apply_migration()
    got = {r["name"]: r["price"] for r in rows("SELECT name, price FROM shop_poster")}
    eq(got, {"Folk Night": 5, "Attic Jazz": 9, "Open Mic": 0})

@check("You can go back without an error")
def _():
    steps = module.Migration.operations
    ok(steps, "The operations list is empty, so nothing runs.")
    ok(all(step.reversible for step in steps), "Django can’t go back over this step. Give RunPython a second value: migrations.RunPython.noop.")
`,
      wrong: [
        { code: 'from django.db import migrations\nfrom shop.models import Poster\n\n\ndef fill_cents(apps, schema_editor):\n    for poster in Poster.objects.all():\n        poster.price_cents = poster.price * 100\n        poster.save()\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_poster_price_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n', why: 'imports today’s class, which has a column the table does not have yet' },
        { code: 'from django.db import migrations\n\n\ndef fill_cents(apps, schema_editor):\n    Poster = apps.get_model("shop", "Poster")\n    for poster in Poster.objects.all():\n        poster.price_cents = poster.price * 100\n        poster.save()\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_poster_price_cents")]\n    operations = [migrations.RunPython(fill_cents)]\n', why: 'no way back' },
        { code: 'from django.db import migrations\n\n\ndef fill_cents(apps, schema_editor):\n    Poster = apps.get_model("shop", "Poster")\n    for poster in Poster.objects.all():\n        poster.price_cents = poster.price * 100\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_poster_price_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n', why: 'changes the objects but never saves them' },
      ],
      alsoRight: [
        'from django.db import migrations\nfrom django.db.models import F\n\n\ndef fill_cents(apps, schema_editor):\n    Poster = apps.get_model("shop", "Poster")\n    Poster.objects.update(price_cents=F("price") * 100)\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_poster_price_cents")]\n    operations = [migrations.RunPython(fill_cents, migrations.RunPython.noop)]\n',
        'from django.db import migrations\n\n\ndef fill_cents(apps, schema_editor):\n    Poster = apps.get_model("shop", "Poster")\n    for poster in Poster.objects.filter(price_cents=0):\n        poster.price_cents = poster.price * 100\n        poster.save(update_fields=["price_cents"])\n\n\ndef go_back(apps, schema_editor):\n    pass\n\n\nclass Migration(migrations.Migration):\n    dependencies = [("shop", "0002_poster_price_cents")]\n    operations = [migrations.RunPython(fill_cents, reverse_code=go_back)]\n',
      ],
      done: 'New column, then fill it, each in its own migration. Later, when no code reads `price` any more, one last migration can remove it.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The live site has been running migration 0001 for months. An agent got the task “allow longer poster names”. It also changed `models.py` to 80, and that part is fine.',
      pr: 'Allow poster names up to 80 letters',
      claim: 'Raises the limit from 40 to 80 in the model and in the migration. All tests pass on a fresh database.',
      file: 'shop/migrations/0001_initial.py',
      diff: `
 class Migration(migrations.Migration):
     initial = True
     dependencies = []
 
     operations = [
         migrations.CreateModel(
             name="Poster",
             fields=[
                 ("id", models.BigAutoField(primary_key=True)),
                 ("name", models.CharField(
-                    max_length=40
+                    max_length=80
                 )),
                 ("price_cents", models.PositiveIntegerField()),
             ],
         ),
     ]
`,
      bug: [12, 11],
      found: 'This file already ran on the live site. Django has its name on the list, so it will **not** run again.',
      miss: 'That line did not change. Look at what did, and ask: has this file already run somewhere?',
      questions: [
        { ask: 'What happens on the live site, which uses Postgres?', options: [
          { text: '`migrate` sees the change and makes the column longer', why: 'Django remembers only the **name** of the file. It does not look at what is inside it again.' },
          { text: '`migrate` does nothing, and a name of 60 letters gives an error', right: true, why: 'The live column still ends at 40. The tests made a new database from the new file, so for them it worked.' },
          { text: '`migrate` makes a second table with the longer name', why: 'It skips 0001, because that name is on its list. And there can’t be two tables with one name.' },
        ] },
        { ask: 'What should the agent do instead?', options: [
          { text: 'Put 0001 back, and run `makemigrations`', right: true, why: 'Django then writes a **new** file with `AlterField`. New files run everywhere, in the same order.' },
          { text: 'Delete the row for 0001 in `django_migrations`', why: 'Then Django runs 0001 again and tries to create a table that is already there. Error.' },
          { text: 'Tell everyone to make a new database', why: 'Fine on a laptop. On the live site that throws away every order.' },
        ] },
      ],
      ask: 'Does this PR change an old migration file, or add a new one? Old ones that already ran are history.',
    },
  ],
  sources: [
    { label: 'Django 5.2: migrations', url: 'https://docs.djangoproject.com/en/5.2/topics/migrations/' },
    { label: 'Django 5.2: data migrations', url: 'https://docs.djangoproject.com/en/5.2/topics/migrations/#data-migrations' },
    { label: 'Django 5.2: old versions of your models', url: 'https://docs.djangoproject.com/en/5.2/topics/migrations/#historical-models' },
    { label: 'Django 5.2: RunPython and going back', url: 'https://docs.djangoproject.com/en/5.2/ref/migration-operations/#runpython' },
  ],
} satisfies Lesson;
