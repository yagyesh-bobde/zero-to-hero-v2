import type { Lesson } from '../../types';

/** Like the live site: no debug pages, and Django's request log stays out of the browser console. */
const LIVE = "{'DEBUG': False}";

const view = 'class SeatsV1(View):\n    def get(self, request, event_id):\n        ...\n\n    def post(self, request, event_id):\n        ...';
const base = `
import json

from django.http import JsonResponse
from django.views import View


class BadInput(Exception):
    pass


class JsonView(View):
    def dispatch(self, request, *args, **kwargs):
        try:
            return super().dispatch(request, *args, **kwargs)
        except BadInput as error:
            return JsonResponse({"error": str(error)}, status=400)

    def read_json(self):
        try:
            return json.loads(self.request.body)
        except json.JSONDecodeError:
            raise BadInput("Send JSON") from None
`;

export default {
  id: 'dj-class-views',
  steps: [
    {
      kind: 'watch',
      title: 'One address, one class, a method for each job',
      intro: 'A view can also be a class. GET goes to its `get` method, POST to its `post` method. Watch what Django does between the address and your method. `V1` in a name means “version 1”, so a V2 can live next to it later.',
      words: [
        ['Class-based view', 'A view written as a class. Each HTTP method has its own Python method.'],
        ['Dispatch', 'To send something to the right place. In Django, `dispatch` is the method that looks at GET or POST and calls `get` or `post`.'],
      ],
      scenes: [
        { say: 'With a function, you ask `if request.method == "GET"` again and again. In a class, each job has its own place, with its own name.', view: [{ t: 'compare', sides: [{ title: 'Function', blocks: [{ t: 'code', text: 'def seats(request, event_id):\n    if request.method == "GET":\n        ...\n    elif request.method == "POST":\n        ...\n    else:\n        ...  # don’t forget the 405' }] }, { title: 'Class', tone: 'good', blocks: [{ t: 'code', text: view }] }] }] },
        { button: 'Put it in urls.py', say: 'The address list wants a **function**. So you write `SeatsV1.as_view()`. That makes a function for you, once, when the server starts.', view: [{ t: 'code', file: 'config/urls.py', text: 'path(\n    "events/<int:event_id>/seats/",\n    SeatsV1.as_view(),\n)', on: 3 }] },
        { button: 'Asha sends a GET', say: 'The function makes a **new** object from the class, only for this request. Its `dispatch` sees “GET” and calls `get`.', view: [{ t: 'flow', nodes: [{ name: 'as_view()', icon: 'code', note: 'the function' }, { name: 'new SeatsV1', icon: 'file', note: 'for Asha' }, { name: 'dispatch', icon: 'server', note: 'GET?' }, { name: 'get()', icon: 'code', note: 'your code' }], move: { from: 0, to: 3, label: 'GET', tone: 'good' } }] },
        { button: 'Ben sends a POST', say: 'A second, fresh object, for Ben. Same road, but `dispatch` now calls `post`. What Asha’s object had in `self` is gone.', view: [{ t: 'flow', nodes: [{ name: 'as_view()', icon: 'code', note: 'the same one' }, { name: 'new SeatsV1', icon: 'file', note: 'for Ben' }, { name: 'dispatch', icon: 'server', note: 'POST?' }, { name: 'post()', icon: 'code', note: 'your code' }], move: { from: 0, to: 3, label: 'POST', tone: 'good' } }] },
        { button: 'Someone sends a DELETE', say: 'There is no method called `delete` in this class. So `dispatch` answers with a 405 by itself. You wrote nothing for that.', view: [{ t: 'flow', nodes: [{ name: 'as_view()', icon: 'code' }, { name: 'new SeatsV1', icon: 'file' }, { name: 'dispatch', icon: 'server', note: 'no delete()' }], move: { from: 2, to: 0, label: '405', tone: 'bad' } }] },
      ],
      moral: '`as_view()` makes a function, the function makes **a new object for each request**, and `dispatch` picks the method.',
    },
    {
      kind: 'code',
      title: 'A real class view',
      intro: 'This class shows the free seats of an event, and lets the staff add more.',
      file: 'gigs/views.py',
      code: `
import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views import View

from gigs.models import Event


class SeatsV1(View):
    def get(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        return JsonResponse({"seats": event.seats_left})

    def post(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        data = json.loads(request.body)
        event.seats_left += data["add"]
        event.save()
        return JsonResponse({"seats": event.seats_left})
`,
      stops: [
        { line: 10, say: '`View` is Django’s parent class. It brings `as_view` and `dispatch` along. You only fill in the methods you need.' },
        { line: 11, say: 'The name must be `get`, in small letters. First `self`, then the same things a view function gets.', show: 'GET /events/1/seats/  ->  get(self, request, event_id=1)' },
        { line: [12, 13], say: 'Inside, nothing is new. It is the same code as in a view function: find it, then return a response.', show: '{"seats": 12}' },
        { line: 15, say: 'A second job at the same address. No `if`, no `elif`.', show: 'POST /events/1/seats/  ->  post(self, request, event_id=1)' },
        { line: [18, 19], say: 'Change the value on the object, then `save()` writes it to the database. More about that in the next part.', show: '12 + 5 = 17' },
        { line: 17, say: 'One thing is not good yet: broken JSON would crash here with a 500. You could add a `try` to every `post` of every view. Or you do it **once**, in the next step.' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs.views import SeatsV1\n\nurlpatterns = [\n    path("events/<int:event_id>/seats/", SeatsV1.as_view()),\n]' },
        demo: `
url = "/events/1/seats/"
print("GET", client.get(url).json())
print("POST", client.post(url, {"add": 5}, content_type="application/json").json())
print("DELETE", client.delete(url).status_code)
`,
      },
      output: `
GET {'seats': 12}
POST {'seats': 17}
DELETE 405
`,
      more: [{ title: 'Function or class: which one is right?', text: 'Both are normal Django. A function is easy to read when there is one job. A class helps when one address has several methods, or when many views share the same start and end. In a project, do what the files around you do.' }],
    },
    {
      kind: 'code',
      title: 'A small base class that all JSON views share',
      intro: 'You know inheritance. Here it saves real work: every view that inherits from `JsonView` gets clean 400 answers for free.',
      file: 'gigs/base.py',
      code: base,
      js: `
// In React you may know this shape as an
// error boundary: one place around everything
// that catches the errors from below.
<ErrorBoundary fallback={<BadInputMessage />}>
  <OrderForm />
</ErrorBoundary>
`,
      jsTitle: 'A similar idea in React',
      stops: [
        { line: [7, 8], say: 'Our own error class. It means: “the sender must fix something”. Nothing else uses this name, so we can’t catch a different error by accident.' },
        { line: [11, 12], js: 4, say: 'We override `dispatch`. Every request to a child class passes through here, before `get` or `post`. `*args, **kwargs` hands on whatever came from the address.' },
        { line: 14, js: 5, say: '`super().dispatch(...)` runs the normal Django version, and that one calls your `get` or `post`. The `return` matters: without it, the response is lost.' },
        { line: [15, 16], js: 4, say: 'If anything below raised `BadInput`, turn it into a 400 with its message. All **other** errors go on. So a bug of ours is still a 500. That is right: we want to see it.', show: '400 {"error": "Send JSON"}' },
        { line: [18, 22], say: 'A helper for the child classes. Django put the request on `self`, so any method can reach it. A broken body becomes our own `BadInput`. `from None` leaves the first error out of the report.' },
      ],
      lab: {
        file: 'gigs/base.py',
        django: true,
        settings: LIVE,
        given: {
          'gigs/views.py': 'from django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\n\n\nclass PriceV1(JsonView):\n    def post(self, request):\n        count = self.read_json().get("count")\n        if not count:\n            raise BadInput("Send a count")\n        return JsonResponse({"total": count * 1200})',
          'config/urls.py': 'from django.urls import path\nfrom gigs.views import PriceV1\n\nurlpatterns = [\n    path("price/", PriceV1.as_view()),\n]',
        },
        demo: `
from gigs.views import PriceV1

for body in ['{"count": 2}', '{}', '{"count": ']:
    answer = client.post("/price/", data=body, content_type="application/json")
    print(body, "->", answer.status_code, answer.json())
`,
      },
      output: `
{"count": 2} -> 200 {'total': 2400}
{} -> 400 {'error': 'Send a count'}
{"count":  -> 400 {'error': 'Send JSON'}
`,
      more: [{ title: 'What does the view look like that used it?', text: 'Short. It reads the body, complains with `raise`, and returns the good answer. It has no `try` and no 400 in it.', code: 'class PriceV1(JsonView):\n    def post(self, request):\n        count = self.read_json().get("count")\n        if not count:\n            raise BadInput("Send a count")\n        return JsonResponse({"total": count * 1200})' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'This line goes live without `.as_view()`. What happens when someone opens the page?', code: 'path("price/", PriceV1),', options: [
          { text: 'It works, Django sees that it is a class', why: 'Django calls whatever you give it, as if it was a function.' },
          { text: 'A TypeError about too many arguments', right: true, why: 'Django calls `PriceV1(request)`. That tries to **build** an object with the request as an argument: “takes 1 positional argument but 2 were given”. On your laptop, `runserver` stops before that and tells you to use `.as_view()`.' },
          { text: 'A 404, the address is not known', why: 'The address is in the list. It is the thing behind it that is wrong.' },
        ] },
        { ask: 'Three people open this page, one after the other. What do they see?', code: 'class CounterV1(View):\n    def __init__(self, **kwargs):\n        super().__init__(**kwargs)\n        self.count = 0\n\n    def get(self, request):\n        self.count += 1\n        return HttpResponse(self.count)', options: [
          { text: '1, 2, 3', why: 'It would be so if they shared one object. But each request gets a new one.' },
          { text: '1, 1, 1', right: true, why: 'Each request builds a new object, so `self.count` starts at 0 every time. What you put on `self` lives for one request.' },
          { text: '0, 0, 0', why: 'It adds 1 before it answers.' },
        ] },
        { ask: 'A `JsonView` child has a typo, and `post` raises a NameError. What does the sender get?', options: [
          { text: 'A 400 from our `except` line', why: 'We only catch `BadInput`. If we caught everything, our own bugs would look like mistakes of the sender.' },
          { text: 'A 500, and we see the error in the log', right: true, why: 'Our bug, our 500. That is why the base class catches one exact error and not all of them.' },
          { text: 'A 405, the method is broken', why: '405 only means that there is no method with that name.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Put a guard in front of the whole class',
      intro: 'At the door, staff scan tickets. The decorator in `gigs/guards.py` checks a door code. It was made for functions, so Django’s `method_decorator` helps it fit a class. Guard **every** method.',
      template: `
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views import View
from gigs.guards import door_code_needed

@method_decorator(
    door_code_needed,
    name="{{1}}",
)
class DoorV1({{2}}):
    def {{3}}(self, request):
        return JsonResponse({"inside": 31})

    def post(self, request):
        return JsonResponse({"inside": 32})
`,
      gaps: [
        { answer: 'dispatch', hint: 'Which method does **every** request pass through, before `get` and `post`?', wrong: 'get', tips: [[/^(get|post)$/, 'That guards only one of the two. Someone without a code could use the other one.'], [/^as_view$/, 'Close. `as_view` runs once at the start. Which one runs for each request?']] },
        { answer: 'View', hint: 'The parent class from Django. It is imported at the top.', wrong: 'JsonResponse', tips: [[/^view$/, 'Class names start with a capital letter.']] },
        { answer: 'get', hint: 'This one answers when somebody only wants to look.', wrong: 'GET', tips: [[/^GET$/, 'Django looks for the name in small letters.']] },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: {
          'gigs/guards.py': 'from functools import wraps\n\nfrom django.http import JsonResponse\n\n\ndef door_code_needed(view):\n    @wraps(view)\n    def wrapper(request, *args, **kwargs):\n        if request.headers.get("X-Door-Code") != "4711":\n            return JsonResponse({"error": "Staff only"}, status=403)\n        return view(request, *args, **kwargs)\n    return wrapper',
          'config/urls.py': 'from django.urls import path\nfrom gigs.views import DoorV1\n\nurlpatterns = [\n    path("door/", DoorV1.as_view()),\n]',
        },
        demo: 'show(client.get("/door/"), "GET without a code")\nshow(client.get("/door/", headers={"X-Door-Code": "4711"}), "GET with the code")',
      },
      checks: `
CODE = {"X-Door-Code": "4711"}

@check("With the code you can look")
def _():
    answer = client.get("/door/", headers=CODE)
    eq(answer.status_code, 200)
    eq(answer.json(), {"inside": 31})

@check("With the code you can count someone in")
def _():
    eq(client.post("/door/", headers=CODE).status_code, 200)

@check("Without the code you can’t look")
def _():
    eq(client.get("/door/").status_code, 403, "A GET came without a code.")

@check("Without the code you can’t count someone in")
def _():
    eq(client.post("/door/").status_code, 403, "A POST came without a code.")
`,
      done: 'One line guards the whole class. If somebody adds a `delete` method next year, it is guarded too.',
    },
    {
      kind: 'write',
      title: 'Write a class view with two jobs',
      intro: 'At `/venues/`: a GET gives `{"venues": [names]}`, a POST adds one from `name`, `city` and `capacity`, and answers 201 with its id. Use the base class in the `gigs/base.py` tab.',
      starter: `
from django.http import JsonResponse

from gigs.base import BadInput, JsonView
from gigs.models import Venue


class VenuesV1(JsonView):
    # get:  all venue names, in order of their id.
    #       Venue.objects.order_by("id") gives the venues.
    # post: read the JSON. If one of the three is missing,
    #       raise BadInput("..."). Else create the venue:
    #       Venue.objects.create(name=..., city=..., capacity=...)
    pass
`,
      answer: `
from django.http import JsonResponse

from gigs.base import BadInput, JsonView
from gigs.models import Venue


class VenuesV1(JsonView):
    def get(self, request):
        venues = Venue.objects.order_by("id")
        return JsonResponse({"venues": [v.name for v in venues]})

    def post(self, request):
        data = self.read_json()
        for key in ["name", "city", "capacity"]:
            if key not in data:
                raise BadInput(f"{key} is missing")
        venue = Venue.objects.create(
            name=data["name"],
            city=data["city"],
            capacity=data["capacity"],
        )
        return JsonResponse({"id": venue.id}, status=201)
`,
      hints: ['Two methods inside the class: `def get(self, request):` and `def post(self, request):`.', 'For `get`, a comprehension makes the names: `[v.name for v in Venue.objects.order_by("id")]`. Put them in a dict and in a `JsonResponse`.', 'In `post`, start with `data = self.read_json()`. For each of the three names: if it is not in `data`, `raise BadInput(...)`. The base class turns that into a 400 for you.'],
      tips: [[/def (GET|POST)\b/, 'Django looks for small letters: `def get` and `def post`.'], [/def (get|post)\(request/, 'It is a method now, so the first argument is `self`: `def get(self, request)`.'], [/return BadInput/, 'An error is raised, not returned: `raise BadInput("...")`.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        settings: LIVE,
        given: {
          'gigs/base.py': base.trim(),
          'config/urls.py': 'from django.urls import path\nfrom gigs.views import VenuesV1\n\nurlpatterns = [\n    path("venues/", VenuesV1.as_view()),\n]',
        },
        demo: `
def send(data):
    return client.post("/venues/", data, content_type="application/json")

show(client.get("/venues/"), "GET")
show(send({"name": "Shed", "city": "Pune", "capacity": 30}), "POST: Shed")
show(send({"name": "Shed"}), "POST without a city")
`,
      },
      checks: `
from gigs.models import Venue

def send(data):
    return client.post("/venues/", data, content_type="application/json")

@check("GET gives all venue names")
def _():
    answer = client.get("/venues/")
    eq(answer.status_code, 200, "Is there a get method?")
    eq(answer.json(), {"venues": ["Blue Room", "Harbour Hall", "The Attic", "Old Mill"]})

@check("POST adds the Shed and answers 201 with its id")
def _():
    answer = send({"name": "Shed", "city": "Pune", "capacity": 30})
    eq(answer.status_code, 201)
    shed = Venue.objects.get(pk=answer.json()["id"])
    eq((shed.name, shed.city, shed.capacity), ("Shed", "Pune", 30))

@check("Without a city it is a 400, and nothing is saved")
def _():
    answer = send({"name": "Shed", "capacity": 30, "phone": "555-0101"})
    eq(answer.status_code, 400, "The city was missing.")
    eq(Venue.objects.count(), 4, "There were 4 venues before.")

@check("Without a capacity it is a 400 too")
def _():
    eq(send({"name": "Shed", "city": "Pune"}).status_code, 400, "The capacity was missing.")

@check("Broken JSON is a 400")
def _():
    eq(send('{"name": "Sh').status_code, 400, "The body was cut off. Does post use self.read_json()?")

@check("A DELETE is not allowed")
def _():
    eq(client.delete("/venues/").status_code, 405)
`,
      wrong: [
        { code: 'from django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\nfrom gigs.models import Venue\n\n\nclass VenuesV1(JsonView):\n    def get(self, request):\n        venues = Venue.objects.order_by("id")\n        return JsonResponse({"venues": [v.name for v in venues]})\n\n    def post(self, request):\n        data = self.read_json()\n        venue = Venue.objects.create(name=data["name"], city=data["city"], capacity=data["capacity"])\n        return JsonResponse({"id": venue.id}, status=201)\n', why: 'a missing city is a KeyError, so a 500' },
        { code: 'from django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\nfrom gigs.models import Venue\n\n\nclass VenuesV1(JsonView):\n    def get(self, request):\n        venues = Venue.objects.order_by("id")\n        return JsonResponse({"venues": [v.name for v in venues]})\n\n    def post(self, request):\n        data = self.read_json()\n        if len(data) < 3:\n            raise BadInput("Something is missing")\n        venue = Venue.objects.create(name=data["name"], city=data["city"], capacity=data["capacity"])\n        return JsonResponse({"id": venue.id}, status=201)\n', why: 'counts the values, but does not look which one is missing' },
        { code: 'import json\n\nfrom django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\nfrom gigs.models import Venue\n\n\nclass VenuesV1(JsonView):\n    def get(self, request):\n        venues = Venue.objects.order_by("id")\n        return JsonResponse({"venues": [v.name for v in venues]})\n\n    def post(self, request):\n        data = json.loads(request.body)\n        if not (data.get("name") and data.get("city") and data.get("capacity")):\n            raise BadInput("Something is missing")\n        venue = Venue.objects.create(**data)\n        return JsonResponse({"id": venue.id}, status=201)\n', why: 'goes around read_json, so broken JSON crashes' },
        { code: 'from django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\nfrom gigs.models import Venue\n\n\nclass VenuesV1(JsonView):\n    def dispatch(self, request):\n        if request.method == "GET":\n            venues = Venue.objects.order_by("id")\n            return JsonResponse({"venues": [v.name for v in venues]})\n        data = self.read_json()\n        if len(data) < 3:\n            raise BadInput("Something is missing")\n        venue = Venue.objects.create(**data)\n        return JsonResponse({"id": venue.id}, status=201)\n', why: 'replaces dispatch, so the base class can’t help' },
      ],
      alsoRight: [
        'from django.http import JsonResponse\n\nfrom gigs.base import BadInput, JsonView\nfrom gigs.models import Venue\n\n\nclass VenuesV1(JsonView):\n    def get(self, request):\n        names = []\n        for venue in Venue.objects.order_by("id"):\n            names.append(venue.name)\n        return JsonResponse({"venues": names})\n\n    def post(self, request):\n        data = self.read_json()\n        try:\n            fields = {key: data[key] for key in ("name", "city", "capacity")}\n        except KeyError as error:\n            raise BadInput(f"Missing: {error}") from None\n        venue = Venue.objects.create(**fields)\n        return JsonResponse({"id": venue.id}, status=201)\n',
        'import json\n\nfrom django.http import JsonResponse\nfrom django.views import View\n\nfrom gigs.models import Venue\n\n\nclass VenuesV1(View):\n    def get(self, request):\n        venues = Venue.objects.order_by("id")\n        return JsonResponse({"venues": [v.name for v in venues]})\n\n    def post(self, request):\n        try:\n            data = json.loads(request.body)\n            venue = Venue(name=data["name"], city=data["city"], capacity=data["capacity"])\n        except (json.JSONDecodeError, KeyError):\n            return JsonResponse({"error": "Send name, city, capacity"}, status=400)\n        venue.save()\n        return JsonResponse({"id": venue.id}, status=201)\n',
      ],
      done: 'Two jobs, one address, and not a single `try` in your own code. The base class does the boring part.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The price view could only add up one kind of ticket. An agent taught it to take a whole basket.',
      pr: 'Price for a basket with several tickets',
      claim: 'Takes a list of items and adds them up. Tested with two items: the total is right.',
      file: 'gigs/views.py',
      diff: `
 class BasketPriceV1(JsonView):
+    amounts = []
+
     def post(self, request):
         data = self.read_json()
-        total = data["count"] * PRICES[data["event_id"]]
-        return JsonResponse({"total": total})
+        for item in data["items"]:
+            price = PRICES[item["event_id"]]
+            self.amounts.append(item["count"] * price)
+        return JsonResponse({"total": sum(self.amounts)})
`,
      bug: [2, 10],
      found: 'This list belongs to the **class**, not to one object. Every request gets a new object, but they all share this one list. It never gets empty.',
      miss: 'That line does its job. Which value here lives longer than one request?',
      questions: [
        { ask: 'Asha’s basket is 24.00. Then Ben asks for a basket of 9.00. What does Ben see?', options: [
          { text: '9.00', why: 'He would, if the list started empty for him. It still holds the amounts of Asha.' },
          { text: '33.00', right: true, why: 'His 9.00 is added to a list that has her 24.00 in it. It gets worse with every visitor, until the server restarts. And the test sent only **one** request.' },
          { text: 'An error, the list is in use', why: 'Python has no problem with it. There is no error to find.' },
        ] },
        { ask: 'What is the smallest good fix?', options: [
          { text: 'Make the list inside `post`: `amounts = []`', right: true, why: 'A normal variable in the method. It starts empty for each request and is gone at the end.' },
          { text: 'Call `self.amounts.clear()` at the end', why: 'If an item crashes half way, that line never runs, and the next person pays for it. Two requests at once would mix too.' },
          { text: 'Call it `_amounts`, so it is private', why: 'The underscore is only a hint for people. It is still one list, shared by everyone.' },
        ] },
      ],
      ask: 'Is there a list or dict directly under `class`? Who shares it?',
    },
  ],
  sources: [
    { label: 'Django 5.2: introduction to class-based views', url: 'https://docs.djangoproject.com/en/5.2/topics/class-based-views/intro/' },
    { label: 'Django 5.2: View, as_view and dispatch', url: 'https://docs.djangoproject.com/en/5.2/ref/class-based-views/base/#view' },
    { label: 'Django 5.2: decorating the class', url: 'https://docs.djangoproject.com/en/5.2/topics/class-based-views/intro/#decorating-the-class' },
  ],
} satisfies Lesson;
