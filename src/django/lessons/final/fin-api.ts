import type { Lesson } from '../../types';
import { modelsFile } from './fin-model';

const servicesTop = `
from django.db import transaction

from gigs.models import Event
from shop.models import WaitlistEntry


class SeatsForSale(Exception):
    """The show is not sold out, so there is no line to join."""


`;
const join = `def join_waitlist(event_id, customer_id):
    """Put a person in line. Returns (entry, created)."""
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.seats_left > 0:
            raise SeatsForSale
        return WaitlistEntry.objects.get_or_create(
            event=event,
            customer_id=customer_id,
            status__in=WaitlistEntry.ACTIVE,
        )
`;
/** `shop/services.py` as the learner has it after this lesson. */
export const joinServices = servicesTop + join;
/** Only the function, for the lessons that add more to the same file. */
export const joinFunction = join;

export const inputsFile = `
import json

from gigs.models import Customer


def customer_from(request):
    """The customer in the JSON body, or None."""
    try:
        customer_id = json.loads(request.body)["customer_id"]
    except (ValueError, KeyError, TypeError):
        return None
    if type(customer_id) is not int:
        return None
    return Customer.objects.filter(pk=customer_id).first()
`;

const urls = `
from django.urls import path

from shop import views

urlpatterns = [
    path("events/<int:event_id>/waitlist/", views.join),
]
`;
const view = `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_POST

from gigs.models import Event
from shop.inputs import customer_from
from shop.services import SeatsForSale, join_waitlist


@require_POST
def join(request, event_id):
    get_object_or_404(Event, pk=event_id, is_published=True)
    customer = customer_from(request)
    if customer is None:
        return JsonResponse({"error": "Unknown customer"}, status=400)
    try:
        entry, created = join_waitlist(event_id, customer.id)
    except SeatsForSale:
        return JsonResponse({"error": "Seats are for sale"}, status=409)
    code = 201 if created else 200
    return JsonResponse({"status": entry.status}, status=code)
`;
const service = (body: string) => `${servicesTop}def join_waitlist(event_id, customer_id):\n${body}`;
/** Django logs each 4xx answer. Here they are expected, so keep them out of the browser console. */
export const quietClient = `
import logging

def send(url, body):
    log = logging.getLogger("django.request")
    log.disabled = True
    try:
        return client.post(url, body, content_type="application/json")
    finally:
        log.disabled = False
`;

