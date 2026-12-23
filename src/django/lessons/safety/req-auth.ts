import type { Lesson } from '../../types';

const models = `
from django.db import models

class AccessToken(models.Model):
    customer = models.ForeignKey(
        "gigs.Customer", on_delete=models.CASCADE)
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
`;
const middleware = `
import hashlib

from django.utils import timezone
from shop.models import AccessToken


def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def token_auth(get_response):
    def middleware(request):
        request.customer = None
        header = request.headers.get("Authorization", "")
        if header.startswith("Bearer "):
            token = header.removeprefix("Bearer ")
            row = AccessToken.objects.filter(
                token_hash=hash_token(token),
                expires_at__gt=timezone.now(),
            ).select_related("customer").first()
            if row:
                request.customer = row.customer
        return get_response(request)
    return middleware
`;
const login = `
import secrets
from datetime import timedelta

from django.utils import timezone
from gigs.middleware import hash_token
from shop.models import AccessToken


def make_token(customer):
    token = secrets.token_urlsafe(32)
    AccessToken.objects.create(
        customer=customer,
        token_hash=hash_token(token),
        expires_at=timezone.now() + timedelta(days=30),
    )
    return token
`;
const standIn = `
from gigs.models import Customer

# Practice only: a short stand-in for the real token check.
# Here "Bearer Asha" logs you in as Asha.
def token_auth(get_response):
    def middleware(request):
        header = request.headers.get("Authorization", "")
        name = header.removeprefix("Bearer ")
        request.customer = Customer.objects.filter(name=name).first()
        return get_response(request)
    return middleware
`;
const me = `
from django.http import JsonResponse

def me(request):
    if request.customer is None:
        return JsonResponse({"customer": None}, status=401)
    return JsonResponse({"customer": request.customer.name})
`;

/** The lab loads its own empty `shop/models.py` first. Forget that one, so the given file with `AccessToken` is used. */
const settings = "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.token_auth'], **(__import__('sys').modules.pop('shop.models', None) and {} or {})}";

