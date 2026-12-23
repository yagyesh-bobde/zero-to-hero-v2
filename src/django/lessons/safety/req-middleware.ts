import type { Lesson } from '../../types';

const views = `
from django.http import JsonResponse

def event_list(request):
    print("view runs")
    return JsonResponse({"events": ["Folk Night"]})
`;

export default {
  id: 'req-middleware',
  steps: [
    {
      kind: 'watch',
      title: 'One layer around every view',
      intro: 'The team wants to know how long each page takes. Watch two ways to do that.',
      words: [['Middleware', 'A layer of code that every request goes through on its way in, and every answer goes through on its way out.']],
      scenes: [
        { say: 'First try: copy the same timing lines into every view. It works, until somebody adds a view and forgets them.', view: [{ t: 'stack', name: 'Views in the project', items: [{ text: '`event_list`: timed', tone: 'good' }, { text: '`my_orders`: timed', tone: 'good' }, { text: '`buy`: timed', tone: 'good' }, { text: '`gift_card`: new, and nobody timed it', tone: 'bad' }] }] },
        { button: 'Use one layer', say: 'Better: put the timing in one layer that sits in front of **all** views. The request meets it first, and it starts a clock.', view: [{ t: 'flow', nodes: [{ name: 'Browser', icon: 'browser' }, { name: 'Timer', icon: 'clock', note: 'starts the clock' }, { name: 'View', icon: 'code' }], move: { from: 0, to: 1, label: 'GET /events/' } }] },
        { button: 'Pass it on', say: 'The layer hands the request to the view, and waits. The view knows nothing about the clock.', view: [{ t: 'flow', nodes: [{ name: 'Browser', icon: 'browser' }, { name: 'Timer', icon: 'clock', note: 'waits' }, { name: 'View', icon: 'code', note: 'makes the answer' }], move: { from: 1, to: 2, label: 'GET /events/' } }] },
        { button: 'The answer comes back', say: 'The answer goes back through the same layer. It stops the clock and writes the time on the answer, as a header.', view: [{ t: 'flow', nodes: [{ name: 'Browser', icon: 'browser', note: 'X-Time: 42 ms', tone: 'good' }, { name: 'Timer', icon: 'clock', note: 'stops the clock' }, { name: 'View', icon: 'code' }], move: { from: 2, to: 0, label: '200 + X-Time' } }] },
        { button: 'Add a second layer', say: 'You can have many layers. They wrap each other like the skins of an onion: **first in, last out**.', view: [{ t: 'timeline', lanes: ['Request going in', 'Answer coming out'], rows: [{ lane: 0, text: '1. Timer: start the clock' }, { lane: 0, text: '2. Login check: who is this?' }, { lane: 0, text: '3. The view runs', tone: 'good' }, { lane: 1, text: '4. Login check: pass it on' }, { lane: 1, text: '5. Timer: stop the clock' }] }] },
      ],
      moral: 'Middleware is for work that **every** request needs: timing, logs, login, request ids. Write it once, and no view can forget it.',
    },
    {
      kind: 'code',
      title: 'It has the same shape as a decorator',
      intro: 'You wrote functions that wrap a function before. This is that idea again, around the whole site.',
      file: 'gigs/middleware.py',
      code: `
def request_log(get_response):
    print("set up")

    def middleware(request):
        print("in: ", request.method, request.path)
        response = get_response(request)
        print("out:", response.status_code)
        return response

    return middleware


# In config/settings.py you turn it on:
#
# MIDDLEWARE = [
#     ...
#     "gigs.middleware.request_log",
# ]
`,
      js: `
// The same shape in JavaScript
function requestLog(next) {
  console.log("set up");

  return (request) => {
    console.log("in: ", request.path);
    const response = next(request);
    console.log("out:", response.status);
    return response;
  };
}
`,
      stops: [
        { line: 1, js: 2, say: 'Django calls this function and gives it `get_response`. That is a function too. It means “everything further in”: the next layer, or the view.' },
        { line: 2, js: 3, say: 'This part runs **once**, when the server starts. It does not run for each request. Remember this, it causes a nasty bug later on this page.' },
        { line: [4, 5], js: [5, 6], say: 'This inner function runs for every request. Lines before `get_response` happen on the way **in**.', show: 'request.path = "/events/"' },
        { line: 6, js: 7, say: 'Go further in, and wait for the answer. If you never call this, the view never runs.' },
        { line: [7, 8], js: [8, 9], say: 'Lines after it happen on the way **out**. Always return the response. If you forget, every page breaks.', show: 'response.status_code = 200' },
        { line: 10, js: 5, say: 'Give the inner function back to Django. No brackets, because we hand over the function itself. We don’t call it.' },
        { line: [15, 18], say: 'The text is a path: the file `gigs/middleware.py`, then the name in it. The top of this list is the outside of the onion.' },
      ],
      lab: {
        file: 'gigs/middleware.py',
        django: true,
        hidden: { 'gigs/views.py': views, 'config/urls.py': 'from django.urls import path\nfrom gigs.views import event_list\n\nurlpatterns = [path("events/", event_list)]\n' },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.request_log']}",
        demo: 'client.get("/events/")\nclient.get("/events/")',
      },
      output: `
set up
in:  GET /events/
view runs
out: 200
in:  GET /events/
view runs
out: 200
`,
      more: [{
        title: 'You will also see it as a class',
        text: 'Many projects write middleware as a class. It does the same work. `__init__` runs once, `__call__` runs for each request. A class can also have extra methods. `process_view` runs right before the view, and `process_exception` runs when the view raises an error.',
        code: `class RequestLog:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        print("in: ", request.path)
        response = self.get_response(request)
        print("out:", response.status_code)
        return response`,
      }],
    },
    {
      kind: 'sim',
      title: 'Move the layers yourself',
      intro: 'A layer can also answer by itself. Then nothing further in runs. Send some requests and see who gets a turn.',
      sim: 'onion',
      done: 'If a layer answers early, only the layers **outside** it see that answer. So the order of the list decides what gets timed, counted and checked.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Your middleware reads `request.user`. Django’s `AuthenticationMiddleware` is what puts `user` there. Where does yours go in the list?', options: [
          { text: 'Somewhere below AuthenticationMiddleware', right: true, why: 'The list runs from top to bottom on the way in. The one that sets `user` must come first. Above it, you get an error: the request has no `user` yet.' },
          { text: 'At the top, so that it runs first', why: 'Then it runs too early. Nobody has set `request.user` at that point.' },
          { text: 'Anywhere, Django sorts the list for you', why: 'Django keeps exactly the order you write. It does not know what each layer needs.' },
        ] },
        { ask: 'A view raises `Http404`. Your middleware has the line `response = get_response(request)`. What does it get?', options: [
          { text: 'The Http404 error, so you need a try', why: 'Many people think so. But Django catches the error before it reaches your layer.' },
          { text: 'A normal response with status 404', right: true, why: 'Between the layers, Django turns errors into responses. So check `response.status_code`. A `try/except` around this line catches nothing.' },
          { text: 'None, because the view failed', why: 'Your layer always gets a response, even when the view crashes. Then the status is 500.' },
        ] },
        { ask: 'You forget `return response` in your middleware. What do visitors see?', options: [
          { text: 'Only the slow pages break', why: 'Every request goes through your layer, not only the slow ones.' },
          { text: 'Nothing changes, the view made the answer', why: 'The answer has to go back out through your layer. Yours drops it.' },
          { text: 'Every page is an error 500', right: true, why: 'Your layer gives back `None`, and Django can’t send that. One small slip in middleware breaks the **whole** site, so test it well.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Hang up a “closed” sign',
      intro: 'Tonight the team moves the ticket database. Requests under `/events/` should get an answer from your layer, and never reach a view. Other pages keep working.',
      template: `
from django.http import JsonResponse

CLOSED = True


def closed_sign({{1}}):
    def middleware(request):
        if CLOSED and request.path.startswith("/events/"):
            return JsonResponse(
                {"error": "Back at 18:00"},
                status={{2}},
            )
        return {{3}}

    return {{4}}
`,
      gaps: [
        { answer: 'get_response', hint: 'Django hands you “everything further in”. What is that function called?', wrong: 'request', tips: [[/^request$/, 'The request comes later, to the inner function. The outer one gets the function that goes further in.']] },
        { answer: '503', hint: 'The code for “our server can’t do this right now, try again later”. It starts with a 5.', wrong: '404', tips: [[/^404$/, 'That says the page does not exist. It does, it is only closed for a while.'], [/^500$/, 'That says we crashed. We closed on purpose.']] },
        { answer: 'get_response(request)', hint: 'For all other pages: go further in, and return what comes back.', wrong: 'get_response', tips: [[/^get_response$/, 'That is the function itself. Call it, and give it the request.'], [/^request$/, 'The browser needs a response, not its own request back.']] },
        { answer: 'middleware', hint: 'Give the inner function to Django.', wrong: 'middleware()', tips: [[/\(/, 'No brackets. Django will call it later, once for each request.']] },
      ],
      lab: {
        file: 'gigs/middleware.py',
        django: true,
        given: {
          'gigs/views.py': `
from django.http import JsonResponse

ran = []

def event_list(request):
    ran.append("event_list")
    return JsonResponse({"events": ["Folk Night"]})

def help_page(request):
    ran.append("help_page")
    return JsonResponse({"help": "Write to us!"})
`,
          'config/urls.py': `
from django.urls import path
from gigs.views import event_list, help_page

urlpatterns = [
    path("events/", event_list),
    path("help/", help_page),
]
`,
        },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.closed_sign']}",
        demo: 'show(client.get("/events/"), "GET /events/")\nshow(client.get("/help/"), "GET /help/")',
      },
      checks: `
@check("The event page answers 503")
def _():
    eq(client.get("/events/").status_code, 503)

@check("The event view does not run at all")
def _():
    from gigs import views
    views.ran.clear()
    client.get("/events/")
    eq(views.ran, [], "The closed sign should answer by itself.")

@check("The help page still works")
def _():
    response = client.get("/help/")
    eq(response.status_code, 200)
    eq(response.json(), {"help": "Write to us!"})
`,
      done: 'One layer closed a whole part of the site, and no view had to change.',
    },
    {
      kind: 'write',
      title: 'Give every request an id',
      intro: 'Asha writes: “my order failed”. An id on each request lets you find hers in the logs. `request.headers.get("Name")` reads a header. `response["Name"] = value` sets one.',
      starter: `
import uuid


def request_id(get_response):
    # 1. Did the phone send an X-Request-Id header? Use it.
    #    If not, make a new id: str(uuid.uuid4())
    # 2. Keep it as request.request_id, so views can use it.
    # 3. Send it back in the X-Request-Id header.
    pass
`,
      answer: `
import uuid


def request_id(get_response):
    def middleware(request):
        sent = request.headers.get("X-Request-Id")
        request.request_id = sent or str(uuid.uuid4())
        response = get_response(request)
        response["X-Request-Id"] = request.request_id
        return response

    return middleware
`,
      hints: ['Start with the frame: an inner function `middleware(request)`, and `return middleware` at the end.', 'Steps 1 and 2 go before `get_response(request)`, because the view needs the id. Step 3 goes after it, because then you have a response.', 'Before: `request.request_id = request.headers.get("X-Request-Id") or str(uuid.uuid4())`. After: `response["X-Request-Id"] = request.request_id`.'],
      tips: [[/return middleware\(/, 'Return the function without brackets. Django calls it for each request.'], [/request\.headers\.get\(X-/, 'The header name is text, so it needs quotes.']],
      lab: {
        file: 'gigs/middleware.py',
        django: true,
        given: {
          'gigs/views.py': `
from django.http import JsonResponse

def my_orders(request):
    # None if nobody set it
    found = getattr(request, "request_id", None)
    return JsonResponse({"the view sees": found})
`,
          'config/urls.py': `
from django.urls import path
from gigs.views import my_orders

urlpatterns = [path("orders/", my_orders)]
`,
        },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.request_id']}",
        demo: 'show(client.get("/orders/"), "No id sent")\nshow(client.get("/orders/", headers={"X-Request-Id": "phone-77"}), "The phone sent phone-77")',
      },
      checks: `
@check("The id the phone sent comes back")
def _():
    response = client.get("/orders/", headers={"X-Request-Id": "phone-77"})
    eq(response.headers.get("X-Request-Id"), "phone-77", "Look at the X-Request-Id header of the answer.")

@check("Without one, two requests get two different ids")
def _():
    first = client.get("/orders/").headers.get("X-Request-Id")
    second = client.get("/orders/").headers.get("X-Request-Id")
    ok(first and second, "The answer has no X-Request-Id header yet.")
    ok(first != second, f"Both requests got {first}. Make the id inside the inner function, so it is new each time.")

@check("The view sees the same id")
def _():
    response = client.get("/orders/", headers={"X-Request-Id": "phone-78"})
    eq(response.json()["the view sees"], "phone-78", "Set request.request_id before you call get_response.")
    response = client.get("/orders/")
    eq(response.json()["the view sees"], response.headers.get("X-Request-Id"), "The view and the header should have the same id.")
`,
      wrong: [
        { code: 'import uuid\n\n\ndef request_id(get_response):\n    new_id = str(uuid.uuid4())\n\n    def middleware(request):\n        request.request_id = request.headers.get("X-Request-Id") or new_id\n        response = get_response(request)\n        response["X-Request-Id"] = request.request_id\n        return response\n\n    return middleware\n', why: 'the id is made once, when the server starts' },
        { code: 'import uuid\n\n\ndef request_id(get_response):\n    def middleware(request):\n        response = get_response(request)\n        request.request_id = request.headers.get("X-Request-Id") or str(uuid.uuid4())\n        response["X-Request-Id"] = request.request_id\n        return response\n\n    return middleware\n', why: 'the view has already run when the id is set' },
        { code: 'import uuid\n\n\ndef request_id(get_response):\n    def middleware(request):\n        request.request_id = str(uuid.uuid4())\n        response = get_response(request)\n        response["X-Request-Id"] = request.request_id\n        return response\n\n    return middleware\n', why: 'ignores the id from the phone' },
      ],
      alsoRight: [
        'import uuid\n\n\ndef request_id(get_response):\n    def middleware(request):\n        found = request.headers.get("X-Request-Id")\n        if found is None:\n            found = str(uuid.uuid4())\n        request.request_id = found\n        response = get_response(request)\n        response.headers["X-Request-Id"] = found\n        return response\n    return middleware\n',
        'import uuid\n\n\nclass request_id:\n    def __init__(self, get_response):\n        self.get_response = get_response\n\n    def __call__(self, request):\n        request.request_id = request.headers.get("X-Request-Id", str(uuid.uuid4()))\n        response = self.get_response(request)\n        response["X-Request-Id"] = request.request_id\n        return response\n',
      ],
      done: 'Something before, something after. That is all middleware is. Now one id follows a tap on the phone through your whole server. On a real site, check the id that was sent too: a stranger can put a very long or strange text there, and it lands in your logs.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'This middleware finds out which customer is asking. An agent made it faster. All the tests pass.',
      pr: 'Save one query on every request',
      claim: 'We look up the customer on each request. Now we keep the result, so the query runs only once.',
      file: 'gigs/middleware.py',
      diff: `
 class CurrentCustomer:
     def __init__(self, get_response):
         self.get_response = get_response
+        self.customer = None
 
     def __call__(self, request):
-        request.customer = find_customer(request)
+        if self.customer is None:
+            self.customer = find_customer(request)
+        request.customer = self.customer
         return self.get_response(request)
`,
      bug: [4, 8, 9, 10],
      found: 'There is **one** middleware object for the whole server process, not one for each request. It keeps the first customer it sees, and gives that customer to everybody.',
      miss: 'That line is fine. Think about how long `self` lives, and how many people use the same `self`.',
      questions: [
        { ask: 'Asha opens the app first. Then Ben opens “My orders”. What does Ben see?', options: [
          { text: 'His own orders, only faster', why: 'The lookup runs only the first time. That was for Asha, so nobody ever looks for Ben.' },
          { text: 'A page that says he must log in', why: 'The site does think somebody is logged in. It is the wrong person.' },
          { text: 'Asha’s orders', right: true, why: 'He could even cancel them. It goes on like this until the server restarts.' },
        ] },
        { ask: 'Why did the tests pass?', options: [
          { text: 'Each test used only one customer', right: true, why: 'The first customer is always right. You need two customers in one test to see this bug.' },
          { text: 'Tests skip the middleware', why: 'Django’s test client goes through all the middleware, like a real request.' },
          { text: 'The tests ran on a slow computer', why: 'Speed plays no part here. It goes wrong every time a second person comes.' },
        ] },
        { ask: 'Where is a safe place to keep something about this one request?', options: [
          { text: 'On `self`', why: 'All requests share it.' },
          { text: 'On `request`', right: true, why: 'Each request has its own `request` object, and it is gone afterwards. The old line did this already.' },
          { text: 'In a variable at the top of the file', why: 'All requests in this process share that too. It is the same bug in another place.' },
        ] },
      ],
      ask: 'Does this middleware keep anything about **one** person on `self`, or in a variable that all requests share?',
    },
  ],
  simulated: 'The layers in “Move the layers yourself” are a model. The middleware you write runs in real Django, with Django’s test client in place of a browser.',
  sources: [
    { label: 'Django 5.2: writing your own middleware', url: 'https://docs.djangoproject.com/en/5.2/topics/http/middleware/#writing-your-own-middleware' },
    { label: 'Django 5.2: middleware order and layering', url: 'https://docs.djangoproject.com/en/5.2/topics/http/middleware/#middleware-order-and-layering' },
    { label: 'Django 5.2: errors become responses', url: 'https://docs.djangoproject.com/en/5.2/topics/http/middleware/#exception-handling' },
    { label: 'Django 5.2: which middleware goes where', url: 'https://docs.djangoproject.com/en/5.2/ref/middleware/#middleware-ordering' },
  ],
} satisfies Lesson;
