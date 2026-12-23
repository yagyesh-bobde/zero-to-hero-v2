import type { Lesson } from '../../types';

export default {
  id: 'tx-get-or-create',
  steps: [
    {
      kind: 'watch',
      title: 'Two taps, two accounts',
      intro: 'Fay joins the site. Her phone is slow, so she taps the button twice. Two workers get the same request at almost the same time.',
      scenes: [
        { say: 'Each worker first checks: is there a customer with this email?', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Fays', rows: [{ lane: 0, text: 'Is Fay there?', value: '0' }] }] },
        { button: 'Both check', say: 'Both hear “no”. Both answers are true, right now.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Fays', rows: [{ lane: 0, text: 'Is Fay there? No', value: '0' }, { lane: 1, text: 'Is Fay there? No', value: '0' }] }] },
        { button: 'Both create', say: 'So both create her. Fay now has two accounts. Her order goes to one, and she logs in to the other.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Fays', rows: [{ lane: 0, text: 'Is Fay there? No', value: '0' }, { lane: 1, text: 'Is Fay there? No', value: '0' }, { lane: 0, text: 'Create Fay', value: '1', tone: 'good' }, { lane: 1, text: 'Create Fay', value: '2', tone: 'bad' }] }] },
        { button: 'Can a lock help?', say: 'In the last lesson we locked the row. Here there is **no row yet**. You can’t put a lock on something that does not exist.', view: [{ t: 'code', text: 'Customer.objects\n    .select_for_update()\n    .filter(email=email)' }, { t: 'out', title: 'Locked', text: '0 rows' }] },
        { button: 'Make the email unique', say: 'So let the database say no. With a unique rule on the email, the second create fails. There is never a second Fay.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Fays', rows: [{ lane: 0, text: 'Create Fay', value: '1', tone: 'good' }, { lane: 1, text: 'Create Fay: IntegrityError', value: '1', tone: 'warn' }] }] },
        { button: 'And don’t crash', say: 'Worker B catches that error and thinks: “Ah, she exists now”. It fetches her and goes on. That is what `get_or_create` does for you.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Fays', rows: [{ lane: 0, text: 'Create Fay', value: '1', tone: 'good' }, { lane: 1, text: 'Create Fay: IntegrityError', value: '1', tone: 'warn' }, { lane: 1, text: 'Get Fay', value: '1', tone: 'good' }] }] },
      ],
      moral: '“Check, then create” always has a gap. **A unique rule in the database closes it**, whoever does the writing. `get_or_create` is the polite way to live with that rule.',
    },
    {
      kind: 'code',
      title: 'get_or_create, line by line',
      intro: 'The most important part is what goes inside `defaults`, and what stays outside.',
      file: 'gigs/join.py',
      code: `
from gigs.models import Customer


def join(email, name):
    customer, created = Customer.objects.get_or_create(
        email=email,
        defaults={"name": name},
    )
    if created:
        print("Welcome,", customer.name)
    else:
        print("Hello again,", customer.name)
    return customer


first = join("fay@example.com", "Fay")
second = join("fay@example.com", "Fay Miller")
print("same person:", first.pk == second.pk)
`,
      js: `
// By hand, in JS words
let customer = await db.findCustomer({ email });
let created = false;
if (!customer) {
  try {
    customer = await db.insertCustomer({ email, name });
    created = true;
  } catch (error) {
    if (!isUniqueError(error)) throw error;
    // someone else was faster
    customer = await db.findCustomer({ email });
  }
}
`,
      stops: [
        { line: 5, js: [2, 3], say: 'It gives back **two** things in a tuple: the object, and True or False for “did I make it just now?”.' },
        { line: 6, js: 2, say: 'Outside `defaults`: what to **search** for. This should be the thing that is unique in the database.', show: 'SELECT ... WHERE email = "fay@example.com"' },
        { line: 7, js: 6, say: 'Inside `defaults`: what to fill in **only if** it has to be created. It is not part of the search.', show: 'INSERT ... (name, email) VALUES ("Fay", "fay@example.com")' },
        { line: [9, 12], js: 7, say: 'Use `created` for things that should happen once, like a welcome message.' },
        { line: 17, say: 'The second call finds her by email. The new name is ignored, because `defaults` is only for creating. So it prints the old name.', show: 'created = False, customer.name = "Fay"' },
      ],
      lab: { file: 'gigs/join.py', django: true },
      output: `
Welcome, Fay
Hello again, Fay
same person: True
`,
      more: [
        { title: 'Its sister: update_or_create', text: 'Same search. But if the row is there, it **writes** the `defaults` into it. People also call this an upsert.', code: 'customer, created = Customer.objects.update_or_create(\n    email=email,\n    defaults={"name": name},\n)' },
        { title: 'Many rows at once', text: 'For a long list, one query per row is slow. `bulk_create` with `ignore_conflicts=True` sends them all in one go, and the database skips those that would be a double. The price: you don’t learn which ones were skipped, and the objects you get back have no id.', code: 'Customer.objects.bulk_create(\n    people, ignore_conflicts=True,\n)' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Look at two things: what is searched for, and what the database keeps unique.',
      questions: [
        { ask: 'The column `phone` is **not** unique. Two requests run this in the same moment. What can happen?', code: 'Person.objects.get_or_create(\n    phone="555",\n)', options: [
          { text: 'Two rows with the same phone', right: true, why: 'Nothing says no to the second insert. And from then on, each call raises `MultipleObjectsReturned`, because it finds two. The name sounds safe, but the unique rule does the real work.' },
          { text: 'One row, `get_or_create` takes care of it', why: 'It can only react when the **database** refuses. Without a unique rule, the database is happy with both.' },
          { text: 'An IntegrityError in one of them', why: 'That error needs a rule to break. There is none on `phone`.' },
        ] },
        { ask: 'Asha exists with the name “Asha”. What does this change?', code: 'Customer.objects.get_or_create(\n    email="asha@example.com",\n    defaults={"name": "Asha Rao"},\n)', options: [
          { text: 'Her name becomes “Asha Rao”', why: 'That would be `update_or_create`. Here, `defaults` is only used for a new row.' },
          { text: 'A second Asha is created', why: 'The search is by email only, and that finds her.' },
          { text: 'Nothing, you get the old Asha', right: true, why: 'She is found, so nothing is written, and `created` is False.' },
        ] },
        { ask: 'You catch an `IntegrityError` yourself, inside a bigger transaction. What must be around the `create()`?', options: [
          { text: 'Its own `with transaction.atomic():`', right: true, why: 'Then only that small part is rolled back. Without it, the big transaction is broken and the next query fails. `get_or_create` does this for you.' },
          { text: 'A `select_for_update()`', why: 'A lock needs a row, and the row is not there yet.' },
          { text: 'Nothing, `try` and `except` are enough', why: 'Python is fine then, but the transaction is not. The next query raises a `TransactionManagementError`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Keep the names up to date',
      intro: 'A newsletter tool sends us emails and names. New people should be added. People we know should get their **new name**.',
      words: [['Upsert', 'Update the row if it is there, insert it if not. A mix of the two words.']],
      template: `
from gigs.models import Customer

def save_contact(email, name):
    customer, created = Customer.objects.{{1}}(
        {{2}}=email,
        {{3}}={"name": name},
    )
    return "added" if {{4}} else "updated"
`,
      gaps: [
        { answer: 'update_or_create', hint: 'The sister of `get_or_create`, which also writes to a row that is there already.', wrong: 'get_or_create', tips: [[/^get_or_create$/, 'That leaves people we know as they are. Their new name would be lost.'], [/^upsert$/, 'That is what people call it. In Django the name is longer.']] },
        { answer: 'email', hint: 'What do we search by? Think of the column that is unique.', wrong: 'name', tips: [[/^name$/, 'Two people can have the same name.']] },
        { answer: 'defaults', hint: 'The values to write, but not to search for.', wrong: 'default', tips: [[/^default$/, 'With an s at the end.'], [/^create_defaults$/, 'Those are used only for a **new** row. People we know would keep the old name.']] },
        { answer: 'created', hint: 'The second thing you get back. True or False.', wrong: 'customer', tips: [[/^customer$/, 'That is always there, for old and new people. Use the True or False one.']] },
      ],
      lab: { file: 'gigs/contacts.py', django: true, demo: 'print("Asha:", save_contact("asha@example.com", "Asha Rao"))\nprint("Fay:", save_contact("fay@example.com", "Fay"))\nshow(Customer.objects.order_by("id"))' },
      checks: `
@check("Asha gets her new name, and stays one person")
def _():
    eq(save_contact("asha@example.com", "Asha Rao"), "updated")
    eq(Customer.objects.get(email="asha@example.com").name, "Asha Rao")
    eq(Customer.objects.count(), 4)

@check("Fay is new, so she is added")
def _():
    eq(save_contact("fay@example.com", "Fay"), "added")
    eq(Customer.objects.get(email="fay@example.com").name, "Fay")
`,
      done: 'Search by what is unique, write the rest. That is the whole trick, for both sisters.',
    },
    {
      kind: 'write',
      title: 'A gift that is added only once',
      intro: 'Each gift has a `reference`, like `gift-77`. It is unique in the table. Add the money once, even if two workers get the same gift in the same moment.',
      starter: `
from gigs.models import GiftCardEntry


def add_gift(customer_id, cents, reference):
    # Add a line with reason "gift".
    # Return True if you added it.
    # Return False if this reference was there already.
    if GiftCardEntry.objects.filter(reference=reference).exists():
        return False
    GiftCardEntry.objects.create(
        customer_id=customer_id, amount_cents=cents,
        reason="gift", reference=reference)
    return True
`,
      answer: `
from gigs.models import GiftCardEntry


def add_gift(customer_id, cents, reference):
    line, created = GiftCardEntry.objects.get_or_create(
        reference=reference,
        defaults={
            "customer_id": customer_id,
            "amount_cents": cents,
            "reason": "gift",
        },
    )
    return created
`,
      hints: ['The starter has the gap: check first, create later. Which one method does both?', 'Search only by `reference`. Everything else goes into `defaults`.', '`get_or_create` gives back `(line, created)`. And `created` is exactly the answer we want.'],
      lab: { file: 'gigs/gifts.py', django: true, demo: 'print("first time:", add_gift(4, 1500, "gift-77"))\nprint("second time:", add_gift(4, 1500, "gift-77"))\nshow(GiftCardEntry.objects.filter(customer_id=4))' },
      checks: `
from django.db import IntegrityError, connection
from gigs.models import GiftCardEntry

def with_a_rival(reference, action):
    """Right after your code looked for the reference, another worker adds it."""
    state = {"done": False, "locked": False}

    def spy(execute, sql, params, many, context):
        result = execute(sql, params, many, context)
        state["locked"] = state["locked"] or "FOR UPDATE" in sql
        looked = sql.startswith("SELECT") and reference in str(params)
        if looked and not state["done"] and not state["locked"]:
            state["done"] = True
            GiftCardEntry.objects.bulk_create([GiftCardEntry(
                customer_id=4, amount_cents=1500, reason="gift", reference=reference)])
        return result

    with connection.execute_wrapper(spy):
        return action()

@check("A new gift is added, and you get True")
def _():
    eq(add_gift(4, 1500, "gift-77"), True)
    line = GiftCardEntry.objects.get(reference="gift-77")
    eq((line.customer_id, line.amount_cents, line.reason), (4, 1500, "gift"))

@check("The same gift again gives False, and no second line")
def _():
    add_gift(4, 1500, "gift-77")
    eq(add_gift(4, 1500, "gift-77"), False)
    eq(GiftCardEntry.objects.filter(customer_id=4).count(), 1)

@check("The same reference with another amount changes nothing")
def _():
    add_gift(4, 1500, "gift-77")
    eq(add_gift(4, 9900, "gift-77"), False)
    eq(GiftCardEntry.objects.get(reference="gift-77").amount_cents, 1500)

@check("Another worker is faster by a blink, and nothing crashes")
def _():
    try:
        got = with_a_rival("gift-88", lambda: add_gift(4, 1500, "gift-88"))
    except IntegrityError:
        fail("Your check said “not there”. Then another worker added gift-88, and your create crashed. Let get_or_create handle that.")
    rows = GiftCardEntry.objects.filter(reference="gift-88").count()
    eq(rows, 1)
    ok(got in (True, False), f"Give back True or False. You gave {got!r}.")
`,
      wrong: [
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef add_gift(customer_id, cents, reference):\n    line, created = GiftCardEntry.objects.get_or_create(\n        reference=reference, customer_id=customer_id, amount_cents=cents, reason="gift")\n    return created\n', why: 'searches by amount too, so another amount crashes' },
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef add_gift(customer_id, cents, reference):\n    line, created = GiftCardEntry.objects.update_or_create(\n        reference=reference,\n        defaults={"customer_id": customer_id, "amount_cents": cents, "reason": "gift"})\n    return created\n', why: 'overwrites the amount of an old gift' },
        { code: 'from gigs.models import GiftCardEntry\n\n\ndef add_gift(customer_id, cents, reference):\n    return GiftCardEntry.objects.get_or_create(\n        reference=reference,\n        defaults={"customer_id": customer_id, "amount_cents": cents, "reason": "gift"})\n', why: 'gives back the tuple, which always counts as true' },
      ],
      alsoRight: [
        'from django.db import IntegrityError, transaction\nfrom gigs.models import GiftCardEntry\n\n\ndef add_gift(customer_id, cents, reference):\n    try:\n        with transaction.atomic():\n            GiftCardEntry.objects.create(\n                customer_id=customer_id, amount_cents=cents,\n                reason="gift", reference=reference)\n    except IntegrityError:\n        return False\n    return True\n',
        'from django.db import transaction\nfrom gigs.models import Customer, GiftCardEntry\n\n\ndef add_gift(customer_id, cents, reference):\n    with transaction.atomic():\n        Customer.objects.select_for_update().get(pk=customer_id)\n        if GiftCardEntry.objects.filter(reference=reference).exists():\n            return False\n        GiftCardEntry.objects.create(\n            customer_id=customer_id, amount_cents=cents, reason="gift", reference=reference)\n        return True\n',
      ],
      done: 'Once, even with a rival who is faster by a blink. The lab really added a row between your look and your create.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'At checkout, people type their name and email. An agent made sure that nobody gets a second account. (`_` is a name for a value you don’t need.)',
      pr: 'Reuse the customer at checkout',
      claim: 'Uses `get_or_create`, so there are no doubles and no race. Tested: buying twice with the same details gives one customer.',
      file: 'gigs/checkout.py',
      diff: `
 def checkout(name, email, event_id):
-    customer = Customer.objects.create(name=name, email=email)
+    customer, _ = Customer.objects.get_or_create(
+        name=name,
+        email=email,
+    )
     return Order.objects.create(
         customer=customer,
         event_id=event_id,
     )
`,
      bug: [4],
      found: 'The name is part of the **search**. With another spelling nothing is found, so it tries to create a customer whose email is already taken.',
      miss: 'That line is fine. For each argument, ask: is it something to search by, or something to fill in?',
      questions: [
        { ask: 'Asha bought before as “Asha”. Today she types “Asha Rao”. What does she see?', options: [
          { text: 'Her order, on her old account', why: 'It would be so, if the search used only the email.' },
          { text: 'Her order, on a second account', why: 'The unique email stops that. But not in a friendly way.' },
          { text: 'An error page, and no ticket', right: true, why: 'Search for the name **and** the email: nothing. Create: `IntegrityError`, the email exists. Search again: still nothing. So the error comes out, only for returning customers.' },
        ] },
        { ask: 'What is the fix?', options: [
          { text: 'Search by `email`, put the name in `defaults`', right: true, why: '`get_or_create(email=email, defaults={"name": name})`. Search by what is unique, fill in the rest.' },
          { text: 'Remove the unique rule from `email`', why: 'Then the error is gone and the doubles are back.' },
          { text: 'Catch the IntegrityError and show “try again”', why: 'She can try all day. It fails each time.' },
        ] },
      ],
      ask: 'Are the search fields exactly the unique ones? Is everything else in `defaults`?',
    },
  ],
  simulated: 'This page has no second worker. To test your code, the lab adds a rival’s row by itself, right after your code looks for it. The database, the unique rule and the error are real.',
  sources: [
    { label: 'Django 5.2: get_or_create', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#get-or-create' },
    { label: 'Django 5.2: update_or_create', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#update-or-create' },
    { label: 'Django 5.2: bulk_create', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#bulk-create' },
    { label: 'Django 5.2: catching errors around atomic', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#django.db.transaction.atomic' },
  ],
} satisfies Lesson;
