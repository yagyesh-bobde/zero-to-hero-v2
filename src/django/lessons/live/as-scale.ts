import type { Lesson } from '../../types';

export default {
  id: 'as-scale',
  steps: [
    {
      kind: 'watch',
      title: 'Chloe is on the other server',
      intro: 'The ticket shop is busy, so now there are two live servers. Asha’s line goes to server 1. Chloe’s line goes to server 2. Both look at Folk Night.',
      words: [
        ['Pub/sub', 'Short for publish and subscribe. One program says something on a channel, and everybody who listens to that channel hears it. Redis can do this.'],
        ['Sticky session', 'A rule for the machine that shares out the visitors: the same phone always goes to the same server.'],
      ],
      scenes: [
        { say: 'An open line ends in **one** server. So each server has its own list of who is in a room. Neither knows the list of the other.', view: [{ t: 'row', blocks: [{ t: 'stack', name: 'Server 1: event-1', items: [{ text: 'Asha' }] }, { t: 'stack', name: 'Server 2: event-1', items: [{ text: 'Chloe' }] }] }] },
        { button: 'A seat is sold', say: 'Server 1 hears about the sale. It sends the news to everybody on its own list. Chloe is not on it, and nobody gets an error.', view: [{ t: 'row', blocks: [{ t: 'stack', name: 'Server 1: event-1', items: [{ text: 'Asha: 11 left', tone: 'good' }] }, { t: 'stack', name: 'Server 2: event-1', items: [{ text: 'Chloe: still 12', tone: 'bad' }] }] }] },
        { button: 'Put Redis in the middle', say: 'Now both servers listen to one channel in Redis. Server 1 publishes the news there. Server 2 hears it, looks at its own list, and finds Chloe.', view: [{ t: 'flow', nodes: [{ name: 'Server 1', icon: 'server', note: 'tells Asha' }, { name: 'Redis', icon: 'redis', note: 'one channel' }, { name: 'Server 2', icon: 'server', note: 'tells Chloe', tone: 'good' }], move: { from: 0, to: 2, label: '11 left', tone: 'good' } }] },
        { button: 'A worker has news too', say: 'A Celery worker has no open lines at all. But it can publish on the same channel. Then the live servers pass the news on.', view: [{ t: 'flow', nodes: [{ name: 'Celery worker', icon: 'worker', note: 'ticket is ready' }, { name: 'Redis', icon: 'redis', note: 'one channel' }, { name: 'Live servers', icon: 'server', note: 'each checks its list' }], move: { from: 0, to: 2, label: 'ticket_ready', tone: 'good' } }] },
        { button: 'One more trap', say: 'Socket.IO often starts with a few normal HTTP requests before the line is open. All of them must reach the **same** server. Server 2 does not know a visitor who said hello to server 1.', view: [{ t: 'timeline', lanes: ['Phone', 'Server 1', 'Server 2'], rows: [{ lane: 0, text: 'Hello' }, { lane: 1, text: 'Hello, your id is k7' }, { lane: 0, text: 'It is me, k7' }, { lane: 2, text: '400: Invalid session', tone: 'bad' }] }] },
      ],
      moral: 'Two servers need two things: a **shared channel**, so news reaches every server, and **sticky sessions**, so a phone keeps talking to the same one.',
    },
    {
      kind: 'code',
      title: 'Connect the servers, and the worker',
      intro: 'These are parts of two files, and the second one is shown without its imports. They need a real Redis and two running programs, so you can’t run them in this page. Read them slowly.',
      code: `
# live/server.py
import os
import socketio

REDIS_URL = os.environ["REDIS_URL"]

sio = socketio.AsyncServer(
    async_mode="asgi",
    client_manager=socketio.AsyncRedisManager(REDIS_URL),
)

# gigs/tasks.py
news = socketio.RedisManager(REDIS_URL, write_only=True)


@shared_task
def tell_seats(event_id):
    event = Event.objects.get(pk=event_id)
    room = f"event-{event_id}"
    news.emit("seats", {"left": event.seats_left}, room=room)
`,
      stops: [
        { line: 5, say: 'The address of Redis comes from the settings of the machine. All live servers and all workers must use the **same** one.' },
        { line: [7, 10], say: 'This is the whole change on the live server. With a `client_manager`, each `emit` also goes through Redis to the other servers. Your handlers stay as they are.' },
        { line: 13, say: 'The worker is normal, blocking code. So it uses `RedisManager`, without `Async` in the name. `write_only=True` means: I only talk, I don’t listen.' },
        { line: [16, 18], say: 'The task gets an id and reads the row itself, like every good task. So it sends the number that is true **now**.' },
        { line: [19, 20], say: 'It looks like the `emit` you know, but without `await`. (`room=` means the same as `to=`.) The worker has no phones. It drops the news in Redis, and each live server gives it to its own part of the room.' },
      ],
      more: [
        { title: 'Where do I start this task?', text: 'In the view that sells the seat, after the transaction is saved. If you start it earlier, the task may still read the old number.', code: `
with transaction.atomic():
    order = buy_seat(event_id, customer)
    transaction.on_commit(
        lambda: tell_seats.delay(event_id)
    )
` },
        { title: 'Can I turn off the HTTP requests at the start?', text: 'Yes. If the browser uses `transports: ["websocket"]`, it opens the WebSocket directly, and you don’t need sticky sessions. The price: people whose network blocks WebSockets can’t connect at all.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Three bugs with two servers',
      questions: [
        { ask: 'You deploy a new version. Server 2 is away for 5 seconds. In that time a seat is sold, and server 1 publishes it. What does server 2 do when it is back?', options: [
          { text: 'It reads the missed message from Redis', why: 'Redis pub/sub keeps nothing. It is like a radio: if yours was off, the song is gone.' },
          { text: 'It never hears about it', right: true, why: 'The Redis docs say it plainly: the message is lost forever. That’s why the app must load the real number again after each connect.' },
          { text: 'It asks server 1 for the news', why: 'The servers don’t talk to each other directly. They only share the channel.' },
        ] },
        { ask: 'With one server, all was fine. You add a second one. Now some visitors get `400 Invalid session`, again and again. What is missing?', options: [
          { text: 'Sticky sessions', right: true, why: 'The first requests of one visitor land on different servers. Tell the load balancer (it shares out the visitors) to send the same visitor to the same server. A JavaScript server calls this error `Session ID unknown`.' },
          { text: 'The Redis channel', why: 'You need it too, but it carries **news**. It does not teach server 2 who said hello to server 1.' },
          { text: 'A longer login time', why: 'This is not about the login of your customer. The unknown id belongs to the Socket.IO line.' },
        ] },
        { ask: 'The Celery log says `tell_seats` succeeded. No phone hears anything. The live server was started without a `client_manager`. Why is there no error?', options: [
          { text: 'Celery hides errors from Redis', why: 'There is no error to hide. Redis took the message.' },
          { text: 'The room is empty, so the news is saved for later', why: 'Nothing is saved for later. And the room may be full of people.' },
          { text: 'The worker published, but nobody listens', right: true, why: 'Publishing to a channel with no listeners is fine for Redis. So “the task succeeded” does not mean “the phone got it”. Test with a real phone.' },
        ] },
      ],
    },
    {
      kind: 'code',
      title: 'Join first, then read the truth',
      intro: 'Live messages can get lost. So don’t build the screen from messages alone. Each time a phone connects, it asks for the room again, and gets the real number back.',
      file: 'live/seats.py',
      code: `
from gigs.models import Event
from live.base import sio


@sio.event
async def watch_event(sid, data):
    event_id = data["event_id"]
    await sio.enter_room(sid, f"event-{event_id}")
    event = await Event.objects.aget(pk=event_id)
    return {"left": event.seats_left}
`,
      js: `
socket.on("connect", async () => {
  const now = await socket.emitWithAck(
    "watch_event", { event_id: 1 });
  showSeats(now.left);
});

socket.on("seats", (news) => showSeats(news.left));
`,
      jsTitle: 'In your React app',
      stops: [
        { line: [5, 7], js: [1, 3], say: 'In the app, `connect` fires the first time **and** after each reconnect. So the phone asks for its room again, every time.' },
        { line: 8, say: 'First, enter the room. From this moment on, she hears all news.' },
        { line: 9, say: 'Only then read the number from the database. In the other order there is a hole: a seat that is sold between the two lines would be missed.', show: 'event.seats_left = 10' },
        { line: 10, js: 4, say: 'The answer goes back to this one phone. The database is the truth. The live messages only make the screen faster.' },
      ],
      lab: {
        file: 'live/seats.py', django: true,
        hidden: { 'live/base.py': 'import socketio\n\nsio = socketio.AsyncServer(async_mode="asgi")\n' },
        demo: 'await Event.objects.filter(pk=1).aupdate(seats_left=12)\n\nphone = sio.lab_client()\nawait phone.connect()\nprint("first time: ", await phone.emit("watch_event", {"event_id": 1}))\n\nawait phone.disconnect()\nawait Event.objects.filter(pk=1).aupdate(seats_left=10)\nawait sio.emit("seats", {"left": 10}, to="event-1")\nprint("heard in the tunnel:", phone.received)\n\nphone = sio.lab_client()\nawait phone.connect()\nprint("back again: ", await phone.emit("watch_event", {"event_id": 1}))',
      },
      output: `
first time:  {'left': 12}
heard in the tunnel: []
back again:  {'left': 10}
`,
    },
    {
      kind: 'fill',
      title: 'Build the shared channel yourself',
      intro: 'Here is a tiny model, without any network. `Channel` plays Redis. Each `LiveServer` has its own rooms. Finish it, so that server 1 can reach a phone on server 2.',
      template: `
class LiveServer:
    def __init__(self, channel):
        self.channel = channel
        self.rooms = {}
        channel.{{1}}(self.deliver)

    def join(self, room, phone):
        self.rooms.setdefault(room, []).append(phone)

    def emit(self, room, text):
        self.channel.{{2}}(room, text)

    def deliver(self, room, text):
        phones = self.rooms.get(room, {{3}})
        for phone in phones:
            phone.append(text)
`,
      gaps: [
        { answer: 'subscribe', hint: 'When a server starts, it says: I want to hear this channel.', wrong: 'publish', tips: [[/^(listen|on)$/, 'Good idea, but look at the name of the method in `channel.py`.'], [/\(/, 'Only the name. The brackets are there already.']] },
        { answer: 'publish', hint: 'Don’t tell your own phones only. Say it on the channel.', wrong: 'subscribe', tips: [[/^(emit|send)$/, 'Close. The method in `channel.py` has another name.']] },
        { answer: '[]', hint: 'Server 1 may have nobody in this room. Then the loop needs something empty to go over.', wrong: 'None', tips: [[/^(None|null)$/, 'A `for` loop can’t go over `None`. It would crash.'], [/^0$/, 'You can’t loop over a number.']] },
      ],
      lab: {
        file: 'live_server.py',
        given: { 'channel.py': `
class Channel:
    def __init__(self):
        self.listeners = []

    def subscribe(self, listener):
        self.listeners.append(listener)

    def publish(self, room, text):
        for listener in self.listeners:
            listener(room, text)
` },
        demo: 'from channel import Channel\n\nredis = Channel()\none, two = LiveServer(redis), LiveServer(redis)\nasha, chloe = [], []\none.join("event-1", asha)\ntwo.join("event-1", chloe)\none.emit("event-1", "11 left")\nprint("asha: ", asha)\nprint("chloe:", chloe)',
      },
      checks: `
from channel import Channel

@check("News from server 1 reaches a phone on server 2")
def _():
    redis, chloe = Channel(), []
    one, two = LiveServer(redis), LiveServer(redis)
    two.join("event-1", chloe)
    one.emit("event-1", "11 left")
    eq(chloe, ["11 left"])

@check("Each phone hears it once")
def _():
    redis, asha, chloe = Channel(), [], []
    one, two = LiveServer(redis), LiveServer(redis)
    one.join("event-1", asha)
    two.join("event-1", chloe)
    two.emit("event-1", "10 left")
    eq((asha, chloe), (["10 left"], ["10 left"]))

@check("Another room hears nothing")
def _():
    redis, ben = Channel(), []
    one, two = LiveServer(redis), LiveServer(redis)
    two.join("event-2", ben)
    one.emit("event-1", "9 left")
    eq(ben, [])
`,
      done: 'That is the main idea of `AsyncRedisManager`. The news goes to **all** servers, and each server looks for its own phones.',
    },
    {
      kind: 'write',
      title: 'Who is here right now?',
      intro: 'The page shows who is looking at an event. Phones that lose their signal can’t say goodbye. So each phone says “still here” every 20 seconds, and we forget people who were quiet for 60 seconds. Write both functions.',
      words: [
        ['Presence', 'Knowing who is online at this moment.'],
        ['Heartbeat', 'A small “still here” message that comes again and again. No heartbeat for a while means: gone.'],
      ],
      starter: `
from django.core.cache import cache


def still_here(event_id, customer_id):
    # Remember this for 60 seconds from now.
    ...


def is_here(event_id, customer_id):
    # True or False
    ...
`,
      answer: `
from django.core.cache import cache


def key_for(event_id, customer_id):
    return f"here:{event_id}:{customer_id}"


def still_here(event_id, customer_id):
    cache.set(key_for(event_id, customer_id), True, timeout=60)


def is_here(event_id, customer_id):
    return cache.get(key_for(event_id, customer_id), False)
`,
      hints: ['The cache can forget things for you. You don’t need to write down any times.', 'Make one key for each pair of event and customer, like `here:1:2`. Both functions must build the same key.', '`cache.set(key, True, timeout=60)` in the first function, and `return cache.get(key, False)` in the second one.'],
      tips: [[/cache\.add\(/, '`add` does nothing if the key is there already. So the second heartbeat would not start the 60 seconds again.'], [/^\w+\s*=\s*(\{|set\(|dict\()/m, 'A variable lives in one server only. The other server would not see it. Use the cache.']],
      lab: {
        file: 'live/presence.py', django: true,
        demo: 'import time\n\nstill_here(1, 2)\nprint("Ben, now:", is_here(1, 2))\ntime.sleep(61)\nprint("Ben, 61 seconds later:", is_here(1, 2))',
      },
      checks: `
import time

@check("After a heartbeat, the customer is here")
def _():
    still_here(1, 2)
    ok(is_here(1, 2) is True, "is_here(1, 2) should be True right after still_here(1, 2).")

@check("Somebody who never came is not here")
def _():
    ok(is_here(1, 3) is False, f"is_here should give False, but it gave {is_here(1, 3)!r}.")

@check("After 61 quiet seconds, the customer is gone")
def _():
    still_here(1, 2)
    time.sleep(61)
    ok(not is_here(1, 2), "61 seconds without a heartbeat, and still here.")

@check("Each heartbeat starts the 60 seconds again")
def _():
    still_here(1, 2)
    time.sleep(40)
    still_here(1, 2)
    time.sleep(40)
    ok(is_here(1, 2), "The last heartbeat was 40 seconds ago, but the customer is gone.")

@check("Looking at event 1 does not mean looking at event 6")
def _():
    still_here(1, 2)
    ok(not is_here(6, 2), "Ben only looks at event 1.")

@check("The other server sees it too")
def _():
    from django.core.cache import cache
    still_here(1, 2)
    cache.clear()
    ok(not is_here(1, 2), "This is not kept in the shared cache, so a second server can’t see it.")
`,
      wrong: [
        { code: 'from django.core.cache import cache\n\n\ndef still_here(event_id, customer_id):\n    cache.add(f"here:{event_id}:{customer_id}", True, timeout=60)\n\n\ndef is_here(event_id, customer_id):\n    return cache.get(f"here:{event_id}:{customer_id}", False)\n', why: 'add does not renew the time' },
        { code: 'from django.core.cache import cache\n\n\ndef still_here(event_id, customer_id):\n    cache.set(f"here:{customer_id}", True, timeout=60)\n\n\ndef is_here(event_id, customer_id):\n    return cache.get(f"here:{customer_id}", False)\n', why: 'the event is not in the key' },
        { code: 'import time\n\nseen = {}\n\n\ndef still_here(event_id, customer_id):\n    seen[(event_id, customer_id)] = time.time()\n\n\ndef is_here(event_id, customer_id):\n    last = seen.get((event_id, customer_id))\n    return last is not None and time.time() - last < 60\n', why: 'memory of one server only' },
        { code: 'from django.core.cache import cache\n\n\ndef still_here(event_id, customer_id):\n    cache.set(f"here:{event_id}:{customer_id}", True)\n\n\ndef is_here(event_id, customer_id):\n    return cache.get(f"here:{event_id}:{customer_id}", False)\n', why: 'no timeout given, so it stays for the default 300 seconds' },
      ],
      alsoRight: [
        `
import time
from django.core.cache import cache


def still_here(event_id, customer_id):
    cache.set(f"seen:{event_id}:{customer_id}", time.time(), timeout=60)


def is_here(event_id, customer_id):
    return cache.has_key(f"seen:{event_id}:{customer_id}")
`,
        'from django.core.cache import cache\n\n\ndef still_here(event_id, customer_id):\n    cache.set(f"online-{event_id}-{customer_id}", "yes", 60)\n\n\ndef is_here(event_id, customer_id):\n    return cache.get(f"online-{event_id}-{customer_id}") is not None\n',
        'from django.core.cache import cache\n\n\ndef still_here(event_id, customer_id):\n    key = f"{event_id}/{customer_id}"\n    if not cache.touch(key, 60):\n        cache.set(key, 1, 60)\n\n\ndef is_here(event_id, customer_id):\n    return f"{event_id}/{customer_id}" in cache\n',
      ],
      done: 'Nobody has to clean up. The clock in the cache does it. In an async handler you would write `await cache.aset(...)`.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The event page should say “14 people are looking at this”. Two live servers are running.',
      pr: 'Show how many people are looking',
      claim: 'Counts the open lines for each event, and sends the new number when somebody opens the page. Tested on my laptop with three browsers.',
      file: 'live/seats.py',
      diff: `
+looking = {}
+
+
 @sio.event
 async def watch_event(sid, data):
     event_id = data["event_id"]
     room = f"event-{event_id}"
     await sio.enter_room(sid, room)
+    people = looking.setdefault(event_id, set())
+    people.add(sid)
+    await sio.emit("looking", {"count": len(people)}, to=room)
+
+
+@sio.event
+async def disconnect(sid, reason):
+    for people in looking.values():
+        people.discard(sid)
`,
      bug: [1, 9, 10, 11],
      found: 'This dictionary lives in the memory of one server. Server 1 counts its own phones, server 2 counts its own, and nobody has the full number.',
      miss: 'That line is fine. Ask yourself where the list of people is kept, and who can see it.',
      questions: [
        { ask: '9 people are on server 1, and 5 are on server 2. The servers share a Redis channel. What do people see?', options: [
          { text: '14, because Redis adds the numbers', why: 'The channel only passes messages on. It does not count anything.' },
          { text: 'The number jumps between about 9 and about 5', right: true, why: 'Both servers send **their** number to the whole room. The last message wins.' },
          { text: 'An error on server 2', why: 'Each server is happy with its own dictionary. Nothing crashes, it is only wrong.' },
        ] },
        { ask: 'Why did the test on the laptop look fine?', options: [
          { text: 'Three browsers are too few to see it', why: 'Two browsers are enough, if they are connected to two different servers.' },
          { text: 'A laptop has no Redis', why: 'It could have one. It would not help, because the count is not in Redis.' },
          { text: 'There was only one server', right: true, why: 'With one server, its memory **is** the full list. Try live features with two servers before you trust them.' },
        ] },
      ],
      ask: 'What happens to this with two servers? Is anything important kept in the memory of only one?',
    },
  ],
  simulated: 'There is no Redis, no second server and no network in this page. `socketio` is a small stand-in, `Channel` is a toy model of Redis pub/sub, and the 60 seconds pass on a pretend clock. The database queries and Django’s cache functions are real, but the cache here lives in memory.',
  sources: [
    { label: 'python-socketio: horizontal scaling', url: 'https://python-socketio.readthedocs.io/en/stable/server.html#horizontal-scaling' },
    { label: 'python-socketio: emitting from external processes', url: 'https://python-socketio.readthedocs.io/en/stable/server.html#emitting-from-external-processes' },
    { label: 'Socket.IO: using multiple nodes', url: 'https://socket.io/docs/v4/using-multiple-nodes/' },
    { label: 'Redis: pub/sub, and what happens to lost messages', url: 'https://redis.io/docs/latest/develop/pubsub/#delivery-semantics' },
    { label: 'Django 5.2: the cache functions', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#the-low-level-cache-api' },
  ],
} satisfies Lesson;