export default {
  id: 'fin-api',
  steps: [
    {
      kind: 'watch',
      title: 'One button, five answers',
      intro: 'The app sends one kind of request: “put me in line”. But the answer can be five different things. Decide them all before you write the view.',
      words: [['Service function', 'A plain function that holds the rules of the feature. It knows nothing about URLs or JSON, so a view, a task or a test can all use it.']],
      scenes: [
        { say: 'The URL says which show. The body says which customer. The view reads both, asks a function to do the work, and turns the result into an answer.', view: [{ t: 'flow', nodes: [{ name: 'App', icon: 'phone', note: 'POST' }, { name: 'View', icon: 'code', note: 'reads, answers' }, { name: 'Service', icon: 'shield', note: 'the rules' }, { name: 'Database', icon: 'db', note: 'the rows' }], move: { from: 0, to: 1, label: 'customer 4' } }] },
        { button: 'Dev joins', say: 'Loud Fridays is sold out and Dev is new in line. A row is made, so the answer is **201 Created**.', view: [{ t: 'screen', title: 'You’re in line!', kind: 'message', lines: ['Loud Fridays', 'We will email you'] }, { t: 'table', name: 'Answers', cols: ['What happened', 'Status'], rows: [{ cells: ['New in line', '201'], tone: 'new' }] }] },
        { button: 'Dev taps again', say: 'He is in line already. That is not a mistake, he got what he wanted. So we say **200 OK** and make nothing new. He sees the same screen.', view: [{ t: 'screen', title: 'You’re in line!', kind: 'message', lines: ['Loud Fridays', 'We will email you'] }, { t: 'table', name: 'Answers', cols: ['What happened', 'Status'], rows: [{ cells: ['New in line', '201'] }, { cells: ['Already in line', '200'], tone: 'new' }] }] },
        { button: 'Ask for Folk Night', say: 'Folk Night still has 12 seats. The request is fine, but it does not fit how things are right now. That is **409 Conflict**. The app can show a “Buy now” button.', view: [{ t: 'screen', title: 'Good news', kind: 'message', lines: ['Folk Night still has seats', '[ Buy now ]'] }, { t: 'table', name: 'Answers', cols: ['What happened', 'Status'], rows: [{ cells: ['New in line', '201'] }, { cells: ['Already in line', '200'] }, { cells: ['Seats still for sale', '409'], tone: 'new' }] }] },
        { button: 'Send rubbish', say: 'No customer, a customer that does not exist, or broken JSON: **400**. A show that does not exist, or is not published yet: **404**.', view: [{ t: 'table', name: 'Answers', cols: ['What happened', 'Status'], rows: [{ cells: ['New in line', '201'] }, { cells: ['Already in line', '200'] }, { cells: ['Seats still for sale', '409'] }, { cells: ['Bad body', '400'], tone: 'new' }, { cells: ['No such show', '404'], tone: 'new' }] }] },
      ],
      moral: 'Write the list of answers first. **Each line in it becomes a line in the view, and later a test.**',
    },
    {
      kind: 'code',
      title: 'The view: read, ask, answer',
      intro: 'The view is thin. It has no rules about seats in it. In `config/urls.py` one line sends people here: `path("events/<int:event_id>/waitlist/", views.join)`.',
      file: 'shop/views.py',
      code: view,
      stops: [
        { line: [6, 7], say: 'Two helpers. `customer_from` reads the body. `join_waitlist` holds the rules. You build both of them in the next steps.' },
        { line: [10, 11], say: 'Only POST is allowed, because joining changes data. A GET gets a 405 by itself. `event_id` comes from the URL and is a number already.', show: 'event_id = 2' },
        { line: 12, say: 'No such show? Then the answer is 404 and the function stops here. A show that is not published yet looks the same from outside, so nobody learns about Secret Show.' },
        { line: [13, 15], say: 'The helper gives us a customer, or `None` if anything in the body is wrong. One check, one clear 400.', show: 'customer = Dev' },
        { line: [16, 17], say: 'Do the work. We get two things back: the row, and whether it is new.', show: 'entry.status = "waiting", created = True' },
        { line: [18, 19], say: 'We catch only the error that we know. Any other error is a real bug. It should be loud: a 500 for the person, and a traceback in the logs for us.' },
        { line: [20, 21], say: 'New row: 201. Already in line: 200. The body is the same for both, so the app does not have to care.', show: '201 {"status": "waiting"}' },
      ],
      lab: {
        file: 'shop/views.py', django: true, before: modelsFile, given: { 'shop/models.py': modelsFile },
        hidden: { 'config/urls.py': urls, 'shop/services.py': joinServices, 'shop/inputs.py': inputsFile },
        demo: `${quietClient}
def post(event_id, customer_id):
    return send(f"/events/{event_id}/waitlist/", {"customer_id": customer_id}).status_code

print("Dev joins:", post(2, 4))
print("Dev taps again:", post(2, 4))
print("Folk Night, not sold out:", post(1, 4))
print("Customer 99:", post(2, 99))
print("Event 99:", post(99, 4))
`,
      },
      output: `
Dev joins: 201
Dev taps again: 200
Folk Night, not sold out: 409
Customer 99: 400
Event 99: 404
`,
      more: [
        { title: 'Why does the body say who is asking?', text: 'Because this practice site has no login for customers. On a real site this is a hole: anyone could send Dev’s number. There, take the customer from the login (`request.user`), and drop `customer_id` from the body.' },
        { title: 'Will a real project say 403 here?', text: 'Maybe. A new Django project has the CSRF check switched on, and this practice project does not. With a login cookie, the page must send the CSRF token along. With a token in a header, see the lesson on CSRF.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Which answer comes back?',
      intro: 'Use the view you have seen. Loud Fridays (event 2) is sold out.',
      questions: [
        { ask: 'Dev has an **offer**: a seat is held for him. He presses “Join” again. What does he get?', options: [
          { text: '201, a second place in line', why: 'Offered counts as active. The function finds his row and makes no new one.' },
          { text: '200, with the status `offered`', right: true, why: 'He has an active row, so we give it back. The app sees `offered` and can show “A seat is waiting for you”.' },
          { text: '409, he already has something', why: 'In our list, 409 means “seats are still for sale”. Being in line already is a fine result, not a problem.' },
        ] },
        { ask: 'The body is `{"customer_id": "4"}`, with quotes around the 4. What does our API say?', options: [
          { text: '400, because text is not a number', right: true, why: 'We are strict on purpose. The person who wrote the app finds the slip on day one, not later.' },
          { text: '201, Python turns "4" into 4', why: 'Python does not do that by itself. The helper checks the type first.' },
          { text: '500, the code crashes', why: 'It would without a check in some places. The helper returns `None`, so the view answers with a clear 400.' },
        ] },
        { ask: 'Someone changes `except SeatsForSale:` to `except Exception:`. One day the database is down. What do people see?', options: [
          { text: '“Seats are for sale”, though that is not true', right: true, why: 'Every error now gets the same answer, also when it is wrong. People look for a Buy button that isn’t there, and our logs stay empty.' },
          { text: 'A 500, like before', why: 'A 500 comes only if the error gets out of the view. Here it is caught.' },
          { text: 'The request is tried again', why: 'Nothing tries again by itself. The view just gives the wrong answer.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Read the body, trust nothing',
      intro: 'This is the helper `customer_from`. Every bad body must end in `None`, never in a crash.',
      template: `
import json

from gigs.models import Customer


def customer_from(request):
    """The customer in the JSON body, or None."""
    try:
        customer_id = json.loads(request.{{1}})["customer_id"]
    except (ValueError, {{2}}, TypeError):
        return None
    if type(customer_id) is not {{3}}:
        return None
    return Customer.objects.filter(pk=customer_id).{{4}}()
`,
      gaps: [
        { answer: 'body', hint: 'Where are the raw bytes that the app sent?', wrong: 'POST', tips: [[/^POST$/, '`request.POST` is for HTML forms. JSON arrives in another place.'], [/^(json|data)/, 'Django’s request has no such thing. The raw text is in `request.body`.']] },
        { answer: 'KeyError', hint: 'The body is `{}`. Which error do you get when a key is not in a dict?', wrong: 'IndexError', tips: [[/^IndexError$/, 'That one is for lists. A missing dict key has its own error.'], [/DoesNotExist/, 'No database here yet. Think about `{}["customer_id"]`.']] },
        { answer: 'int', hint: 'We want a whole number. What is that type called in Python?', wrong: 'str', tips: [[/^number$/, 'That is the JS name. Python has a shorter one.'], [/^["']/, 'A type is a name, not text. Leave out the quotes.']] },
        { answer: 'first', hint: 'Give back one customer, or `None` if there is none. No error.', wrong: 'get', tips: [[/^get$/, '`get()` crashes when nobody is found. You want `None` then.']] },
      ],
      lab: {
        file: 'shop/inputs.py', django: true, before: modelsFile,
        given: { 'shop/views.py': view, 'config/urls.py': urls },
        hidden: { 'shop/models.py': modelsFile, 'shop/services.py': joinServices },
        demo: `${quietClient}
def try_body(text):
    answer = send("/events/2/waitlist/", text)
    print(text, "->", answer.status_code)

try_body('{"customer_id": 4}')
try_body('{"customer_id": "4"}')
try_body('{"customer_id": 99}')
try_body('{}')
try_body('{oops')
`,
      },
      checks: `
from django.test import RequestFactory

def read(text):
    try:
        return customer_from(RequestFactory().post("/", text, content_type="application/json"))
    except Exception as error:
        fail(f"The body {text} crashed with {type(error).__name__}. It should give None.")

@check("A good body gives the customer")
def _():
    found = read('{"customer_id": 4}')
    ok(found is not None, "Customer 4 is Dev, but the helper gave None.")
    eq(found.name, "Dev")

@check("Broken JSON, a list, or a missing key give None")
def _():
    for text in ['{oops', '', '[4]', '{}']:
        eq(read(text), None, f"The body was {text or 'empty'}.")

@check("Text, true and null are not customer numbers")
def _():
    for text in ['{"customer_id": "4"}', '{"customer_id": true}', '{"customer_id": null}']:
        eq(read(text), None, f"The body was {text}.")

@check("A customer who does not exist gives None")
def _():
    eq(read('{"customer_id": 99}'), None)
`,
      done: 'Five kinds of bad body, one calm answer. We wrote `type(x) is not int`, not `isinstance`, because in Python `True` counts as an int, and `true` is no customer.',
    },
    {
      kind: 'write',
      title: 'Write the rules for joining',
      intro: 'Now the service function. Lock the event, stop if seats are for sale, then find or make the active entry. The view and its URL are ready and use your function. The model has one new line, a short name for the two active words: `ACTIVE = [Status.WAITING, Status.OFFERED]`.',
      starter: service(`    # 1. Lock the event row.
    # 2. If it still has seats: raise SeatsForSale.
    # 3. Find this person's active entry, or make one.
    # Return two things: the entry, and True if it is new.
    pass
`),
      answer: joinServices,
      hints: ['All three steps go inside `with transaction.atomic():`. The lock needs it.', 'Lock and read in one line: `event = Event.objects.select_for_update().get(pk=event_id)`. Then `if event.seats_left > 0: raise SeatsForSale`.', '`get_or_create` gives back exactly the two things we need: the entry, and `True` or `False`.', 'Search for active entries only: `get_or_create(event=event, customer_id=customer_id, status__in=WaitlistEntry.ACTIVE)`. Django uses `status__in` only to search. A new row gets the normal start status, waiting.'],
      tips: [[/\bthrow\b/, 'Python says `raise`, not `throw`.'], [/with\s+(transaction\.)?atomic\s*:/, 'Use brackets here: `with transaction.atomic():`.']],
      lab: {
        file: 'shop/services.py', django: true, before: modelsFile,
        given: { 'shop/models.py': modelsFile, 'shop/views.py': view, 'config/urls.py': urls },
        hidden: { 'shop/inputs.py': inputsFile },
        demo: `${quietClient}
def post(event_id, customer_id):
    return send(f"/events/{event_id}/waitlist/", {"customer_id": customer_id})

show(post(2, 4), "Dev joins Loud Fridays")
show(post(2, 4), "Dev taps again")
show(post(1, 4), "Dev tries Folk Night")
show(WaitlistEntry.objects.all())
`,
      },
      checks: `${quietClient}
from shop.models import WaitlistEntry

def post(event_id, customer_id):
    return send(f"/events/{event_id}/waitlist/", {"customer_id": customer_id}).status_code

@check("Dev joins a sold-out show: 201, and he is waiting")
def _():
    eq(post(2, 4), 201)
    eq(list(WaitlistEntry.objects.values_list("event_id", "customer_id", "status")), [(2, 4, "waiting")])

@check("Dev taps again: 200, and still one row")
def _():
    post(2, 4)
    eq(post(2, 4), 200)
    eq(WaitlistEntry.objects.count(), 1)

@check("With an offer, he keeps it")
def _():
    WaitlistEntry.objects.create(event_id=2, customer_id=4, status="offered")
    entry, created = join_waitlist(2, 4)
    eq((entry.status, created), ("offered", False))

@check("After an offer ran out, he can join again")
def _():
    WaitlistEntry.objects.create(event_id=2, customer_id=4, status="expired")
    entry, created = join_waitlist(2, 4)
    eq((entry.status, created), ("waiting", True), "Dev has only an old, expired entry. He should get a new place in line.")

@check("Seats still for sale: 409, and nobody is put in line")
def _():
    eq(post(1, 4), 409)
    eq(WaitlistEntry.objects.count(), 0)

@check("The event is locked while you decide")
def _():
    with queries() as q:
        join_waitlist(2, 4)
    ok(any("gigs_event" in s and "FOR UPDATE" in s for s in q.sql), "No lock on the event yet. Read it with select_for_update(), inside transaction.atomic().")
`,
      wrong: [
        { code: service('    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n        if event.seats_left > 0:\n            raise SeatsForSale\n        return WaitlistEntry.objects.get_or_create(event=event, customer_id=customer_id)\n'), why: 'also finds old, expired entries' },
        { code: service('    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n        if event.seats_left > 0:\n            raise SeatsForSale\n        return WaitlistEntry.objects.create(event=event, customer_id=customer_id), True\n'), why: 'the second tap crashes on the database rule' },
        { code: service('    event = Event.objects.get(pk=event_id)\n    if event.seats_left > 0:\n        raise SeatsForSale\n    return WaitlistEntry.objects.get_or_create(event=event, customer_id=customer_id, status__in=WaitlistEntry.ACTIVE)\n'), why: 'no lock on the event' },
        { code: service('    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n        if event.seats_left > 0:\n            raise SeatsForSale\n        return WaitlistEntry.objects.get_or_create(event=event, customer_id=customer_id, status="waiting")\n'), why: 'forgets that a person with an offer is active too' },
      ],
      alsoRight: [
        `${servicesTop}@transaction.atomic
def join_waitlist(event_id, customer_id):
    event = Event.objects.select_for_update().get(pk=event_id)
    if event.seats_left > 0:
        raise SeatsForSale
    try:
        entry = WaitlistEntry.objects.get(event=event, customer_id=customer_id, status__in=["waiting", "offered"])
        return entry, False
    except WaitlistEntry.DoesNotExist:
        return WaitlistEntry.objects.create(event=event, customer_id=customer_id), True
`,
        service('    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n        if event.seats_left:\n            raise SeatsForSale()\n        mine = event.waitlist.filter(customer_id=customer_id, status__in=["waiting", "offered"]).first()\n        if mine:\n            return mine, False\n        return event.waitlist.create(customer_id=customer_id), True\n'),
        service('    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n        if event.seats_left > 0:\n            raise SeatsForSale\n        active = WaitlistEntry.objects.filter(status__in=WaitlistEntry.ACTIVE)\n        return active.get_or_create(event=event, customer_id=customer_id)\n'),
      ],
      done: 'People can join. The lock keeps the seat count true while you decide, and the rule in the table stands behind it, in case some other code forgets the lock.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent cleaned up your service function. Joining works, joining twice works, and all tests are green.',
      pr: 'Simplify join_waitlist',
      claim: 'Uses `get_or_create` the normal way, with `defaults`. The special status filter was not needed.',
      file: 'shop/services.py',
      diff: `
 def join_waitlist(event_id, customer_id):
     with transaction.atomic():
         event = Event.objects.select_for_update().get(pk=event_id)
         if event.seats_left > 0:
             raise SeatsForSale
         return WaitlistEntry.objects.get_or_create(
             event=event,
             customer_id=customer_id,
-            status__in=WaitlistEntry.ACTIVE,
+            defaults={"status": "waiting"},
         )
`,
      bug: [9, 10],
      found: 'Without the status in the search, this finds **any** old row, also one that expired last week. No new place in line is made.',
      miss: 'That line did not change what is found. Which rows does `get_or_create` search through now?',
      questions: [
        { ask: 'Dev’s offer ran out yesterday. Today he presses “Join” again. What happens?', options: [
          { text: 'He gets 200, but he is not in line', right: true, why: 'The function finds his expired row and gives it back. The app says all is fine, and he waits for an email that never comes.' },
          { text: 'He goes to the front of the line', why: 'His old row is found, but its status stays expired. Nobody offers a seat to an expired row.' },
          { text: 'The database refuses with an IntegrityError', why: 'Nothing is saved at all, so no rule is broken. That is why this bug is so quiet.' },
        ] },
        { ask: 'Which test would have caught it?', options: [
          { text: 'Two people join the same show', why: 'That works in both versions. They are different customers.' },
          { text: 'A person with an expired entry joins again', right: true, why: 'Test the second visit, not only the first. Old rows are where many bugs live.' },
          { text: 'One person joins two times in a row', why: 'The row is still waiting then, so both versions give the right answer.' },
        ] },
      ],
      ask: 'What does this search find for a person who comes **back**?',
    },
  ],
  simulated: 'SQLite, which runs in this page, has no row locks. The lab checks that you ask for the lock in the right place. The view, the URL and the database rows are real Django.',
  sources: [
    { label: 'Django 5.2: get_or_create', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#get-or-create' },
    { label: 'Django 5.2: get_object_or_404', url: 'https://docs.djangoproject.com/en/5.2/topics/http/shortcuts/#get-object-or-404' },
    { label: 'Django 5.2: require_POST', url: 'https://docs.djangoproject.com/en/5.2/topics/http/decorators/#django.views.decorators.http.require_POST' },
    { label: 'MDN: 409 Conflict', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/409' },
  ],
} satisfies Lesson;
