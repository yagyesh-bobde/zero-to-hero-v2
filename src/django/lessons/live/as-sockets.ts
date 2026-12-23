import type { Lesson } from '../../types';

export default {
  id: 'as-sockets',
  steps: [
    {
      kind: 'watch',
      title: 'How does the phone find out?',
      intro: 'Asha is looking at Folk Night. It says “12 seats left”. Then Ben buys one. How does Asha’s screen change?',
      words: [
        ['WebSocket', 'A line between a phone and a server that stays open. Both sides can talk whenever they want.'],
        ['Socket.IO', 'A tool on top of WebSocket. It adds names for messages, groups of people, and connecting again when the line breaks. It needs its own code on both sides.'],
      ],
      scenes: [
        { say: 'With normal HTTP, the server can only **answer**. It has news, but Asha’s phone did not ask, so it can’t tell her.', view: [{ t: 'flow', nodes: [{ name: 'Asha’s phone', icon: 'phone', note: '12 seats left', tone: 'bad' }, { name: 'Server', icon: 'server', note: 'knows: 11 left' }] }] },
        { button: 'Ask again and again', say: 'The phone could ask every 5 seconds. This is called **polling**. It is easy to build. But most answers are “nothing new”, and the news comes up to 5 seconds late.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], rows: [{ lane: 0, text: 'Anything new?' }, { lane: 1, text: 'No' }, { lane: 0, text: 'Anything new?' }, { lane: 1, text: 'No' }, { lane: 0, text: 'Anything new?' }, { lane: 1, text: 'Yes: 11 left', tone: 'good' }] }] },
        { button: 'Keep the line open', say: 'With a WebSocket, the phone calls once and does not hang up. Now the server can speak first.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], rows: [{ lane: 0, text: 'Hello, it is Asha' }, { lane: 1, text: 'Hello. I keep the line open' }] }, { t: 'note', tone: 'dim', text: 'Quiet. Nobody has to ask.' }] },
        { button: 'Ben buys a seat', say: 'The moment something happens, the server says it. No question needed, and no waiting.', view: [{ t: 'timeline', lanes: ['Phone', 'Server'], rows: [{ lane: 0, text: 'Hello, it is Asha' }, { lane: 1, text: 'Hello. I keep the line open' }, { lane: 1, text: '11 left', tone: 'good' }] }, { t: 'screen', title: 'Folk Night', kind: 'message', lines: ['11 seats left'] }] },
      ],
      moral: 'HTTP: the phone asks, the server answers. WebSocket: the line stays open, and **the server can speak first**. If news may be a minute late, polling is fine and much simpler.',
    },
    {
      kind: 'code',
      title: 'A small live server',
      intro: 'This is `python-socketio`. It runs next to Django, in async code. You write one function for each kind of message.',
      words: [
        ['Emit', 'Send a message with a name and some data.'],
        ['sid', 'Session id. A random name that each open line gets.'],
        ['Room', 'A group of open lines on the server. Send to the room, and everybody in it hears it.'],
      ],
      file: 'live/server.py',
      code: `
import socketio
from live.tokens import customer_for

sio = socketio.AsyncServer(async_mode="asgi")


@sio.event
async def connect(sid, environ, auth):
    customer_id = customer_for(auth)
    if customer_id is None:
        return False
    await sio.save_session(sid, {"customer_id": customer_id})


@sio.event
async def watch_event(sid, data):
    await sio.enter_room(sid, f"event-{data['event_id']}")
    return "ok"


async def seat_sold(event_id, left):
    room = f"event-{event_id}"
    await sio.emit("seats", {"left": left}, to=room)
`,
      js: `
import { io } from "socket.io-client";

const socket = io(url, { auth: { token } });

socket.emit("watch_event", { event_id: 1 }, (reply) => {
  console.log(reply); // "ok"
});

socket.on("seats", (news) => {
  showSeats(news.left);
});
`,
      jsTitle: 'The other end of the line, in your React app',
      stops: [
        { line: [7, 8], js: 3, say: '`connect` runs once, when a phone opens the line. The name of the function is the name of the message. `auth` is what the phone sent along, here its login token.' },
        { line: [9, 11], js: 3, say: 'Check who it is, right here at the door. `return False` means: no, close the line. A line can stay open for hours, so don’t let strangers in.', show: 'customer_id = 1, this is Asha' },
        { line: 12, say: 'Write on this line who it belongs to. Later messages only bring the `sid`, and we can look up the customer again.' },
        { line: [15, 18], js: [5, 7], say: 'The phone sends `watch_event` when Asha opens a page. We put her line in the room for this event. What you `return` goes back to the phone, as a short “got it”.', show: 'room "event-1": Asha' },
        { line: [21, 23], js: [9, 11], say: 'Somebody bought a seat. `emit` with `to=room` reaches only the people who look at this event. The first word, `"seats"`, must be the same on both sides.' },
      ],
      lab: {
        file: 'live/server.py',
        hidden: { 'live/tokens.py': 'TOKENS = {"asha-token": 1, "ben-token": 2}\n\n\ndef customer_for(auth):\n    return TOKENS.get((auth or {}).get("token"))\n' },
        demo: 'asha, ben, stranger = sio.lab_client(), sio.lab_client(), sio.lab_client()\nprint("asha can connect:", await asha.connect(auth={"token": "asha-token"}))\nprint("ben can connect:", await ben.connect(auth={"token": "ben-token"}))\nprint("a stranger can connect:", await stranger.connect())\nawait asha.emit("watch_event", {"event_id": 1})\nawait seat_sold(1, left=11)\nprint("asha heard:", asha.received)\nprint("ben heard:", ben.received)',
      },
      output: `
asha can connect: True
ben can connect: True
a stranger can connect: False
asha heard: [('seats', {'left': 11})]
ben heard: []
`,
      more: [{ title: 'Can I use a plain WebSocket in the browser with this?', text: 'No. Socket.IO speaks its own language on top of WebSocket. The browser needs `socket.io-client`, and a plain `new WebSocket(...)` can’t connect to it. If you want plain WebSockets in Django, people often use a package called Channels.' }],
    },
    {
      kind: 'sim',
      title: 'Who hears the news?',
      intro: 'Put people in the room, and sell a seat. There are two servers here, and that brings a new problem. The last two goals are a first look at the next lesson.',
      sim: 'rooms',
      done: 'A room decides **who** hears something. But a server only knows its own open lines. With two servers they need a link between them, and that is what the next lesson is about.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'An agent writes this, to tell Ben that his payment worked. Who gets it?', code: 'await sio.emit("paid", {"name": "Ben", "cents": 7200})', options: [
          { text: 'Nobody, because there is no room', why: 'The other way round. With no `to`, there is no limit.' },
          { text: 'Everybody who is connected', right: true, why: 'Without `to`, the message goes to all open lines. Now every visitor knows what Ben paid. Look for a missing `to=` in each `emit` with private data.' },
          { text: 'Only Ben, his name is in the data', why: 'The server never looks inside the data. Only `to` decides who gets it.' },
        ] },
        { ask: 'The app joins the room once, when the page opens. Then Asha goes through a tunnel. Her phone loses the line for 20 seconds, and then connects again. In the tunnel, two seats were sold. What does her screen show?', options: [
          { text: '10 seats, Socket.IO sends what she missed', why: 'Not by itself. The server does not keep messages for people who are not there.' },
          { text: '12 seats, and she gets no more news', right: true, why: 'The two messages are lost. And her new line has a new `sid`, which is in **no room**. So after each `connect`, the app must join its rooms again **and** load the real number.' },
          { text: 'An error, until she opens the page again', why: 'Socket.IO connects again by itself. That is what makes this bug hard to see: everything looks fine.' },
        ] },
        { ask: 'You want to show “3 new orders” on a staff page. Being a minute late is fine. What is the best choice?', options: [
          { text: 'A plain request every 60 seconds', right: true, why: 'It works with normal Django views, and nobody has to watch over open lines. Use live connections when seconds matter: chat, seats, bids.' },
          { text: 'Socket.IO, because it is newer', why: 'It would work. But you get a second server to run, rooms, login on the line, and reconnecting. That is a lot for one number.' },
          { text: 'A plain request every second', why: 'That is 60 times more work than you need, for news that may be a minute late.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'News for one person only',
      intro: 'Asha has a phone and a laptop, so she has two open lines. Give each customer a room of their own. Then “your ticket is ready” reaches both, and nobody else.',
      template: `
import socketio
from live.tokens import customer_for

sio = socketio.AsyncServer(async_mode="asgi")

@sio.event
async def connect(sid, environ, auth):
    customer_id = customer_for(auth)
    if customer_id is None:
        return {{1}}
    await sio.{{2}}(sid, f"customer-{customer_id}")

async def ticket_ready(customer_id, order_id):
    await sio.emit(
        "ticket_ready",
        {"order_id": order_id},
        {{3}}=f"customer-{customer_id}",
    )
`,
      gaps: [
        { answer: 'False', hint: 'We don’t know this person. Say no, the Python way.', wrong: 'None', tips: [[/^false$/, 'Python writes it with a capital F.'], [/^None$/, '`None` is what a function gives back anyway. It does not close the line.'], [/^["']/, 'No quotes. You want the real value.']] },
        { answer: 'enter_room', hint: 'Put this line in the group.', wrong: 'leave_room', tips: [[/^join(_room)?$/, 'In JS you would call `socket.join`. In Python the word is `enter_`...'], [/^enterRoom$/, 'Python uses an underscore between the words.']] },
        { answer: 'to', hint: 'Who is this message for? A very short word.', wrong: 'skip_sid', tips: [[/^(for|target|sid)$/, 'Think of a letter: “... Asha”.']] },
      ],
      lab: {
        file: 'live/server.py',
        given: { 'live/tokens.py': `
TOKENS = {"asha-token": 1, "ben-token": 2}


def customer_for(auth):
    return TOKENS.get((auth or {}).get("token"))
` },
        demo: 'phone, laptop, ben = sio.lab_client(), sio.lab_client(), sio.lab_client()\nawait phone.connect(auth={"token": "asha-token"})\nawait laptop.connect(auth={"token": "asha-token"})\nawait ben.connect(auth={"token": "ben-token"})\nawait ticket_ready(1, order_id=2)\nprint("asha’s phone: ", phone.received)\nprint("asha’s laptop:", laptop.received)\nprint("ben’s phone:  ", ben.received)',
      },
      checks: `
async def join(token):
    line = sio.lab_client()
    ok(await line.connect(auth={"token": token}) is True, f"{token} should be let in.")
    return line

@check("Asha’s phone and laptop both get it")
async def _():
    phone, laptop = await join("asha-token"), await join("asha-token")
    await ticket_ready(1, 2)
    eq(phone.received, [("ticket_ready", {"order_id": 2})])
    eq(laptop.received, [("ticket_ready", {"order_id": 2})])

@check("Ben hears nothing about Asha’s ticket")
async def _():
    ben = await join("ben-token")
    await ticket_ready(1, 2)
    eq(ben.received, [])

@check("A stranger can’t connect")
async def _():
    eq(await sio.lab_client().connect(auth={"token": "nope"}), False)
`,
      done: 'The **server** picks the room, from the token it checked. The phone never gets to say “I am customer 1”.',
    },
    {
      kind: 'write',
      title: 'Check before you open the door to a room',
      intro: 'The app can follow one order live. Write `watch_order`. The phone sends an order id, and phones can send **any** number. So first look if the order belongs to the customer on this line.',
      starter: `
from gigs.models import Order
from live.base import sio


@sio.event
async def watch_order(sid, data):
    # data looks like {"order_id": 4}
    # The session of this line has {"customer_id": ...}.
    # Their own order: enter the room "order-<id>", return "ok".
    # Any other order: don't enter, return "no".
    order_id = data["order_id"]
    await sio.enter_room(sid, f"order-{order_id}")
    return "ok"
`,
      answer: `
from gigs.models import Order
from live.base import sio


@sio.event
async def watch_order(sid, data):
    order_id = data["order_id"]
    session = await sio.get_session(sid)
    mine = await Order.objects.filter(
        pk=order_id, customer_id=session["customer_id"]
    ).aexists()
    if not mine:
        return "no"
    await sio.enter_room(sid, f"order-{order_id}")
    return "ok"
`,
      hints: ['Who is on this line? `session = await sio.get_session(sid)` gives back the dict that `connect` saved.', 'Ask the database for an order with this id **and** this customer. You are in async code, so use a method with an `a` in front, and `await` it.', '`mine = await Order.objects.filter(pk=order_id, customer_id=session["customer_id"]).aexists()`. If that is `False`, return `"no"` before you enter the room.'],
      tips: [[/data\[["']customer_id["']\]|data\.get\(["']customer_id/, 'That would be a number the phone sent. Anybody can write any number there. Take the customer from the session.'], [/=\s*sio\.get_session/, '`get_session` is async. Put `await` in front of it.'], [/\.exists\(\)/, 'That is the blocking one. In async code it is `await ... .aexists()`.']],
      lab: {
        file: 'live/orders.py', django: true,
        given: { 'live/base.py': `
import socketio

sio = socketio.AsyncServer(async_mode="asgi")
TOKENS = {"asha-token": 1, "ben-token": 2}


@sio.event
async def connect(sid, environ, auth):
    customer_id = TOKENS.get((auth or {}).get("token"))
    if customer_id is None:
        return False
    await sio.save_session(sid, {"customer_id": customer_id})
` },
        demo: 'asha, ben = sio.lab_client(), sio.lab_client()\nawait asha.connect(auth={"token": "asha-token"})\nawait ben.connect(auth={"token": "ben-token"})\nprint("ben asks for order 4, his own:", await ben.emit("watch_order", {"order_id": 4}))\nprint("asha asks for order 4:", await asha.emit("watch_order", {"order_id": 4}))\nawait sio.emit("order", {"status": "paid"}, to="order-4")\nprint("ben heard:", ben.received)\nprint("asha heard:", asha.received)',
      },
      checks: `
async def join(name):
    line = sio.lab_client()
    await line.connect(auth={"token": f"{name}-token"})
    return line

@check("Ben can follow his own order")
async def _():
    ben = await join("ben")
    eq(await ben.emit("watch_order", {"order_id": 4}), "ok")
    await sio.emit("order", {"status": "paid"}, to="order-4")
    eq(ben.received, [("order", {"status": "paid"})])

@check("Asha can’t follow Ben’s order")
async def _():
    asha = await join("asha")
    answer = await asha.emit("watch_order", {"order_id": 4})
    await sio.emit("order", {"status": "paid"}, to="order-4")
    ok(not asha.received, "Asha hears everything about Ben’s order 4. Check who owns the order before enter_room.")
    eq(answer, "no")

@check("Saying “I am customer 2” does not help her")
async def _():
    asha = await join("asha")
    eq(await asha.emit("watch_order", {"order_id": 4, "customer_id": 2}), "no")

@check("An order that does not exist gets a “no”, not a crash")
async def _():
    ben = await join("ben")
    eq(await ben.emit("watch_order", {"order_id": 999}), "no")
`,
      wrong: [
        { code: 'from gigs.models import Order\nfrom live.base import sio\n\n\n@sio.event\nasync def watch_order(sid, data):\n    order_id = data["order_id"]\n    session = await sio.get_session(sid)\n    order = await Order.objects.aget(pk=order_id)\n    if order.customer_id != session["customer_id"]:\n        return "no"\n    await sio.enter_room(sid, f"order-{order_id}")\n    return "ok"\n', why: 'crashes when the order does not exist' },
        { code: 'from gigs.models import Order\nfrom live.base import sio\n\n\n@sio.event\nasync def watch_order(sid, data):\n    order_id = data["order_id"]\n    session = await sio.get_session(sid)\n    await sio.enter_room(sid, f"order-{order_id}")\n    mine = await Order.objects.filter(pk=order_id, customer_id=session["customer_id"]).aexists()\n    return "ok" if mine else "no"\n', why: 'enters the room before the check' },
        { code: 'from gigs.models import Order\nfrom live.base import sio\n\n\n@sio.event\nasync def watch_order(sid, data):\n    order_id = data["order_id"]\n    session = await sio.get_session(sid)\n    if not Order.objects.filter(pk=order_id, customer_id=session["customer_id"]).exists():\n        return "no"\n    await sio.enter_room(sid, f"order-{order_id}")\n    return "ok"\n', why: 'a blocking query in async code' },
      ],
      alsoRight: [
        `
from gigs.models import Order
from live.base import sio


@sio.event
async def watch_order(sid, data):
    session = await sio.get_session(sid)
    order = await Order.objects.filter(pk=data["order_id"]).afirst()
    if order is None or order.customer_id != session["customer_id"]:
        return "no"
    await sio.enter_room(sid, f"order-{order.pk}")
    return "ok"
`,
        'from gigs.models import Order\nfrom live.base import sio\n\n\n@sio.event\nasync def watch_order(sid, data):\n    session = await sio.get_session(sid)\n    try:\n        order = await Order.objects.aget(pk=data["order_id"], customer_id=session["customer_id"])\n    except Order.DoesNotExist:\n        return "no"\n    await sio.enter_room(sid, f"order-{order.id}")\n    return "ok"\n',
        'from asgiref.sync import sync_to_async\nfrom gigs.models import Order\nfrom live.base import sio\n\n\ndef owner_of(order_id):\n    order = Order.objects.filter(pk=order_id).first()\n    return order.customer_id if order else None\n\n\n@sio.event\nasync def watch_order(sid, data):\n    session = await sio.get_session(sid)\n    owner = await sync_to_async(owner_of)(data["order_id"])\n    if owner != session["customer_id"]:\n        return "no"\n    await sio.enter_room(sid, f"order-{data[\'order_id\']}")\n    return "ok"\n',
      ],
      done: 'It is the same rule as in a view: check the owner of the row. A socket message is a request too.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The app needs more and more rooms. An agent got tired of writing a new function for each one.',
      pr: 'One handler for all rooms',
      claim: 'The app can now join any room it needs, with one small function. Less code on the server.',
      file: 'live/server.py',
      diff: `
 @sio.event
 async def connect(sid, environ, auth):
     customer_id = customer_for(auth)
     if customer_id is None:
         return False
     await sio.save_session(sid, {"customer_id": customer_id})


 @sio.event
-async def watch_event(sid, data):
-    await sio.enter_room(sid, f"event-{data['event_id']}")
+async def join(sid, data):
+    await sio.enter_room(sid, data["room"])
`,
      bug: [13],
      found: 'The phone sends the name of the room, and the server believes it. Nobody checks if this person may be in there.',
      miss: 'That line is fine. Which value comes straight from the phone, and what can somebody do with it?',
      questions: [
        { ask: 'What can a curious customer do now?', options: [
          { text: 'Nothing, you must be logged in to connect', why: 'They are logged in, as themselves. The login says who they are, not what they may see.' },
          { text: 'Join `customer-2`, and read Ben’s private news', right: true, why: 'It takes one line in the browser’s console. And nobody notices, because Ben still gets his messages too.' },
          { text: 'Send messages to Ben in his name', why: 'Being in a room only lets you **hear** things. Sending goes through your own functions on the server.' },
        ] },
        { ask: 'What would you ask for instead?', options: [
          { text: 'One function for each kind of room, and each one checks', right: true, why: 'The phone sends an id, like `event_id`. The server builds the room name, and looks if this customer may go in.' },
          { text: 'Room names that are hard to guess', why: 'Names end up in logs and in the app’s code. A secret name is not a check.' },
          { text: 'A check in the app before it calls `join`', why: 'People can change what runs in their own browser. The check must be on the server.' },
        ] },
      ],
      ask: 'Who picks the room name, the server or the phone? And who checks it?',
    },
  ],
  simulated: 'There is no network in this page. `socketio` is a small stand-in with the same function names, and `lab_client()` plays a phone, so you can see what each one heard. The real server ignores messages it has no function for, while the stand-in tells you. The Django queries are real.',
  sources: [
    { label: 'python-socketio: the server', url: 'https://python-socketio.readthedocs.io/en/stable/server.html' },
    { label: 'python-socketio: rooms', url: 'https://python-socketio.readthedocs.io/en/stable/server.html#rooms' },
    { label: 'Socket.IO: what it is, and what it is not', url: 'https://socket.io/docs/v4/' },
    { label: 'Socket.IO: what happens to missed messages', url: 'https://socket.io/docs/v4/delivery-guarantees' },
    { label: 'MDN: the WebSocket API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API' },
  ],
} satisfies Lesson;
