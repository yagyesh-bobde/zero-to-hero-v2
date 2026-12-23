import type { Lesson } from '../../types';

/** Like the live site: no debug pages, and Django's request log stays out of the browser console. */
const LIVE = "{'DEBUG': False}";

export default {
  id: 'dj-views',
  steps: [
    {
      kind: 'watch',
      title: 'What a view gets, and what it must give back',
      intro: 'The address list has picked your view. Now it is your turn. A view is a normal function: something goes in, something comes out.',
      words: [['View function', 'A view written with `def`. It takes the request and returns a response.']],
      scenes: [
        { say: 'Ben asks for the shows in Goa. Django turns the text of his request into one Python object, and gives it to your view. We always call it `request`.', view: [{ t: 'flow', nodes: [{ name: 'Ben’s phone', icon: 'phone' }, { name: 'Django', icon: 'server', note: 'makes the object' }, { name: 'Your view', icon: 'code' }], move: { from: 1, to: 2, label: 'request' } }, { t: 'code', lang: 'text', file: 'What Ben sent', text: 'GET /events/?city=Goa HTTP/1.1' }] },
        { button: 'Look inside', say: 'Three things you will use all the time. What does he want to do, what came after the `?`, and what is in the body.', view: [{ t: 'vars', title: 'request', items: [{ name: 'request.method', value: "'GET'" }, { name: 'request.GET', value: "{'city': 'Goa'}" }, { name: 'request.body', value: "b''  (empty)" }] }, { t: 'note', text: '`request.GET` is a bad name. It holds what comes after the `?`, also for a POST.' }] },
        { button: 'Return a dict', say: 'You have the data, so you return it, like in a normal function. But Django can’t send a Python dict. It needs a **response**. This crashes, and Ben gets a 500.', view: [{ t: 'code', file: 'gigs/views.py', text: 'def event_list(request):\n    return {"events": ["Loud Fridays"]}', on: 2 }, { t: 'out', tone: 'bad', title: 'It stops', text: "AttributeError: 'dict' object has no\nattribute 'headers'" }] },
        { button: 'Wrap it', say: '`JsonResponse` is a ready-made response. It turns your dict into JSON text, adds the header that says “this is JSON”, and the status 200.', view: [{ t: 'code', file: 'gigs/views.py', text: 'def event_list(request):\n    return JsonResponse(\n        {"events": ["Loud Fridays"]}\n    )', on: [2, 4] }, { t: 'code', lang: 'text', file: 'What Ben gets', text: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"events": ["Loud Fridays"]}' }] },
      ],
      moral: 'Address, view, answer: this is the middle part. **A request goes in, and a response must come out, on every path through your function.**',
    },
    {
      kind: 'code',
      title: 'A view that shows one event',
      intro: 'This one is real. The page asks for `/events/1/`, `/events/1/?price=yes` and `/events/99/`, and sends a POST to see what happens.',
      file: 'gigs/views.py',
      code: `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET

from gigs.models import Event


@require_GET
def event_detail(request, event_id):
    event = get_object_or_404(
        Event, pk=event_id, is_published=True
    )
    data = {"title": event.title, "seats": event.seats_left}
    if request.GET.get("price") == "yes":
        data["price_cents"] = event.price_cents
    return JsonResponse(data)
`,
      js: `
// The other side: how the app calls this view
const res = await fetch("/events/1/?price=yes");

if (res.status === 404) {
  showMessage("We can't find this event");
} else {
  const data = await res.json();
  showEvent(data.title, data.seats, data.price_cents);
}
`,
      jsTitle: 'How the app uses it',
      stops: [
        { line: 5, say: '`Event` stands for the table of events in the database. The next part of the course is all about that. For now: it is how we ask for events.' },
        { line: 8, say: 'A decorator from Django. If the method is not GET, it answers with a 405, and your function does not even start.', show: 'POST /events/1/  ->  405' },
        { line: 9, js: 2, say: '`request` always comes first. `event_id` comes from the address. The name must be the same as in the URL pattern.', show: 'event_id = 1' },
        { line: [10, 12], js: [4, 5], say: 'Get this event from the database, or stop here with a 404. `pk` is the id of the row. We also ask for `is_published`, so nobody can see a secret show.', show: 'event = Folk Night' },
        { line: 14, js: 2, say: '`request.GET` works like a dict. Use `.get`, because people may leave it out. What you get is always **text**, even for `?page=2`.', show: "request.GET.get('price') = 'yes'" },
        { line: 16, js: [7, 8], say: 'Every view ends like this: it returns a response. No status given means 200.', show: '{"title": "Folk Night", "seats": 12, "price_cents": 1200}' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("events/<int:event_id>/", views.event_detail),\n]' },
        demo: `
def tell(name, answer):
    print(name, answer.status_code, *([answer.json()] if answer.status_code == 200 else []))

tell("one:", client.get("/events/1/"))
tell("price:", client.get("/events/1/?price=yes"))
tell("no such event:", client.get("/events/99/"))
tell("POST:", client.post("/events/1/"))
`,
      },
      output: `
one: 200 {'title': 'Folk Night', 'seats': 12}
price: 200 {'title': 'Folk Night', 'seats': 12, 'price_cents': 1200}
no such event: 404
POST: 405
`,
      more: [{ title: 'How do I return a list?', text: '`JsonResponse([1, 2])` stops with a TypeError. It wants a dict, unless you add `safe=False`. The better habit is a dict with a name: `{"events": [...]}`. Then you can add more later, like the number of pages, and old apps keep working.' }],
    },
    {
      kind: 'code',
      title: 'A view that takes a body and makes something',
      intro: 'Now the other direction. The app sends JSON, and the view saves an order. You know almost every piece already. Here they are together.',
      file: 'gigs/views.py',
      code: `
import json

from django.http import JsonResponse
from django.views.decorators.http import require_POST

from gigs.models import Order


@require_POST
def create_order(request, event_id):
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Send JSON"}, status=400)

    quantity = data.get("quantity")
    if not isinstance(quantity, int) or quantity < 1:
        return JsonResponse({"error": "Bad quantity"}, status=400)

    order = Order.objects.create(
        event_id=event_id, customer_id=1, quantity=quantity
    )
    return JsonResponse({"id": order.id}, status=201)
`,
      js: `
const res = await fetch("/events/1/orders/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ quantity: 2 }),
});

const data = await res.json();
if (res.status === 201) showOrder(data.id);
else showMessage(data.error);
`,
      jsTitle: 'The app’s side',
      stops: [
        { line: 9, js: 2, say: 'The sister of `require_GET`. If you want several methods, there is `require_http_methods(["GET", "POST"])`.' },
        { line: [11, 14], js: 4, say: '`request.body` is the raw text the app sent. Parse it, and answer a 400 if it is broken. `request.POST` stays empty here: that one is only for HTML forms.', show: "data = {'quantity': 2}" },
        { line: [16, 18], js: 9, say: 'Never trust what comes in. `isinstance(quantity, int)` asks: is it a whole number? If not, or if it is below 1, tell the sender.', show: 'quantity = 2, so we go on' },
        { line: [20, 22], say: 'This adds a row to the table of orders and gives it back. `customer_id=1` is Asha. We don’t know who is asking yet, that comes in the lesson about login.' },
        { line: 23, js: [7, 8], say: 'Something new was made, so 201. Send the new id back, so the app can show the order.', show: '201 {"id": 8}' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("events/<int:event_id>/orders/", views.create_order),\n]' },
        demo: `
def send(body):
    answer = client.post("/events/1/orders/", data=body, content_type="application/json")
    print(answer.status_code, answer.json())

send('{"quantity": 2}')
send('{"quantity": "two"}')
send('{"quantity": ')
`,
      },
      output: `
201 {'id': 8}
400 {'error': 'Bad quantity'}
400 {'error': 'Send JSON'}
`,
      more: [{ title: 'My own new project answers 403 to a POST. Why?', text: 'A new Django project has a guard against fake forms from other websites, called the CSRF check. It wants a secret token with each POST. The practice project here leaves that guard out. There is a lesson about it later. Until then, don’t switch it off on a real site only to make an error go away.' }, { title: 'What if the event does not exist, or is sold out?', text: 'A real shop needs those checks too: 404 for no such event, 409 for not enough seats, and a safe way to take the seat. We leave them out here to keep one idea on the screen. The part “Correct under pressure” does it all.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Chloe opens `/tickets/?count=2`. What does the view do?', code: 'def tickets(request):\n    count = request.GET.get("count", 1)\n    total = count * 1200\n    return JsonResponse({"total": total})', options: [
          { text: 'It answers 2400', why: 'It would, if `count` was a number. But everything in an address is text.' },
          { text: 'It answers a very, very long text', right: true, why: '`"2" * 1200` repeats the text 1200 times: 22222… No error at all. Turn it into a number first: `int(...)`.' },
          { text: 'It stops with a TypeError', why: 'Text **plus** a number is an error. Text **times** a number is allowed, and repeats the text.' },
        ] },
        { ask: 'Someone calls this view with a GET. What do they get?', code: 'def join(request):\n    if request.method == "POST":\n        return JsonResponse({"ok": True}, status=201)', options: [
          { text: 'A 405, because it wants a POST', why: 'Nobody told Django that. For this you need `@require_POST`, or your own `return` with a 405.' },
          { text: 'An empty page with a 200', why: 'Django does not make up a response for you.' },
          { text: 'A 500, because the view returned None', right: true, why: 'For a GET the function runs to its end without a `return`. That gives None, and Django says: “didn’t return an HttpResponse object”.' },
        ] },
        { ask: 'The address has no `?city=`. What does `request.GET["city"]` do?', options: [
          { text: 'It stops with an error, and the visitor gets a 500', right: true, why: 'It behaves like a dict: a missing key is an error. A visitor can leave anything out, so use `request.GET.get("city")`.' },
          { text: 'It gives None', why: 'That is what `.get("city")` does. Square brackets are strict.' },
          { text: 'It gives undefined, like in JS', why: 'Python has no undefined. A missing key is an error.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'List the venues of a city',
      intro: 'The page `/venues/?city=Pune` should give a plain list of names. Without a city it gives all of them. `filter` keeps only the rows that fit.',
      template: `
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from gigs.models import Venue

@{{1}}
def venue_list(request):
    venues = Venue.objects.order_by("id")
    city = request.{{2}}.get("city")
    if city:
        venues = venues.filter(city=city)
    names = [venue.name for venue in venues]
    return JsonResponse(
        names,
        {{3}}=False,
    )
`,
      gaps: [
        { answer: 'require_GET', hint: 'This view only shows something. Which decorator lets only that method in?', wrong: 'require_POST', tips: [[/^require_get$/, 'The method is written in capitals: GET.'], [/^@/, 'The `@` is there already.']] },
        { answer: 'GET', hint: 'Where does Django put what comes after the `?` in the address?', wrong: 'body', tips: [[/^(query|params|args|get)$/, 'A good guess, but Django has a strange name for it. It is the name of a method, in capitals.'], [/^POST$/, 'That is for HTML forms that were sent.']] },
        { answer: 'safe', hint: 'JsonResponse only takes a dict, unless you switch off one check. The word means the opposite of dangerous.', wrong: 'status', tips: [[/^(strict|check|dict)$/, 'The word is different. It means the opposite of dangerous.']] },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("venues/", views.venue_list),\n]' },
        demo: 'show(client.get("/venues/?city=Pune"), "GET /venues/?city=Pune")\nshow(client.post("/venues/"), "POST /venues/")',
      },
      checks: `
def names(url):
    answer = client.get(url)
    ok(answer.status_code == 200, f"A GET on {url} got a {answer.status_code}. This view should let a GET in.")
    return answer.json()

@check("Pune has two venues")
def _():
    eq(names("/venues/?city=Pune"), ["Blue Room", "The Attic"])

@check("Without a city you get all four")
def _():
    eq(len(names("/venues/")), 4)

@check("A city without venues gives an empty list")
def _():
    eq(names("/venues/?city=Paris"), [])

@check("A POST is not allowed")
def _():
    eq(client.post("/venues/").status_code, 405)
`,
      done: 'You wrote a view that reads the address, asks the database and answers with JSON. In your own code, prefer a dict like `{"venues": [...]}`.',
    },
    {
      kind: 'write',
      title: 'Write a view that adds an artist',
      intro: 'The app sends a POST to `/artists/` with JSON like `{"name": "Mira", "genre": "folk"}`. Save it and send back the new id. Bad input gets a 400, any other method a 405.',
      starter: `
import json

from django.http import JsonResponse
from django.views.decorators.http import require_POST

from gigs.models import Artist


def add_artist(request):
    # Only POST. Broken JSON: 400. No name or genre: 400.
    # This line adds a row and gives it back:
    artist = Artist.objects.create(name="?", genre="?")
    return JsonResponse({"id": artist.id})
`,
      answer: `
import json

from django.http import JsonResponse
from django.views.decorators.http import require_POST

from gigs.models import Artist


@require_POST
def add_artist(request):
    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Send JSON"}, status=400)

    name = data.get("name")
    genre = data.get("genre")
    if not name or not genre:
        error = "Send a name and a genre"
        return JsonResponse({"error": error}, status=400)

    artist = Artist.objects.create(name=name, genre=genre)
    return JsonResponse({"id": artist.id}, status=201)
`,
      hints: ['It has the same shape as `create_order`: decorator, parse, check, save, answer.', 'Start with `@require_POST` above the `def`. Then `try:` with `data = json.loads(request.body)`, and `except json.JSONDecodeError:` with a 400.', 'Read both values with `data.get(...)`. If one is missing, return a `JsonResponse(..., status=400)`. Only after that, create the row. The last line needs `status=201`.'],
      tips: [[/request\.POST\b/, '`request.POST` is only filled by HTML forms. For JSON, read `request.body`.'], [/request\.json/, 'Django’s request has no `.json`. Use `json.loads(request.body)`.'], [/create\(\s*name="\?"/, 'You still save an artist called “?”. Use the values from the body.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("artists/", views.add_artist),\n]' },
        demo: `
def send(body):
    return client.post("/artists/", data=body, content_type="application/json")

show(send('{"name": "Mira", "genre": "folk"}'), "Mira, folk")
show(send('{"name": "Mira"}'), "No genre")
show(Artist.objects.order_by("id"))
`,
      },
      checks: `
from gigs.models import Artist

def send(body):
    return client.post("/artists/", data=body, content_type="application/json")

@check("Mira is saved with her name and genre")
def _():
    send('{"name": "Mira", "genre": "folk"}')
    ok(Artist.objects.filter(name="Mira", genre="folk").count() == 1, f"The newest artist is “{Artist.objects.last().name}”, not Mira.")

@check("The answer says “made”, and has the new id")
def _():
    answer = send('{"name": "Mira", "genre": "folk"}')
    eq(answer.status_code, 201, "Something new was made.")
    eq(answer.json().get("id"), Artist.objects.last().id)

@check("Without a genre: 400, and nothing is saved")
def _():
    answer = send('{"name": "Mira"}')
    eq(answer.status_code, 400, "The genre was missing.")
    eq(Artist.objects.count(), 4, "There were 4 artists before.")

@check("Without a name: 400 too")
def _():
    eq(send('{"genre": "folk"}').status_code, 400, "The name was missing.")

@check("Broken JSON: 400, not a crash")
def _():
    eq(send('{"name": "Mi').status_code, 400, "The body was cut off.")

@check("A GET is not allowed, and adds nobody")
def _():
    eq(client.get("/artists/").status_code, 405, "Someone only looked at the address.")
    eq(Artist.objects.count(), 4)
`,
      wrong: [
        { code: 'import json\n\nfrom django.http import JsonResponse\nfrom django.views.decorators.http import require_POST\n\nfrom gigs.models import Artist\n\n\n@require_POST\ndef add_artist(request):\n    try:\n        data = json.loads(request.body)\n    except json.JSONDecodeError:\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    artist = Artist.objects.create(name=data["name"], genre=data["genre"])\n    return JsonResponse({"id": artist.id}, status=201)\n', why: 'a missing genre crashes with a KeyError' },
        { code: 'import json\n\nfrom django.http import JsonResponse\nfrom django.views.decorators.http import require_POST\n\nfrom gigs.models import Artist\n\n\n@require_POST\ndef add_artist(request):\n    try:\n        data = json.loads(request.body)\n    except json.JSONDecodeError:\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    artist = Artist.objects.create(**data)\n    return JsonResponse({"id": artist.id}, status=201)\n', why: 'a missing genre is saved as empty text' },
        { code: 'import json\n\nfrom django.http import JsonResponse\nfrom django.views.decorators.http import require_POST\n\nfrom gigs.models import Artist\n\n\n@require_POST\ndef add_artist(request):\n    try:\n        data = json.loads(request.body)\n    except json.JSONDecodeError:\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    if not data.get("name") or not data.get("genre"):\n        return JsonResponse({"error": "Send a name and a genre"})\n    artist = Artist.objects.create(name=data["name"], genre=data["genre"])\n    return JsonResponse({"id": artist.id}, status=201)\n', why: 'sends the error with a 200' },
        { code: 'import json\n\nfrom django.http import JsonResponse\n\nfrom gigs.models import Artist\n\n\ndef add_artist(request):\n    try:\n        data = json.loads(request.body)\n    except json.JSONDecodeError:\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    if not data.get("name") or not data.get("genre"):\n        return JsonResponse({"error": "Send a name and a genre"}, status=400)\n    artist = Artist.objects.create(name=data["name"], genre=data["genre"])\n    return JsonResponse({"id": artist.id}, status=201)\n', why: 'no method check, so a GET gets a 400' },
      ],
      alsoRight: [
        'import json\n\nfrom django.http import JsonResponse\n\nfrom gigs.models import Artist\n\n\ndef add_artist(request):\n    if request.method != "POST":\n        return JsonResponse({"error": "Only POST"}, status=405)\n    try:\n        data = json.loads(request.body)\n        name, genre = data["name"], data["genre"]\n    except (json.JSONDecodeError, KeyError):\n        return JsonResponse({"error": "Send a name and a genre"}, status=400)\n    artist = Artist(name=name, genre=genre)\n    artist.save()\n    return JsonResponse({"id": artist.id}, status=201)\n',
        'import json\n\nfrom django.http import HttpResponseBadRequest, JsonResponse\nfrom django.views.decorators.http import require_http_methods\n\nfrom gigs.models import Artist\n\n\n@require_http_methods(["POST"])\ndef add_artist(request):\n    try:\n        data = json.loads(request.body)\n    except ValueError:\n        return HttpResponseBadRequest("Send JSON")\n    if "name" not in data or "genre" not in data:\n        return HttpResponseBadRequest("Send a name and a genre")\n    artist = Artist.objects.create(name=data["name"], genre=data["genre"])\n    return JsonResponse({"id": artist.pk, "name": artist.name}, status=201)\n',
      ],
      done: 'Method, body, check, save, answer. Most views you will ever read have these five steps, in this order.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The list of events only shows published ones. An agent now adds a page for a single event.',
      pr: 'Add event detail page',
      claim: 'New address `/events/<id>/` with title, time and price. Gives a 404 for ids that don’t exist.',
      file: 'gigs/views.py',
      diff: `
 @require_GET
 def event_list(request):
     events = Event.objects.filter(is_published=True)
     data = [{"id": e.id, "title": e.title} for e in events]
     return JsonResponse({"events": data})
+
+
+@require_GET
+def event_detail(request, event_id):
+    event = get_object_or_404(Event, pk=event_id)
+    return JsonResponse({
+        "title": event.title,
+        "starts_at": event.starts_at,
+        "price_cents": event.price_cents,
+    })
`,
      bug: [10],
      found: 'The list hides events that are not published. This line forgets that rule, so the detail page shows **every** event.',
      miss: 'That line is fine. `JsonResponse` can even write a date by itself. Compare what the list lets you see with what the new view lets you see.',
      questions: [
        { ask: 'Event 5 is “Secret Show”. It is not announced yet. What can a fan do now?', options: [
          { text: 'Nothing, it is not in the list', why: 'It is not in the list. But ids go 1, 2, 3, 4, … and people do try the next number.' },
          { text: 'Open /events/5/ and read all about it', right: true, why: 'Title, date and price, days before the big news. Anybody can type a number.' },
          { text: 'See a 403, because it is secret', why: 'No line of this code says no to anybody.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: '`get_object_or_404(Event, pk=event_id, is_published=True)`', right: true, why: 'The same rule as in the list. For a fan, the secret show is a 404, as if it did not exist.' },
          { text: 'Leave the id out of the list', why: 'Then the app can’t open any event. And numbers are easy to guess anyway.' },
          { text: 'Hide the title in the app when it is not published', why: 'The data has already left the server. Anyone can read it in the network tab of the browser.' },
        ] },
      ],
      ask: 'Does this view follow the same “who may see this” rule as the views next to it?',
    },
  ],
  sources: [
    { label: 'Django 5.2: writing views', url: 'https://docs.djangoproject.com/en/5.2/topics/http/views/' },
    { label: 'Django 5.2: request and response objects', url: 'https://docs.djangoproject.com/en/5.2/ref/request-response/' },
    { label: 'Django 5.2: JsonResponse', url: 'https://docs.djangoproject.com/en/5.2/ref/request-response/#jsonresponse-objects' },
    { label: 'Django 5.2: get_object_or_404', url: 'https://docs.djangoproject.com/en/5.2/topics/http/shortcuts/#get-object-or-404' },
    { label: 'Django 5.2: allowed HTTP methods', url: 'https://docs.djangoproject.com/en/5.2/topics/http/decorators/#allowed-http-methods' },
  ],
} satisfies Lesson;
