import type { Lesson } from '../../types';

export default {
  id: 'web-request',
  steps: [
    {
      kind: 'watch',
      title: 'What happens when you tap Buy',
      intro: 'You have called `fetch` in JavaScript many times. Now follow the call to the other side, where somebody has to answer it.',
      words: [
        ['Request', 'A message that asks for something. Your app sends it to a server.'],
        ['Response', 'The message that comes back. Every request gets one, even if it only says “no”.'],
        ['Header', 'One line of extra facts about the message, like “the text below is JSON”.'],
        ['Body', 'The real content, below the headers. Many requests have none.'],
      ],
      scenes: [
        { say: 'Asha opens the ticket app. The app is the **client**: the side that asks. The **server** is a computer that waits for questions, all day long.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s phone', icon: 'phone', note: 'the client' }, { name: 'Server', icon: 'server', note: 'waiting' }, { name: 'Database', icon: 'db', note: 'keeps the data' }] }] },
        { button: 'Ask for event 1', say: 'A request is a few lines of text. First what to do (`GET`, please give me), then the address, then the headers. `HTTP/1.1` is the version of the rules that both sides follow.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s phone', icon: 'phone' }, { name: 'Server', icon: 'server' }, { name: 'Database', icon: 'db' }], move: { from: 0, to: 1, label: 'request' } }, { t: 'code', lang: 'text', file: 'The request', text: 'GET /events/1/?show=seats HTTP/1.1\nHost: tickets.example\nAccept: application/json', on: 1 }] },
        { button: 'Look at the address', say: 'The full address is the **URL**. The server mostly cares about two parts of it: the path says **which thing**, the query says **how you want it**.', view: [{ t: 'table', name: 'https://tickets.example/events/1/?show=seats', cols: ['Part', 'Value'], rows: [{ cells: ['server', 'tickets.example'] }, { cells: ['path', '/events/1/'], tone: 'new' }, { cells: ['query', 'show=seats'], tone: 'new' }] }] },
        { button: 'The server answers', say: 'The server looks in the database and sends a response. It starts with a number: `200` means “it worked”. The body is the data.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s phone', icon: 'phone' }, { name: 'Server', icon: 'server' }, { name: 'Database', icon: 'db' }], move: { from: 1, to: 0, label: '200 OK', tone: 'good' } }, { t: 'code', lang: 'text', file: 'The response', text: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"title": "Folk Night", "seats_left": 12}', on: 1 }] },
        { button: 'Asha taps Buy', say: 'This time the app wants to **make** something, so it says `POST`. The body tells what she wants: 2 tickets.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s phone', icon: 'phone' }, { name: 'Server', icon: 'server' }, { name: 'Database', icon: 'db' }], move: { from: 0, to: 2, label: 'new order' } }, { t: 'code', lang: 'text', file: 'The request', text: 'POST /events/1/orders/ HTTP/1.1\nContent-Type: application/json\n\n{"quantity": 2}', on: [1, 4] }] },
        { button: 'See two possible answers', say: 'The number decides what the app shows. Same button, same code on the phone, a different number.', view: [{ t: 'compare', sides: [{ title: '201 Created', tone: 'good', blocks: [{ t: 'screen', title: 'You’re in!', kind: 'message', lines: ['2 tickets', 'Folk Night'] }] }, { title: '409 Conflict', tone: 'bad', blocks: [{ t: 'screen', title: 'Sorry', kind: 'error', lines: ['Not enough seats left'] }] }] }] },
      ],
      moral: 'A backend does one job, over and over: **read a request, send a response**. Everything in this course builds on that.',
    },
    {
      kind: 'code',
      title: 'The server’s side of that Buy button',
      intro: 'No Django yet. This is plain Python, so you can see the thinking. The function gets a request and gives back a number and a message.',
      words: [['Method', 'The word at the start of a request that says what you want to do: GET, POST and a few more.'], ['Status code', 'The number at the start of a response that says how it went.']],
      code: `
SEATS = {1: 12, 2: 0}  # event id -> seats left


def buy(method, event_id, body):
    if method != "POST":
        return 405, "Only POST works here"
    if event_id not in SEATS:
        return 404, "No such event"
    quantity = body.get("quantity", 0)
    if quantity < 1:
        return 400, "Send a quantity of 1 or more"
    if quantity > SEATS[event_id]:
        return 409, "Not enough seats"
    SEATS[event_id] -= quantity
    return 201, "Order made"


print(buy("GET", 1, {}))
print(buy("POST", 9, {"quantity": 1}))
print(buy("POST", 1, {}))
print(buy("POST", 2, {"quantity": 1}))
print(buy("POST", 1, {"quantity": 2}))
`,
      js: `
// The phone's side of the same talk.
const res = await fetch("/events/1/orders/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ quantity: 2 }),
});

if (res.status === 201) showTicket();
if (res.status === 409) showSoldOut();
if (res.status >= 500) showTryAgainLater();
`,
      jsTitle: 'What the app does with the number',
      stops: [
        { line: [5, 6], js: 3, say: 'First question: is this the right kind of request? Here you can only buy. `405` means “the address is fine, but not with this method”. With the comma, `return` gives back two things at once, as a tuple.', show: 'buy("GET", 1, {})  ->  405' },
        { line: [7, 8], js: 2, say: 'Second: does the thing in the address exist? `404` is the number everybody knows. Not found.', show: 'event 9 is not in SEATS  ->  404' },
        { line: [9, 11], js: 5, say: 'Third: can we use what they sent? The body was empty, so there is no quantity. `400` means “your request is not right, fix it and send it again”.', show: 'body = {}, so quantity = 0  ->  400' },
        { line: [12, 13], js: 9, say: 'The request is fine, but it does not fit with how things are **right now**. That is `409`, a conflict. The same request could have worked an hour ago.', show: 'event 2 has 0 seats  ->  409' },
        { line: [14, 15], js: 8, say: 'All questions passed. Only now do we change something. `201` means “I made a new thing for you”.', show: 'SEATS[1] was 12, now 10  ->  201' },
      ],
      lab: {},
      output: `
(405, 'Only POST works here')
(404, 'No such event')
(400, 'Send a quantity of 1 or more')
(409, 'Not enough seats')
(201, 'Order made')
`,
      more: [{ title: 'Why check in this order?', text: 'Go from the outside to the inside: method, address, body, then the state of the world. Each check can trust the ones above it. For example, `SEATS[event_id]` can’t crash with a `KeyError`, because the 404 check already stopped the wrong ids.' }],
    },
    {
      kind: 'watch',
      title: 'The first digit says who has to act',
      intro: 'There are dozens of status codes. You don’t need them all by heart. Learn the four families, and these few members.',
      scenes: [
        { say: '**2xx: it worked.** The app can go on.', view: [{ t: 'table', name: '2xx: done', cols: ['Code', 'It says'], rows: [{ cells: ['200', 'Here you are: the events'] }, { cells: ['201', 'I made it: a new order'] }, { cells: ['204', 'Done, and nothing to show'] }] }] },
        { button: 'Show 3xx', say: '**3xx: go to another address.** The response carries the new address in a header, and `fetch` follows it by itself.', view: [{ t: 'table', name: '3xx: go there', cols: ['Code', 'It says'], rows: [{ cells: ['301', 'Moved for good, use the new one'] }, { cells: ['302', 'For now, go to the login page'] }] }] },
        { button: 'Show 4xx: who are you?', say: '**4xx: the one who asked must change something.** These two are about the person. 401: we don’t know you. 403: we know you, and the answer is no.', view: [{ t: 'table', name: '4xx: about you', cols: ['Code', 'It says'], rows: [{ cells: ['401', 'Who are you? Log in first'] }, { cells: ['403', 'I know you, Ben. You may not'] }] }] },
        { button: 'More 4xx: what you sent', say: 'These are about the request itself. Some teams use 422 for “I can read it, but the values make no sense”. Many use 400 for both. Pick one and stay with it.', view: [{ t: 'table', name: '4xx: about your request', cols: ['Code', 'It says'], rows: [{ cells: ['400', 'I can’t use this: no quantity'] }, { cells: ['404', 'Not found: event 9'] }, { cells: ['405', 'Wrong method: GET, not POST'] }, { cells: ['409', 'Not possible now: sold out'] }, { cells: ['422', 'Makes no sense: quantity -3'] }, { cells: ['429', 'Too many tries, slow down'] }] }] },
        { button: 'Show 5xx', say: '**5xx: our side broke.** The person did nothing wrong. This is where the backend team gets a call at night.', view: [{ t: 'table', name: '5xx: our fault', cols: ['Code', 'It says'], rows: [{ cells: ['500', 'My code crashed'] }, { cells: ['502', 'The server behind me failed'] }, { cells: ['503', 'Not ready, please try later'] }] }] },
      ],
      moral: '**4xx: you change something. 5xx: we fix something.** If bad input from a phone gives a 500, that is a bug in the backend.',
    },
    {
      kind: 'fill',
      title: 'Fill in the numbers',
      intro: 'Ben opens an order page. Every order has an owner. Which number does he get? `user` is None when nobody is logged in.',
      template: `
def open_order(user, order):
    if user is None:
        return {{1}}
    if order is None:
        return {{2}}
    if order["owner"] != user:
        return {{3}}
    return {{4}}

asha_order = {"id": 1, "owner": "Asha"}
print("nobody:", open_order(None, asha_order))
print("Ben, no such order:", open_order("Ben", None))
print("Ben, Asha’s order:", open_order("Ben", asha_order))
print("Asha:", open_order("Asha", asha_order))
`,
      gaps: [
        { answer: '401', hint: 'We don’t know who is asking. Which 4xx says “who are you?”', wrong: '403', tips: [[/^403$/, '403 means “I know you, and you may not”. Here we don’t know the person at all.'], [/^["']/, 'Use a plain number, without quotes.']] },
        { answer: '404', hint: 'There is no such order.', wrong: '400', tips: [[/^400$/, 'The request is fine. The thing it asks for is not there.'], [/^["']/, 'Use a plain number, without quotes.']] },
        { answer: '403', hint: 'We know Ben. This is not his order.', wrong: '401', tips: [[/^401$/, 'Logging in again would not help Ben. We know him already.'], [/^404$/, 'Some teams do answer 404 here, to give nothing away. For now, use the number that says “I know you, and you may not”.'], [/^["']/, 'Use a plain number, without quotes.']] },
        { answer: '200', hint: 'All good. Here is your order.', wrong: '201', tips: [[/^201$/, 'Nothing new was made. She only looks at it.'], [/^["']/, 'Use a plain number, without quotes.']] },
      ],
      lab: {},
      checks: `
@check("Not logged in: we ask who you are")
def _():
    eq(open_order(None, {"id": 1, "owner": "Asha"}), 401)

@check("Logged in, but there is no such order")
def _():
    eq(open_order("Ben", None), 404)

@check("Ben may not see Asha’s order")
def _():
    eq(open_order("Ben", {"id": 1, "owner": "Asha"}), 403)

@check("Asha can see her own order")
def _():
    eq(open_order("Asha", {"id": 1, "owner": "Asha"}), 200)
`,
      done: 'Right. One thing you will see in real code: some teams answer 404 instead of 403 here. A 403 tells a curious person “this order exists”. A 404 tells them nothing.',
    },
    {
      kind: 'watch',
      title: 'The train goes into a tunnel',
      intro: 'Phones lose their connection all the time. So ask this about every request: what if it is sent twice?',
      scenes: [
        { say: 'Asha is on a train. She taps Buy. The request gets through.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], shared: 'Orders', rows: [{ lane: 0, text: 'POST: buy 1 ticket', value: '0' }] }] },
        { button: 'The server does the work', say: 'The order is saved and 201 is sent. But the train is in a tunnel, so the answer never arrives.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], shared: 'Orders', rows: [{ lane: 0, text: 'POST: buy 1 ticket', value: '0' }, { lane: 1, text: 'Saved. Sends 201', value: '1', tone: 'good' }, { lane: 0, text: 'No answer. Did it work?', value: '1', tone: 'warn' }] }] },
        { button: 'She taps Buy again', say: 'The server can’t know that this is the same wish. It makes a second order, and she pays twice.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], shared: 'Orders', rows: [{ lane: 0, text: 'POST: buy 1 ticket', value: '0' }, { lane: 1, text: 'Saved. Sends 201', value: '1', tone: 'good' }, { lane: 0, text: 'No answer. Did it work?', value: '1', tone: 'warn' }, { lane: 0, text: 'POST: buy 1 ticket', value: '1' }, { lane: 1, text: 'Saved. Sends 201', value: '2', tone: 'bad' }] }] },
        { button: 'Compare with PUT', say: 'PUT says “make it like this”. Saying it twice changes nothing more. The quantity is 3 after one PUT, and 3 after ten.', view: [{ t: 'compare', sides: [{ title: 'POST twice', tone: 'bad', blocks: [{ t: 'stack', name: 'Orders', items: [{ text: 'order 8: 1 ticket' }, { text: 'order 9: 1 ticket', tone: 'bad' }] }] }, { title: 'PUT twice', tone: 'good', blocks: [{ t: 'stack', name: 'Orders', items: [{ text: 'order 8: 3 tickets', tone: 'good' }] }] }] }] },
        { button: 'See all five methods', say: '**Safe** means it only looks and changes nothing. **Repeat** means that sending it twice leaves the same result as once. The long word for that is “idempotent”. POST is the one to watch.', view: [{ t: 'table', name: 'The five methods', cols: ['Method', 'Job', 'Safe', 'Repeat'], rows: [{ cells: ['GET', 'look', 'yes', 'yes'] }, { cells: ['POST', 'make', 'no', 'no'], tone: 'changed' }, { cells: ['PUT', 'replace', 'no', 'yes'] }, { cells: ['PATCH', 'edit a bit', 'no', 'maybe'] }, { cells: ['DELETE', 'remove', 'no', 'yes'] }] }] },
      ],
      moral: 'These are promises, not magic. The method is a word, and **your code has to keep the promise**. A GET that deletes something will still run.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Three small stories from real work.',
      questions: [
        { ask: 'A phone forgets to send `quantity`. The server code does `body["quantity"]` and crashes. The phone gets a 500. What should it get?', options: [
          { text: '500, because the code crashed', why: 'That is what it gets now. But a 500 tells your team “we broke”, and the phone can’t learn what to fix.' },
          { text: '400, because the request was incomplete', right: true, why: 'The sender left something out, and can fix it. So check the input first, and say what is missing.' },
          { text: '404, because there is no quantity', why: '404 is about the address. The address is fine here.' },
        ] },
        { ask: 'The show is sold out. The server sends status `200` with the body `{"error": "sold out"}`. The app checks `res.ok` before it shows a ticket. What does Asha see?', options: [
          { text: 'An error, because the body has “error”', why: '`fetch` never looks inside the body. `res.ok` only looks at the number.' },
          { text: 'Nothing, because fetch throws', why: '`fetch` does not even throw for a 500. It only throws when there is no answer at all.' },
          { text: 'A ticket that does not exist', right: true, why: '`res.ok` is true for every 2xx. The number said “it worked”, so the app believed it. Send a 409.' },
        ] },
        { ask: 'Ben deletes his draft order. The answer gets lost, so the app sends the same DELETE again. What is a fine result?', options: [
          { text: 'The draft is gone, and the second answer may be a 404', right: true, why: 'Safe to repeat is about what is **left on the server**, not about getting the same number twice. The draft is gone both times.' },
          { text: 'The server must delete another draft', why: 'The address names one draft. It never touches a different one.' },
          { text: 'It is a bug, a DELETE can only be sent once', why: 'Anything can be sent twice. DELETE is one of the methods that can be repeated.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Write the answer for a sign-up form',
      intro: 'People type their email to get news about shows. `emails` is a set with the emails we have. Pick the right number for each case. Remember that `emails.add(x)` puts x in the set.',
      starter: `
def join_news(method, body, emails):
    # Give back only the status code.
    # Not a POST:              wrong method
    # No "email", or no "@":   they must fix the request
    # Already in the set:      it conflicts with what we have
    # Else: add it, and say that something new was made
    return 200


emails = {"ben@example.com"}
print(join_news("POST", {"email": "asha@example.com"}, emails))
print(emails)
`,
      answer: `
def join_news(method, body, emails):
    if method != "POST":
        return 405
    email = body.get("email", "")
    if "@" not in email:
        return 400
    if email in emails:
        return 409
    emails.add(email)
    return 201


emails = {"ben@example.com"}
print(join_news("POST", {"email": "asha@example.com"}, emails))
print(emails)
`,
      hints: ['Work from the outside to the inside, like `buy` did: method, body, then what we already have.', 'Read the email with `body.get("email", "")`. If it is missing you get an empty text, and an empty text has no `@` in it.', 'The numbers, in order: 405, 400, 409, 201. Add the email just before the last one.'],
      tips: [[/^(?![\s\S]*(\bin\s+body\b|\bexcept\b))[\s\S]*body\["email"\]/, '`body["email"]` crashes when the key is missing. Then the person gets a 500 for their own typo. Try `body.get("email", "")`.'], [/\.includes\(/, 'Python has a word for that: `"@" in email`.']],
      lab: {},
      checks: `
def call(method, body, *known):
    emails = set(known)
    return join_news(method, body, emails), emails

@check("GET is the wrong method here")
def _():
    code, _ = call("GET", {"email": "asha@example.com"})
    eq(code, 405, "Someone only looked at the address with a GET.")

@check("A body without an email tells them to fix it")
def _():
    code, emails = call("POST", {})
    eq(code, 400, "The body was empty.")
    ok(not emails, f"Nothing should be saved, but the set holds {emails}.")

@check("“asha” is not an email")
def _():
    code, emails = call("POST", {"email": "asha"})
    eq(code, 400, "There is no @ in “asha”.")
    ok(not emails, f"Nothing should be saved, but the set holds {emails}.")

@check("An email we already have is a conflict")
def _():
    code, _ = call("POST", {"email": "ben@example.com"}, "ben@example.com")
    eq(code, 409, "Ben is in the set already.")

@check("A new email is saved, and the answer says “made”")
def _():
    code, emails = call("POST", {"email": "asha@example.com"}, "ben@example.com")
    eq(code, 201, "Asha is new, so something new was made.")
    ok("asha@example.com" in emails, "You said it worked, but Asha is not in the set. Add her with emails.add(...).")
`,
      wrong: [
        { code: 'def join_news(method, body, emails):\n    if method != "POST":\n        return 405\n    if "@" not in body["email"]:\n        return 400\n    if body["email"] in emails:\n        return 409\n    emails.add(body["email"])\n    return 201\n', why: 'crashes when the email is missing' },
        { code: 'def join_news(method, body, emails):\n    if method != "POST":\n        return 405\n    email = body.get("email", "")\n    if "@" not in email:\n        return 400\n    if email in emails:\n        return 409\n    return 201\n', why: 'says it worked but saves nothing' },
        { code: 'def join_news(method, body, emails):\n    if method != "POST":\n        return 405\n    email = body.get("email", "")\n    if "@" not in email:\n        return 400\n    emails.add(email)\n    if email in emails:\n        return 409\n    return 201\n', why: 'adds first, so everyone is a conflict' },
      ],
      alsoRight: [
        'def join_news(method, body, emails):\n    if method == "POST":\n        email = body.get("email")\n        if email and "@" in email:\n            if email in emails:\n                return 409\n            emails.add(email)\n            return 201\n        return 400\n    return 405\n',
        'def join_news(method, body, emails):\n    if method != "POST":\n        return 405\n    if "email" not in body or "@" not in body.get("email"):\n        return 400\n    before = len(emails)\n    emails.add(body.get("email"))\n    return 201 if len(emails) > before else 409\n',
        'def join_news(method, body, emails):\n    if method != "POST":\n        return 405\n    if "email" not in body:\n        return 400\n    email = body["email"]\n    if "@" not in email:\n        return 400\n    if email in emails:\n        return 409\n    emails.add(email)\n    return 201\n',
      ],
      done: 'Every case has its own number, so the app can show the right message each time.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'People asked for a quick way to cancel. An agent built it. It works when you click it.',
      pr: 'One-tap cancel link in the order email',
      claim: 'Puts a link in the email. Tap it and the order is cancelled. No login page, no form.',
      file: 'orders.py',
      diff: `
 def handle(method, path, order):
     if path == "/order/":
         if method != "GET":
             return 405, "Only GET works here"
         return 200, order
+    if path == "/order/cancel/":
+        if method != "GET":
+            return 405, "Only GET works here"
+        order["status"] = "cancelled"
+        return 200, "Your order is cancelled"
     return 404, "Not found"
`,
      bug: [7, 8, 9],
      found: 'This is a GET, and it changes something. GET promised to only read. Browsers, mail apps and search engines trust that promise.',
      miss: 'That line is fine. Look at what each address **does**, and which method it uses for it.',
      questions: [
        { ask: 'What will a real person notice?', options: [
          { text: 'Nothing, a link always sends a GET', why: 'It does, and that is the trouble. People are not the only ones who open links.' },
          { text: 'Orders get cancelled that nobody tapped', right: true, why: 'Some mail services open links before you do, to check that they are safe. To them a GET is only a look. Here a look cancels the order.' },
          { text: 'The link gives a 405', why: 'A tapped link sends a GET, and that is the one method this code lets in.' },
        ] },
        { ask: 'What is a good fix?', options: [
          { text: 'The link opens a page with a Cancel button that sends a POST', right: true, why: 'Looking is a GET, changing is a POST. A preview only sees the page. The order needs a real tap.' },
          { text: 'Answer with 204 instead of 200', why: 'The number in the answer comes too late. The order is already cancelled.' },
          { text: 'Give the address a name nobody can guess', why: 'The mail app does not guess. The link is right there in the email.' },
        ] },
      ],
      ask: 'Can any GET in this code change something? And what happens if a request is sent twice?',
    },
  ],
  sources: [
    { label: 'MDN: overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview' },
    { label: 'MDN: request methods', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods' },
    { label: 'MDN: status codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status' },
    { label: 'MDN: safe methods', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Safe/HTTP' },
    { label: 'MDN: idempotent', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Idempotent' },
  ],
} satisfies Lesson;
