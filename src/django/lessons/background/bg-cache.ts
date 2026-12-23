import type { Lesson } from '../../types';

export default {
  id: 'bg-cache',
  steps: [
    {
      kind: 'watch',
      title: 'The same slow question, all day long',
      intro: 'The home page shows the most popular shows. To find them, the database must count thousands of orders.',
      words: [
        ['Cache', 'A place for **copies** of answers, so you don’t have to work them out again.'],
        ['Redis', 'A small, very fast program that keeps data in memory. Think of one big dict that all your servers share.'],
        ['Timeout', 'How many seconds a copy may live. Also called TTL, “time to live”.'],
        ['Stale', 'Old. The copy no longer matches the real data.'],
      ],
      scenes: [
        { say: 'Asha opens the home page. Counting all the orders takes 80 ms. That is fine for one person.', view: [{ t: 'flow', nodes: [{ name: 'Home page', icon: 'browser', note: 'waits 80 ms' }, { name: 'Django', icon: 'server' }, { name: 'Database', icon: 'db', note: 'counts once' }], move: { from: 2, to: 0, label: 'top 5 shows' } }] },
        { button: '1000 people open it', say: 'Now a singer posts the link. The database counts the same orders 1000 times, and gets the same answer 1000 times.', view: [{ t: 'flow', nodes: [{ name: 'Home page', icon: 'browser', note: 'waits and waits', tone: 'bad' }, { name: 'Django', icon: 'server' }, { name: 'Database', icon: 'db', note: 'counts 1000 times', tone: 'bad' }], move: { from: 1, to: 2, label: 'top 5? top 5? top 5?', tone: 'bad' } }] },
        { button: 'Keep a copy', say: 'So we add Redis. The first person still waits. But this time Django also puts a copy of the answer in Redis, for 60 seconds.', view: [{ t: 'flow', nodes: [{ name: 'Django', icon: 'server', note: 'has the answer' }, { name: 'Redis', icon: 'redis', note: 'copy, 60 s left', tone: 'good' }, { name: 'Database', icon: 'db', note: 'counted once' }], move: { from: 0, to: 1, label: 'top 5 shows', tone: 'good' } }] },
        { button: 'The next 999 people', say: 'Everyone else gets the copy. It takes about 1 ms, and the database can rest.', view: [{ t: 'flow', nodes: [{ name: 'Home page', icon: 'browser', note: 'quick', tone: 'good' }, { name: 'Django', icon: 'server' }, { name: 'Redis', icon: 'redis', note: 'copy, 41 s left' }, { name: 'Database', icon: 'db', note: 'resting' }], move: { from: 2, to: 0, label: 'the copy', tone: 'good' } }] },
        { button: 'Then the data changes', say: 'A show is cancelled. The database knows. The copy does not. For up to 41 more seconds, people see a show that is not happening.', view: [{ t: 'compare', sides: [{ title: 'The truth', tone: 'good', blocks: [{ t: 'stack', name: 'Database', items: [{ text: 'Folk Night' }, { text: 'Attic Jazz' }] }] }, { title: 'The copy', tone: 'bad', blocks: [{ t: 'stack', name: 'Redis', items: [{ text: 'Folk Night' }, { text: 'Attic Jazz' }, { text: 'Loud Fridays (cancelled)', tone: 'bad' }] }] }] }] },
      ],
      moral: 'A cache swaps **always right** for **very fast**. So before you add one, ask: how old may this answer be?',
    },
    {
      kind: 'code',
      title: 'Look in the cache first, then in the database',
      intro: 'Almost all caching code has this shape. Its name is **cache-aside**.',
      file: 'gigs/cards.py',
      code: `
from django.core.cache import cache
from gigs.models import Event


def card_key(event_id):
    return f"event-card:{event_id}"


def event_card(event_id):
    card = cache.get(card_key(event_id))
    if card is None:
        print("asking the database")
        event = Event.objects.get(pk=event_id)
        card = {"title": event.title, "price": event.price_cents}
        cache.set(card_key(event_id), card, timeout=60)
    return card


def set_price(event_id, cents):
    Event.objects.filter(pk=event_id).update(price_cents=cents)
    cache.delete(card_key(event_id))
`,
      js: `
const cache = new Map();

async function eventCard(id) {
  let card = cache.get(id);
  if (card === undefined) {
    card = await loadCard(id);
    cache.set(id, card);
  }
  return card;
}
// But a Map lives in one process, has no
// timeout, and is gone after a restart.
`,
      jsTitle: 'You may have done this with a Map',
      stops: [
        { line: [5, 6], js: 4, say: 'A cache works like a dict: every copy has a **key**, which is its name. The event id is in the key, so each event has its own copy. We make the key in one place only.', show: 'card_key(1) = "event-card:1"' },
        { line: 10, js: 4, say: 'First, look in the cache. If nothing is there, or its time is up, you get `None`.', show: 'card = None   (first visit)' },
        { line: [11, 14], js: [5, 6], say: 'No copy, so do the slow work. We keep a small plain dict, not the whole event object. That is easier to look at, and it does not break when the model changes.', show: 'card = {"title": "Folk Night", "price": 1200}' },
        { line: 15, js: 7, say: 'Save the copy for 60 seconds. After that Redis throws it away by itself. If you leave `timeout` out, Django uses 300 seconds.' },
        { line: 16, js: 9, say: 'With or without a copy, the caller gets the same kind of answer. It can’t tell the difference.' },
        { line: [19, 21], say: 'The price changed, so the copy is wrong now. Delete it. The next visitor finds nothing, asks the database, and gets the new price.' },
      ],
      lab: { file: 'gigs/cards.py', django: true, demo: 'print(event_card(1))\nprint(event_card(1))\nset_price(1, 1500)\nprint(event_card(1))' },
      output: `
asking the database
{'title': 'Folk Night', 'price': 1200}
{'title': 'Folk Night', 'price': 1200}
asking the database
{'title': 'Folk Night', 'price': 1500}
`,
      more: [
        { title: 'Where do I say that I want Redis?', text: 'In `settings.py`. If you leave this out, Django uses a cache inside its own process. Then every worker has its **own** copy, and a `cache.delete` in one worker does nothing for the others.', code: `CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": "redis://127.0.0.1:6379",
    }
}` },
        { title: 'Is there a shorter way?', text: '`cache.get_or_set(key, function, timeout)` does the look, the work and the save in one line. Give it the function itself, without calling it. Then it only runs when there is no copy.', code: `cache.get_or_set("top-shows", find_top_shows, 60)

# Wrong: this runs the slow work every single time
cache.get_or_set("top-shows", find_top_shows(), 60)` },
      ],
    },
    {
      kind: 'sim',
      title: 'Break it, then fix it',
      intro: 'You are the visitor, the clock, and the person who changes the price.',
      sim: 'cache',
      done: 'A timeout says how long people can see old data **at worst**. Deleting the copy after a change shows the new data at once. Good code does both, because one day somebody will forget to delete.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Each of these has gone wrong on real sites.',
      questions: [
        { ask: 'This runs in the view for “My orders”. Asha opens the page. A second later, Ben opens it. What does Ben see?', code: 'orders = cache.get("my-orders")\nif orders is None:\n    orders = load_orders(request.user)\n    cache.set("my-orders", orders, timeout=60)', options: [
          { text: 'His own orders', why: 'The cache does not know who is asking. It only knows the key, and that is the same text for both.' },
          { text: 'Asha’s orders', right: true, why: 'Both use the key `my-orders`, so Ben gets her copy. This is a privacy leak. **Everything that changes the answer must be in the key**, here the user’s id.' },
          { text: 'An empty list', why: 'A copy does exist. Asha’s visit put it there one second ago.' },
        ] },
        { ask: 'You save a copy with `timeout=None`. When does it go away?', options: [
          { text: 'At once, because it has no time to live', why: 'That is `timeout=0`. `None` is the opposite.' },
          { text: 'After 300 seconds, the default', why: 'You get the default when you leave `timeout` out. Writing `None` is a choice of its own.' },
          { text: 'It has no end time', right: true, why: '`None` means “keep it for ever”. If nobody deletes it, people can see that old answer for months.' },
        ] },
        { ask: 'The front page copy runs out. In that same second, 500 people open the page. What does the database feel?', options: [
          { text: 'Up to 500 slow queries at once', right: true, why: 'All of them look, all of them find nothing, and all of them ask. This is called a **cache stampede**. A usual fix is to let one request make the new copy, while the others wait a moment or get the old one.' },
          { text: 'One query, the cache holds back the rest', why: 'A cache only stores things. It does not make anyone wait in line.' },
          { text: 'Nothing, Redis makes a new copy itself', why: 'Redis does not know how your answer was made. Only your code does.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Clear the copy at the right moment',
      intro: 'Now the price changes inside a transaction. If you delete the copy too early, another visitor can read the old price, which is still in the database, and save it in the cache again.',
      template: `
from django.core.cache import cache
from django.db import transaction
from gigs.models import Event

def price_key(event_id):
    return f"price:{{{1}}}"

def get_price(event_id):
    price = cache.get(price_key(event_id))
    if price is None:
        price = Event.objects.get(pk=event_id).price_cents
        cache.set(price_key(event_id), price, timeout=600)
    return price

def set_price(event_id, cents):
    key = price_key(event_id)
    with transaction.atomic():
        Event.objects.filter(pk=event_id).update(price_cents=cents)
        transaction.{{2}}(
            lambda: cache.{{3}}(key)
        )
`,
      gaps: [
        { answer: 'event_id', hint: 'What makes the price of one event different from the next one?', wrong: '"all"', tips: [[/^event$/, 'The function only gets a number. What is its name?'], [/^["']/, 'No quotes. You want the value, not the word.']] },
        { answer: 'on_commit', hint: 'You met this one in “After the commit”. Run something only when the change is really saved.', wrong: 'atomic', tips: [[/^commit$/, 'That would try to commit now. You want to say “when it has committed, do this”.'], [/\(/, 'The brackets are already there. Only the name.']] },
        { answer: 'delete', hint: 'Throw away this one copy.', wrong: 'get', tips: [[/^clear$/, '`clear` empties the **whole** cache, for every page. You only want this one key gone.'], [/^(remove|pop|del)$/, 'Right idea. Django’s cache calls it `delete`.']] },
      ],
      lab: { file: 'gigs/prices.py', django: true, demo: 'print("event 1 costs", get_price(1))\nset_price(1, 1500)\nprint("now it costs", get_price(1))\nprint("event 4 costs", get_price(4))' },
      checks: `
@check("Each event has its own price")
def _():
    eq(get_price(1), 1200)
    eq(get_price(4), 900, "After reading event 1, event 4 got the wrong price.")

@check("The second read does not ask the database")
def _():
    get_price(1)
    with queries() as q:
        get_price(1)
    ok(len(q) == 0, f"It used {len(q)} queries. The copy should have been there.")

@check("After a change, the new price shows at once")
def _():
    get_price(1)
    set_price(1, 1500)
    eq(get_price(1), 1500)

@check("A visitor in the middle of the change can’t bring the old price back")
def _():
    get_price(1)
    with transaction.atomic():
        set_price(1, 1500)
        cache.set(price_key(1), 1200, timeout=600)
    eq(get_price(1), 1500, "A visitor saved the old price before the commit, and it stayed.")
`,
      done: 'Save, commit, **then** delete the copy. Now the next person who asks finds the new price in the database. A tiny gap is left: a slow visitor who read the old price can still save it after your delete. That is why the copy also has a timeout.',
    },
    {
      kind: 'code',
      title: 'When the right answer is “nothing”',
      intro: 'Some shows have no opening act. The answer is `None`. But `cache.get` also says `None` when there is no copy. How do you tell them apart?',
      file: 'gigs/openers.py',
      code: `
from django.core.cache import cache

MISSING = object()


def slow_lookup(event_id):
    print("asking the database")
    return None


def opening_act(event_id):
    key = f"opening-act:{event_id}"
    act = cache.get(key, MISSING)
    if act is MISSING:
        act = slow_lookup(event_id)
        cache.set(key, act, timeout=60)
    return act


print(opening_act(7))
print(opening_act(7))
`,
      stops: [
        { line: 3, say: 'Make one empty object that is used for nothing else. No real answer can ever be this object. People call it a **sentinel**, which is another word for a guard.' },
        { line: [6, 8], say: 'This stands for a slow query. Event 7 has no opening act, so it gives back `None`. That is a true answer, and we want to remember it.' },
        { line: 13, say: 'The second value means “give me this when there is no copy”. In a dict you would write `d.get(key, MISSING)`. It works the same way here.', show: 'act is MISSING   (first call)' },
        { line: 14, say: 'Now the question is clear: was there a copy at all? With `if act is None`, event 7 would go to the database on every visit.' },
        { line: 16, say: 'Save it, even when it is `None`. The second call finds the copy and does not ask again.', show: 'the cache holds: opening-act:7 = None' },
      ],
      lab: { file: 'gigs/openers.py', django: true },
      output: `
asking the database
None
None
`,
    },
    {
      kind: 'write',
      title: 'Cache the last show someone went to',
      intro: 'The profile page calls the slow `find_last_show(customer_id)`. It gives a title, or `None` for people who never bought a ticket. Ask it **once a minute at most** for each person, also when the answer is `None`.',
      starter: `
from django.core.cache import cache
from gigs.history import find_last_show


def last_show(customer_id):
    # Keep the answer for 60 seconds.
    return find_last_show(customer_id)
`,
      answer: `
from django.core.cache import cache
from gigs.history import find_last_show

MISSING = object()


def last_show(customer_id):
    key = f"last-show:{customer_id}"
    title = cache.get(key, MISSING)
    if title is MISSING:
        title = find_last_show(customer_id)
        cache.set(key, title, timeout=60)
    return title
`,
      hints: ['Four parts: make a key, look in the cache, do the slow work if there is no copy, save the copy.', 'The answer is different for each person, so `customer_id` belongs in the key.', 'For people with no show: put `MISSING = object()` at the top, call `cache.get(key, MISSING)`, and ask `if title is MISSING:`.'],
      tips: [[/cache\.get\(\s*["'][^"'{}]*["']\s*[,)]/, 'This key is the same text for everybody. Put the customer id in it.'], [/new Map|localStorage/, 'That is JS. Here you use `cache.get` and `cache.set`.']],
      lab: {
        file: 'gigs/profile.py', django: true,
        given: { 'gigs/history.py': `
from gigs.models import Order


def find_last_show(customer_id):
    order = (
        Order.objects.filter(customer_id=customer_id, status="paid")
        .select_related("event")
        .order_by("-created_at")
        .first()
    )
    return order.event.title if order else None
` },
        demo: 'for customer_id in [1, 1, 4, 4]:\n    with queries() as q:\n        title = last_show(customer_id)\n    print("customer", customer_id, "|", title, "|", len(q), "queries")',
      },
      checks: `
@check("Asha sees Attic Jazz, Chloe sees Paper Boats Live")
def _():
    eq(last_show(1), "Attic Jazz")
    eq(last_show(3), "Paper Boats Live", "Chloe asked right after Asha.")

@check("A second visit within a minute does not ask the database")
def _():
    last_show(1)
    with queries() as q:
        eq(last_show(1), "Attic Jazz")
    ok(len(q) == 0, f"The second visit still used {len(q)} query. Save the answer with cache.set, and look there first.")

@check("Dev never bought a ticket, and we remember that too")
def _():
    eq(last_show(4), None)
    with queries() as q:
        eq(last_show(4), None)
    ok(len(q) == 0, "Dev’s answer is None, and the second visit asked the database again. Give cache.get a second value, so you can tell “no copy” from “the copy says None”.")

@check("After a minute, a new order shows up")
def _():
    import time
    from gigs.models import Order
    last_show(4)
    Order.objects.create(customer_id=4, event_id=1, status="paid")
    time.sleep(61)
    eq(last_show(4), "Folk Night", "61 seconds went by, and the old copy was still used.")
`,
      wrong: [
        { code: 'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\n\ndef last_show(customer_id):\n    key = f"last-show:{customer_id}"\n    title = cache.get(key)\n    if title is None:\n        title = find_last_show(customer_id)\n        cache.set(key, title, timeout=60)\n    return title\n', why: 'None is asked again every time' },
        { code: 'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\nMISSING = object()\n\n\ndef last_show(customer_id):\n    title = cache.get("last-show", MISSING)\n    if title is MISSING:\n        title = find_last_show(customer_id)\n        cache.set("last-show", title, timeout=60)\n    return title\n', why: 'one key for everybody' },
        { code: 'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\nMISSING = object()\n\n\ndef last_show(customer_id):\n    key = f"last-show:{customer_id}"\n    title = cache.get(key, MISSING)\n    if title is MISSING:\n        title = find_last_show(customer_id)\n        cache.set(key, title, timeout=None)\n    return title\n', why: 'the copy never goes away' },
        { code: 'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\n\ndef last_show(customer_id):\n    key = f"last-show:{customer_id}"\n    return cache.get_or_set(key, find_last_show(customer_id), 60)\n', why: 'runs the slow work on every visit' },
      ],
      alsoRight: [
        'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\n\ndef last_show(customer_id):\n    key = f"last-show:{customer_id}"\n    saved = cache.get(key)\n    if saved is None:\n        saved = {"title": find_last_show(customer_id)}\n        cache.set(key, saved, 60)\n    return saved["title"]\n',
        'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\n\ndef last_show(customer_id):\n    key = f"last-show:{customer_id}"\n    title = cache.get(key, "?")\n    if title == "?":\n        title = find_last_show(customer_id)\n        cache.set(key, title, 60)\n    return title\n',
        'from django.core.cache import cache\nfrom gigs.history import find_last_show\n\n\ndef last_show(customer_id):\n    return cache.get_or_set(\n        f"last-show:{customer_id}",\n        lambda: find_last_show(customer_id),\n        60,\n    )\n',
      ],
      done: 'A key for each person, a clear end time, and “nothing” is remembered too. That covers most caching bugs.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The event page was slow, so an agent added a cache. It is much faster now.',
      pr: 'Cache the event page',
      claim: 'Keeps each event for an hour. The copy is deleted when staff change the event, so nobody sees old data.',
      file: 'gigs/pages.py',
      diff: `
 def event_page(event_id):
-    return build_page(event_id)
+    page = cache.get(f"event-page:{event_id}")
+    if page is None:
+        page = build_page(event_id)
+        cache.set(f"event-page:{event_id}", page, timeout=3600)
+    return page


 def move_event(event_id, new_start):
     Event.objects.filter(pk=event_id).update(starts_at=new_start)
+    cache.delete(f"event:{event_id}")
`,
      bug: [12],
      found: 'The copy is saved as `event-page:1`, but this line deletes `event:1`. There is no such key, so nothing is deleted.',
      miss: 'That line does its job. Read every key out loud, letter by letter. Which two should be the same?',
      questions: [
        { ask: 'Staff move a show from 19:00 to 17:00. What do visitors notice?', options: [
          { text: 'They see 19:00 for up to an hour', right: true, why: 'The old copy stays until its timeout. Somebody will miss the start of the show.' },
          { text: 'The page shows an error', why: 'Deleting a key that is not there is no error. `cache.delete` gives back `False`, and nobody looks at that.' },
          { text: 'They see 17:00 at once', why: 'The database has 17:00. But the page comes from the copy, and that one was not deleted.' },
        ] },
        { ask: 'Which fix also stops this from happening again?', options: [
          { text: 'One small function that makes the key, used everywhere', right: true, why: 'Then the two names can’t drift apart. That is what `card_key` did at the start of this lesson.' },
          { text: 'Call `cache.clear()` when an event changes', why: 'It works, but throws away every copy of every page. Then the database gets all that work at once.' },
          { text: 'Set the timeout to 10 seconds', why: 'Old data goes away sooner, but the delete is still broken.' },
        ] },
      ],
      ask: 'Which code changes this data, and does each of those places delete **exactly** this key?',
    },
  ],
  simulated: 'There is no Redis in this page. The exercises use Django’s own in-memory cache, which has the same `get`, `set` and `delete`. The clock is pretend too, so 60 seconds pass at once. The numbers in milliseconds are examples.',
  sources: [
    { label: 'Django 5.2: the low-level cache API', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#the-low-level-cache-api' },
    { label: 'Django 5.2: Redis as the cache', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#redis' },
    { label: 'Django 5.2: transaction.on_commit', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/#performing-actions-after-commit' },
    { label: 'Redis: what it is', url: 'https://redis.io/docs/latest/get-started/' },
  ],
} satisfies Lesson;
