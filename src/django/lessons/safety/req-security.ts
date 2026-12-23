import type { Lesson } from '../../types';

const comment = 'Great show! <script>alert("hi")</script>';
const asBen = `
from gigs.models import Customer

# Practice only: everybody who comes in is Ben.
def always_ben(get_response):
    def middleware(request):
        request.customer = Customer.objects.get(name="Ben")
        return get_response(request)
    return middleware
`;

export default {
  id: 'req-security',
  steps: [
    {
      kind: 'watch',
      title: 'A comment that runs as code',
      intro: 'People can leave a comment under a show. Ben does not write only words. He adds a bit of HTML, to see what happens.',
      words: [['XSS', 'Short for “cross-site scripting”. Somebody gets their own script into **your** page, and it runs for the people who visit it.']],
      scenes: [
        { say: 'This is Ben’s comment. His script is harmless, it only says “hi”. A bad person would write something else there.', view: [{ t: 'code', lang: 'text', file: 'What Ben typed', text: comment.replace(' <', '\n<') }] },
        { button: 'Show it with mark_safe', say: 'Somebody wanted bold text in comments, and used `mark_safe`. It tells Django: “I trust this text, put it in the page as it is”.', view: [{ t: 'code', file: 'gigs/pages.py', text: 'html = mark_safe(\n    f"<p>{comment.text}</p>")', on: [1, 2] }] },
        { button: 'Asha opens the page', say: 'Now the script is a real part of your page. It runs in Asha’s browser, on your site, **as Asha**. It could read her orders, or buy tickets for her.', view: [{ t: 'screen', title: 'Folk Night: comments', kind: 'error', lines: ['Great show!', 'A window pops up: hi'] }] },
        { button: 'The normal way', say: 'A template is an HTML file that Django fills in. Without `mark_safe`, it changes the special signs: `<` becomes `&lt;`. The browser shows the letters, and runs nothing.', view: [{ t: 'code', lang: 'text', file: 'What Django sends', text: 'Great show!\n&lt;script&gt;alert(&quot;hi&quot;)\n&lt;/script&gt;' }, { t: 'screen', title: 'Folk Night: comments', kind: 'message', lines: [comment] }] },
        { button: 'You know this from React', say: 'React does the same when you write `{comment.text}`. And both have one way to turn it off. When you see one of these in a PR, ask: **who typed this text?**', view: [{ t: 'compare', sides: [{ title: 'Safe by itself', tone: 'good', blocks: [{ t: 'note', text: 'React: `{text}`' }, { t: 'note', text: 'Django: `format_html("<p>{}</p>", text)`' }] }, { title: 'You turned it off', tone: 'bad', blocks: [{ t: 'note', text: 'React: `dangerouslySetInnerHTML`' }, { t: 'note', text: 'Django: `mark_safe`' }] }] }] },
      ],
      moral: 'Almost every security hole has the same shape: **something a stranger typed gets more power than plain text should have.** You will see it again and again on this page.',
    },
    {
      kind: 'code',
      title: 'Take the fields you want, one by one',
      intro: 'Making a row straight from the request is short and looks clever. Look at the last lines first: that is what agents love to write.',
      words: [['Mass assignment', 'Copying **all** the fields of a request into a row. The sender can then set fields you never meant to open.']],
      file: 'gigs/views.py',
      code: `
import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from gigs.models import Event, Order


def create_order(request):
    data = json.loads(request.body)
    event = get_object_or_404(
        Event, pk=data["event_id"], is_published=True)
    order = Order.objects.create(
        customer=request.customer,
        event=event,
        quantity=data["quantity"],
    )
    return JsonResponse(
        {"id": order.id, "status": order.status}, status=201)


# The short version. Don't do this:
#     data = json.loads(request.body)
#     order = Order.objects.create(**data)
`,
      js: `
// The same hole in JavaScript
await db.orders.create({ ...req.body });

// Safe: name the fields you take
const { eventId, quantity } = req.body;
await db.orders.create({
  customerId: me.id,
  eventId,
  quantity,
});
`,
      stops: [
        { line: [21, 23], js: 2, say: 'The short version. `**data` turns every key in the request into a field of the order. So a request with `"status": "paid"` makes an order that is paid. Nobody paid.', show: 'body = {"event_id": 1, "quantity": 2, "status": "paid"}' },
        { line: 13, js: 7, say: 'Now the safe version. **Who** buys comes from the login. It never comes from the body, or people could order in somebody else’s name.' },
        { line: [10, 11], js: [5, 8], say: 'Which event? The person may choose, but only from events that are on sale. The secret show stays secret.' },
        { line: 15, js: 9, say: 'How many? Also their choice. (Check it first, like in the lesson about input. We leave that out here to keep it short.)' },
        { line: [12, 16], js: [6, 10], say: '`status` is not in this list. So it gets its default, `pending`, whatever the request says.' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        hidden: { 'gigs/middleware.py': asBen, 'config/urls.py': 'from django.urls import path\nfrom gigs.views import create_order\n\nurlpatterns = [path("orders/", create_order)]\n' },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.always_ben']}",
        demo: `
body = {"event_id": 1, "quantity": 2, "status": "paid", "customer_id": 1}

short = Order.objects.create(**body)
print("Short version:", short.status, "for", short.customer)

response = client.post("/orders/", body, content_type="application/json")
order = Order.objects.get(pk=response.json()["id"])
print("Safe version:", order.status, "for", order.customer)
`,
      },
      output: 'Short version: paid for Asha\nSafe version: pending for Ben',
      more: [{ title: 'Forms and serializers can have this hole too', text: 'A form that is built from a model can take all its fields with `fields = "__all__"`. The day somebody adds `is_vip` to the model, everybody can set it. Write the list of fields yourself.' }, { title: 'A second lock against XSS', text: 'You can also tell the browser which scripts it may run at all. That is called a Content Security Policy. Django 6.0 and newer have it built in. With 5.2 you add the header yourself, or use a package. It helps when a `mark_safe` slips through, but it does not replace escaping.' }],
    },
    {
      kind: 'guess',
      title: 'Three more holes, one question each',
      questions: [
        { ask: 'Somebody commits the payment key to GitHub. A minute later they delete the line and commit again. Is it fine now?', options: [
          { text: 'Yes, the key is gone from the code', why: 'It is gone from the newest version. The old commit is still there, and everybody with the repo can open it.' },
          { text: 'No, they must make a new key', right: true, why: 'Git keeps every version. Treat the key as stolen: turn it off, and make a new one. Then keep it in an environment variable.' },
          { text: 'Yes, if the repo is private', why: 'Copies are on many laptops and in other tools by now. And private repos do get opened up later.' },
        ] },
        { ask: 'Bands can paste a link to their picture, and **your server** downloads it. Somebody pastes `http://localhost:9000/admin`. What can go wrong?', options: [
          { text: 'Nothing, that page is not on the internet', why: 'Not for the outside world. But your server is inside, and it is the one that opens the link.' },
          { text: 'The picture will be too big', why: 'Also worth a limit, but there is a bigger problem here.' },
          { text: 'Your server opens a page only it can reach', right: true, why: 'This is called SSRF, server-side request forgery. Only allow https links to hosts you know, and never fetch addresses inside your own network. Don’t follow redirects either: a good address can send you on to a bad one.' },
        ] },
        { ask: 'The live site runs with `DEBUG = True`. A page crashes. What does a visitor see?', options: [
          { text: 'Pieces of your code, variables and settings', right: true, why: 'The yellow error page is made for you, the developer. For an attacker it is full of hints.' },
          { text: 'A short text: “Server Error (500)”', why: 'That is what they get with `DEBUG = False`. So that is what you want.' },
          { text: 'The Django admin', why: 'The admin has its own login. But the debug page does show a lot about your code.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Get the live settings right',
      intro: 'Django can check your settings for you: `python manage.py check --deploy`. The lab runs that check on this file. Fill the gaps, and watch the list of warnings get shorter.',
      template: `
import os

DEBUG = {{1}}
SECRET_KEY = os.{{2}}["SECRET_KEY"]

# Which names may this site be opened with?
ALLOWED_HOSTS = [{{3}}]

# Send the login cookie only over https
SESSION_COOKIE_SECURE = {{4}}
CSRF_COOKIE_SECURE = True

# Send people from http to https
SECURE_SSL_REDIRECT = True
`,
      gaps: [
        { answer: 'False', hint: 'What should a stranger see when a page crashes? As little as possible.', wrong: 'True', tips: [[/^false$/, 'Python writes it with a capital F.'], [/^["']/, 'No quotes. The text "False" is not empty, so Python counts it as true!']] },
        { answer: 'environ', hint: 'The dict in `os` with all environment variables.', wrong: 'env', tips: [[/^(env|environment)$/, 'Python calls it `environ`.']] },
        { answer: '"tickets.example"', hint: 'The site lives at tickets.example. Write that name as text.', wrong: '"*"', tips: [[/\*/, 'A star means “any name”. Then the check on the name is off.'], [/^[^"']/, 'The name is text, so put it in quotes.'], [/https?:/, 'Only the name, without `https://`.']] },
        { answer: 'True', hint: 'Over plain http, people on the same wifi could read the cookie.', wrong: 'False', tips: [[/^true$/, 'Python writes it with a capital T.']] },
      ],
      lab: {
        file: 'config/live.py',
        django: true,
        settings: "{'MIDDLEWARE': ['django.middleware.security.SecurityMiddleware', *MIDDLEWARE, 'django.middleware.csrf.CsrfViewMiddleware', 'django.middleware.clickjacking.XFrameOptionsMiddleware'], 'SECRET_KEY': __import__('os').environ.setdefault('SECRET_KEY', 'practice-9f3k2m7q1x8v5b0n4c6z-w2e4r6t8y1u3i5o7p9a-only-here')}",
        demo: `
from django.core import checks
from django.test import override_settings

mine = {name: value for name, value in globals().items() if name.isupper()}
with override_settings(**mine):
    warnings = checks.run_checks(include_deployment_checks=True)
print(len(warnings), "warning(s) from check --deploy")
for warning in warnings:
    print("-", warning.id, warning.msg.split(". ")[0])
`,
      },
      checks: `
def warnings():
    from django.core import checks
    from django.test import override_settings
    names = ["DEBUG", "SECRET_KEY", "ALLOWED_HOSTS", "SESSION_COOKIE_SECURE", "CSRF_COOKIE_SECURE", "SECURE_SSL_REDIRECT"]
    with override_settings(**{name: getattr(module, name) for name in names}):
        return {w.id for w in checks.run_checks(include_deployment_checks=True)}

@check("Visitors don’t see the debug page")
def _():
    ok(DEBUG is False, "DEBUG must be False on the live site.")

@check("The secret key comes from the environment")
def _():
    eq(SECRET_KEY, os.environ["SECRET_KEY"])

@check("The site only answers to its own name")
def _():
    eq(list(ALLOWED_HOSTS), ["tickets.example"])

@check("The login cookie only travels over https")
def _():
    ok(SESSION_COOKIE_SECURE is True, "Set it to True.")

@check("Django’s own check finds no big problem")
def _():
    left = warnings() - {"security.W004"}
    ok(not left, f"Django still warns about {sorted(left)}.")
`,
      done: 'One warning is left, about HSTS. That setting tells browsers “only ever use https here”, and they remember it. Read about it before you turn it on, because you can’t quickly take it back. And if another server in front of Django handles https, `SECURE_SSL_REDIRECT` can send people round in circles. Then you also need `SECURE_PROXY_SSL_HEADER`.',
    },
    {
      kind: 'write',
      title: 'Find three holes and close them',
      words: [['setattr', '`setattr(order, "status", "paid")` does the same as `order.status = "paid"`. But the name of the field is a text here, so it can come from anywhere.']],
      intro: 'You are Ben (`request.customer`). An agent wrote these two views. They work. But Ben can read other people’s orders, change their orders, and mark his own as paid. Rewrite both.',
      starter: `
import json
from django.db import connection
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from gigs.models import Order


def my_orders(request):
    status = request.GET.get("status", "paid")
    sql = f"""SELECT id FROM gigs_order
        WHERE customer_id = {request.customer.id}
        AND status = '{status}' ORDER BY id"""
    with connection.cursor() as cursor:
        cursor.execute(sql)
        ids = [row[0] for row in cursor.fetchall()]
    return JsonResponse({"ids": ids})


def change_order(request, order_id):
    # People may change the quantity, and nothing else.
    order = get_object_or_404(Order, pk=order_id)
    for name, value in json.loads(request.body).items():
        setattr(order, name, value)
    order.save()
    return JsonResponse({"quantity": order.quantity})
`,
      answer: `
import json
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from gigs.models import Order


def my_orders(request):
    status = request.GET.get("status", "paid")
    orders = Order.objects.filter(
        customer=request.customer, status=status).order_by("id")
    return JsonResponse({"ids": [order.id for order in orders]})


def change_order(request, order_id):
    order = get_object_or_404(
        Order, pk=order_id, customer=request.customer)
    data = json.loads(request.body)
    order.quantity = data["quantity"]
    order.save(update_fields=["quantity"])
    return JsonResponse({"quantity": order.quantity})
`,
      hints: ['Hole 1: `status` goes straight into the SQL text. Use the ORM, or give the value to `cursor.execute` separately, with `%s` in the SQL.', 'Hole 2: `change_order` never asks whose order it is. Add the customer to `get_object_or_404`.', 'Hole 3: `setattr(order, name, value)` sets field `name` on the order, and the sender picks the name. Take out the loop, and set only `order.quantity`.'],
      tips: [[/f"""\s*SELECT|f"SELECT/, 'The SQL is still an f-string, so what people type becomes part of the SQL.'], [/request\.user/, 'In this project the login gives you `request.customer`.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs.views import change_order, my_orders\n\nurlpatterns = [\n    path("orders/", my_orders),\n    path("orders/<int:order_id>/", change_order),\n]\n' },
        hidden: { 'gigs/middleware.py': asBen },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.always_ben']}",
        demo: `
print("Ben’s paid orders:", client.get("/orders/").json()["ids"])
trick = "' OR '1'='1"
print("With a trick in the status:", client.get("/orders/", {"status": trick}).json()["ids"])
client.post("/orders/3/", {"quantity": 2, "status": "paid"}, content_type="application/json")
show(Order.objects.filter(pk=3).values("id", "customer_id", "quantity", "status"), "Ben’s order 3, after he sent status=paid")
`,
      },
      checks: `
def change(order_id, **body):
    return client.post(f"/orders/{order_id}/", body, content_type="application/json")

def fresh(order_id):
    from gigs.models import Order
    return Order.objects.get(pk=order_id)

@check("Ben sees his own orders")
def _():
    eq(client.get("/orders/").json()["ids"], [4, 7])
    eq(client.get("/orders/", {"status": "pending"}).json()["ids"], [3])

@check("A trick in the status shows nothing extra")
def _():
    trick = "' OR '1'='1"
    ids = client.get("/orders/", {"status": trick}).json()["ids"]
    ok(set(ids) <= {3, 4, 7}, f"Ben typed {trick} and got orders {ids}. Some of them are not his. The text became part of the SQL.")
    eq(ids, [], "No order has that status.")

@check("Ben can change how many tickets he wants")
def _():
    eq(change(3, quantity=2).status_code, 200)
    eq(fresh(3).quantity, 2)

@check("Ben can’t mark his order as paid, give it away or swap the show")
def _():
    change(3, quantity=2, status="paid", customer_id=1, event_id=2)
    eq(fresh(3).status, "pending", "Ben sent status=paid, and now his order is paid. Set only the quantity.")
    eq(fresh(3).customer_id, 2)
    eq(fresh(3).event_id, 1, "Ben sent event_id=2, and got a seat at another show. Name the one field he may change.")

@check("Ben can’t change Asha’s order")
def _():
    response = change(1, quantity=9)
    eq(fresh(1).quantity, 2, "Ben changed order 1, and that is Asha’s. Look for an order that is his.")
    ok(response.status_code in (403, 404), f"The answer was {response.status_code}. Send 404.")
`,
      wrong: [
        { code: 'import json\nfrom django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    orders = Order.objects.filter(customer=request.customer, status=status).order_by("id")\n    return JsonResponse({"ids": [order.id for order in orders]})\n\n\ndef change_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id, customer=request.customer)\n    for name, value in json.loads(request.body).items():\n        setattr(order, name, value)\n    order.save()\n    return JsonResponse({"quantity": order.quantity})\n', why: 'the sender still picks which fields change' },
        { code: 'import json\nfrom django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    orders = Order.objects.filter(customer=request.customer, status=status).order_by("id")\n    return JsonResponse({"ids": [order.id for order in orders]})\n\n\ndef change_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id)\n    order.quantity = json.loads(request.body)["quantity"]\n    order.save(update_fields=["quantity"])\n    return JsonResponse({"quantity": order.quantity})\n', why: 'never asks whose order it is' },
        { code: 'import json\nfrom django.db import connection\nfrom django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    sql = f"SELECT id FROM gigs_order WHERE customer_id = {request.customer.id} AND status = \'{status}\' ORDER BY id"\n    with connection.cursor() as cursor:\n        cursor.execute(sql)\n        ids = [row[0] for row in cursor.fetchall()]\n    return JsonResponse({"ids": ids})\n\n\ndef change_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id, customer=request.customer)\n    order.quantity = json.loads(request.body)["quantity"]\n    order.save(update_fields=["quantity"])\n    return JsonResponse({"quantity": order.quantity})\n', why: 'the SQL is still glued together' },
        { code: 'import json\nfrom django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    orders = Order.objects.filter(customer=request.customer, status=status).order_by("id")\n    return JsonResponse({"ids": [order.id for order in orders]})\n\n\ndef change_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id, customer=request.customer)\n    for name, value in json.loads(request.body).items():\n        if name not in ("status", "customer_id"):\n            setattr(order, name, value)\n    order.save()\n    return JsonResponse({"quantity": order.quantity})\n', why: 'a list of forbidden fields always misses one' },
      ],
      alsoRight: [
        'import json\nfrom django.db import connection\nfrom django.http import JsonResponse\nfrom django.shortcuts import get_object_or_404\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    sql = """SELECT id FROM gigs_order\n        WHERE customer_id = %s AND status = %s ORDER BY id"""\n    with connection.cursor() as cursor:\n        cursor.execute(sql, [request.customer.id, status])\n        ids = [row[0] for row in cursor.fetchall()]\n    return JsonResponse({"ids": ids})\n\n\ndef change_order(request, order_id):\n    order = get_object_or_404(Order, pk=order_id)\n    if order.customer_id != request.customer.id:\n        return JsonResponse({"error": "Not yours"}, status=403)\n    data = json.loads(request.body)\n    for name in ["quantity"]:\n        if name in data:\n            setattr(order, name, data[name])\n    order.save()\n    return JsonResponse({"quantity": order.quantity})\n',
        'import json\nfrom django.http import JsonResponse\nfrom gigs.models import Order\n\n\ndef my_orders(request):\n    status = request.GET.get("status", "paid")\n    ids = request.customer.orders.filter(status=status).order_by("id").values_list("id", flat=True)\n    return JsonResponse({"ids": list(ids)})\n\n\ndef change_order(request, order_id):\n    quantity = json.loads(request.body)["quantity"]\n    changed = Order.objects.filter(pk=order_id, customer=request.customer).update(quantity=quantity)\n    if not changed:\n        return JsonResponse({"error": "No such order"}, status=404)\n    return JsonResponse({"quantity": quantity})\n',
      ],
      done: 'SQL injection, IDOR and mass assignment, all closed. And the code got shorter, not longer. Safe code is often the simpler code.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'After the login, people always land on the list of events. They want to go back to the page they came from.',
      pr: 'Go back to the last page after login',
      claim: 'The login page gets a `next` value, like `/login/?next=/orders/`. After the login we send people there.',
      file: 'gigs/views.py',
      diff: `
 def log_in(request):
     user = authenticate(
         request,
         username=request.POST.get("name"),
         password=request.POST.get("password"),
     )
     if user is None:
         return JsonResponse({"error": "Try again"}, status=401)
     login(request, user)
-    return redirect("/events/")
+    return redirect(request.GET.get("next") or "/events/")
`,
      bug: [11],
      found: 'The link decides where people go, and it can be **any** site. This hole is called an open redirect.',
      miss: 'That line is fine. Which value here was typed by somebody else, and what gets done with it?',
      questions: [
        { ask: 'Asha gets an email with a link to your real login page. It ends in `?next=https://tickets-example.evil.example/`. What happens?', options: [
          { text: 'Her login fails, the address is strange', why: 'The login itself works as always. Nothing here looks at the address.' },
          { text: 'She logs in on your site and lands on a copy of it', right: true, why: 'She checked the address before typing, and it was right. The copy says “wrong password, try again”, and this time it keeps what she types.' },
          { text: 'Django blocks links to other sites', why: '`redirect` goes wherever you tell it. It has good uses for other sites, so Django does not stop you.' },
        ] },
        { ask: 'An agent offers three fixes. Which one is right?', options: [
          { text: 'Check that `next` starts with a slash', why: 'Close, but `//evil.example` starts with a slash too. Browsers read that as another **site**.' },
          { text: 'Check that `next` contains tickets.example', why: '`https://evil.example/?tickets.example` contains it as well.' },
          { text: 'Use Django’s `url_has_allowed_host_and_scheme`', right: true, why: 'Django’s own login page uses it. You give it the address and the hosts you allow. If it says `False`, go to `/events/`.' },
        ] },
      ],
      ask: 'Does this code go to, or fetch from, an address that somebody else typed?',
    },
    {
      kind: 'review',
      title: 'One more: a helpful log line',
      intro: 'A log is a file where the server writes down what happened. Payments fail sometimes, and nobody knows why. An agent wants to help.',
      pr: 'Log more when a payment fails',
      claim: 'Now we have everything we need to find the problem. No change for customers.',
      file: 'gigs/pay.py',
      diff: `
 def pay(request, order):
     try:
         charge_card(order, json.loads(request.body))
     except PaymentError:
-        logger.exception("Payment failed, order %s", order.id)
+        logger.exception(
+            "Payment failed, order %s: %s %s",
+            order.id, dict(request.headers), request.body)
         return JsonResponse({"error": "Not paid"}, status=402)
     return JsonResponse({"paid": True})
`,
      bug: [6, 7, 8],
      found: 'The headers hold the customer’s login token. The body holds the card details. Now both sit in the log, as plain text.',
      miss: 'Nothing wrong there. What is inside the things that get written down?',
      questions: [
        { ask: 'Who can now log in as this customer?', options: [
          { text: 'Everybody who can read the logs', right: true, why: 'Logs get copied to other tools, and many people can search them. You stored only the **hash** of the token in the database, and now the real one is in a text file.' },
          { text: 'Nobody, the request is already over', why: 'The request is over. The token still works, maybe for weeks.' },
          { text: 'Only the payment company', why: 'They never see this token. It is in your own log.' },
        ] },
        { ask: 'What would you log?', options: [
          { text: 'Nothing, logs are dangerous', why: 'Then nobody can find the problem. The old line was useful and safe.' },
          { text: 'The order id, the request id and the error', right: true, why: 'With those you find everything else in the database. No secrets, no card, no email address.' },
          { text: 'The same, but only the first 100 letters', why: 'A token can easily be in the first 100 letters.' },
        ] },
      ],
      ask: 'If a stranger read this log line, what could they do with it?',
    },
  ],
  simulated: 'In the exercises, everybody who comes in is Ben, so you don’t have to log in. Django, the database and `check --deploy` are real.',
  sources: [
    { label: 'Django 5.2: security in Django', url: 'https://docs.djangoproject.com/en/5.2/topics/security/' },
    { label: 'Django 5.2: deployment checklist', url: 'https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/' },
    { label: 'Django 5.2: format_html and mark_safe', url: 'https://docs.djangoproject.com/en/5.2/ref/utils/#django.utils.html.format_html' },
    { label: 'Django 6.0: built-in Content Security Policy', url: 'https://docs.djangoproject.com/en/6.0/releases/6.0/#content-security-policy-support' },
    { label: 'MDN: server-side request forgery', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/SSRF' },
    { label: 'CWE-601: open redirect', url: 'https://cwe.mitre.org/data/definitions/601.html' },
    { label: 'GitHub: a secret got into your repo', url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository' },
  ],
} satisfies Lesson;
