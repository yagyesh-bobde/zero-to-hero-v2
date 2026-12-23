import type { Lesson } from '../../types';

const evil = `
<h1>1000 cute cats</h1>
<form method="post"
 action="https://tickets.example/price/1/">
  <input type="hidden"
    name="price" value="1">
  <button>More cats!</button>
</form>
`;
const standInLogin = `
from gigs.models import Customer

# Practice only: "Bearer Asha" logs you in as Asha.
def customer_from_token(request):
    header = request.headers.get("Authorization", "")
    name = header.removeprefix("Bearer ")
    return Customer.objects.filter(name=name).first()
`;
const csrfOn = "{'MIDDLEWARE': [*MIDDLEWARE, 'django.middleware.csrf.CsrfViewMiddleware']}";

export default {
  id: 'req-csrf',
  steps: [
    {
      kind: 'watch',
      title: 'A cat page that changes your prices',
      intro: 'Mia runs the ticket site. She is logged in at work, and takes a short break to look at cats.',
      words: [['CSRF', 'Short for “cross-site request forgery”. Another site makes **your** browser send a request, and your login goes along with it.']],
      scenes: [
        { say: 'Mia is logged in on the ticket site. Her browser keeps the login cookie.', view: [{ t: 'screen', title: 'tickets.example', lines: ['Hello Mia', 'Folk Night: 12.00'] }, { t: 'vars', title: 'In her browser', items: [{ name: 'cookie for tickets.example', value: 'k7f2x9' }] }] },
        { button: 'Open the cat page', say: 'In another tab she opens a page with cats. The button looks nice. But look at the form behind it: it points at the **ticket** site.', view: [{ t: 'screen', title: 'cats.example', kind: 'message', lines: ['1000 cute cats', 'More cats!'] }, { t: 'code', lang: 'text', file: 'What is really in the page', text: evil, on: [2, 5] }] },
        { button: 'Mia clicks “More cats!”', say: 'The browser sends the form to the ticket site. And it does what browsers do with cookies: it adds Mia’s cookie **by itself**.', view: [{ t: 'flow', nodes: [{ name: 'Cat page', icon: 'globe', tone: 'bad' }, { name: 'Mia’s browser', icon: 'browser', note: 'adds her cookie' }, { name: 'Ticket site', icon: 'server' }], move: { from: 0, to: 2, label: 'price=1 + cookie', tone: 'bad' } }] },
        { button: 'What Django sees', say: 'Django sees Mia’s real cookie. So it thinks Mia wants this. A ticket now costs 0.01, and she has no idea.', view: [{ t: 'table', name: 'event', cols: ['title', 'price_cents'], rows: [{ cells: ['Folk Night', '1'], tone: 'changed' }] }, { t: 'note', text: 'Many browsers now block this simplest form of the trick. Later you will see how, and why that is not enough.' }] },
        { button: 'Add a secret', say: 'The fix: the real site also gives its own pages a secret text. Every change must send it back. The cat page can’t read it, so its request is refused.', view: [{ t: 'flow', nodes: [{ name: 'Cat page', icon: 'globe', note: 'has no secret' }, { name: 'Mia’s browser', icon: 'browser' }, { name: 'Ticket site', icon: 'shield', note: '403, no secret', tone: 'good' }], move: { from: 0, to: 2, label: 'price=1 + cookie' } }] },
      ],
      moral: 'A cookie shows **whose browser** sent the request. It does not show **which page** asked for it. The CSRF token fills that gap.',
    },
    {
      kind: 'code',
      title: 'One view needs the check, one does not',
      intro: 'New Django projects have the CSRF check switched on, as middleware. It looks at every POST, PUT, PATCH and DELETE.',
      file: 'gigs/views.py',
      code: `
from django.http import JsonResponse
from django.views.decorators.csrf import (
    csrf_exempt, ensure_csrf_cookie)
from django.views.decorators.http import require_POST
from gigs.login import customer_from_token


@ensure_csrf_cookie
def staff_page(request):
    return JsonResponse({"page": "prices"})


@require_POST
def set_price(request):
    return JsonResponse({"saved": True})


@csrf_exempt
@require_POST
def app_buy(request):
    if customer_from_token(request) is None:
        return JsonResponse({"error": "Log in"}, status=401)
    return JsonResponse({"bought": True})
`,
      js: `
// On your website: read the secret, send it along.
const secret = getCookie("csrftoken");

await fetch("/price/1/", {
  method: "POST",
  headers: { "X-CSRFToken": secret },
});

// In the phone app: no cookie at all.
await fetch(API + "/app/buy/", {
  method: "POST",
  headers: { Authorization: "Bearer " + token },
});
`,
      jsTitle: 'What the browser and the phone send',
      stops: [
        { line: [8, 10], js: 2, say: 'Your page needs the secret first. `ensure_csrf_cookie` makes Django send it in a cookie named `csrftoken`. JavaScript on **your** site can read that cookie (`getCookie` is a small helper you write). Other sites can’t.' },
        { line: [13, 15], js: [4, 7], say: 'Staff log in with a cookie, so this view needs the check. You see nothing special here: the check is on unless you turn it off. A real version also asks if this person is staff. You will add that later on this page.' },
        { line: 13, js: 6, say: 'Your page reads the secret and sends it back in the `X-CSRFToken` header. No secret, or a wrong one? The middleware answers 403, and the view never runs.' },
        { line: 18, js: [10, 13], say: '`csrf_exempt` turns the check off for one view. That is safe here, because this view ignores cookies. It only trusts the `Authorization` header.' },
        { line: [21, 22], js: 12, say: 'A browser never adds that header by itself. Your own code has to do it, and the cat page doesn’t have the token. So there is nothing to trick.' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        hidden: { 'gigs/login.py': standInLogin, 'config/urls.py': 'from django.urls import path\nfrom gigs import views\n\nurlpatterns = [\n    path("staff/", views.staff_page),\n    path("price/1/", views.set_price),\n    path("app/buy/", views.app_buy),\n]\n' },
        settings: csrfOn,
        demo: `
browser = Client(enforce_csrf_checks=True)
browser.get("/staff/")
print("Cat page, no secret:", browser.post("/price/1/").status_code)

secret = browser.cookies["csrftoken"].value
answer = browser.post("/price/1/", headers={"X-CSRFToken": secret})
print("Our page, with the secret:", answer.status_code)

phone = Client(enforce_csrf_checks=True)
answer = phone.post("/app/buy/", headers={"Authorization": "Bearer Asha"})
print("Phone app, with a token:", answer.status_code)
`,
      },
      output: 'Cat page, no secret: 403\nOur page, with the secret: 200\nPhone app, with a token: 200',
      more: [
        { title: 'SameSite: the second lock', text: 'A cookie can carry a rule called `SameSite`. Django gives its login cookie the value `Lax`. Then the browser leaves the cookie out when another site sends a POST, so the cat trick fails. But with `Lax` the cookie still goes along when somebody follows a normal link. And a page on `blog.tickets.example` counts as the **same** site. So keep both locks.' },
        { title: 'In a class-based view', text: 'Here `csrf_exempt` must go on `dispatch`, the method that every request goes through first. On `post` it does nothing.', code: 'from django.utils.decorators import method_decorator\n\n\n@method_decorator(csrf_exempt, name="dispatch")\nclass AppBuyV1(View):\n    def post(self, request):\n        ...' },
        { title: 'And in an HTML form made by Django?', text: 'Put `{% csrf_token %}` inside the `<form>`. It adds the secret as a hidden field. Only do this for forms that go to your own site.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'The cat page sends a POST to `/app/buy/`, the view for the phone app. Asha has the app on her phone. What happens?', options: [
          { text: 'Nothing is bought, the answer is 401', right: true, why: 'No code on the cat page has Asha’s token, and the browser does not add it. The view sees a stranger.' },
          { text: 'Asha buys a ticket without knowing', why: 'That needs a login that travels by itself. A token in a header does not.' },
          { text: 'The answer is 403, from the CSRF check', why: 'The check is off for this view. It is the missing token that stops the request.' },
        ] },
        { ask: 'A view accepts a bearer token **or** the login cookie, whichever is there. Is `csrf_exempt` safe on it?', options: [
          { text: 'Yes, because it knows about tokens', why: 'The attacker chooses the way in. They send no token, and the browser adds the cookie.' },
          { text: 'No, the cookie way in is still open', right: true, why: 'One cookie way in is enough for the trick. Split it into two views, or check the CSRF token whenever the cookie is used.' },
          { text: 'Yes, if it is only used by the phone app', why: 'The server can’t know that. Anybody can send a request to any URL.' },
        ] },
        { ask: 'For which kind of request does Django skip the CSRF check, without being asked?', options: [
          { text: 'DELETE', why: 'DELETE changes things, so it is checked. PUT and PATCH are too.' },
          { text: 'POST with a JSON body', why: 'The kind of body makes no difference. Every POST is checked.' },
          { text: 'GET', right: true, why: 'A GET should only read. If your GET view **changes** something, it has no protection at all.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Let the payment company in',
      intro: 'The payment company calls us with a webhook. It is a server, so it has no cookie and no CSRF secret. It signs the body instead. Which lock comes off, and which one stays?',
      template: `
import hashlib
import hmac

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt, csrf_protect

SECRET = b"practice-secret"


@{{1}}
def payment_webhook(request):
    sent = request.headers.get("X-Signature", "")
    good = hmac.new(
        SECRET, request.body, hashlib.sha256).hexdigest()
    if not hmac.{{2}}(sent, good):
        return JsonResponse(
            {"error": "bad signature"},
            status={{3}},
        )
    return JsonResponse({"received": True})
`,
      gaps: [
        { answer: 'csrf_exempt', hint: 'Two are imported at the top. One turns the check on, one turns it off.', wrong: 'csrf_protect', tips: [[/protect/, 'That turns the check **on**. The payment company has no CSRF secret, so every call would get a 403.']] },
        { answer: 'compare_digest', hint: 'You used this for webhooks: it compares two signatures without giving hints through its timing.', wrong: 'compare', tips: [[/^(compare|equals?)$/, 'The full name says what it compares: a digest.']] },
        { answer: '403', hint: 'The signature is wrong, so we refuse. Use a 4xx code.', wrong: '200', tips: [[/^2/, 'That tells the sender that all went well.'], [/^5/, 'That says our server broke. It did not, the sender is wrong.']] },
      ],
      lab: {
        file: 'gigs/webhooks.py',
        django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs.webhooks import payment_webhook\n\nurlpatterns = [path("webhook/", payment_webhook)]\n' },
        settings: csrfOn,
        demo: `
def call(signature):
    company = Client(enforce_csrf_checks=True)
    return company.post("/webhook/", data='{"paid": 1}', content_type="application/json", headers={"X-Signature": signature})

good = hmac.new(SECRET, b'{"paid": 1}', hashlib.sha256).hexdigest()
print("real signature:", call(good).status_code)
print("made-up signature:", call("abc").status_code)
`,
      },
      checks: `
def call(signature):
    company = Client(enforce_csrf_checks=True)
    headers = {"X-Signature": signature} if signature else {}
    return company.post("/webhook/", data='{"paid": 1}', content_type="application/json", headers=headers)

@check("The payment company gets in with a real signature")
def _():
    good = hmac.new(b"practice-secret", b'{"paid": 1}', hashlib.sha256).hexdigest()
    eq(call(good).status_code, 200)

@check("A made-up signature is refused")
def _():
    status = call("abc").status_code
    ok(status in (400, 401, 403), f"The answer was {status}. Refuse it with a 4xx code.")

@check("No signature is refused too")
def _():
    status = call("").status_code
    ok(status in (400, 401, 403), f"The answer was {status}. Refuse it with a 4xx code.")
`,
      done: 'You took off the lock that does not fit, and kept one that does. `csrf_exempt` should always come with **another** way to prove who is calling.',
    },
    {
      kind: 'write',
      title: 'Clean up after a tired agent',
      intro: 'An agent kept getting 403 errors, so it put `csrf_exempt` on everything. And neither view checks who is asking. Make each view safe in the way that fits it.',
      starter: `
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from gigs.login import customer_from_token
from gigs.models import Event


@csrf_exempt
@require_POST
def close_sales(request, event_id):
    # For staff, on our website. They log in with a cookie.
    # Not staff (request.user.is_staff is False)? Answer 403.
    Event.objects.filter(pk=event_id).update(is_published=False)
    return JsonResponse({"closed": event_id})


@csrf_exempt
@require_POST
def follow(request, event_id):
    # For the phone app. It sends a bearer token, no cookie.
    # customer_from_token(request) gives None? Answer 401.
    return JsonResponse({"following": event_id})
`,
      answer: `
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from gigs.login import customer_from_token
from gigs.models import Event


@require_POST
def close_sales(request, event_id):
    if not request.user.is_staff:
        return JsonResponse({"error": "Staff only"}, status=403)
    Event.objects.filter(pk=event_id).update(is_published=False)
    return JsonResponse({"closed": event_id})


@csrf_exempt
@require_POST
def follow(request, event_id):
    if customer_from_token(request) is None:
        return JsonResponse({"error": "Log in"}, status=401)
    return JsonResponse({"following": event_id})
`,
      hints: ['Ask for each view: does the login travel by itself (a cookie), or does our own code add it (a token)?', '`close_sales` uses a cookie, so it needs the CSRF check. Remove `@csrf_exempt` from that one. `follow` may keep it.', 'Then add one `if` to each view. For staff: `if not request.user.is_staff:` and return a `JsonResponse` with `status=403`. For the app: `if customer_from_token(request) is None:` and `status=401`.'],
      tips: [[/request\.customer\b/, 'There is no middleware for customers in this exercise. Call `customer_from_token(request)`.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        given: {
          'gigs/login.py': standInLogin,
          'config/urls.py': `
from django.http import JsonResponse
from django.urls import path
from django.views.decorators.csrf import ensure_csrf_cookie
from gigs.views import close_sales, follow

@ensure_csrf_cookie
def staff_page(request):
    return JsonResponse({"page": "events"})

urlpatterns = [
    path("staff/", staff_page),
    path("events/<int:event_id>/close/", close_sales),
    path("app/events/<int:event_id>/follow/", follow),
]
`,
        },
        settings: csrfOn,
        demo: `
from django.contrib.auth.models import User

mia = Client(enforce_csrf_checks=True)
mia.force_login(User.objects.get(username="admin"))
mia.get("/staff/")
print("Cat page, with Mia’s cookie:", mia.post("/events/1/close/").status_code)
secret = mia.cookies["csrftoken"].value
print("Mia, on our page:", mia.post("/events/1/close/", headers={"X-CSRFToken": secret}).status_code)

phone = Client(enforce_csrf_checks=True)
print("Asha’s app:", phone.post("/app/events/1/follow/", headers={"Authorization": "Bearer Asha"}).status_code)
print("App without a login:", phone.post("/app/events/1/follow/").status_code)
`,
      },
      checks: `
def staff_browser(log_in=True):
    from django.contrib.auth.models import User
    browser = Client(enforce_csrf_checks=True)
    if log_in:
        browser.force_login(User.objects.get(username="admin"))
    browser.get("/staff/")
    return browser, browser.cookies["csrftoken"].value

def on_sale():
    from gigs.models import Event
    return Event.objects.get(pk=1).is_published

@check("A cat page can’t close sales with Mia’s cookie")
def _():
    browser, _secret = staff_browser()
    response = browser.post("/events/1/close/")
    ok(on_sale(), "The cat page closed the sales for Folk Night. This view uses a cookie login, so it needs the CSRF check.")
    eq(response.status_code, 403)

@check("Mia can close sales from our own page")
def _():
    browser, secret = staff_browser()
    eq(browser.post("/events/1/close/", headers={"X-CSRFToken": secret}).status_code, 200)
    ok(not on_sale(), "The event is still on sale.")

@check("Somebody who is not staff can’t close sales")
def _():
    browser, secret = staff_browser(log_in=False)
    response = browser.post("/events/1/close/", headers={"X-CSRFToken": secret})
    ok(on_sale(), "A visitor who is not logged in closed the sales. Check request.user.is_staff first.")
    ok(response.status_code in (401, 403), f"The answer was {response.status_code}. Send 403.")
    from django.contrib.auth.models import User
    browser.force_login(User.objects.create_user("ben"))
    browser.get("/staff/")
    response = browser.post("/events/1/close/", headers={"X-CSRFToken": browser.cookies["csrftoken"].value})
    ok(on_sale(), "Ben has a normal account, and he closed the sales. Being logged in is not enough: check request.user.is_staff.")
    eq(response.status_code, 403)

@check("Asha can follow an event from the app")
def _():
    phone = Client(enforce_csrf_checks=True)
    response = phone.post("/app/events/1/follow/", headers={"Authorization": "Bearer Asha"})
    eq(response.status_code, 200, "The app has no CSRF secret, and it doesn’t need one.")

@check("The app without a login gets 401")
def _():
    phone = Client(enforce_csrf_checks=True)
    eq(phone.post("/app/events/1/follow/").status_code, 401)
`,
      wrong: [
        { code: 'from django.http import JsonResponse\nfrom django.views.decorators.http import require_POST\nfrom gigs.login import customer_from_token\nfrom gigs.models import Event\n\n\n@require_POST\ndef close_sales(request, event_id):\n    if not request.user.is_staff:\n        return JsonResponse({"error": "Staff only"}, status=403)\n    Event.objects.filter(pk=event_id).update(is_published=False)\n    return JsonResponse({"closed": event_id})\n\n\n@require_POST\ndef follow(request, event_id):\n    if customer_from_token(request) is None:\n        return JsonResponse({"error": "Log in"}, status=401)\n    return JsonResponse({"following": event_id})\n', why: 'the check is on for the app too, so the app always gets 403' },
        { code: 'from django.http import JsonResponse\nfrom django.views.decorators.csrf import csrf_exempt\nfrom django.views.decorators.http import require_POST\nfrom gigs.login import customer_from_token\nfrom gigs.models import Event\n\n\n@csrf_exempt\n@require_POST\ndef close_sales(request, event_id):\n    if not request.user.is_staff:\n        return JsonResponse({"error": "Staff only"}, status=403)\n    Event.objects.filter(pk=event_id).update(is_published=False)\n    return JsonResponse({"closed": event_id})\n\n\n@csrf_exempt\n@require_POST\ndef follow(request, event_id):\n    if customer_from_token(request) is None:\n        return JsonResponse({"error": "Log in"}, status=401)\n    return JsonResponse({"following": event_id})\n', why: 'checks for staff, but the cat page comes with a staff cookie' },
        { code: 'from django.http import JsonResponse\nfrom django.views.decorators.csrf import csrf_exempt\nfrom django.views.decorators.http import require_POST\nfrom gigs.models import Event\n\n\n@require_POST\ndef close_sales(request, event_id):\n    Event.objects.filter(pk=event_id).update(is_published=False)\n    return JsonResponse({"closed": event_id})\n\n\n@csrf_exempt\n@require_POST\ndef follow(request, event_id):\n    return JsonResponse({"following": event_id})\n', why: 'the CSRF check does not ask who somebody is' },
        { code: 'from django.http import JsonResponse\nfrom django.views.decorators.csrf import csrf_exempt\nfrom django.views.decorators.http import require_POST\nfrom gigs.login import customer_from_token\nfrom gigs.models import Event\n\n\n@require_POST\ndef close_sales(request, event_id):\n    if not request.user.is_authenticated:\n        return JsonResponse({"error": "Log in"}, status=403)\n    Event.objects.filter(pk=event_id).update(is_published=False)\n    return JsonResponse({"closed": event_id})\n\n\n@csrf_exempt\n@require_POST\ndef follow(request, event_id):\n    if customer_from_token(request) is None:\n        return JsonResponse({"error": "Log in"}, status=401)\n    return JsonResponse({"following": event_id})\n', why: 'everybody with an account can close sales' },
      ],
      alsoRight: [
        'from django.http import JsonResponse\nfrom django.views.decorators.csrf import csrf_exempt, csrf_protect\nfrom django.views.decorators.http import require_POST\nfrom gigs.login import customer_from_token\nfrom gigs.models import Event\n\n\n@csrf_protect\n@require_POST\ndef close_sales(request, event_id):\n    if request.user.is_staff:\n        Event.objects.filter(pk=event_id).update(is_published=False)\n        return JsonResponse({"closed": event_id})\n    return JsonResponse({"error": "Staff only"}, status=403)\n\n\n@require_POST\n@csrf_exempt\ndef follow(request, event_id):\n    customer = customer_from_token(request)\n    if not customer:\n        return JsonResponse({"error": "Log in"}, status=401)\n    return JsonResponse({"following": event_id})\n',
        'from django.core.exceptions import PermissionDenied\nfrom django.http import JsonResponse\nfrom django.views.decorators.csrf import csrf_exempt\nfrom django.views.decorators.http import require_POST\nfrom gigs.login import customer_from_token\nfrom gigs.models import Event\n\n\n@require_POST\ndef close_sales(request, event_id):\n    if not request.user.is_staff:\n        raise PermissionDenied\n    Event.objects.filter(pk=event_id).update(is_published=False)\n    return JsonResponse({"closed": event_id})\n\n\n@csrf_exempt\n@require_POST\ndef follow(request, event_id):\n    if customer_from_token(request) is None:\n        return JsonResponse({"error": "Log in"}, status=401)\n    return JsonResponse({"following": event_id})\n',
      ],
      done: 'A cookie login gets the CSRF check. A token login doesn’t need it. And **both** still have to ask who is there.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Staff get an email when a show looks risky. They asked for a link in that email that cancels the show right away.',
      pr: 'Cancel a show from the email',
      claim: 'The link opens the view in the browser. Only staff can use it, and the CSRF check stays on.',
      file: 'gigs/views.py',
      diff: `
-@require_POST
+@require_http_methods(["GET", "POST"])
 def cancel_show(request, event_id):
     if not request.user.is_staff:
         return JsonResponse({"error": "Staff only"}, status=403)
     Event.objects.filter(pk=event_id).update(is_published=False)
     return JsonResponse({"cancelled": event_id})
`,
      bug: [1, 2],
      found: 'Now a GET can cancel a show. Django never checks GET requests for the CSRF secret. So any link, on any page, can do it.',
      miss: 'That line is the same as before, and it is fine. Which kinds of request may come in now?',
      questions: [
        { ask: 'Somebody posts a link to `/shows/1/cancel/` in a chat, and writes “look at this!”. Mia is logged in, and clicks. What happens?', options: [
          { text: 'A 403, because the CSRF secret is missing', why: 'The CSRF check only looks at requests that should change things, like POST. This is a GET.' },
          { text: 'Nothing, SameSite keeps her cookie back', why: 'Not for a normal link. With `Lax`, the browser sends the cookie when you follow a link.' },
          { text: 'The show is cancelled', right: true, why: 'It is a normal link, so her cookie goes along. Django sees a staff member and does the work.' },
        ] },
        { ask: 'How can staff still cancel from the email, safely?', options: [
          { text: 'The link opens a page with a Cancel button', right: true, why: 'Opening the page (GET) only shows something. The button sends a POST with the secret. One more click, and no accidents.' },
          { text: 'Make the link longer and harder to guess', why: 'It gets harder to find, but anyone who has seen it can still use Mia’s click.' },
          { text: 'Add `csrf_exempt`, so it works everywhere', why: 'That opens the POST as well. Now both doors are open.' },
        ] },
      ],
      ask: 'Can a GET request change anything here? And does this login travel by itself?',
    },
  ],
  simulated: 'No real browser and no real cat page here. Django’s test client plays both, with the CSRF check switched on. The check itself is Django’s own.',
  sources: [
    { label: 'Django 5.2: how the CSRF protection works', url: 'https://docs.djangoproject.com/en/5.2/ref/csrf/#how-it-works' },
    { label: 'Django 5.2: sending the token from JavaScript', url: 'https://docs.djangoproject.com/en/5.2/howto/csrf/#using-csrf-protection-with-ajax' },
    { label: 'Django 5.2: SameSite on the login cookie', url: 'https://docs.djangoproject.com/en/5.2/ref/settings/#session-cookie-samesite' },
    { label: 'Django 5.2: decorators on class-based views', url: 'https://docs.djangoproject.com/en/5.2/topics/class-based-views/intro/#decorating-the-class' },
    { label: 'MDN: cross-site request forgery', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF' },
  ],
} satisfies Lesson;
