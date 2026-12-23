import type { Lesson } from '../../types';

export default {
  id: 'tx-webhooks',
  steps: [
    {
      kind: 'watch',
      title: 'Another server calls you',
      intro: 'Dev buys a 10.00 gift card. He pays on the page of a payment company, not on yours. So how does your server find out?',
      words: [
        ['Webhook', 'A request that another company’s server sends to **your** server, to tell you that something happened.'],
        ['Idempotent', 'Safe to do again. Doing it twice gives the same result as doing it once.'],
      ],
      scenes: [
        { say: 'Dev pays. The payment company has the money. Your server knows nothing yet.', view: [{ t: 'flow', nodes: [{ name: 'Dev', icon: 'phone' }, { name: 'Payment company', icon: 'card', note: 'got 10.00' }, { name: 'Your server', icon: 'server', note: 'knows nothing' }], move: { from: 0, to: 1, label: 'pays 10.00' } }] },
        { button: 'The company calls', say: 'It sends a POST request to a URL you gave it. That is a webhook. The body says what happened, and the event has its own id.', view: [{ t: 'flow', nodes: [{ name: 'Payment company', icon: 'card' }, { name: 'Your server', icon: 'server' }], move: { from: 0, to: 1, label: 'POST event' } }, { t: 'code', lang: 'json', text: '{\n  "id": "evt_1",\n  "customer_id": 4,\n  "cents": 1000\n}' }] },
        { button: 'You answer', say: 'You add the money and answer 200, which means “got it”. If the company hears nothing, or a 500, it sends the same event **again**, later.', view: [{ t: 'flow', nodes: [{ name: 'Payment company', icon: 'card' }, { name: 'Your server', icon: 'server', note: 'Dev: +10.00' }], move: { from: 1, to: 0, label: '200', tone: 'good' } }] },
        { button: 'The answer gets lost', say: 'Now the bad case. You add the money, but your 200 never arrives. The company can’t know that. So it sends the event again.', view: [{ t: 'flow', nodes: [{ name: 'Payment company', icon: 'card', note: 'no answer?' }, { name: 'Your server', icon: 'server', note: 'Dev: +10.00' }], move: { from: 1, to: 0, label: '200, lost', tone: 'bad' } }] },
      ],
      moral: 'The same webhook can arrive twice, and nobody did anything wrong. **Your code must be ready for it.**',
    },
    {
      kind: 'sim',
      title: 'Lose an answer, and see what it costs',
      intro: 'You are the network. First let the money be added twice. Then switch on the fix and try again.',
      sim: 'webhook',
      done: 'The sender does its job: it repeats until it hears a 200. The receiver must remember which event ids it has seen. A **unique** column is that memory.',
    },
    {
      kind: 'code',
      title: 'Is it really them?',
      intro: 'Your webhook URL is open to the whole internet. Anyone could send “Dev paid 1000.00”. So the sender signs each message with a secret that only the two of you know.',
      words: [
        ['Signature', 'A code made from the message **and** a secret. Without the secret you can’t make the right one.'],
        ['Bytes', 'The raw data as it came over the network, before anyone turns it into text. Written with a `b` in front: `b"hi"`.'],
      ],
      file: 'signing.py',
      code: `
import hashlib
import hmac

SECRET = b"only-we-two-know-this"


def sign(body):
    return hmac.new(SECRET, body, hashlib.sha256).hexdigest()


def is_real(body, signature):
    return hmac.compare_digest(sign(body), signature)


body = b'{"id": "evt_1", "customer_id": 4, "cents": 1000}'
changed = body.replace(b"1000", b"9900")
signature = sign(body)

print(len(signature), "characters")
print("real message:", is_real(body, signature))
print("changed amount:", is_real(changed, signature))
print("one more space:", is_real(body + b" ", signature))
`,
      js: `
import crypto from "node:crypto";

const sign = (body) =>
  crypto.createHmac("sha256", SECRET)
    .update(body)
    .digest("hex");

const isReal = (body, signature) =>
  crypto.timingSafeEqual(
    Buffer.from(sign(body)),
    Buffer.from(signature),
  );
// Throws if the two lengths differ
`,
      stops: [
        { line: 4, say: 'The secret. On a real site it comes from an environment variable, never from the code. Both sides have the same one.' },
        { line: [7, 8], js: [3, 6], say: 'HMAC is a standard recipe: mix the message and the secret into a fixed-size code. The sender does this too, and puts the result in a header.' },
        { line: [11, 12], js: [8, 12], say: 'We make the code ourselves and compare. Not with `==`: that stops at the first wrong letter, so an attacker could measure the time and guess. `compare_digest` hides that.' },
        { line: [15, 16], say: 'An attacker changes 10.00 to 99.00. They can’t make a new signature without the secret, so they send the old one.' },
        { line: 21, say: 'False. The message and the signature don’t fit any more.' },
        { line: 22, say: 'Even one extra space breaks it. So always check the **raw** body, `request.body`, before you turn it into Python data.' },
      ],
      lab: { file: 'signing.py' },
      output: `
64 characters
real message: True
changed amount: False
one more space: False
`,
      more: [{ title: 'Someone records a real message and sends it again', text: 'The signature is right, so that check passes. Your list of seen event ids stops it. Many senders also sign the time, so you can refuse old messages. Each company does this a little differently, so follow their page, or use their Python package.' }],
    },
    {
      kind: 'code',
      title: 'The whole webhook',
      intro: 'Check who sent it. Remember the event. Do the work. Answer. The two middle steps are one transaction.',
      file: 'gigs/webhooks.py',
      code: `
import json
from django.db import transaction
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from gigs.models import GiftCardEntry, WebhookEvent
from gigs.signing import is_real

@csrf_exempt
def gift_card_paid(request):
    signature = request.headers.get("X-Signature", "")
    if not is_real(request.body, signature):
        return HttpResponse("bad signature", status=403)
    event = json.loads(request.body)
    with transaction.atomic():
        _, is_new = WebhookEvent.objects.get_or_create(
            event_id=event["id"], defaults={"payload": event})
        if is_new:
            GiftCardEntry.objects.create(
                customer_id=event["customer_id"],
                amount_cents=event["cents"],
                reason="gift", reference=event["id"])
    return HttpResponse("ok")
`,
      stops: [
        { line: 8, say: 'Django normally wants a secret token with each POST, to protect people in browsers. Another server has no such token. The signature does that job here, so we switch it off. More in the CSRF lesson.' },
        { line: [10, 12], say: 'Check the signature first, on the raw body. If it is wrong, stop. Don’t even read the JSON.' },
        { line: [14, 16], say: 'Remember the event id, in a unique column. `is_new` is False if we have seen it. If two workers get the same event at once, the unique rule lets only one win.', show: 'first time: is_new = True' },
        { line: [17, 21], say: 'The work, only for a new event. The money line uses the event id as its `reference`, which is unique too. A second safety belt.' },
        { line: 14, say: 'Why one transaction? If the work fails, the event id must be forgotten as well. Then the next try can do it. Both are saved, or neither.' },
        { line: 22, say: 'A repeat also gets 200. It is not an error. Anything else would make the sender try again and again.' },
      ],
      lab: {
        file: 'gigs/webhooks.py', django: true,
        given: {
          'gigs/signing.py': `
import hashlib
import hmac

SECRET = b"only-we-two-know-this"


def sign(body):
    return hmac.new(SECRET, body, hashlib.sha256).hexdigest()


def is_real(body, signature):
    return hmac.compare_digest(sign(body), signature)
`,
          'config/urls.py': `
from django.urls import path
from gigs.webhooks import gift_card_paid

urlpatterns = [path("hooks/paid/", gift_card_paid)]
`,
        },
        demo: `
from unittest import mock
from django.db.models import Sum
from gigs.signing import sign

def send(what, body, signature):
    with mock.patch("django.utils.log.request_logger.disabled", True):
        answer = client.post("/hooks/paid/", body, content_type="application/json",
                             headers={"X-Signature": signature})
    total = GiftCardEntry.objects.filter(customer_id=4).aggregate(t=Sum("amount_cents", default=0))["t"]
    print(what, "->", answer.status_code, "| Dev has", total)

body = b'{"id": "evt_1", "customer_id": 4, "cents": 1000}'
send("first time", body, sign(body))
send("same event again", body, sign(body))
send("fake signature", body.replace(b"evt_1", b"evt_2"), sign(body))
`,
      },
      output: `
first time -> 200 | Dev has 1000
same event again -> 200 | Dev has 1000
fake signature -> 403 | Dev has 1000
`,
      more: [
        { title: 'Answer fast', text: 'Senders don’t wait long. GitHub, for example, gives up after 10 seconds, and then it counts as failed. GitHub does not send it again by itself. Many payment companies do. If the work is slow, save the event, answer 200, and do the work in the background after the commit.' },
        { title: 'Events can come in the wrong order', text: 'A “refunded” event can arrive before its “paid” event, because one of them had to be sent again. Don’t trust the order of arrival. Look at the time or the state inside the event, or ask the company for the current state.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what goes wrong',
      intro: 'Think like the sender: it only knows the status code you gave it.',
      questions: [
        { ask: 'Someone removes `transaction.atomic()`. The event id is saved, and then the server crashes before the money line. The company sends the event again. What happens?', options: [
          { text: 'The money is added now', why: 'It should be. But the code sees the event id and thinks the work is done.' },
          { text: 'The money is never added', right: true, why: 'Seen, so skip it, and answer 200. Now the sender is happy too, and stops. Dev paid, and has nothing.' },
          { text: 'The money is added twice', why: 'That is the other bug. Here it is not added even once.' },
        ] },
        { ask: 'What should you answer when you have seen the event before?', options: [
          { text: '409, because it is a double', why: 'To the sender, any error means “it did not work, try again”. You would get it for days.' },
          { text: '500, so that the company notices', why: 'Then it will surely send it again.' },
          { text: '200, the same as the first time', right: true, why: 'The sender only wants to know that you have it. You do.' },
        ] },
        { ask: 'Why does this check fail for real messages? (`encode()` turns text into bytes.)', code: 'data = json.loads(request.body)\ntext = json.dumps(data)\nis_real(text.encode(), signature)', options: [
          { text: 'The text is not exactly the same any more', right: true, why: 'Python may write spaces or special letters in another way. The data is equal, but the bytes are not, and the signature is about bytes. Use `request.body`.' },
          { text: 'JSON can’t be signed', why: 'Anything made of bytes can be signed.' },
          { text: '`json.dumps` removes the secret', why: 'The secret is never in the message. That is the whole point.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Check a partner’s signature',
      intro: 'A ticket partner sends webhooks too. Their signature starts with `sha256=`. Let the real ones in, and keep the fake ones out.',
      template: `
import hashlib
import hmac

from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt

SECRET = b"partner-secret"

@csrf_exempt
def partner_hook(request):
    code = hmac.new(SECRET, {{1}}, hashlib.sha256)
    want = "sha256=" + code.hexdigest()
    got = request.headers.get("X-Partner-Signature", "")
    if not hmac.{{2}}(want, got):
        return HttpResponse("who are you?", status={{3}})
    return HttpResponse("ok")
`,
      gaps: [
        { answer: 'request.body', hint: 'The raw bytes of the message, as they came in.', wrong: 'request.POST', tips: [[/^request\.POST$/, 'That is for HTML forms, and Django has already changed it. You need the raw one.'], [/json/, 'Not the parsed data. The signature was made from the raw bytes.'], [/^body$/, 'It belongs to the request.']] },
        { answer: 'compare_digest', hint: 'Compares two codes without giving away, by its timing, how much was right.', wrong: 'digest', tips: [[/==/, 'An `==` can leak by its timing. Use the function made for this.']] },
        { answer: '403', hint: 'We know what they want, but they may not. Which number means “not allowed”?', wrong: '200', tips: [[/^200$/, 'That says “all good, got it” to a stranger.'], [/^5\d\d$/, 'That means **we** broke. The sender did something wrong, so it starts with a 4.']] },
      ],
      lab: {
        file: 'gigs/partner.py', django: true,
        given: { 'config/urls.py': `
from django.urls import path
from gigs.partner import partner_hook

urlpatterns = [path("hooks/partner/", partner_hook)]
` },
        demo: `
from unittest import mock
body = b'{"id": "p_1"}'
good = "sha256=" + hmac.new(b"partner-secret", body, hashlib.sha256).hexdigest()
show(client.post("/hooks/partner/", body, content_type="application/json", headers={"X-Partner-Signature": good}), "Real")
with mock.patch("django.utils.log.request_logger.disabled", True):
    show(client.post("/hooks/partner/", body, content_type="application/json", headers={"X-Partner-Signature": "sha256=abc"}), "Fake")
`,
      },
      checks: `
BODY = b'{"id": "p_1",  "seats": 2}'

def sent(body, signature=None):
    from unittest import mock
    headers = {} if signature is None else {"X-Partner-Signature": signature}
    with mock.patch("django.utils.log.request_logger.disabled", True):
        return client.post("/hooks/partner/", body, content_type="application/json", headers=headers).status_code

def right(body):
    return "sha256=" + hmac.new(b"partner-secret", body, hashlib.sha256).hexdigest()

@check("A real message gets 200")
def _():
    eq(sent(BODY, right(BODY)), 200)

@check("A changed message is refused")
def _():
    status = sent(BODY.replace(b"2", b"9"), right(BODY))
    ok(400 <= status < 500, f"Someone changed 2 seats to 9, and you answered {status}.")

@check("A message without a signature is refused")
def _():
    status = sent(BODY)
    ok(400 <= status < 500, f"No signature at all, and you answered {status}.")
`,
      done: 'Raw body, safe compare, and a clear no. Those are the three things to look for in any webhook.',
    },
    {
      kind: 'write',
      title: 'The partner sold some seats',
      intro: 'The signature is fine. Now do the work. The event looks like `{"id": "p_1", "event_id": 3, "quantity": 2}`. Take the seats **once**, however often it arrives.',
      starter: `
from django.db import transaction
from django.db.models import F
from gigs.models import Event, WebhookEvent


def partner_sold(data):
    # Take data["quantity"] seats from the show.
    # Remember data["id"] in WebhookEvent.
    # Return True if you did the work,
    # and False if you have seen this id before.
    Event.objects.filter(pk=data["event_id"]).update(
        seats_left=F("seats_left") - data["quantity"],
    )
    return True
`,
      answer: `
from django.db import transaction
from django.db.models import F
from gigs.models import Event, WebhookEvent


def partner_sold(data):
    with transaction.atomic():
        _, is_new = WebhookEvent.objects.get_or_create(
            event_id=data["id"],
            defaults={"payload": data},
        )
        if not is_new:
            return False
        Event.objects.filter(pk=data["event_id"]).update(
            seats_left=F("seats_left") - data["quantity"],
        )
        return True
`,
      hints: ['First remember the id, with `WebhookEvent.objects.get_or_create(...)`. It tells you if the id is new.', 'If it is not new, `return False` before you touch any seats.', 'If the seats fail, the id must not stay. So both go inside one `with transaction.atomic():`.'],
      tips: [[/get_or_create\(\s*payload/, 'Search by the id, which is unique. The payload goes into `defaults`.']],
      lab: { file: 'gigs/partner.py', django: true, demo: 'data = {"id": "p_1", "event_id": 3, "quantity": 2}\nprint("first time:", partner_sold(data))\nprint("again:", partner_sold(data))\nprint("Paper Boats Live had 45 seats, now", Event.objects.get(pk=3).seats_left)' },
      checks: `
from django.db import connection
from gigs.models import WebhookEvent as Seen

DATA = {"id": "p_1", "event_id": 3, "quantity": 2}

def seats():
    return Event.objects.get(pk=3).seats_left

def crash_on(words):
    def spy(execute, sql, params, many, context):
        if all(word in sql for word in words):
            raise RuntimeError("the server crashed")
        return execute(sql, params, many, context)
    return connection.execute_wrapper(spy)

@check("The first time, 2 seats are taken")
def _():
    eq(partner_sold(DATA), True)
    eq(seats(), 43)

@check("The same event three times still takes 2 seats")
def _():
    partner_sold(DATA)
    eq(partner_sold(DATA), False)
    eq(partner_sold(DATA), False)
    ok(seats() == 43, f"45 - 2 = 43 seats should be left. You have {seats()}.")

@check("Another event still counts")
def _():
    partner_sold(DATA)
    eq(partner_sold({**DATA, "id": "p_2"}), True)
    eq(seats(), 41)

@check("A crash while taking seats: the next try does the work")
def _():
    def fails():
        with crash_on(["UPDATE", "gigs_event"]):
            partner_sold(DATA)
    raises(RuntimeError, fails)
    ok(not Seen.objects.filter(event_id="p_1").exists(), "The seats failed, but the id p_1 was kept. The next try will skip it, and the seats get sold twice.")
    partner_sold(DATA)
    eq(seats(), 43)

@check("A crash while saving the id: no seats are lost")
def _():
    def fails():
        with crash_on(["INSERT", "gigs_webhookevent"]):
            partner_sold(DATA)
    raises(RuntimeError, fails)
    partner_sold(DATA)
    ok(seats() == 43, f"The crash and the second try together took {45 - seats()} seats. It should be 2.")
`,
      wrong: [
        { code: 'from django.db.models import F\nfrom gigs.models import Event, WebhookEvent\n\n\ndef partner_sold(data):\n    _, is_new = WebhookEvent.objects.get_or_create(event_id=data["id"], defaults={"payload": data})\n    if not is_new:\n        return False\n    Event.objects.filter(pk=data["event_id"]).update(seats_left=F("seats_left") - data["quantity"])\n    return True\n', why: 'no transaction, so a crash loses the work' },
        { code: 'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.models import Event, WebhookEvent\n\n\ndef partner_sold(data):\n    with transaction.atomic():\n        WebhookEvent.objects.get_or_create(event_id=data["id"], defaults={"payload": data})\n        Event.objects.filter(pk=data["event_id"]).update(seats_left=F("seats_left") - data["quantity"])\n        return True\n', why: 'remembers the id but never looks at it' },
        { code: 'from django.db import transaction\nfrom django.db.models import F\nfrom gigs.models import Event, WebhookEvent\n\n\ndef partner_sold(data):\n    if WebhookEvent.objects.filter(event_id=data["id"]).exists():\n        return False\n    Event.objects.filter(pk=data["event_id"]).update(seats_left=F("seats_left") - data["quantity"])\n    WebhookEvent.objects.create(event_id=data["id"], payload=data)\n    return True\n', why: 'does the work first, outside a transaction' },
      ],
      alsoRight: [
        'from django.db import IntegrityError, transaction\nfrom django.db.models import F\nfrom gigs.models import Event, WebhookEvent\n\n\ndef partner_sold(data):\n    try:\n        with transaction.atomic():\n            WebhookEvent.objects.create(event_id=data["id"], payload=data)\n            Event.objects.filter(pk=data["event_id"]).update(\n                seats_left=F("seats_left") - data["quantity"])\n    except IntegrityError:\n        if WebhookEvent.objects.filter(event_id=data["id"]).exists():\n            return False\n        raise\n    return True\n',
        'from django.db import transaction\nfrom gigs.models import Event, WebhookEvent\n\n\n@transaction.atomic\ndef partner_sold(data):\n    event = Event.objects.select_for_update().get(pk=data["event_id"])\n    if WebhookEvent.objects.filter(event_id=data["id"]).exists():\n        return False\n    WebhookEvent.objects.create(event_id=data["id"], payload=data)\n    event.seats_left -= data["quantity"]\n    event.save(update_fields=["seats_left"])\n    return True\n',
      ],
      done: 'Three deliveries, two crashes, and the seats are right every time. This shape works for nearly every webhook.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: '`add_gift` does the safe work from this lesson. It fails now and then, and the error list is long. `logger.exception` writes an error to the log.',
      pr: 'Stop noisy webhook errors',
      claim: 'The company kept sending failed events again, which filled our error list. Now we log the problem and answer 200.',
      file: 'gigs/webhooks.py',
      diff: `
 def gift_card_webhook(request):
     event = read_signed_event(request)
-    add_gift(event)
+    try:
+        add_gift(event)
+    except Exception:
+        logger.exception("webhook failed")
     return HttpResponse("ok")
`,
      bug: [6, 7, 8],
      found: 'After a failure it still answers 200. To the sender that means “got it, never send this again”.',
      miss: 'That line alone is fine. What does the payment company hear when `add_gift` fails?',
      questions: [
        { ask: 'The database is down for one minute, and Dev pays in that minute. What happens to his 10.00?', options: [
          { text: 'He gets it when the database is back', why: 'He would have, with the old code. The 500 made the company try again later.' },
          { text: 'He never gets it, unless someone reads the log', right: true, why: 'The company heard 200 and forgot about it. The repeats that annoyed us were the thing that saved us.' },
          { text: 'He gets it twice', why: 'No, `add_gift` is safe against doubles. It never runs again.' },
        ] },
        { ask: 'How do you calm the error list and keep the money safe?', options: [
          { text: 'Log it, but still answer with a 500', right: true, why: 'Then you have a clear log line, and the sender tries again. And find out why it fails so often.' },
          { text: 'Ask the company to stop sending repeats', why: 'Then every small network problem costs a customer money.' },
          { text: 'Try three times in the view, then answer 200', why: 'If the database is down for a minute, three quick tries fail too. And then it is lost.' },
        ] },
      ],
      ask: 'If the work fails, what status does the sender get? Will it try again?',
    },
  ],
  simulated: 'There is no real payment company here. In “Try it”, and in the checks, the lab plays the sender and the crash. The signature check, the unique rule and the transaction are real.',
  sources: [
    { label: 'Python: hmac', url: 'https://docs.python.org/3.12/library/hmac.html' },
    { label: 'Django 5.2: csrf_exempt', url: 'https://docs.djangoproject.com/en/5.2/ref/csrf/#django.views.decorators.csrf.csrf_exempt' },
    { label: 'Django 5.2: get_or_create', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#get-or-create' },
    { label: 'GitHub: checking webhook signatures', url: 'https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries' },
    { label: 'GitHub: best practices for webhooks', url: 'https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks' },
  ],
} satisfies Lesson;
