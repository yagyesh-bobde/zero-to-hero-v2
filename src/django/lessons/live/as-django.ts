import type { Lesson } from '../../types';

const URLS = `
from django.urls import path
from gigs import views

urlpatterns = [
    path("events/<int:event_id>/", views.event_detail),
]
`;

export default {
  id: 'as-django',
  steps: [
    {
      kind: 'watch',
      title: 'Two kinds of servers, and one strict database',
      intro: 'Django can run your views in two ways. Most sites use the first. The second is for views that wait a lot.',
      words: [
        ['WSGI', 'The classic way a Python web server talks to Django. One worker handles one request at a time.'],
        ['ASGI', 'The newer, async way. One worker can keep many requests open, as long as they wait with `await`.'],
      ],
      scenes: [
        { say: 'WSGI: a normal `def` view. This view asks another company something, and that takes 2 seconds. The worker stands there and waits.', view: [{ t: 'timeline', lanes: ['Worker (WSGI)'], shared: 'Time', rows: [{ lane: 0, text: 'Asha: start', value: '0 s' }, { lane: 0, text: 'Asha: waiting', value: '0 to 2 s', tone: 'warn' }, { lane: 0, text: 'Asha: done', value: '2 s', tone: 'good' }, { lane: 0, text: 'Ben: start', value: '2 s' }] }] },
        { button: 'The same on ASGI', say: 'ASGI: an `async def` view. While Asha’s request waits with `await`, the same worker starts Ben’s.', view: [{ t: 'timeline', lanes: ['Worker (ASGI)'], shared: 'Time', rows: [{ lane: 0, text: 'Asha: start', value: '0 s' }, { lane: 0, text: 'Ben: start', value: '0.01 s', tone: 'good' }, { lane: 0, text: 'both are waiting', value: '0 to 2 s' }, { lane: 0, text: 'Asha: done', value: '2 s', tone: 'good' }, { lane: 0, text: 'Ben: done', value: '2.01 s', tone: 'good' }] }] },
        { button: 'Ask the database', say: 'So an agent adds `async` in front of your view. The next request crashes. `Event.objects.get` is a blocking call: it would hold the thread that everybody shares. Django sees that, and says no.', view: [{ t: 'code', file: 'gigs/views.py', text: 'async def event_detail(request, event_id):\n    event = Event.objects.get(pk=event_id)\n    return JsonResponse({"title": event.title})', on: 2 }, { t: 'out', title: 'Error', tone: 'bad', text: 'SynchronousOnlyOperation: You cannot call this\nfrom an async context - use a thread or sync_to_async.' }] },
        { button: 'Use the a-version', say: 'Django has async twins of these methods, with an `a` in front: `aget`, `acreate`, `acount`. You `await` them, and the view works.', view: [{ t: 'code', file: 'gigs/views.py', text: 'async def event_detail(request, event_id):\n    event = await Event.objects.aget(pk=event_id)\n    return JsonResponse({"title": event.title})', on: 2 }, { t: 'out', title: 'Answer', tone: 'good', text: '{"title": "Folk Night"}' }] },
      ],
      moral: 'Inside `async def`, every line that goes to the database needs an `await`. If it has none, Django stops you with an error, and that is a good thing.',
    },
    {
      kind: 'code',
      title: 'An async view that talks to the database',
      intro: 'Look for the places where a query runs. Each one has `await` or `async for`.',
      file: 'gigs/views.py',
      code: `
from django.http import JsonResponse
from gigs.models import Event


async def event_detail(request, event_id):
    events = Event.objects.select_related("venue")
    event = await events.aget(pk=event_id)

    names = []
    async for artist in event.artists.all():
        names.append(artist.name)

    paid = await event.orders.filter(status="paid").acount()
    return JsonResponse({
        "title": event.title,
        "venue": event.venue.name,
        "artists": names,
        "paid_orders": paid,
    })
`,
      stops: [
        { line: 5, say: 'Put `async` in front of `def`, and Django runs this as an async view. The line in `urls.py` stays the same.' },
        { line: 6, say: 'No `await` here. This line only **describes** the question. A QuerySet is lazy, so nothing goes to the database yet.' },
        { line: 7, say: '`aget` is the async twin of `get`. This one asks the database, so it needs `await`. While we wait, other requests can go on.', show: 'event.title = "Folk Night"' },
        { line: [10, 11], say: 'A normal `for` would run the query in the blocking way. `async for` is the async twin of the loop.', show: 'names = ["Nila"]' },
        { line: 13, say: '`filter` only describes, `acount` asks. So there is one `await`, at the very front of the line.', show: 'paid = 1' },
        { line: 16, say: 'There is a dot to another table here. It works, because `select_related` fetched the venue before. Without it, this dot would be a hidden query, and Django would raise the same error.' },
      ],
      lab: { file: 'gigs/views.py', django: true, hidden: { 'config/urls.py': URLS }, demo: 'print(client.get("/events/1/").json())' },
      output: '{\'title\': \'Folk Night\', \'venue\': \'Blue Room\', \'artists\': [\'Nila\'], \'paid_orders\': 1}',
      more: [
        { title: 'How do I start Django with ASGI?', text: 'A new project has both `config/wsgi.py` and `config/asgi.py`. Which one is used depends on the server you start. With WSGI, async views still work, but each one gets its own little event loop, and you win nothing for many visitors.', code: `# WSGI
# gunicorn config.wsgi

# ASGI
# uvicorn config.asgi:application`, lang: 'text' },
        { title: 'Which database setting should I check?', text: 'The Django docs say to turn off `CONN_MAX_AGE` (keeping a database connection open between requests) when you run in async mode. Use a connection pool instead. The lesson “Workers and connection pools” is about that.' },
      ],
    },
    {
      kind: 'code',
      title: 'Transactions stay in a normal function',
      intro: '`transaction.atomic()` does not work in async code, also not in the newest Django. So put the whole transaction in **one normal function**, and call that from the async view.',
      words: [['sync_to_async', 'A wrapper for a normal function. It runs the function in a thread that is made for blocking work, and you can `await` the result from async code.']],
      file: 'gigs/views.py',
      code: `
from asgiref.sync import sync_to_async
from django.db import transaction
from django.http import JsonResponse
from gigs.models import Event, Order


def take_seat(event_id, customer_id):
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.seats_left == 0:
            return None
        event.seats_left -= 1
        event.save(update_fields=["seats_left"])
        return Order.objects.create(
            event=event, customer_id=customer_id
        )


async def buy(request, event_id):
    order = await sync_to_async(take_seat)(event_id, 4)
    if order is None:
        return JsonResponse({"error": "sold out"}, status=409)
    return JsonResponse({"order": order.id}, status=201)
`,
      stops: [
        { line: [7, 16], say: 'You know this function. It is normal code with `def`: open a transaction, lock, check, change. Nothing in it is async.' },
        { line: 19, say: 'The view is async, maybe because it also talks to a payment company. It can’t use `transaction.atomic()` itself.' },
        { line: 20, say: 'Read it in two parts. `sync_to_async(take_seat)` makes an async version of the function. Then `(event_id, 4)` calls that version. The `await` goes in front. (4 is Dev. A real view takes the customer from the login.)', show: 'one trip: the whole transaction runs in there' },
        { line: [21, 23], say: 'Here you are back in async code, with a finished result. We only read `order.id`, which is already loaded. No new query.' },
      ],
      lab: {
        file: 'gigs/views.py', django: true,
        hidden: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [path("events/<int:event_id>/buy/", views.buy)]\n' },
        demo: 'for event_id in [1, 2]:\n    answer = client.post(f"/events/{event_id}/buy/")\n    print(answer.status_code, answer.json())',
      },
      output: `
201 {'order': 8}
409 {'error': 'sold out'}
`,
      more: [{ title: 'And the other way round?', text: 'Sometimes normal code, like a Celery task, must call an async function. For that there is `async_to_sync`. It starts an event loop, runs the function, and gives you the result.', code: `from asgiref.sync import async_to_sync

seats = async_to_sync(ask_partner)(event_id)` }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'All of this is inside an `async def` view.',
      questions: [
        { ask: 'The first line works. What does the second one do?', code: 'order = await Order.objects.aget(pk=1)\nname = order.customer.name', options: [
          { text: 'It gives “Asha”', why: 'In a normal view it would, with one more query. In async code that hidden query is not allowed.' },
          { text: 'It raises SynchronousOnlyOperation', right: true, why: 'The dot goes to another table, and that is a blocking query. Load it before: `Order.objects.select_related("customer").aget(pk=1)`.' },
          { text: 'It gives a coroutine instead of a name', why: 'You get a coroutine when you **call** an async function without `await`. Here there is only a dot, and no function to await.' },
        ] },
        { ask: 'Which of these lines needs an `await`?', options: [
          { text: '`Event.objects.filter(is_published=True)`', why: 'It only describes a question. No query runs, so there is nothing to wait for.' },
          { text: '`Event.objects.order_by("starts_at")[:10]`', why: 'Still only a description. The query runs when you loop over it with `async for`.' },
          { text: '`Event.objects.filter(is_published=True).afirst()`', right: true, why: '`afirst` asks the database and gives you one event. Every method with the extra `a` needs an `await`.' },
        ] },
        { ask: 'A view makes one database query and answers in 30 ms. Somebody wants to make it async “for speed”. What will visitors notice?', options: [
          { text: 'Nothing, maybe it is even a tiny bit slower', right: true, why: 'The query takes just as long. Async helps when a view **waits a lot**: for other services, or for thousands of open connections. For plain database pages, stay with `def`.' },
          { text: 'The page is about twice as fast', why: 'Async does not make the database faster. It only lets the worker do other things in the meantime.' },
          { text: 'The page is only faster with more data', why: 'More data means a longer query. `await` does not make it shorter.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Turn a view into an async view',
      intro: 'This view shows what one customer ordered. It still needs its async words.',
      template: `
from django.http import JsonResponse
from gigs.models import Customer

async def my_orders(request, customer_id):
    customer = {{1}} Customer.objects.{{2}}(pk=customer_id)
    titles = []
    orders = customer.orders.order_by("id")
    orders = orders.select_related("{{3}}")
    {{4}} order in orders:
        titles.append(order.event.title)
    return JsonResponse({"name": customer.name, "shows": titles})
`,
      gaps: [
        { answer: 'await', hint: 'We need the real customer, not a coroutine.', wrong: '', tips: [[/^async$/, '`async` marks a function. To wait for a result, use the other word.']] },
        { answer: 'aget', hint: 'The async twin of `get`.', wrong: 'get', tips: [[/^(get_async|async_get|getAsync)$/, 'Django puts one single letter in front.'], [/^get$/, 'That is the blocking one. Its twin has one more letter in front.']] },
        { answer: 'event', hint: 'Look at the line that adds a title. Which related row does it touch?', wrong: 'customer', tips: [[/^title$/, 'That is a field. You need the name of the related row in front of it.']] },
        { answer: 'async for', hint: 'Two words. A normal loop would run a blocking query.', wrong: 'for', tips: [[/^for await$/, 'That is JS. In Python the two words are the other way round, and it is `async`.'], [/^await for$/, 'Close. The first word is the other one.']] },
      ],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'config/urls.py': '\nfrom django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("customers/<int:customer_id>/orders/", views.my_orders),\n]\n' },
        demo: 'show(client.get("/customers/1/orders/"))',
      },
      checks: `
@check("Asha sees her two shows")
def _():
    answer = client.get("/customers/1/orders/")
    eq(answer.json(), {"name": "Asha", "shows": ["Folk Night", "Attic Jazz"]})

@check("Dev has no orders, and gets an empty list")
def _():
    eq(client.get("/customers/4/orders/").json(), {"name": "Dev", "shows": []})
`,
      done: 'Two lines wait for the database, and each one says so. The lines in between only describe the question.',
    },
    {
      kind: 'write',
      title: 'Cancel an order from an async view',
      intro: 'Cancelling does two things: the order becomes `cancelled`, and its seats go back to the event. Both or nothing. This version crashes, because it has a transaction in async code. Move that work to a normal function.',
      starter: `
from asgiref.sync import sync_to_async
from django.db import transaction
from django.http import JsonResponse
from gigs.models import Event, Order


async def cancel(request, order_id):
    with transaction.atomic():
        order = await Order.objects.aget(pk=order_id)
        event = await Event.objects.aget(pk=order.event_id)
        order.status = "cancelled"
        await order.asave()
        event.seats_left += order.quantity
        await event.asave()
    return JsonResponse({"seats_left": event.seats_left})
`,
      answer: `
from asgiref.sync import sync_to_async
from django.db import transaction
from django.http import JsonResponse
from gigs.models import Event, Order


def cancel_order(order_id):
    with transaction.atomic():
        order = Order.objects.get(pk=order_id)
        event = Event.objects.select_for_update().get(pk=order.event_id)
        order.status = "cancelled"
        order.save(update_fields=["status"])
        event.seats_left += order.quantity
        event.save(update_fields=["seats_left"])
        return event.seats_left


async def cancel(request, order_id):
    seats_left = await sync_to_async(cancel_order)(order_id)
    return JsonResponse({"seats_left": seats_left})
`,
      hints: ['Make a new function `def cancel_order(order_id):` above the view. No `async`, and no `await` in it.', 'Move the whole `with` block in there. Take away each `await`, and use the normal names: `get` and `save`. At the end, return the number of seats.', 'In the view: `seats_left = await sync_to_async(cancel_order)(order_id)`. First wrap the function, then call it.'],
      tips: [[/sync_to_async\(\s*\w+\(/, 'This calls the function first, and then wraps its result. Write `sync_to_async(cancel_order)(order_id)`.'], [/async with\s+transaction/, 'Django has no async version of `atomic()`. Put the transaction in a normal function.']],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'config/urls.py': '\nfrom django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("orders/<int:order_id>/cancel/", views.cancel),\n]\n' },
        demo: 'show(client.post("/orders/4/cancel/"))\nshow(Order.objects.filter(pk=4), "Order 4 had 4 seats")',
      },
      checks: `
from gigs.models import Event, Order

@check("Order 4 is cancelled, and its 4 seats are free again")
def _():
    answer = client.post("/orders/4/cancel/")
    eq(answer.status_code, 200)
    eq(answer.json(), {"seats_left": 49})
    eq(Order.objects.get(pk=4).status, "cancelled")
    eq(Event.objects.get(pk=3).seats_left, 49)

@check("If something fails halfway, nothing has changed")
def _():
    import logging
    from django.db import connection
    seen = []
    def fail_on_second(execute, sql, params, many, context):
        if sql.startswith("UPDATE"):
            seen.append(sql)
            if len(seen) == 2:
                raise RuntimeError("the database went away")
        return execute(sql, params, many, context)
    logging.disable(logging.CRITICAL)
    with connection.execute_wrapper(fail_on_second):
        try:
            client.post("/orders/4/cancel/")
        except RuntimeError:
            pass
        finally:
            logging.disable(logging.NOTSET)
    ok(len(seen) == 2, "I expected two UPDATEs: one for the order, one for the event.")
    now = (Order.objects.get(pk=4).status, Event.objects.get(pk=3).seats_left)
    ok(now == ("paid", 45), f"The second change failed, but the first one stayed: the order is “{now[0]}” with {now[1]} seats left. Put both in one transaction.")

@check("The view itself is still async")
def _():
    import inspect
    ok(inspect.iscoroutinefunction(cancel), "Keep async def for the view. Only the database work moves out.")
`,
      wrong: [
        { code: 'from django.http import JsonResponse\nfrom gigs.models import Event, Order\n\n\nasync def cancel(request, order_id):\n    order = await Order.objects.aget(pk=order_id)\n    event = await Event.objects.aget(pk=order.event_id)\n    order.status = "cancelled"\n    await order.asave()\n    event.seats_left += order.quantity\n    await event.asave()\n    return JsonResponse({"seats_left": event.seats_left})\n', why: 'no transaction any more' },
        { code: 'from asgiref.sync import sync_to_async\nfrom django.db import transaction\nfrom django.http import JsonResponse\nfrom gigs.models import Event, Order\n\n\ndef cancel_order(order_id):\n    with transaction.atomic():\n        order = Order.objects.get(pk=order_id)\n        event = order.event\n        order.status = "cancelled"\n        order.save()\n        event.seats_left += order.quantity\n        event.save()\n        return event.seats_left\n\n\nasync def cancel(request, order_id):\n    seats_left = await sync_to_async(cancel_order(order_id))\n    return JsonResponse({"seats_left": seats_left})\n', why: 'calls the function before wrapping it' },
        { code: 'from django.db import transaction\nfrom django.http import JsonResponse\nfrom gigs.models import Order\n\n\ndef cancel(request, order_id):\n    with transaction.atomic():\n        order = Order.objects.get(pk=order_id)\n        event = order.event\n        order.status = "cancelled"\n        order.save()\n        event.seats_left += order.quantity\n        event.save()\n    return JsonResponse({"seats_left": event.seats_left})\n', why: 'gives up on the async view' },
      ],
      alsoRight: [
        `
from asgiref.sync import sync_to_async
from django.db import transaction
from django.http import JsonResponse
from gigs.models import Order


async def cancel(request, order_id):
    def work():
        with transaction.atomic():
            order = Order.objects.select_related("event").get(pk=order_id)
            order.event.seats_left += order.quantity
            order.event.save()
            order.status = Order.Status.CANCELLED
            order.save()
        return order.event.seats_left

    return JsonResponse({"seats_left": await sync_to_async(work)()})
`,
        'from asgiref.sync import sync_to_async\nfrom django.db import transaction\nfrom django.db.models import F\nfrom django.http import JsonResponse\nfrom gigs.models import Event, Order\n\n\n@sync_to_async\n@transaction.atomic\ndef cancel_order(order_id):\n    order = Order.objects.select_for_update().get(pk=order_id)\n    Order.objects.filter(pk=order_id).update(status="cancelled")\n    Event.objects.filter(pk=order.event_id).update(seats_left=F("seats_left") + order.quantity)\n    return Event.objects.get(pk=order.event_id).seats_left\n\n\nasync def cancel(request, order_id):\n    return JsonResponse({"seats_left": await cancel_order(order_id)})\n',
      ],
      done: 'One normal function holds the whole transaction, and the async view waits for it. (A real version would also check who is asking, and if the order was cancelled before.)',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'After a view became async, the error log filled up with `SynchronousOnlyOperation`. An agent made the errors go away.',
      pr: 'Fix SynchronousOnlyOperation in async views',
      claim: 'Adds the setting that Django offers for this. No more errors, and no view had to change.',
      file: 'config/settings.py',
      diff: `
 import os

 DEBUG = False
 ALLOWED_HOSTS = ["tickets.example.com"]
+
+# Allow the ORM in async views
+os.environ["DJANGO_ALLOW_ASYNC_UNSAFE"] = "true"

 DATABASES = {
     "default": env.db("DATABASE_URL"),
 }
`,
      bug: [6, 7],
      found: 'This turns off the alarm, not the fire. The Django docs warn that you may **lose or damage data** with it, and say: do not use this in production.',
      miss: 'That line was there before, and is fine. Which new line hides a problem instead of solving it?',
      questions: [
        { ask: 'The errors are gone. What is different on the live site now?', options: [
          { text: 'Nothing bad, Django now runs the queries in threads', why: 'It does not. The blocking queries run right in the event loop.' },
          { text: 'Each query holds up all visitors, and data can get mixed up', right: true, why: 'Every blocking query stops the shared thread. And parts of the ORM were not made for several requests in one thread at once.' },
          { text: 'The views run in the old way, one request each', why: 'The views are still async. Only the safety check is gone.' },
        ] },
        { ask: 'What would you ask the agent to do?', options: [
          { text: 'Use `aget`, `async for` and `sync_to_async` in those views', right: true, why: 'Or make the view a normal `def` again, if it does not wait for anything but the database. Often that is the best answer.' },
          { text: 'Put `try` and `except` around the queries', why: 'Then the page has no data. The error told you what to fix.' },
          { text: 'Turn on the setting for one view only', why: 'It is for the whole process. And the risk would be the same in that view.' },
        ] },
      ],
      ask: 'Does this change fix the blocking call, or does it only hide the error?',
    },
  ],
  simulated: 'There is no real ASGI server and there are no threads in this page. `sync_to_async` runs your function right where it is, and the times in the first step are examples. The async views, the a-methods and the `SynchronousOnlyOperation` error are real Django 5.2.',
  sources: [
    { label: 'Django 5.2: asynchronous support', url: 'https://docs.djangoproject.com/en/5.2/topics/async/' },
    { label: 'Django 5.2: asynchronous queries', url: 'https://docs.djangoproject.com/en/5.2/topics/db/queries/#async-queries' },
    { label: 'Django 5.2: async safety', url: 'https://docs.djangoproject.com/en/5.2/topics/async/#async-safety' },
    { label: 'Django 5.2: how to run it with ASGI', url: 'https://docs.djangoproject.com/en/5.2/howto/deployment/asgi/' },
  ],
} satisfies Lesson;