export default {
  id: 'req-auth',
  steps: [
    {
      kind: 'watch',
      title: 'Who are you, and may you do this?',
      intro: 'A server forgets you after every answer. The next request comes in like a stranger. So how does the site know it is Asha?',
      words: [
        ['Authentication', 'Finding out **who** is asking.'],
        ['Authorization', 'Deciding what that person **may do**.'],
        ['Cookie', 'A small text a site gives to the browser. The browser sends it back with each request to that site, by itself.'],
        ['Session', 'A row on the server that remembers one login. The cookie holds only its key.'],
        ['Token', 'A long random text that stands for a login. Whoever has it counts as that person.'],
      ],
      scenes: [
        { say: 'Asha types her email and password. Django checks them, once. This is authentication: **who are you?**', view: [{ t: 'flow', nodes: [{ name: 'Asha’s browser', icon: 'browser' }, { name: 'Django', icon: 'server', note: 'password is right' }], move: { from: 0, to: 1, label: 'email + password' } }] },
        { button: 'Django remembers', say: 'Django writes a session row, and gives the browser a cookie with the key. The key is only a random text. It says nothing by itself, but Django can look it up in its table.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s browser', icon: 'browser', note: 'cookie: k7f2x9' }, { name: 'Django', icon: 'server' }], move: { from: 1, to: 0, label: 'cookie: k7f2x9' } }, { t: 'table', name: 'session', cols: ['key', 'who', 'ends'], rows: [{ cells: ['k7f2x9', 'Asha', 'in 2 weeks'], tone: 'new' }] }] },
        { button: 'The next request', say: 'From now on the browser adds the cookie **by itself**. Django looks up the key and knows it is Asha. No password needed.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s browser', icon: 'browser' }, { name: 'Django', icon: 'server', note: 'k7f2x9 is Asha', tone: 'good' }], move: { from: 0, to: 1, label: 'GET + cookie' } }] },
        { button: 'And a phone app?', say: 'Phone apps often use a token instead. The app keeps it, and **your code** puts it in a header on each request. Nothing happens by itself here.', view: [{ t: 'code', lang: 'text', file: 'What the phone sends', text: 'GET /orders/1/\nAuthorization: Bearer 8sXw2kQ...' }] },
        { button: 'Asha asks for order 3', say: 'Order 3 is Ben’s. We know who Asha is. But that is only half the job. Authorization asks: **may she see this one?**', view: [{ t: 'table', name: 'order', cols: ['id', 'customer', 'event'], rows: [{ cells: ['1', 'Asha', 'Folk Night'] }, { cells: ['3', 'Ben', 'Folk Night'], tone: 'drop' }] }] },
        { button: 'Two ways to say no', say: 'The two questions have two answers. The names are confusing, so learn the numbers.', view: [{ t: 'compare', sides: [{ title: '401', tone: 'warn', blocks: [{ t: 'note', text: '**I don’t know who you are.** Log in and try again.' }] }, { title: '403', tone: 'bad', blocks: [{ t: 'note', text: '**I know who you are.** You may not do this.' }] }] }] },
      ],
      moral: 'Ask two questions on every request. **Who is this?** And then: **may this person touch this row?** Most leaks come from forgetting the second one.',
    },
    {
      kind: 'code',
      title: 'Check the token on every request',
      intro: 'This middleware runs before every view. When it is done, each view can read `request.customer`.',
      words: [['Hash', 'A one-way scramble. The same text always gives the same result, but you can’t turn the result back into the text.']],
      file: 'gigs/middleware.py',
      code: middleware,
      stops: [
        { line: [7, 8], say: 'We never store the token itself, only its hash. If somebody steals a copy of the table, they get hashes. A hash does not log you in.', show: 'hash_token("asha-secret") = "6af1694d79..."' },
        { line: 13, say: 'Start with “nobody”. Now `request.customer` always exists, and views can ask `if request.customer is None`.', show: 'request.customer = None' },
        { line: [14, 16], say: 'Read the header. It looks like `Bearer asha-secret`. “Bearer” means: whoever carries this token gets in. We cut that word off.', show: 'token = "asha-secret"' },
        { line: [17, 18], say: 'Hash what came in, and look for that hash. The same token always gives the same hash, so we can still find the row.' },
        { line: 19, say: 'Skip tokens that are too old. A token on a lost phone should not work for ever.' },
        { line: [21, 22], say: 'Found a row? Then we know who this is. If not, `request.customer` stays `None`.', show: 'request.customer = Asha' },
        { line: 23, say: 'Go on in **both** cases. Some pages are open to everybody, like the list of events. Each view decides if it needs a customer.' },
      ],
      lab: {
        file: 'gigs/middleware.py',
        django: true,
        hidden: { 'shop/models.py': models, 'gigs/views.py': me, 'config/urls.py': 'from django.urls import path\nfrom gigs.views import me\n\nurlpatterns = [path("me/", me)]\n' },
        settings,
        demo: `
from datetime import timedelta
from gigs.models import Customer

asha = Customer.objects.get(name="Asha")
for text, days in [("asha-secret", 30), ("old-secret", -1)]:
    ends = timezone.now() + timedelta(days=days)
    AccessToken.objects.create(customer=asha, token_hash=hash_token(text), expires_at=ends)

for token in ["asha-secret", "old-secret", "a-guess"]:
    response = client.get("/me/", headers={"Authorization": f"Bearer {token}"})
    print(token, "->", response.status_code, response.json()["customer"])
`,
      },
      output: 'asha-secret -> 200 Asha\nold-secret -> 401 None\na-guess -> 401 None',
      more: [
        { title: 'The table behind it', text: 'One row for each login. `unique=True` also makes the lookup fast. To log somebody out, delete the row.', code: models.trim() },
        { title: 'Django has its own login, too', text: 'For websites, use what Django gives you. `login()` makes the session and the cookie. Its `AuthenticationMiddleware` then sets `request.user` on every request, the same way we set `request.customer`. If nobody is logged in, `request.user.is_authenticated` is `False`.', code: 'from django.contrib.auth import authenticate, login\n\nuser = authenticate(\n    request, username=name, password=password)\nif user is not None:\n    login(request, user)' },
        { title: 'Passwords need a slower hash', text: 'People choose passwords that can be guessed. So Django hashes them with a method that is slow on purpose, and mixes in some random text for each user. You never write that yourself: use `user.set_password(...)` and `user.check_password(...)`. Our token is long and random, so nobody can guess it, and a fast hash is fine.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'All of these are about the middleware you just read.',
      questions: [
        { ask: 'Somebody steals a copy of the `AccessToken` table. Can they log in as Asha?', options: [
          { text: 'Yes, they send the hash as the token', why: 'The server hashes whatever comes in. The hash of a hash is something else, so no row is found.' },
          { text: 'No, they have hashes and not the tokens', right: true, why: 'The real token is only on Asha’s phone. That is why we never store it, not even “for debugging”.' },
          { text: 'Yes, they turn the hash back into the token', why: 'A hash only goes one way. They could guess tokens and hash each guess, but a long random one is too hard to guess.' },
        ] },
        { ask: 'A request comes in with a token that ended yesterday. What does this **middleware** do?', options: [
          { text: 'It lets the request in, as “nobody”', right: true, why: '`request.customer` stays `None`. The view must say 401 if it needs a customer. So a view that forgets to check is open to everybody.' },
          { text: 'It answers 401, and the view never runs', why: 'It could be written like that. But look at the last lines: it always calls `get_response`.' },
          { text: 'It makes the token last longer', why: 'Nothing here changes the row. It only reads it.' },
        ] },
        { ask: 'Ben is logged in. He opens a page that is only for staff. Which status fits?', options: [
          { text: '401', why: 'That means “I don’t know who you are”. We do know: it is Ben. Logging in again would not help him.' },
          { text: '403', right: true, why: 'We know who he is, and the answer is no.' },
          { text: '400', why: 'That is for a request that is written wrong. His request is fine, he is not allowed.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Make a token when somebody logs in',
      intro: 'Asha’s password was right. Now make a token for her phone. `secrets.token_urlsafe(32)` gives a long random text that nobody can guess. It should work for 30 days.',
      template: login.replace('token_hash=hash_token(token)', 'token_hash={{1}}').replace('timezone.now() + ', 'timezone.now() {{2}} ').replace('return token', 'return {{3}}'),
      gaps: [
        { answer: 'hash_token(token)', hint: 'Don’t store the token itself. Which function from the last step scrambles it?', wrong: 'token', tips: [[/^token$/, 'Then a stolen copy of the table would open every account. Store the hash.'], [/^hash_token$/, 'Call it, and give it the token.']] },
        { answer: '+', hint: 'The end is 30 days **after** now.', wrong: '-', tips: [[/^-$/, 'That is 30 days ago. The token would be too old from the start.']] },
        { answer: 'token', hint: 'What does the phone need to send next time?', wrong: 'hash_token(token)', tips: [[/hash/, 'The server hashes what the phone sends. So the phone needs the real token.']] },
      ],
      lab: {
        file: 'gigs/login.py',
        django: true,
        given: { 'gigs/middleware.py': middleware, 'shop/models.py': models },
        hidden: { 'gigs/views.py': me, 'config/urls.py': 'from django.urls import path\nfrom gigs.views import me\n\nurlpatterns = [path("me/", me)]\n' },
        settings,
        demo: `
from gigs.models import Customer

token = make_token(Customer.objects.get(name="Asha"))
print("The phone keeps:", token)
show(AccessToken.objects.all(), "What the database keeps")
show(client.get("/me/", headers={"Authorization": f"Bearer {token}"}), "GET /me/ with the token")
`,
      },
      checks: `
def asha():
    from gigs.models import Customer
    return Customer.objects.get(name="Asha")

@check("The token logs Asha in")
def _():
    token = make_token(asha())
    response = client.get("/me/", headers={"Authorization": f"Bearer {token}"})
    eq(response.json()["customer"], "Asha", "The phone sent what you returned.")

@check("The database does not hold the token itself")
def _():
    token = make_token(asha())
    ok(not AccessToken.objects.filter(token_hash=token).exists(), "The real token is in the table. Store only its hash.")

@check("It ends in about 30 days")
def _():
    make_token(asha())
    left = AccessToken.objects.get().expires_at - timezone.now()
    eq(round(left.total_seconds() / 86400), 30, "Days until it ends:")
`,
      done: 'The phone gets the real token, one time. The database keeps only the hash. If Asha loses it, she logs in again and gets a new one.',
    },
    {
      kind: 'write',
      title: 'Only your own orders',
      intro: 'The app calls this view to cancel an order. Right now, anybody can cancel any order by changing the number in the URL. Fix it.',
      words: [['IDOR', 'Short for “insecure direct object reference”: you change an id in the URL, and get a row that is not yours.']],
      starter: `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_POST
from gigs.models import Order


@require_POST
def cancel_order(request, order_id):
    # Nobody logged in (request.customer is None): 401
    # Not their order, or no such order: 404
    # Their own order: cancel it
    order = get_object_or_404(Order, pk=order_id)
    order.status = "cancelled"
    order.save(update_fields=["status"])
    return JsonResponse({"status": order.status})
`,
      answer: `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_POST
from gigs.models import Order


@require_POST
def cancel_order(request, order_id):
    if request.customer is None:
        return JsonResponse({"error": "Log in first"}, status=401)
    order = get_object_or_404(
        Order, pk=order_id, customer=request.customer)
    order.status = "cancelled"
    order.save(update_fields=["status"])
    return JsonResponse({"status": order.status})
`,
      hints: ['You need two checks. First: is there a customer at all? Second: is this order theirs?', 'The first one is an `if` that returns a `JsonResponse` with `status=401`.', 'For the second, `get_object_or_404` takes more than one rule. Ask for an order with this id **and** this customer: `get_object_or_404(Order, pk=order_id, customer=request.customer)`.'],
      tips: [[/request\.user/, 'In this project the middleware sets `request.customer`. `request.user` is for staff who use the admin.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs.views import cancel_order\n\nurlpatterns = [\n    path("orders/<int:order_id>/cancel/", cancel_order),\n]\n', 'gigs/middleware.py': standIn },
        settings,
        demo: `
asha = {"Authorization": "Bearer Asha"}
print("Asha cancels order 1 (hers):", client.post("/orders/1/cancel/", headers=asha).status_code)
print("Asha cancels order 3 (Ben’s):", client.post("/orders/3/cancel/", headers=asha).status_code)
print("A stranger cancels order 2:", client.post("/orders/2/cancel/").status_code)
from gigs.models import Order
show(Order.objects.filter(pk__in=[1, 2, 3]).values("id", "customer_id", "status"), "The orders afterwards")
`,
      },
      checks: `
def cancel(order_id, name=None):
    headers = {"Authorization": f"Bearer {name}"} if name else {}
    return client.post(f"/orders/{order_id}/cancel/", headers=headers)

def status_of(order_id):
    from gigs.models import Order
    return Order.objects.get(pk=order_id).status

@check("Asha can cancel her own order")
def _():
    eq(cancel(1, "Asha").status_code, 200)
    eq(status_of(1), "cancelled")

@check("Asha can’t cancel Ben’s order")
def _():
    response = cancel(3, "Asha")
    eq(status_of(3), "pending", "Asha cancelled order 3, and that is Ben’s. Look for an order that is hers.")
    ok(response.status_code in (403, 404), f"The order is safe, but the answer was {response.status_code}. Send 404.")

@check("Without a login the answer is 401")
def _():
    response = cancel(1)
    eq(status_of(1), "paid", "Nobody was logged in, but order 1 is now cancelled.")
    eq(response.status_code, 401)

@check("An order that does not exist gives 404")
def _():
    eq(cancel(999, "Asha").status_code, 404)
`,
      wrong: [
        { code: 'from django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef cancel_order(request, order_id):\n    if request.customer is None:\n        return JsonResponse({"error": "Log in first"}, status=401)\n    order = get_object_or_404(Order, pk=order_id)\n    order.status = "cancelled"\n    order.save(update_fields=["status"])\n    return JsonResponse({"status": order.status})\n', why: 'checks the login, but not the owner' },
        { code: 'from django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef cancel_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id, customer=request.customer)\n    order.status = "cancelled"\n    order.save(update_fields=["status"])\n    return JsonResponse({"status": order.status})\n', why: 'a stranger gets 404, so the app never shows the login page' },
        { code: 'from django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef cancel_order(request, order_id):\n    if request.customer is None:\n        return JsonResponse({"error": "Log in first"}, status=401)\n    order = get_object_or_404(Order, pk=order_id)\n    order.status = "cancelled"\n    order.save(update_fields=["status"])\n    if order.customer_id != request.customer.id:\n        return JsonResponse({"error": "Not yours"}, status=403)\n    return JsonResponse({"status": order.status})\n', why: 'checks the owner after the change' },
      ],
      alsoRight: [
        'from django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef cancel_order(request, order_id):\n    if not request.customer:\n        return JsonResponse({"error": "Log in first"}, status=401)\n    order = get_object_or_404(Order, pk=order_id)\n    if order.customer_id != request.customer.id:\n        return JsonResponse({"error": "No such order"}, status=404)\n    order.status = Order.Status.CANCELLED\n    order.save()\n    return JsonResponse({"status": order.status})\n',
        'from django.http import JsonResponse\nfrom gigs.models import Order\n\n\ndef cancel_order(request, order_id):\n    if request.customer is None:\n        return JsonResponse({"error": "Log in first"}, status=401)\n    order = request.customer.orders.filter(pk=order_id).first()\n    if order is None:\n        return JsonResponse({"error": "No such order"}, status=404)\n    order.status = "cancelled"\n    order.save(update_fields=["status"])\n    return JsonResponse({"status": order.status})\n',
      ],
      done: 'Put the owner **into the query**, and somebody else’s order is never even loaded. We answer 404 and not 403, so a stranger can’t find out which order numbers exist.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The phone team asked for an easier way to test. An agent made this small change to the login check.',
      pr: 'Let test tools pick a customer',
      claim: 'Testers can send `X-Customer-Id` and skip the login. The normal token still works as before.',
      file: 'gigs/middleware.py',
      diff: `
 def token_auth(get_response):
     def middleware(request):
-        request.customer = customer_from_token(request)
+        request.customer = (
+            customer_from_token(request)
+            or customer_from_header(request)
+        )
         return get_response(request)
     return middleware
+
+
+def customer_from_header(request):
+    pk = request.headers.get("X-Customer-Id")
+    return Customer.objects.filter(pk=pk).first()
`,
      bug: [6, 12, 13, 14],
      found: 'Anybody can write any header. `X-Customer-Id: 2` turns a stranger into Ben, with no password and no token.',
      miss: 'That line does its job. Look at each way to become a customer, and ask: could a stranger type this?',
      questions: [
        { ask: 'What does a stranger need to see all of Ben’s orders?', options: [
          { text: 'Ben’s password', why: 'The new way in never asks for a password.' },
          { text: 'A small number, like 2', right: true, why: 'Ids go 1, 2, 3. They can try them all, and read every customer’s orders in a few minutes.' },
          { text: 'A copy of the test tool', why: 'One line in a terminal is enough. A header is only text in the request.' },
        ] },
        { ask: 'What is a safe way to help the testers?', options: [
          { text: 'Give the header a secret name', why: 'Names leak: they are in the code, in logs and in the app. A name is not a lock.' },
          { text: 'Tell the testers to keep it to themselves', why: 'The door is open for everybody, also for people who never talked to the testers.' },
          { text: 'Make real tokens for test customers', right: true, why: 'Then they go through the same check as everybody else. And you test the real login at the same time.' },
        ] },
      ],
      ask: 'Which part of this request proves who is asking, and could a stranger type it?',
    },
  ],
  simulated: 'The tokens and customers are made up, and Django’s test client plays the phone. The middleware, the hashing and the checks really run.',
  sources: [
    { label: 'Django 5.2: how to use sessions', url: 'https://docs.djangoproject.com/en/5.2/topics/http/sessions/' },
    { label: 'Django 5.2: how Django stores passwords', url: 'https://docs.djangoproject.com/en/5.2/topics/auth/passwords/#how-django-stores-passwords' },
    { label: 'Python 3.12: secrets', url: 'https://docs.python.org/3.12/library/secrets.html#generating-tokens' },
    { label: 'MDN: 401 and how it differs from 403', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401' },
    { label: 'MDN: insecure direct object reference', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/IDOR' },
  ],
} satisfies Lesson;
