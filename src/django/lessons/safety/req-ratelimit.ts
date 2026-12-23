import type { Lesson } from '../../types';

export default {
  id: 'req-ratelimit',
  steps: [
    {
      kind: 'watch',
      title: 'Guessing a gift card code',
      intro: 'A gift card has a code of 4 digits. One person has no gift card, but a lot of patience, and a small program.',
      words: [['Rate limit', 'A rule for how often one person may do something, like 5 tries in a minute.'], ['Window', 'The stretch of time you count in, for example one minute. A new window starts with a new count.']],
      scenes: [
        { say: 'There are only 10,000 codes: 0000 to 9999. By hand, that takes days.', view: [{ t: 'screen', title: 'Use a gift card', kind: 'message', lines: ['Code: 0 0 0 1', 'Sorry, that code is wrong.'] }] },
        { button: 'Start the program', say: 'A program sends 50 guesses each second. After 200 seconds it has tried **every** code. Your server helped, and answered them all.', view: [{ t: 'flow', nodes: [{ name: 'Program', icon: 'code', tone: 'bad' }, { name: 'Django', icon: 'server', note: '10,000 answers' }], move: { from: 0, to: 1, label: '0001? 0002?', tone: 'bad' } }] },
        { button: 'Count the tries', say: 'So keep a counter for each person and each minute. It lives in the **cache**: a small, fast store that all workers share. Most sites use Redis for it.', view: [{ t: 'flow', nodes: [{ name: 'Program', icon: 'code' }, { name: 'Django', icon: 'server' }, { name: 'Cache', icon: 'redis', note: 'adds 1' }], move: { from: 1, to: 2, label: 'one more try' } }, { t: 'vars', items: [{ name: 'tries:ben:14:05', value: '5' }] }] },
        { button: 'Try number 6', say: 'Over the limit. Django answers **429**, “too many requests”. The `Retry-After` header says how many seconds to wait. The code isn’t even looked at.', view: [{ t: 'vars', items: [{ name: 'tries:ben:14:05', value: '6', tone: 'bad' }] }, { t: 'code', lang: 'text', file: 'The answer', text: '429 Too Many Requests\nRetry-After: 42' }] },
        { button: 'Do the maths again', say: 'With 5 tries a minute, all 10,000 codes take 33 hours. A real customer who mistypes twice notices nothing.', view: [{ t: 'compare', sides: [{ title: 'No limit', tone: 'bad', blocks: [{ t: 'note', text: '50 each second. Done in **3 minutes**.' }] }, { title: '5 each minute', tone: 'good', blocks: [{ t: 'note', text: 'Done in **33 hours**. You have time to notice.' }] }] }] },
      ],
      moral: 'Count, compare, and say “wait” with a 429. Use it for everything that can be guessed, costs money or is slow: logins, codes, emails, big searches.',
    },
    {
      kind: 'sim',
      title: 'Play with the window',
      intro: 'Here the rule is 5 requests in each window of 10 seconds. Get blocked, get back in, and then find the weak spot.',
      sim: 'ratelimit',
      done: 'The weak spot is the edge. 5 at the end of one window and 5 at the start of the next is 10 in a moment. For most sites that is fine. If not, add a second limit for a longer time, like 20 in an hour.',
    },
    {
      kind: 'code',
      title: 'A limit you can put on any view',
      intro: 'It is a decorator with settings, like the ones you wrote before. The work happens in the middle.',
      words: [['Atomic', 'Done in one single step. Nobody can get in between, not even another worker in the same moment.']],
      file: 'gigs/limits.py',
      code: `
import time
from functools import wraps
from django.core.cache import cache
from django.http import JsonResponse


def rate_limit(limit, seconds):
    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            now = int(time.time())
            who = request.META["REMOTE_ADDR"]
            window = now // seconds
            key = f"rate:{view.__name__}:{who}:{window}"
            cache.add(key, 0, timeout=seconds)
            if cache.incr(key) > limit:
                wait = seconds - now % seconds
                return JsonResponse(
                    {"error": "Too many tries"}, status=429,
                    headers={"Retry-After": wait})
            return view(request, *args, **kwargs)
        return wrapper
    return decorator
`,
      stops: [
        { line: 12, say: 'Who is asking? `request.META` is a dict with facts about the request. Here we use the network address, because it also works for people who are not logged in. If you know the customer, use their id.', show: 'who = "127.0.0.1"' },
        { line: [11, 13], say: '`time.time()` counts seconds since 1970. `//` divides and drops the rest. So all requests in the same minute get the same window number.', show: '1700000005 // 60 = 28333333\n1700000015 // 60 = 28333333\n1700000025 // 60 = 28333333' },
        { line: 14, say: 'The key says: which view, which person, which window. Leave one of them out, and people share a counter that they should not share.' },
        { line: 15, say: '`add` makes the counter with 0, but **only if it is not there yet**. The timeout cleans up: the cache throws old counters away by itself.' },
        { line: 16, say: '`incr` adds 1 and gives back the new number. In Redis that is atomic. Two workers at the same moment get 5 and 6, never 5 and 5.', show: 'cache.incr(key) = 1, then 2, then 3 ...' },
        { line: [17, 20], say: 'Too many? Answer 429, and say how long until the next window starts. `%` gives what is left over after dividing: the seconds of this window that are already gone. The view never runs.', show: '1700000005 % 60 = 25\nwait = 60 - 25 = 35' },
        { line: 21, say: 'Still fine. Call the real view, as if nothing happened.' },
      ],
      lab: {
        file: 'gigs/limits.py',
        django: true,
        hidden: {
          'gigs/views.py': 'from django.http import JsonResponse\nfrom gigs.limits import rate_limit\n\n@rate_limit(limit=3, seconds=60)\ndef use_code(request):\n    return JsonResponse({"error": "Wrong code"}, status=400)\n',
          'config/urls.py': 'from django.urls import path\nfrom gigs.views import use_code\n\nurlpatterns = [path("use-code/", use_code)]\n',
        },
        demo: `
# Practice only: move the pretend clock to 1 second after a full minute.
time.sleep(61 - time.time() % 60)
for number in range(1, 5):
    response = client.post("/use-code/")
    print("try", number, "->", response.status_code)
print("wait", response.headers["Retry-After"], "seconds")
time.sleep(60)
print("a minute later ->", client.post("/use-code/").status_code)
`,
      },
      output: `
try 1 -> 400
try 2 -> 400
try 3 -> 400
try 4 -> 429
wait 59 seconds
a minute later -> 400
`,
      more: [
        { title: 'The address may not be the person', text: 'On a live site there is often another server in front of Django. Then `REMOTE_ADDR` is the address of **that** server, and everybody shares one counter. The real address is in a header called `X-Forwarded-For`. But anybody can write that header, so only trust the part that your own front server added. Ask how your project does it.' },
        { title: 'Why add first, and then incr?', text: '`incr` raises a `ValueError` if the key is not there. `add` makes sure it is. And `add` leaves an old counter alone, while `set` would put it back to 0 each time.' },
        { title: 'Is incr always atomic?', text: 'It depends on the cache. Redis and Memcached do it in one step. Django says that a cache without this feature reads first and writes after, and that has a gap again.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Somebody writes the counter like this. The limit is 5, and 50 requests come in at the same moment. How many get through?', code: 'count = cache.get(key, 0)\ncache.set(key, count + 1, timeout=60)\nif count >= 5:\n    ...  # answer 429', options: [
          { text: 'Exactly 5, the counter stops the rest', why: 'It would, if they came one by one. But many workers read the counter before anybody has saved a new number.' },
          { text: 'Many more than 5', right: true, why: 'Lots of them read 0 at once, and all save 1. It is the race from the last-seat lesson again. A program that guesses codes sends its requests exactly like that.' },
          { text: 'None, the cache gets confused', why: 'The cache works fine. It does what it is told, in the order the requests come.' },
        ] },
        { ask: 'You count per network address, 5 tries a minute. A school class of 30 opens your site on the school wifi. What happens?', options: [
          { text: 'Every kid has their own 5 tries', why: 'From outside, a whole wifi often looks like **one** address.' },
          { text: 'Nothing, a wifi is not counted', why: 'It is an address like any other. The counter can’t see who is behind it.' },
          { text: 'After 5 tries the whole class is blocked', right: true, why: 'So for people who are logged in, count per customer. Use the address only when you know nothing better, with a higher limit.' },
        ] },
        { ask: 'An agent keeps the counts in a Python dict at the top of the file. The site runs 4 workers. The limit is 5. How many tries does one person really get?', options: [
          { text: '5, as the code says', why: 'Only if there was one worker. Each worker is its own program, with its own memory.' },
          { text: 'Up to 20, and new ones after each deploy', right: true, why: 'Four workers, four dicts, 5 tries in each. And a restart empties them all. That is why the count goes in a cache that all workers share.' },
          { text: 'None, a dict can’t be shared', why: 'No error appears. It quietly counts four times.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Slow down password guessing',
      intro: 'Somebody tries many passwords for one account. Allow 5 tries in 10 minutes for each email. After that, `may_try` says `False`.',
      template: `
from django.core.cache import cache


def may_try(email):
    key = "login:" + {{1}}
    cache.{{2}}(key, 0, timeout=600)
    tries = cache.{{3}}(key)
    return tries {{4}} 5
`,
      gaps: [
        { answer: 'email', hint: 'Every account needs its own counter. What makes the key different for each one?', wrong: '"all"', tips: [[/^["']/, 'That text is the same for everybody. Then one attacker locks out all your customers.']] },
        { answer: 'add', hint: 'Make the counter, but only if it is not there yet.', wrong: 'set', tips: [[/^set$/, '`set` puts it back to 0 on every try. The count would never get past 1.']] },
        { answer: 'incr', hint: 'Short for “increment”: plus one, in a single step.', wrong: 'get', tips: [[/^get$/, 'That only reads. Nobody would ever add 1.'], [/^incr?ement$/, 'Almost. Django uses the short name: 4 letters.']] },
        { answer: '<=', hint: 'Try number 5 is still allowed. Number 6 is not.', wrong: '<', tips: [[/^<$/, 'Then try number 5 is already refused.'], [/^>=?$/, 'That is the wrong way round: it lets people in **after** 5 tries.']] },
      ],
      lab: { file: 'gigs/limits.py', django: true, demo: 'for number in range(1, 8):\n    print("Asha, try", number, "->", may_try("asha@example.com"))\nprint("Ben, try 1 ->", may_try("ben@example.com"))' },
      checks: `
@check("5 tries are fine, number 6 is not")
def _():
    eq([may_try("asha@example.com") for _ in range(6)], [True] * 5 + [False])

@check("Ben is not blocked because of Asha")
def _():
    for _ in range(8):
        may_try("asha@example.com")
    eq(may_try("ben@example.com"), True)

@check("After 10 minutes Asha may try again")
def _():
    import time
    for _ in range(8):
        may_try("asha@example.com")
    time.sleep(601)
    eq(may_try("asha@example.com"), True)
`,
      done: 'Here there is no window number in the key. The window starts with the first try, and ends when the cache throws the counter away. Both ways are fine. One thing to know: a stranger can now lock Asha out for 10 minutes on purpose. So keep the lock short, and leave another way in, like a login link by email.',
    },
    {
      kind: 'write',
      title: 'Write the decorator yourself',
      intro: 'Limit each customer, not each address. Use `request.customer.id` in the key. The frame of the decorator is there. The middle is yours.',
      starter: `
import time
from functools import wraps
from django.core.cache import cache
from django.http import JsonResponse


def slow_down(limit, seconds):
    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            # Count this request: this customer, this view.
            # Over the limit: answer 429, with a
            # Retry-After header (1 to \`seconds\`).
            return view(request, *args, **kwargs)
        return wrapper
    return decorator
`,
      answer: `
import time
from functools import wraps
from django.core.cache import cache
from django.http import JsonResponse


def slow_down(limit, seconds):
    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            now = int(time.time())
            who = request.customer.id
            key = f"slow:{view.__name__}:{who}:{now // seconds}"
            cache.add(key, 0, timeout=seconds)
            if cache.incr(key) > limit:
                return JsonResponse(
                    {"error": "Slow down"}, status=429,
                    headers={"Retry-After": seconds - now % seconds})
            return view(request, *args, **kwargs)
        return wrapper
    return decorator
`,
      hints: ['Three moves: make a key, count, compare.', 'The key needs the view and the customer: `key = f"slow:{view.__name__}:{request.customer.id}"`. You may add a window number, or let the timeout end the window.', 'Count with `cache.add(key, 0, timeout=seconds)` and then `count = cache.incr(key)`.', 'If `count > limit`, return a `JsonResponse` with `status=429` and `headers={"Retry-After": seconds}`.'],
      tips: [[/cache\.set\(/, '`set` writes over what is there. If two requests come together, one of them is not counted. Use `add` and `incr`.'], [/(?<!def )\bslow_down\(/, 'No need to call `slow_down` in here. It is the function you are writing.']],
      lab: {
        file: 'gigs/limits.py',
        django: true,
        demo: `
import time
from django.http import JsonResponse
from django.test import RequestFactory
from gigs.models import Customer

@slow_down(limit=3, seconds=60)
def use_code(request):
    return JsonResponse({"error": "Wrong code"}, status=400)

time.sleep(61 - time.time() % 60)
for name in ["Asha", "Asha", "Asha", "Asha", "Ben"]:
    request = RequestFactory().post("/use-code/")
    request.customer = Customer.objects.get(name=name)
    print(name, "->", use_code(request).status_code)
`,
      },
      checks: `
import time as clock
from django.http import JsonResponse
from django.test import RequestFactory

def new_view(limit=3):
    clock.sleep(61 - clock.time() % 60)
    @slow_down(limit=limit, seconds=60)
    def use_code(request, *args, **kwargs):
        return JsonResponse({"args": args, "kwargs": kwargs})
    return use_code

def ask(view, who=1, *args, **kwargs):
    from gigs.models import Customer
    request = RequestFactory().post(f"/{view.__name__}/")
    request.customer = Customer.objects.get(pk=who)
    return view(request, *args, **kwargs)

@check("3 requests get in, number 4 gets a 429")
def _():
    view = new_view()
    eq([ask(view).status_code for _ in range(4)], [200, 200, 200, 429])

@check("The 429 says how many seconds to wait")
def _():
    view = new_view(limit=1)
    ask(view)
    wait = ask(view).headers.get("Retry-After")
    ok(wait is not None, "There is no Retry-After header on the 429 answer.")
    ok(str(wait).isdigit() and 1 <= int(wait) <= 60, f"Retry-After is {wait}. Send a whole number from 1 to 60.")

@check("Asha’s requests don’t block Ben")
def _():
    view = new_view()
    for _ in range(5):
        ask(view, who=1)
    eq(ask(view, who=2).status_code, 200, "Put the customer in the key.")

@check("Each view has its own counter")
def _():
    view = new_view()
    @slow_down(limit=3, seconds=60)
    def buy(request):
        return JsonResponse({})
    for _ in range(4):
        ask(view)
    eq(ask(buy).status_code, 200, "Asha used up her tries in use_code, and now she can’t buy a ticket either. Put the view in the key.")

@check("After the window Asha gets in again")
def _():
    view = new_view()
    for _ in range(5):
        ask(view)
    clock.sleep(61)
    eq(ask(view).status_code, 200)

@check("The view still gets its own arguments")
def _():
    import json
    eq(json.loads(ask(new_view(), 1, event_id=5).content)["kwargs"], {"event_id": 5})

@check("Two requests at the same moment are both counted")
def _():
    from unittest.mock import patch
    from django.core.cache import caches
    store = caches["default"]
    view, real_get, answers = new_view(), store.get, []
    busy = []

    def slow_get(*args, **kwargs):
        value = real_get(*args, **kwargs)
        if not busy:
            busy.append(1)
            answers.append(ask(view).status_code)
            busy.clear()
        return value

    with patch.object(store, "get", slow_get):
        for _ in range(6):
            answers.append(ask(view).status_code)
    inside = answers.count(200)
    ok(inside <= 3, f"{inside} requests got in, and the limit is 3. A second worker read the counter before you saved it. Let the cache do the plus one: cache.incr.")
`,
      wrong: [
        { code: 'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            count = cache.get(key, 0) + 1\n            cache.set(key, count, timeout=seconds)\n            if count > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n', why: 'reads, then writes: two workers can read the same number' },
        { code: 'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}"\n            cache.add(key, 0, timeout=seconds)\n            if cache.incr(key) > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n', why: 'all customers share one counter' },
        { code: 'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            cache.add(key, 0, timeout=None)\n            if cache.incr(key) > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n', why: 'the counter never goes away, so the customer is blocked for ever' },
        { code: 'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            cache.add(key, 0, timeout=seconds)\n            if cache.incr(key) > limit:\n                return JsonResponse({"error": "Slow down"}, status=429)\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n', why: 'does not say how long to wait' },
        { code: 'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{request.customer.id}"\n            cache.add(key, 0, timeout=seconds)\n            if cache.incr(key) > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n', why: 'all views share one counter' },
      ],
      alsoRight: [
        'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            cache.add(key, 0, timeout=seconds)\n            count = cache.incr(key)\n            if count <= limit:\n                return view(request, *args, **kwargs)\n            answer = JsonResponse({"error": "Slow down"}, status=429)\n            answer["Retry-After"] = str(seconds)\n            return answer\n        return wrapper\n    return decorator\n',
        'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            if cache.add(key, 1, timeout=seconds):\n                count = 1\n            else:\n                count = cache.incr(key)\n            if count > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n',
        'from functools import wraps\nfrom django.core.cache import cache\nfrom django.http import JsonResponse\n\n\ndef slow_down(limit, seconds):\n    def decorator(view):\n        @wraps(view)\n        def wrapper(request, *args, **kwargs):\n            key = f"slow:{view.__name__}:{request.customer.id}"\n            cache.get_or_set(key, 0, seconds)\n            if cache.incr(key) > limit:\n                return JsonResponse({"error": "Slow down"}, status=429, headers={"Retry-After": seconds})\n            return view(request, *args, **kwargs)\n        return wrapper\n    return decorator\n',
      ],
      done: 'It even holds when two workers count at the same moment. Now one line above a view protects it: `@slow_down(limit=5, seconds=60)`.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'After the gift card trouble, an agent adds a limit. It uses `add` and `incr`, exactly as it should.',
      pr: 'Stop people from guessing gift card codes',
      claim: 'After 5 tries we answer 429 for 10 minutes. The test sends the same wrong code 6 times and gets a 429.',
      file: 'gigs/views.py',
      diff: `
 @require_POST
 def use_code(request):
     code = json.loads(request.body)["code"]
+    key = f"gift-tries:{code}"
+    cache.add(key, 0, timeout=600)
+    if cache.incr(key) > 5:
+        return JsonResponse(
+            {"error": "Too many tries"}, status=429)
     card = find_gift_card(code)
     if card is None:
         return JsonResponse({"error": "Wrong code"}, status=400)
     return JsonResponse({"amount_cents": card.amount_cents})
`,
      bug: [4],
      found: 'The counter belongs to the **code**, not to the person. Somebody who guesses types a new code each time, so every counter stops at 1.',
      miss: 'The counting itself is right. Ask what is being counted. Look at how the key is built.',
      questions: [
        { ask: 'The guessing program tries 0000, 0001, 0002 and so on. When does it get a 429?', options: [
          { text: 'After 5 guesses', why: 'Five **different** codes make five different counters. None of them goes over 1.' },
          { text: 'Never', right: true, why: 'It tries each code only once. The limit stops the one thing nobody does: typing the same wrong code 6 times.' },
          { text: 'After 5 guesses in the same second', why: 'Speed plays no part. It is the key that is wrong.' },
        ] },
        { ask: 'Which key fixes it?', options: [
          { text: 'One with the customer who is asking', right: true, why: 'For example `f"gift-tries:{request.customer.id}"`. Now all guesses of one person land on one counter, whatever they type.' },
          { text: 'One with the code and the customer', why: 'Still a new counter for each new code. The code has to go out of the key.' },
          { text: 'One without anything, `"gift-tries"`', why: 'Then five wrong tries by one person block all your customers.' },
        ] },
      ],
      ask: 'What is in the key of this counter? Can the person who is being counted change it?',
    },
  ],
  simulated: '“Play with the window” is a model. In the exercises a pretend clock moves time, so nobody has to wait. The cache is Django’s own in-memory one. It has the same commands as the Redis one.',
  sources: [
    { label: 'Django 5.2: cache.add, cache.incr and which caches are atomic', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#basic-usage' },
    { label: 'Redis: INCR, and how to build a rate limiter with it', url: 'https://redis.io/docs/latest/commands/incr/#pattern-rate-limiter' },
    { label: 'MDN: 429 Too Many Requests', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429' },
    { label: 'MDN: Retry-After', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After' },
    { label: 'MDN: X-Forwarded-For, and why not to trust it', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For' },
  ],
} satisfies Lesson;
