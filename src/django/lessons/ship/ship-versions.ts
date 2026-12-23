import type { Lesson } from '../../types';

const LIST_HEAD = `from django.http import JsonResponse
from django.views import View
from gigs.models import Event


def listed_events():
    shows = Event.objects.filter(is_published=True)
    return shows.select_related("venue").order_by("starts_at")


class EventListV1(View):
    def get(self, request):
        return JsonResponse({"events": [
            {"id": e.id, "title": e.title,
             "date": f"{e.starts_at:%Y-%m-%d}"}
            for e in listed_events()
        ]})


`;

export default {
  id: 'ship-versions',
  steps: [
    {
      kind: 'watch',
      title: 'You rename one field, and Ben’s app breaks',
      intro: 'The app on Ben’s phone is from March. He has never updated it. Your server changes every week.',
      words: [['Breaking change', 'A change that makes programs fail that worked before.'], ['Backward compatible', 'New, but old apps can still use it without any change.']],
      scenes: [
        { say: 'Ben opens a show. His app asks the server, and reads `price` from the answer.', view: [{ t: 'flow', nodes: [{ name: 'App from March', icon: 'phone', note: 'reads price' }, { name: 'Server', icon: 'server' }], move: { from: 1, to: 0, label: '"price": 12' } }, { t: 'screen', title: 'Folk Night', kind: 'message', lines: ['Price: 12.00 €', 'Buy'] }] },
        { button: 'Rename the field', say: 'Your team wants whole cents. So `price` becomes `price_cents`. The new app reads the new name. Tests pass, and it goes live.', view: [{ t: 'code', lang: 'json', file: 'before', text: '{"title": "Folk Night", "price": 12}' }, { t: 'code', lang: 'json', file: 'after', text: '{"title": "Folk Night", "price_cents": 1200}' }] },
        { button: 'Look at Ben’s phone', say: 'The app from March still reads `price`. In JS, a missing field is `undefined`, and doing maths with it gives `NaN`.', view: [{ t: 'compare', sides: [{ title: 'New app', tone: 'good', blocks: [{ t: 'screen', title: 'Folk Night', kind: 'message', lines: ['Price: 12.00 €', 'Buy'] }] }, { title: 'Ben’s app', tone: 'bad', blocks: [{ t: 'screen', title: 'Folk Night', kind: 'error', lines: ['Price: NaN €', 'Buy'] }] }] }] },
        { button: 'Can’t Ben get the fix?', say: 'A website gets new code when the page loads again. A phone app stays as it is until the person updates it. For some people that takes months.', view: [{ t: 'table', name: 'who called us today', cols: ['app from', 'people'], rows: [{ cells: ['December', '6,100'] }, { cells: ['October', '2,300'] }, { cells: ['March', '940'], tone: 'changed' }] }] },
        { button: 'Give each its own address', say: 'So keep the old answer at `/v1/`, exactly as it was. Put the new one at `/v2/`. New apps ask for v2. Ben’s app never notices.', view: [{ t: 'flow', nodes: [{ name: 'App from March', icon: 'phone' }, { name: '/v1/events/1/', icon: 'server', note: '"price": 12', tone: 'good' }] }, { t: 'flow', nodes: [{ name: 'New app', icon: 'phone' }, { name: '/v2/events/1/', icon: 'server', note: '"price_cents": 1200', tone: 'good' }] }] },
      ],
      moral: 'You can change your server today. You can’t change the apps on people’s phones. **An answer that apps read is a promise.** Keep it, and make the new one next to it.',
    },
    {
      kind: 'code',
      title: 'Two versions, one shared part',
      intro: 'V1 and V2 are two small classes. What is the same in both lives in one function, so a bug is fixed once.',
      file: 'gigs/views.py',
      code: `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views import View
from gigs.models import Event


def event_core(event_id):
    event = get_object_or_404(Event, pk=event_id, is_published=True)
    return event, {"id": event.id, "title": event.title}


class EventDetailV1(View):
    def get(self, request, event_id):
        event, data = event_core(event_id)
        data["price"] = event.price_cents / 100
        return JsonResponse(data)


class EventDetailV2(View):
    def get(self, request, event_id):
        event, data = event_core(event_id)
        data["price_cents"] = event.price_cents
        return JsonResponse(data)
`,
      js: `
// The old app
const event = await get('/v1/events/1/');
show(event.price.toFixed(2));

// The new app
const event = await get('/v2/events/1/');
show((event.price_cents / 100).toFixed(2));
`,
      jsTitle: 'What the two apps do with it',
      stops: [
        { line: [7, 9], say: 'The shared part. It finds the show, says 404 if it is missing or not published, and fills the fields that are the same everywhere. A rule like “hide unpublished shows” must never be in only one version.', show: 'data = {"id": 1, "title": "Folk Night"}' },
        { line: 12, js: 2, say: 'The version is in the class name. Old apps come here through `/v1/events/1/`. From now on, this class is frozen: we fix bugs, but the answer keeps its shape.' },
        { line: 15, js: 3, say: 'The table stores cents now. V1 turns them back into what old apps expect: a number called `price`. The translation lives here, at the edge, and nowhere else.', show: 'data["price"] = 12.0' },
        { line: 19, js: 6, say: 'V2 is a second class, not an `if version == 2` in the first one. So nobody can break V1 while they work on V2.' },
        { line: 22, js: 7, say: 'New apps get whole cents. No rounding trouble with money.', show: 'data["price_cents"] = 1200' },
      ],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("v1/events/<int:event_id>/", views.EventDetailV1.as_view()),\n    path("v2/events/<int:event_id>/", views.EventDetailV2.as_view()),\n]\n' },
        demo: 'print("v1", client.get("/v1/events/1/").json())\nprint("v2", client.get("/v2/events/1/").json())',
      },
      output: `
v1 {'id': 1, 'title': 'Folk Night', 'price': 12.0}
v2 {'id': 1, 'title': 'Folk Night', 'price_cents': 1200}
`,
      more: [
        { title: 'Show me the URLs', text: 'Both versions live side by side in the URL file.', code: 'urlpatterns = [\n    path("v1/events/<int:event_id>/",\n         views.EventDetailV1.as_view()),\n    path("v2/events/<int:event_id>/",\n         views.EventDetailV2.as_view()),\n]' },
        { title: 'Do I need a V2 for every change?', text: 'No. If you only **add** a field, old apps skip it, so put it in V1. Sometimes you can also send both for a while: `price` and `price_cents` in one answer. Make a new version when the old and the new shape can’t live together.' },
        { title: 'How do I say goodbye to V1?', text: 'Let the app send its version in a header, and count the calls to V1 for each version. Tell people to update. When the number is close to zero, show the last ones an “Update the app” screen, then remove V1. There are also standard headers, `Deprecation` and `Sunset`, that tell the people who call your API when it will end.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Which change is safe?',
      intro: 'Think of Ben, and the app he will not update.',
      questions: [
        { ask: 'You want to change the answer of `/v1/events/1/`. Which change will Ben’s app not notice?', options: [
          { text: 'Add a new field, `"seats_left": 12`', right: true, why: 'His app reads the fields it knows, and skips the rest. Adding to an answer is the safe kind of change.' },
          { text: 'Send `"price": "12.00"` instead of 12', why: 'Same name, but now it is text. Many phone apps expect a number here, and stop when they get something else.' },
          { text: 'Leave out `price` when a show is free', why: 'His app expects it to be there, every time. Send 0.' },
        ] },
        { ask: 'Orders get a new status, `"refunded"`. The field is still called `status`, and it is still text. What about old apps?', code: '// in Ben\'s app\nconst label = {\n  paid: \'Paid\',\n  pending: \'Waiting\',\n  cancelled: \'Cancelled\',\n}[order.status];', lang: 'js', options: [
          { text: 'Safe, the shape is the same', why: 'The shape is the same, but the app was built for three values. It has no idea what the fourth one means.' },
          { text: 'They show an empty label, or crash', right: true, why: '`label` is `undefined`. A new value can break an app just like a new name. In V1, send the closest old value, for example `"cancelled"`.' },
          { text: 'They show “refunded” in small letters', why: 'Only if the app printed the raw text. This one looks it up in a list, and finds nothing.' },
        ] },
        { ask: 'V1 is old and ugly. When can you delete it?', options: [
          { text: 'As soon as V2 is live and tested', why: 'V2 being ready does not move Ben to V2. His app still calls V1.' },
          { text: 'When you see that almost nobody calls it', right: true, why: 'Count the calls for each app version. Decide with numbers, not with a feeling or a date. For the last few, show an “Update the app” screen first.' },
          { text: 'After 30 days, most people update by then', why: 'Most, maybe. But who are the others, and how many? You would find out from angry messages.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Translate for the old apps',
      intro: 'Orders can now be refunded, and new apps may send a phone number. Old apps know nothing about either. Keep them working.',
      template: `
# Old apps know: "paid", "pending", "cancelled".
OLD_WORDS = {"refunded": "{{1}}"}

def order_v1(order):
    status = order["status"]
    return {
        "id": order["id"],
        "status": OLD_WORDS.get(status, {{2}}),
    }

def order_v2(order):
    return {"id": order["id"], "status": order["status"]}

def read_buyer(body):
    # Old apps send only "email". New ones also send "phone".
    return {"email": body["email"], "phone": body{{3}}}

print(order_v1({"id": 7, "status": "refunded"}))
print(order_v1({"id": 8, "status": "paid"}))
print(read_buyer({"email": "ben@example.com"}))
`,
      gaps: [
        { answer: 'cancelled', hint: 'Which of the three old words is closest to “you got your money back”?', wrong: 'refunded', tips: [[/^refunded$/, 'That is the word old apps don’t know.'], [/^paid$/, 'Then Ben thinks he still has a ticket, and comes to the door.'], [/["']/, 'The quotes are already there.']] },
        { answer: 'status', hint: 'The second value is used when the word is not in the dict. “paid” should stay “paid”.', wrong: 'None', tips: [[/^["']/, 'With quotes it is always the same text. Use the variable.']] },
        { answer: '.get("phone")', hint: 'Read a key that may be missing, without a KeyError. Start with the dot.', wrong: '["phone"]', tips: [[/^\[/, 'That raises a KeyError for every old app.'], [/^\.phone/, 'That is the JS way. A Python dict has no dots for its keys.'], [/^get/, 'Start with the dot.']] },
      ],
      lab: {},
      checks: `
@check("Old apps see a refunded order as “cancelled”")
def _():
    eq(order_v1({"id": 1, "status": "refunded"}), {"id": 1, "status": "cancelled"})

@check("The words that old apps know stay the same")
def _():
    for word in ("paid", "pending", "cancelled"):
        eq(order_v1({"id": 1, "status": word})["status"], word)

@check("New apps get the real word")
def _():
    eq(order_v2({"id": 1, "status": "refunded"})["status"], "refunded")

@check("An old app without a phone number can still buy")
def _():
    eq(read_buyer({"email": "a@example.com"}), {"email": "a@example.com", "phone": None})
    eq(read_buyer({"email": "a@example.com", "phone": "555"})["phone"], "555")
`,
      done: 'Two rules in one small file. In what you **send**: no new surprises for old apps. In what you **ask for**: new fields must be optional.',
    },
    {
      kind: 'write',
      title: 'Build V2, and leave V1 alone',
      intro: 'The new app wants the start time and the venue of each show. Write `EventListV2`. The answer of V1 must stay the same, to the letter.',
      starter: `
${LIST_HEAD}class EventListV2(View):
    # The same shows as V1. For each one:
    #   "id", "title"
    #   "starts_at": date and time, e.starts_at.isoformat()
    #   "venue": {"name": ..., "city": ...}
    def get(self, request):
        return JsonResponse({"events": []})
`,
      answer: `
${LIST_HEAD}class EventListV2(View):
    def get(self, request):
        return JsonResponse({"events": [
            {"id": e.id, "title": e.title,
             "starts_at": e.starts_at.isoformat(),
             "venue": {"name": e.venue.name, "city": e.venue.city}}
            for e in listed_events()
        ]})
`,
      hints: ['Start with a copy of the list in V1. Paste it into V2, and change only the copy.', 'Loop over `listed_events()`, like V1. Then both versions follow the same rule about what may be shown.', 'In the copy, replace the `"date"` line with `"starts_at": e.starts_at.isoformat()` and add `"venue": {"name": e.venue.name, "city": e.venue.city}`.'],
      lab: {
        file: 'gigs/views.py', django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("v1/events/", views.EventListV1.as_view()),\n    path("v2/events/", views.EventListV2.as_view()),\n]\n' },
        demo: 'print("v1, first show:", client.get("/v1/events/").json()["events"][:1])\nprint("v2, first show:", client.get("/v2/events/").json()["events"][:1])',
      },
      checks: `
from datetime import datetime
from gigs.models import Event as Row

def folk_night():
    shows = client.get("/v2/events/").json()["events"]
    ok(len(shows) > 1, "V2 gives an empty list. Loop over listed_events(), like V1 does.")
    return shows[1]

@check("V1 still answers exactly what old apps expect")
def _():
    want = [{"id": e.id, "title": e.title, "date": e.starts_at.strftime("%Y-%m-%d")}
            for e in Row.objects.filter(is_published=True).order_by("starts_at")]
    got = client.get("/v1/events/").json()
    for one, two in zip(got["events"], want):
        ok(set(one) == set(two), f"Old apps expect the fields {sorted(two)}, but V1 now sends {sorted(one)}.")
    eq(got, {"events": want})

@check("V2 lists the same shows, in the same order")
def _():
    one = [e["id"] for e in client.get("/v1/events/").json()["events"]]
    two = [e.get("id") for e in client.get("/v2/events/").json()["events"]]
    ok(5 not in two, "V2 lists “Secret Show”, and that one is not published. Use the shared listed_events().")
    ok(two, "V2 gives an empty list. Loop over listed_events(), like V1 does.")
    eq(two, one)

@check("V2 has the start with its time, and no “date”")
def _():
    show = folk_night()
    ok("date" not in show, "V2 still sends the old field “date”.")
    ok("starts_at" in show, "V2 does not send “starts_at” yet.")
    eq(datetime.fromisoformat(show["starts_at"]), Row.objects.get(pk=show["id"]).starts_at)

@check("V2 has the venue with name and city")
def _():
    show = folk_night()
    eq(show.get("venue"), {"name": "Blue Room", "city": "Pune"})
    eq(set(show), {"id", "title", "starts_at", "venue"})
`,
      wrong: [
        { code: `${LIST_HEAD.replace('"date": f"{e.starts_at:%Y-%m-%d}"', '"starts_at": e.starts_at.isoformat(),\n             "venue": {"name": e.venue.name, "city": e.venue.city}')}class EventListV2(EventListV1):\n    pass\n`, why: 'changed V1, so old apps lose “date”' },
        { code: `${LIST_HEAD}class EventListV2(View):\n    def get(self, request):\n        return JsonResponse({"events": [\n            {"id": e.id, "title": e.title,\n             "starts_at": e.starts_at.isoformat(),\n             "venue": {"name": e.venue.name, "city": e.venue.city}}\n            for e in Event.objects.order_by("starts_at")\n        ]})\n`, why: 'V2 forgot the rule and shows a secret show' },
        { code: `${LIST_HEAD}class EventListV2(View):\n    def get(self, request):\n        return JsonResponse({"events": [\n            {"id": e.id, "title": e.title,\n             "starts_at": e.starts_at.isoformat(),\n             "venue": e.venue.name}\n            for e in listed_events()\n        ]})\n`, why: 'the venue is only a name' },
      ],
      alsoRight: [
        'from django.http import JsonResponse\nfrom django.views import View\nfrom gigs.models import Event\n\n\nclass EventList(View):\n    def get(self, request):\n        shows = Event.objects.filter(is_published=True).select_related("venue")\n        return JsonResponse({"events": [\n            {"id": e.id, "title": e.title, **self.extra(e)}\n            for e in shows.order_by("starts_at")\n        ]})\n\n\nclass EventListV1(EventList):\n    def extra(self, e):\n        return {"date": e.starts_at.date().isoformat()}\n\n\nclass EventListV2(EventList):\n    def extra(self, e):\n        return {"starts_at": e.starts_at, "venue": {"name": e.venue.name, "city": e.venue.city}}\n',
        `${LIST_HEAD}def event_v2(e):\n    venue = {"name": e.venue.name, "city": e.venue.city}\n    return {"id": e.id, "title": e.title, "starts_at": f"{e.starts_at:%Y-%m-%dT%H:%M:%S%z}", "venue": venue}\n\n\nclass EventListV2(View):\n    def get(self, request):\n        events = []\n        for e in listed_events():\n            events.append(event_v2(e))\n        return JsonResponse({"events": events})\n`,
      ],
      done: 'The new app gets what it needs, and Ben’s app gets what it always got. Nobody had to update anything today.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A small partner site also reads V1. It shows the number as it is, and reports: “12.5 looks odd, it should be 12.50”. An agent fixes it on the server.',
      pr: 'Always show two decimals in prices',
      claim: 'Prices now read 12.50 instead of 12.5. I updated the V1 tests to match, and all tests pass.',
      file: 'gigs/views.py',
      diff: `
 class EventDetailV1(View):
     def get(self, request, event_id):
         event, data = event_core(event_id)
-        data["price"] = event.price_cents / 100
+        data["price"] = f"{event.price_cents / 100:.2f}"
         return JsonResponse(data)
`,
      bug: [4, 5],
      found: 'V1 used to send a **number**. An f-string makes text. Old apps now get `"12.50"` where they expect `12.5`.',
      miss: 'That line did not change. Look at what V1 sent before, and what it sends now. Is it the same kind of value?',
      questions: [
        { ask: 'What happens in the old app, which runs `event.price.toFixed(2)`?', options: [
          { text: 'It shows 12.50, as the bug report asked', why: '`toFixed` is a method of numbers. Text does not have it.' },
          { text: 'The page crashes for everyone with that app', right: true, why: 'A string has no `toFixed`, so JS throws a TypeError. And you can’t fix it for them, because the broken code is on their phones.' },
          { text: 'It shows NaN, like a missing field does', why: '`NaN` comes from doing maths with `undefined`. Here the field is there, but it is text.' },
        ] },
        { ask: 'The PR says “I updated the V1 tests to match”. How should you read that?', options: [
          { text: 'As a good sign, the tests fit the code again', why: 'They fit the new code. But the V1 tests were there to protect the old answer.' },
          { text: 'As a warning: those tests guarded the promise', right: true, why: 'A V1 test that goes red is telling you “old apps will break”. Changing the test only hides that from you. Two decimals are a job for the app.' },
          { text: 'It does not matter, V1 is going away soon', why: 'As long as people use it, it matters to them.' },
        ] },
      ],
      ask: 'If I install the app from six months ago, does every screen still work with this server?',
    },
  ],
  sources: [
    { label: 'Django 5.2: class-based views', url: 'https://docs.djangoproject.com/en/5.2/topics/class-based-views/' },
    { label: 'Django 5.2: URL dispatcher', url: 'https://docs.djangoproject.com/en/5.2/topics/http/urls/' },
    { label: 'MDN: undefined and missing properties', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/undefined' },
    { label: 'RFC 9745: the Deprecation header', url: 'https://www.rfc-editor.org/rfc/rfc9745.html' },
    { label: 'RFC 8594: the Sunset header', url: 'https://www.rfc-editor.org/rfc/rfc8594.html' },
  ],
} satisfies Lesson;
