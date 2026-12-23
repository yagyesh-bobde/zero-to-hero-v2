import type { Lesson } from '../../types';

/** Like the live site: no debug pages, and Django's request log stays out of the browser console. */
const LIVE = "{'DEBUG': False}";

const root = 'urlpatterns = [\n    path("admin/", admin.site.urls),\n    path("events/", include("gigs.urls")),\n]';
const app = 'urlpatterns = [\n    path("", views.event_list),\n    path(\n        "<int:event_id>/",\n        views.event_detail,\n    ),\n]';

export default {
  id: 'dj-urls',
  steps: [
    {
      kind: 'watch',
      title: 'How /events/3/ finds its code',
      intro: 'This is the heart of Django: an address comes in, one of your functions answers. Follow one address from the top of the list to the answer.',
      words: [
        ['View', 'A Python function that gets a request and gives back a response. The next lesson is all about them.'],
        ['URL pattern', 'One line that says: an address that looks like this goes to that view. People also call it a route.'],
      ],
      scenes: [
        { say: 'Asha’s phone asks for `/events/3/`. Django has to find the right view. It opens the list of addresses in `config/urls.py`.', view: [{ t: 'flow', nodes: [{ name: 'Address', icon: 'globe', note: '/events/3/' }, { name: 'urls.py', icon: 'file', note: 'the list' }, { name: 'View', icon: 'code', note: 'which one?' }], move: { from: 0, to: 1, label: '/events/3/' } }] },
        { button: 'Try the first line', say: 'Django reads from top to bottom. Does the address start with `admin/`? No. Next line. (The first `/` is always there, so patterns leave it out.)', view: [{ t: 'code', file: 'config/urls.py', text: root, on: 2 }, { t: 'vars', items: [{ name: 'address', value: 'events/3/' }] }] },
        { button: 'Try the second line', say: 'It starts with `events/`. Yes! `include` says: cut that part off, and go on in the list of the gigs app.', view: [{ t: 'code', file: 'config/urls.py', text: root, on: 3 }, { t: 'vars', items: [{ name: 'done', value: 'events/' }, { name: 'left', value: '3/', tone: 'good' }] }] },
        { button: 'Go on in gigs/urls.py', say: 'Only `3/` is left. The first pattern wants nothing at all, so no. The second wants a whole number and a slash. That fits.', view: [{ t: 'code', file: 'gigs/urls.py', text: app, on: [3, 6] }, { t: 'vars', items: [{ name: 'event_id', value: '3', tone: 'good' }] }] },
        { button: 'Call the view', say: 'Django stops looking and calls the view. The number from the address comes along as a named argument.', view: [{ t: 'flow', nodes: [{ name: 'Address', icon: 'globe', note: '/events/3/' }, { name: 'urls.py', icon: 'file', note: 'found it' }, { name: 'View', icon: 'code', note: 'event_detail' }], move: { from: 1, to: 2, label: 'event_id=3', tone: 'good' } }, { t: 'code', text: 'event_detail(request, event_id=3)' }] },
        { button: 'What about /events/abc/ ?', say: '`abc` is not a whole number, so no line fits. Django sends a 404 by itself. Your view never runs, and never has to deal with `abc`.', view: [{ t: 'code', file: 'gigs/urls.py', text: app }, { t: 'screen', title: '404', kind: 'error', lines: ['Not Found'] }] },
      ],
      moral: '**Address, list, view, answer.** Django reads the list from the top, takes the first line that fits, and calls that view.',
    },
    {
      kind: 'code',
      title: 'The address list of one app',
      intro: 'The root list sends everything under `events/` to this file. Below, four addresses are really sent to it.',
      words: [['Path converter', 'The `int:` part in `<int:event_id>`. It says what may stand there, and turns the text into that type. Two others: `str` is any text, and `slug` is letters, digits, `-` and `_`.']],
      code: `
from django.urls import path
from gigs import views

urlpatterns = [
    path("", views.event_list, name="event-list"),
    path(
        "<int:event_id>/",
        views.event_detail,
        name="event-detail",
    ),
    path(
        "<int:event_id>/orders/",
        views.event_orders,
        name="event-orders",
    ),
]
`,
      js: `
// The same idea in React Router, in the browser
<Routes>
  <Route path="/events" element={<EventList />} />
  <Route path="/events/:eventId" element={<Event />} />
  <Route
    path="/events/:eventId/orders"
    element={<EventOrders />}
  />
</Routes>

// There, eventId is always text: "3"
const { eventId } = useParams();
`,
      stops: [
        { line: 4, js: 2, say: 'The name must be exactly `urlpatterns`. Django looks for it.' },
        { line: 5, js: 3, say: 'An empty text means: nothing is left after `events/`. So this is the page `/events/`.', show: '/events/  ->  event_list(request)' },
        { line: 7, js: [11, 12], say: '`<int:event_id>` takes whole numbers only, and gives your view a real number, not text. The name inside must be the same as the argument of the view.', show: "event_id = 3, not '3'" },
        { line: 8, js: 4, say: 'No round brackets after `views.event_detail`! You hand over the function itself. Django will call it when a request comes.' },
        { line: 9, say: 'A name for this line. Other code can ask for the address by name, so nobody has to type `/events/3/` by hand.', show: 'reverse("event-detail", args=[3])  ->  "/events/3/"' },
        { line: [11, 15], js: [5, 8], say: 'A longer address is a different line. Django always compares the **whole** address, so `/events/3/orders/` does not stop at the shorter pattern above.' },
      ],
      lab: {
        file: 'gigs/urls.py',
        django: true,
        settings: LIVE,
        given: {
          'config/urls.py': 'from django.urls import include, path\n\nurlpatterns = [\n    path("events/", include("gigs.urls")),\n]',
          'gigs/views.py': 'from django.http import HttpResponse\n\n\ndef event_list(request):\n    return HttpResponse("All events")\n\n\ndef event_detail(request, event_id):\n    kind = type(event_id).__name__\n    return HttpResponse(f"Event {event_id} ({kind})")\n\n\ndef event_orders(request, event_id):\n    return HttpResponse(f"Orders of event {event_id}")',
        },
        demo: `
from django.urls import reverse
for url in ["/events/", "/events/3/", "/events/3/orders/", "/events/abc/"]:
    answer = client.get(url)
    text = answer.content.decode() if answer.status_code == 200 else "Not Found"
    print(url, answer.status_code, text)
print("by name:", reverse("event-detail", args=[3]))
`,
      },
      output: `
/events/ 200 All events
/events/3/ 200 Event 3 (int)
/events/3/orders/ 200 Orders of event 3
/events/abc/ 404 Not Found
by name: /events/3/
`,
      more: [{ title: 'Which other converters are there?', text: 'Five come with Django. `str` is any text without a slash, and it is what you get if you write no converter. `int` is 0 or a bigger whole number. `slug` is letters, digits, `-` and `_`, like `folk-night`. `uuid` is a long random id. `path` is any text, slashes too.' }],
    },
    {
      kind: 'watch',
      title: 'The slash at the end',
      intro: 'One small sign costs people hours. Our pattern ends with a slash: `events/<int:event_id>/`. What if the app leaves it out?',
      scenes: [
        { say: 'A page asks for `/events/3`, without the last slash. No pattern fits. But Django sees that it **would** fit with a slash.', view: [{ t: 'flow', nodes: [{ name: 'Browser', icon: 'browser', note: 'GET /events/3' }, { name: 'Django', icon: 'server', note: 'hmm, no slash' }], move: { from: 0, to: 1, label: 'GET /events/3' } }] },
        { button: 'Django sends it on', say: 'So it answers with a 301: please go to `/events/3/`. The browser follows, and the page opens. This comes from a setting called `APPEND_SLASH`. It is on by default.', view: [{ t: 'flow', nodes: [{ name: 'Browser', icon: 'browser', note: 'goes there' }, { name: 'Django', icon: 'server', note: 'has it now' }], move: { from: 1, to: 0, label: '301: /events/3/', tone: 'good' } }] },
        { button: 'Now a POST', say: 'The app orders 2 tickets and forgets the slash again. The body with the 2 is sent along.', view: [{ t: 'flow', nodes: [{ name: 'App', icon: 'phone', note: '{"quantity": 2}' }, { name: 'Django', icon: 'server' }], move: { from: 0, to: 1, label: 'POST /events/3/orders' } }] },
        { button: 'It gets sent on too', say: 'The app follows the 301. But browsers, and most apps, turn the POST into a **GET** on the way and drop the body. Django gets an empty GET. No order is made.', view: [{ t: 'timeline', lanes: ['App', 'Django'], rows: [{ lane: 0, text: 'POST …/orders with a body' }, { lane: 1, text: '301: add the slash', tone: 'warn' }, { lane: 0, text: 'GET …/orders/ with no body', tone: 'bad' }, { lane: 1, text: 'A list, or a 405', tone: 'bad' }] }] },
      ],
      moral: 'If a POST turns into a GET, or its data is gone, **look for a missing slash** first. On your laptop, with DEBUG on, Django stops with a clear error about it.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Someone opens `/artists/new/`. Which view answers?', code: 'urlpatterns = [\n    path(\n        "artists/<str:name>/",\n        views.artist_detail,\n    ),\n    path(\n        "artists/new/",\n        views.artist_form,\n    ),\n]', options: [
          { text: 'artist_form, because it fits exactly', why: 'Django does not look for the best fit. It takes the first one that fits.' },
          { text: 'artist_detail, with name="new"', right: true, why: '`new` is a fine text for `<str:name>`, and that line comes first. Put fixed addresses above the open ones.' },
          { text: 'An error, because two lines fit', why: 'Django never gets to the second line, so it never sees a problem.' },
        ] },
        { ask: 'You change `events/` to `shows/` in the root list. Pages make their links with `reverse("event-detail", args=[3])`. What happens to those links?', options: [
          { text: 'They are right by themselves', right: true, why: '`reverse` builds the address from the list, so now it gives `/shows/3/`. Links that people typed by hand are broken.' },
          { text: 'They still say /events/3/ and give a 404', why: 'That is what happens to addresses written by hand in the code.' },
          { text: 'reverse stops with an error', why: 'It does that when the **name** is gone (`NoReverseMatch`). The name did not change.' },
        ] },
        { ask: 'You write `path("/events/", views.event_list)` in the root list. What does `/events/` give?', options: [
          { text: 'The list, both ways of writing work', why: 'It feels right, because addresses do start with a slash. But Django takes that first slash off before it compares.' },
          { text: 'A 404', right: true, why: 'This pattern would only fit `//events/`. `python manage.py check` warns you about it. Never start a pattern with a slash.' },
          { text: 'A 301 to the right address', why: 'Django only helps with a missing slash at the **end**.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Connect the venue pages',
      intro: 'The views are ready, in the `gigs/views.py` tab. Look at how the list makes its links. Then finish the root list.',
      template: `
from django.urls import include, path
from gigs import views

urlpatterns = [
    path("venues/", views.venue_list, name="venue-list"),
    path(
        "venues/<{{1}}:venue_id>/",
        views.venue_detail,
        name="{{2}}",
    ),
    path("artists/", {{3}}("gigs.artist_urls")),
]
`,
      gaps: [
        { answer: 'int', hint: 'Venue ids are whole numbers.', wrong: 'str', tips: [[/^str$/, 'That lets `/venues/hello/` through to the view, which wants a number.'], [/^(number|integer)$/, 'Use Python’s short name for it: three letters.']] },
        { answer: 'venue-detail', hint: 'The view `venue_list` asks for this line by its name. Look in `gigs/views.py`, next to `reverse`.', wrong: 'venue', tips: [[/^venue_detail$/, 'Very close. Look at the sign in the middle, in `reverse(...)`.'], [/["']/, 'The quotes are there already.']] },
        { answer: 'include', hint: 'Which word says “go on in another list”? It is imported at the top.', wrong: 'path', tips: [[/^import$/, 'That is for Python files. In a list of addresses you **include** another list.']] },
      ],
      lab: {
        file: 'config/urls.py',
        django: true,
        settings: LIVE,
        given: {
          'gigs/views.py': 'from django.http import HttpResponse, JsonResponse\nfrom django.urls import reverse\n\nVENUES = {1: "Blue Room", 2: "Harbour Hall"}\n\n\ndef venue_list(request):\n    links = {}\n    for venue_id, name in VENUES.items():\n        links[name] = reverse("venue-detail", args=[venue_id])\n    return JsonResponse(links)\n\n\ndef venue_detail(request, venue_id):\n    if venue_id not in VENUES:\n        return HttpResponse("No such venue", status=404)\n    return HttpResponse(VENUES[venue_id])\n\n\ndef artist_list(request):\n    return HttpResponse("All artists")',
          'gigs/artist_urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("", views.artist_list, name="artist-list"),\n]',
        },
        demo: 'show(client.get("/venues/"), "GET /venues/")\nshow(client.get("/venues/2/"), "GET /venues/2/")',
      },
      checks: `
from django.urls import Resolver404, resolve

@check("The venue list opens, with a link to each venue")
def _():
    eq(client.get("/venues/").json(), {"Blue Room": "/venues/1/", "Harbour Hall": "/venues/2/"})

@check("/venues/2/ is Harbour Hall")
def _():
    answer = client.get("/venues/2/")
    ok(answer.status_code == 200, f"/venues/2/ gave a {answer.status_code}. Does the view get a number?")
    eq(answer.content.decode(), "Harbour Hall")

@check("/venues/hello/ never reaches the view")
def _():
    try:
        found = resolve("/venues/hello/")
    except Resolver404:
        return
    fail(f"“hello” went to the view as venue_id={found.kwargs['venue_id']!r}. Only let whole numbers in.")

@check("The artist list opens too")
def _():
    eq(client.get("/artists/").status_code, 200)
`,
      done: 'All three parts work together: a converter that guards the door, a name for links, and `include` for a tidy root list.',
    },
    {
      kind: 'write',
      title: 'Write the list for the artist pages',
      intro: 'The root list sends everything under `artists/` to your file. Write three patterns for three views. The views are in the `gigs/views.py` tab.',
      starter: `
from django.urls import path
from gigs import views

urlpatterns = [
    # /artists/              artist_list    "artist-list"
    # /artists/new/          artist_new     "artist-new"
    # /artists/paper-boats/  artist_detail  "artist-detail"
    #   (any name with letters, digits and - in the middle)
]
`,
      answer: `
from django.urls import path
from gigs import views

urlpatterns = [
    path("", views.artist_list, name="artist-list"),
    path("new/", views.artist_new, name="artist-new"),
    path("<slug:slug>/", views.artist_detail, name="artist-detail"),
]
`,
      hints: ['`artists/` is cut off already when Django comes to your file. So the first pattern is an empty text.', 'Look at `artist_detail` in the views. Its argument is called `slug`, so the pattern needs `<slug:slug>`: first the kind, then the name.', '`new` is also a fine slug. Which of the two lines must come first?'],
      tips: [[/path\(\s*["']\//, 'A pattern never starts with a slash.'], [/path\(\s*["']artists/, '`artists/` is already cut off by the root list. Write only what comes after it.'], [/views\.\w+\(\)/, 'No round brackets after the view. You hand over the function, Django calls it.'], [/:slug["'/]*$|\/:\w+/m, 'That is the React Router way. Django writes `<slug:slug>`.']],
      lab: {
        file: 'gigs/urls.py',
        django: true,
        settings: LIVE,
        given: {
          'config/urls.py': 'from django.urls import include, path\n\nurlpatterns = [\n    path("artists/", include("gigs.urls")),\n]',
          'gigs/views.py': 'from django.http import HttpResponse\n\n\ndef artist_list(request):\n    return HttpResponse("All artists")\n\n\ndef artist_new(request):\n    return HttpResponse("A form for a new artist")\n\n\ndef artist_detail(request, slug):\n    return HttpResponse(f"The page of {slug}")',
        },
        demo: 'for url in ["/artists/", "/artists/new/", "/artists/paper-boats/"]:\n    answer = client.get(url)\n    print(url, answer.status_code, answer.content.decode() if answer.status_code == 200 else "")',
      },
      checks: `
from django.urls import NoReverseMatch, reverse

def page(url):
    answer = client.get(url)
    ok(answer.status_code == 200, f"{url} gave a {answer.status_code}. No pattern fits it yet.")
    return answer.content.decode()

@check("/artists/ shows all artists")
def _():
    eq(page("/artists/"), "All artists")

@check("/artists/paper-boats/ shows that artist")
def _():
    eq(page("/artists/paper-boats/"), "The page of paper-boats")

@check("/artists/new/ shows the form, not an artist called “new”")
def _():
    got = page("/artists/new/")
    ok(got == "A form for a new artist", f"It showed “{got}”. The first line that fits wins, so put the fixed one higher.")

@check("Links can be made by name")
def _():
    try:
        eq(reverse("artist-list"), "/artists/")
        eq(reverse("artist-new"), "/artists/new/")
        eq(reverse("artist-detail", args=["nila"]), "/artists/nila/")
    except NoReverseMatch as error:
        fail(f"A name is missing or different. Django says: {error}")
`,
      wrong: [
        { code: 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("", views.artist_list, name="artist-list"),\n    path("<slug:slug>/", views.artist_detail, name="artist-detail"),\n    path("new/", views.artist_new, name="artist-new"),\n]\n', why: 'the open pattern comes before the fixed one' },
        { code: 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("artists/", views.artist_list, name="artist-list"),\n    path("artists/new/", views.artist_new, name="artist-new"),\n    path("artists/<slug:slug>/", views.artist_detail, name="artist-detail"),\n]\n', why: 'repeats the part that include has cut off' },
        { code: 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("", views.artist_list, name="artist-list"),\n    path("new/", views.artist_new, name="artist-new"),\n    path("<slug:slug>", views.artist_detail, name="artist-detail"),\n]\n', why: 'no slash at the end' },
      ],
      alsoRight: [
        'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("new/", views.artist_new, name="artist-new"),\n    path("<str:slug>/", views.artist_detail, name="artist-detail"),\n    path("", views.artist_list, name="artist-list"),\n]\n',
        'from django.urls import path\nfrom gigs.views import artist_detail, artist_list, artist_new\n\nurlpatterns = [path("", artist_list, name="artist-list")]\nurlpatterns += [path("new/", artist_new, name="artist-new")]\nurlpatterns += [path("<slug>/", artist_detail, name="artist-detail")]\n',
      ],
      done: 'Fixed lines first, open lines after. You can read any Django address list now.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A small job: a page with the shows of today. The agent also “tidied up” a bit.',
      pr: 'Add /events/today/',
      claim: 'New page for the shows of today. Also makes the detail pattern shorter. All links to events still open.',
      file: 'config/urls.py',
      diff: `
 urlpatterns = [
     path("events/", views.event_list),
-    path("events/<int:event_id>/", views.event_detail),
+    path("events/<event_id>/", views.event_detail),
+    path("events/today/", views.events_today),
 ]
`,
      bug: [4, 5],
      found: 'Without `int:` this pattern takes any text, so it also takes `today`. And it stands above the new line.',
      miss: 'That line is not the problem. Walk through the list with the address `/events/today/`.',
      questions: [
        { ask: 'What does someone see at `/events/today/`?', options: [
          { text: 'The shows of today', why: 'Django never gets down to that line. The one above already said yes.' },
          { text: 'An error, because the detail view gets the text “today”', right: true, why: '`event_detail` runs with `event_id="today"` and tries to look up an event with that id. That crashes, so people see a 500.' },
          { text: 'A 404, because two lines fit', why: 'Two lines may fit. Django takes the first one and is happy.' },
        ] },
        { ask: 'What is the best fix?', options: [
          { text: 'Put `int:` back', right: true, why: 'Then `today` does not fit the detail line and goes on to its own. And `/events/abc/` is a clean 404 again, not a crash.' },
          { text: 'Only move the new line to the top', why: 'Then `today` works. But `/events/abc/` still lands in the detail view and crashes there.' },
          { text: 'Check for “today” inside `event_detail`', why: 'Now one view does two jobs, and every new page needs another check.' },
        ] },
      ],
      ask: 'Which other addresses fit this pattern too, and which line do they reach first?',
    },
  ],
  sources: [
    { label: 'Django 5.2: URL dispatcher', url: 'https://docs.djangoproject.com/en/5.2/topics/http/urls/' },
    { label: 'Django 5.2: path converters', url: 'https://docs.djangoproject.com/en/5.2/topics/http/urls/#path-converters' },
    { label: 'Django 5.2: reverse()', url: 'https://docs.djangoproject.com/en/5.2/ref/urlresolvers/#reverse' },
    { label: 'Django 5.2: APPEND_SLASH', url: 'https://docs.djangoproject.com/en/5.2/ref/settings/#append-slash' },
    { label: 'MDN: 301, and why a POST can become a GET', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301' },
  ],
} satisfies Lesson;
