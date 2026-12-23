import type { Lesson } from '../../types';

const naive = `
data = json.loads(request.body)
count = data["quantity"]
event.seats_left -= count
event.save()
`;

export default {
  id: 'req-validate',
  steps: [
    {
      kind: 'watch',
      title: 'Three requests your app never sends',
      intro: 'This view takes the number of tickets out of the request and trusts it. Your own app always sends a good one. But other things send requests too.',
      words: [['Validate', 'Check that data is there, has the right type and makes sense, **before** you use it.']],
      scenes: [
        { say: 'The normal case. Two tickets, 12 seats become 10. This is the one everybody tests.', view: [{ t: 'code', file: 'The view', text: naive }, { t: 'vars', items: [{ name: 'body', value: '{"quantity": 2}' }, { name: 'seats_left', value: '12 → 10', tone: 'good' }] }] },
        { button: 'Something is missing', say: 'An old version of the app forgets the number. `data["quantity"]` raises a `KeyError`, and the person sees an error 500. It looks like **our** server broke.', view: [{ t: 'vars', items: [{ name: 'body', value: '{}' }, { name: 'result', value: 'KeyError', tone: 'bad' }] }, { t: 'screen', title: 'Oops', kind: 'error', lines: ['Error 500', 'Something went wrong'] }] },
        { button: 'The wrong type', say: 'A form sends the number as text. Python won’t subtract text from a number. Another 500.', view: [{ t: 'vars', items: [{ name: 'body', value: '{"quantity": "2"}' }, { name: 'result', value: 'TypeError', tone: 'bad' }] }] },
        { button: 'A silly number', say: 'Now the worst one. Somebody sends minus 3. There is **no error at all**. The event gets 3 more seats, and you sell tickets for chairs that don’t exist.', view: [{ t: 'vars', items: [{ name: 'body', value: '{"quantity": -3}' }, { name: 'seats_left', value: '12 → 15', tone: 'bad' }] }] },
        { button: 'Check at the door', say: 'With a check in front, all of these get a **400** and a message for the right field. The app can show it next to the box, and the seats stay safe.', view: [{ t: 'vars', items: [{ name: 'body', value: '{"quantity": -3}' }, { name: 'answer', value: '400', tone: 'good' }] }, { t: 'screen', title: 'How many tickets?', kind: 'message', lines: ['-3', 'Choose 1 to 10 tickets.'] }] },
      ],
      moral: 'Anybody can send any body. Ask three things about each value: **is it there, is it the right type, is it a sensible size?**',
    },
    {
      kind: 'code',
      title: 'Check it by hand',
      intro: 'This is plain Python, so you can see every question. The function gives back two things: the clean data, and the errors.',
      file: 'main.py',
      code: `
def clean_order(data):
    if not isinstance(data, dict):
        return None, {"body": "Send a JSON object."}

    errors = {}
    quantity = data.get("quantity")
    if type(quantity) is not int:
        errors["quantity"] = "Send a whole number."
    elif not 1 <= quantity <= 10:
        errors["quantity"] = "Choose 1 to 10 tickets."

    email = data.get("email")
    if not isinstance(email, str) or "@" not in email:
        errors["email"] = "Send an email address."

    if errors:
        return None, errors
    return {"quantity": quantity, "email": email}, None


print(clean_order({"quantity": 2, "email": "a@b.example"}))
print(clean_order({"quantity": True}))
`,
      stops: [
        { line: [2, 3], say: 'JSON can also be a list, a number or `null`. `isinstance(data, dict)` asks: is this a dict? If not, `data.get` would crash, so we stop here.' },
        { line: 6, say: '`get` gives `None` if the key is missing. So “missing” and “wrong type” end up in the same check.', show: 'quantity = 2' },
        { line: [7, 8], say: 'Why not `isinstance(quantity, int)`? A surprise: in Python, `True` **counts as an int**, and it is worth 1. `type(...) is not int` says no to `True` as well.' },
        { line: [9, 10], say: 'Now the size. Python lets you chain it: `1 <= quantity <= 10`. This line stops minus 3, and also a million.' },
        { line: [12, 14], say: 'Collect **all** the errors before you answer. Then the person can fix the whole form in one go, and not one box at a time.' },
        { line: 18, say: 'Build a **new** dict with only the keys you know. If somebody adds `"price": 1` or `"is_admin": true`, it is left behind here.' },
        { line: [21, 22], say: 'The first one is fine. In the second, `True` is refused and the email is missing. Two errors, both reported.' },
      ],
      lab: {},
      output: `
({'quantity': 2, 'email': 'a@b.example'}, None)
(None, {'quantity': 'Send a whole number.', 'email': 'Send an email address.'})
`,
    },
    {
      kind: 'code',
      title: 'Or let a Django form do it',
      intro: 'Django forms were made for web pages. But they are also a good checker for JSON, with less to write.',
      file: 'gigs/views.py',
      code: `
import json

from django import forms
from django.http import JsonResponse


class OrderForm(forms.Form):
    quantity = forms.IntegerField(min_value=1, max_value=10)
    email = forms.EmailField()


def create_order(request):
    try:
        data = json.loads(request.body)
    except ValueError:
        data = None
    if not isinstance(data, dict):
        return JsonResponse({"error": "Send JSON"}, status=400)
    form = OrderForm(data)
    if not form.is_valid():
        errors = form.errors.get_json_data()
        return JsonResponse({"errors": errors}, status=400)
    return JsonResponse(form.cleaned_data, status=201)
`,
      stops: [
        { line: [7, 9], say: 'One line for each value: its type and its limits. It looks like a model, but there is no table. A field must be there, unless you write `required=False`.' },
        { line: [13, 16], say: 'Broken JSON raises an error. It is a kind of `ValueError`, so we catch that one and nothing more.' },
        { line: [17, 18], say: 'A list or a number is not an object with fields. The form would crash on it, so we answer 400 first.' },
        { line: [19, 20], say: 'Give the data to the form. Nothing is checked until you call `is_valid()`. It gives `True` or `False`.', show: 'data = {"quantity": 50, "email": "ben@example.com"}\nform.is_valid() = False' },
        { line: [21, 22], say: '`get_json_data()` turns the errors into plain lists and dicts, one entry for each field.' },
        { line: 23, say: '`cleaned_data` holds the checked values, with the right types. Only your own fields are in there. Extra keys are gone. After this line, never read `data` again.' },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        hidden: { 'config/urls.py': 'from django.urls import path\nfrom gigs.views import create_order\n\nurlpatterns = [path("orders/", create_order)]\n' },
        demo: `
def send(body):
    response = client.post("/orders/", body, content_type="application/json")
    print(response.status_code, response.json())

send({"quantity": 2, "email": "ben@example.com", "price": 1})
send({"quantity": 50, "email": "ben@example.com"})
send("{oops")
`,
      },
      output: `
201 {'quantity': 2, 'email': 'ben@example.com'}
400 {'errors': {'quantity': [{'message': 'Ensure this value is less than or equal to 10.', 'code': 'max_value'}]}}
400 {'error': 'Send JSON'}
`,
      more: [{ title: 'A rule about two fields together', text: 'Write a `clean` method on the form. Call `super().clean()` first, then compare the values in `self.cleaned_data`, and raise `forms.ValidationError("...")` if they don’t fit together.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'A check says `if isinstance(quantity, int)`. The body is `{"quantity": true}`. What happens?', options: [
          { text: 'It is refused, true is not a number', why: 'It feels like that. But in Python, `bool` is a special kind of `int`.' },
          { text: 'It passes, and counts as 1 ticket', right: true, why: '`True` is an int with the value 1. No crash here, only a strange order that nobody meant.' },
          { text: 'It crashes with a TypeError', why: '`isinstance` never complains about the type. It only says yes or no.' },
        ] },
        { ask: 'The **form** gets `{"quantity": "3"}`, so the number is text. What does it do?', options: [
          { text: 'It accepts it, and cleaned_data has the number 3', right: true, why: 'Web pages send everything as text, so forms turn it into the right type. That is why you must use `cleaned_data` and not `data`.' },
          { text: 'It refuses it, because it is not a number', why: 'The hand-made check would. A form is friendlier: it tries to turn the text into a number first.' },
          { text: 'It accepts it, and cleaned_data has the text "3"', why: 'An `IntegerField` always gives you a real int.' },
        ] },
        { ask: 'Your React form already limits the box to 10 tickets. Do you still need the check in Django?', options: [
          { text: 'No, nobody can type more than 10', why: 'Not in your form. But anybody can send a request without your form, with one line in a terminal.' },
          { text: 'Only if the site is open to the public', why: 'A coworker’s script or an old app version can send bad data as well.' },
          { text: 'Yes, the form in the app is only a help', right: true, why: 'The check in React makes the page nice to use. The check on the server is the one that protects you.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Check a review with a form',
      intro: 'After a show, people can leave 1 to 5 stars and a short text of at most 300 letters.',
      template: `
from django import forms


class ReviewForm(forms.Form):
    stars = forms.IntegerField(
        min_value=1, {{1}}=5)
    text = forms.CharField({{2}}=300)


def add_review(data):
    form = ReviewForm(data)
    if not form.{{3}}:
        return 400, sorted(form.errors)
    return 201, form.{{4}}["stars"]
`,
      gaps: [
        { answer: 'max_value', hint: 'The partner of `min_value`.', wrong: 'max_length', tips: [[/^max$/, 'Use the long name, like `min_value` next to it.'], [/length/, 'Length is for text. This is a number.']] },
        { answer: 'max_length', hint: 'For text you limit how **long** it is. A model field uses the same name.', wrong: 'max_value', tips: [[/value/, 'That is for numbers. How do you limit the length of a text?']] },
        { answer: 'is_valid()', hint: 'The method that runs all the checks. It needs brackets.', wrong: 'is_valid', tips: [[/^is_valid$/, 'Without brackets you ask “is there such a method?”, and that is always true. Call it: `is_valid()`.']] },
        { answer: 'cleaned_data', hint: 'The dict with the checked values. Not the raw `data`.', wrong: 'data', tips: [[/^data$/, 'That is the raw input, so "4" would still be text. Which one is clean?']] },
      ],
      lab: {
        file: 'gigs/reviews.py',
        django: true,
        demo: `
print(add_review({"stars": "4", "text": "Lovely!"}))
print(add_review({"stars": 9, "text": "Lovely!"}))
print(add_review({}))
`,
      },
      checks: `
@check("A good review gives 201")
def _():
    eq(add_review({"stars": 5, "text": "Lovely!"}), (201, 5))

@check("Stars sent as text come out as a number")
def _():
    eq(add_review({"stars": "4", "text": "Nice"}), (201, 4))

@check("9 stars is refused")
def _():
    eq(add_review({"stars": 9, "text": "Lovely!"}), (400, ["stars"]))

@check("A text of 301 letters is refused, 300 is fine")
def _():
    eq(add_review({"stars": 3, "text": "a" * 301}), (400, ["text"]))
    eq(add_review({"stars": 3, "text": "a" * 300}), (201, 3))

@check("An empty request names both fields")
def _():
    eq(add_review({}), (400, ["stars", "text"]))
`,
      done: 'Four short gaps, and every strange request now gets a clear answer.',
    },
    {
      kind: 'write',
      title: 'Guard the gift card endpoint',
      intro: 'People buy a gift card for a friend. The view works for good data, and falls over for everything else. Make every bad request a **400**. Use a form or check by hand, as you like.',
      starter: `
import json

from django import forms
from django.http import JsonResponse


def buy_gift_card(request):
    # Body: {"email": "ben@example.com", "amount_cents": 2000}
    # amount_cents: a whole number from 500 to 20000
    #
    # All good:       201, with email and amount_cents
    # A bad field:    400, {"errors": {"amount_cents": ...}}
    # Not an object:  400 too (broken JSON, a list, null)
    data = json.loads(request.body)
    return JsonResponse(data, status=201)
`,
      answer: `
import json

from django import forms
from django.http import JsonResponse


class GiftCardForm(forms.Form):
    email = forms.EmailField()
    amount_cents = forms.IntegerField(
        min_value=500, max_value=20000)


def buy_gift_card(request):
    try:
        data = json.loads(request.body)
    except ValueError:
        data = None
    if not isinstance(data, dict):
        return JsonResponse({"error": "Send JSON"}, status=400)
    form = GiftCardForm(data)
    if not form.is_valid():
        errors = form.errors.get_json_data()
        return JsonResponse({"errors": errors}, status=400)
    return JsonResponse(form.cleaned_data, status=201)
`,
      hints: ['Three doors, one after the other: is it JSON, is it an object, are the fields good?', 'Put `json.loads` in a `try`, and catch `ValueError`. Then ask `isinstance(data, dict)`.', 'For the fields, make a form with `email = forms.EmailField()` and `amount_cents = forms.IntegerField(min_value=500, max_value=20000)`. If `form.is_valid()` is false, answer with `form.errors.get_json_data()`.', 'At the end, send back `form.cleaned_data`, not `data`.'],
      tips: [[/except\s*:/, 'A bare `except:` also hides real bugs in your own code. Name the error: `except ValueError:`.'], [/if (not )?form\.is_valid\s*:/, '`is_valid` needs brackets, or it is never called.']],
      lab: {
        file: 'gigs/views.py',
        django: true,
        given: { 'config/urls.py': 'from django.urls import path\nfrom gigs.views import buy_gift_card\n\nurlpatterns = [path("gift-cards/", buy_gift_card)]\n' },
        demo: `
def send(body):
    return client.post("/gift-cards/", body, content_type="application/json")

show(send({"email": "ben@example.com", "amount_cents": 2000}), "A good request")
show(send({"email": "ben@example.com", "amount_cents": -5}), "Minus 5 cents")
`,
      },
      checks: `
def send(body):
    return client.post("/gift-cards/", body, content_type="application/json")

def refused(body, field):
    response = send(body)
    eq(response.status_code, 400, f"For the body {body}:")
    ok(field in response.json().get("errors", {}), f"The answer should have an error for {field}.")

@check("A good request gives 201 and the clean values")
def _():
    response = send({"email": "ben@example.com", "amount_cents": 2000})
    eq(response.status_code, 201)
    eq(response.json(), {"email": "ben@example.com", "amount_cents": 2000})

@check("500 and 20000 are allowed, 499 and 20001 are not")
def _():
    for amount in (500, 20000):
        eq(send({"email": "ben@example.com", "amount_cents": amount}).status_code, 201, f"For {amount} cents:")
    for amount in (499, 20001):
        refused({"email": "ben@example.com", "amount_cents": amount}, "amount_cents")

@check("A missing or strange amount is refused")
def _():
    refused({"email": "ben@example.com"}, "amount_cents")
    for amount in ("lots", True, None, [2000]):
        refused({"email": "ben@example.com", "amount_cents": amount}, "amount_cents")

@check("A missing or broken email is refused")
def _():
    refused({"amount_cents": 2000}, "email")
    for email in ("not-an-email", 5, None):
        refused({"email": email, "amount_cents": 2000}, "email")

@check("Broken JSON, a list and null give 400")
def _():
    for body in ("{oops", "[1, 2]", "null", ""):
        eq(send(body).status_code, 400, f"For the body {body!r}:")

@check("Extra keys are left out")
def _():
    response = send({"email": "ben@example.com", "amount_cents": 2000, "is_admin": True})
    ok("is_admin" not in response.json(), "is_admin came back. Send only the fields you checked.")
`,
      wrong: [
        { code: 'import json\n\nfrom django import forms\nfrom django.http import JsonResponse\n\n\nclass GiftCardForm(forms.Form):\n    email = forms.EmailField()\n    amount_cents = forms.IntegerField(min_value=500, max_value=20000)\n\n\ndef buy_gift_card(request):\n    try:\n        data = json.loads(request.body)\n    except ValueError:\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    form = GiftCardForm(data)\n    if not form.is_valid():\n        return JsonResponse({"errors": form.errors.get_json_data()}, status=400)\n    return JsonResponse(form.cleaned_data, status=201)\n', why: 'a list is good JSON, but not an object' },
        { code: 'import json\n\nfrom django import forms\nfrom django.http import JsonResponse\n\n\nclass GiftCardForm(forms.Form):\n    email = forms.EmailField()\n    amount_cents = forms.IntegerField(min_value=500, max_value=20000)\n\n\ndef buy_gift_card(request):\n    try:\n        data = json.loads(request.body)\n    except ValueError:\n        data = None\n    if not isinstance(data, dict):\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    form = GiftCardForm(data)\n    if not form.is_valid():\n        return JsonResponse({"errors": form.errors.get_json_data()}, status=400)\n    return JsonResponse(data, status=201)\n', why: 'checks the form, then sends the raw data' },
        { code: 'import json\n\nfrom django.http import JsonResponse\n\n\ndef buy_gift_card(request):\n    try:\n        data = json.loads(request.body)\n    except ValueError:\n        data = None\n    if not isinstance(data, dict):\n        return JsonResponse({"error": "Send JSON"}, status=400)\n    errors = {}\n    amount = data.get("amount_cents")\n    if not 500 <= amount <= 20000:\n        errors["amount_cents"] = "500 to 20000"\n    if "@" not in data.get("email"):\n        errors["email"] = "Send an email address"\n    if errors:\n        return JsonResponse({"errors": errors}, status=400)\n    return JsonResponse({"email": data["email"], "amount_cents": amount}, status=201)\n', why: 'compares before it knows the type' },
      ],
      alsoRight: [
        'import json\n\nfrom django.http import JsonResponse\n\n\ndef buy_gift_card(request):\n    try:\n        data = json.loads(request.body)\n    except json.JSONDecodeError:\n        return JsonResponse({"error": "Broken JSON"}, status=400)\n    if type(data) is not dict:\n        return JsonResponse({"error": "Send an object"}, status=400)\n    errors = {}\n    amount = data.get("amount_cents")\n    if type(amount) is not int or not 500 <= amount <= 20000:\n        errors["amount_cents"] = "Send a whole number from 500 to 20000."\n    email = data.get("email")\n    if not isinstance(email, str) or "@" not in email:\n        errors["email"] = "Send an email address."\n    if errors:\n        return JsonResponse({"errors": errors}, status=400)\n    return JsonResponse({"email": email, "amount_cents": amount}, status=201)\n',
      ],
      done: 'You threw a lot of rubbish at this view, and it stayed calm. A 400 with a clear message helps the app and the person. A 500 helps nobody.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent made the checkout faster. It even added a check for the new field.',
      pr: 'Skip one query at checkout',
      claim: 'The app already knows the price, so it can send it. The form makes sure it is a sensible number.',
      file: 'gigs/views.py',
      diff: `
 class CheckoutForm(forms.Form):
     event_id = forms.IntegerField(min_value=1)
     quantity = forms.IntegerField(min_value=1, max_value=10)
+    price_cents = forms.IntegerField(
+        min_value=1, max_value=50000)
 
 
 def order_total(form):
     clean = form.cleaned_data
-    event = Event.objects.get(pk=clean["event_id"])
-    return event.price_cents * clean["quantity"]
+    return clean["price_cents"] * clean["quantity"]
`,
      bug: [4, 5, 12],
      found: 'The buyer now tells **us** the price. The form checks that it is a number from 1 to 50000. It can’t check that it is the **right** number.',
      miss: 'That line is fine. For each value, ask: who decides this, us or the person who sends the request?',
      questions: [
        { ask: 'Somebody changes the request to `"price_cents": 1` and `"quantity": 10`. What happens?', options: [
          { text: 'The form refuses it, it is far too low', why: 'The lowest allowed value is 1. And with free and cheap shows on the site, no limit fits them all.' },
          { text: 'They get 10 tickets for 10 cents', right: true, why: 'The data is valid, and it is still a lie. You notice when the band wants to be paid.' },
          { text: 'It crashes, the price does not match', why: 'Nobody compares it with the real price any more. That was the line that got removed.' },
        ] },
        { ask: 'What is the right rule here?', options: [
          { text: 'Take ids and amounts from the request, look up prices yourself', right: true, why: 'The person chooses **what** and **how many**. Your database says what it costs. One small query is a fair price for that.' },
          { text: 'Set max_value and min_value closer together', why: 'Any fixed limits still leave room for a wrong price.' },
          { text: 'Hide the price field in the app', why: 'Hidden or not, the request can be changed. The server never sees what was hidden.' },
        ] },
      ],
      ask: 'Which of these values should the client never decide: price, discount, status, owner?',
    },
  ],
  sources: [
    { label: 'Django 5.2: form and field validation', url: 'https://docs.djangoproject.com/en/5.2/ref/forms/validation/' },
    { label: 'Django 5.2: cleaned_data', url: 'https://docs.djangoproject.com/en/5.2/ref/forms/api/#accessing-clean-data' },
    { label: 'Django 5.2: errors.get_json_data', url: 'https://docs.djangoproject.com/en/5.2/ref/forms/api/#django.forms.Form.errors.get_json_data' },
    { label: 'Python 3.12: bool is a kind of int', url: 'https://docs.python.org/3.12/library/stdtypes.html#boolean-type-bool' },
  ],
} satisfies Lesson;
