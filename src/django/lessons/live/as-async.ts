import type { Lesson } from '../../types';

const CALL_JS = 'async function hello() {\n  console.log("hello");\n}\n\nconst x = hello();\nconsole.log("after the call");\nawait x;';
const CALL_PY = 'async def hello():\n    print("hello")\n\nasync def main():\n    x = hello()\n    print("after the call")\n    await x';

export default {
  id: 'as-async',
  steps: [
    {
      kind: 'watch',
      title: 'Same words, one big surprise',
      intro: 'You know `async` and `await` from JavaScript. Python has them too, and they look the same. Watch what happens when you **call** an async function.',
      words: [
        ['Coroutine', 'What you get when you call an `async def` function: work that is ready, but has not started.'],
        ['Event loop', 'The part that decides which waiting piece of work goes on next. JS has one built in. In Python you start it yourself.'],
      ],
      scenes: [
        { say: 'Two programs that look the same. Left is JavaScript, right is Python.', view: [{ t: 'row', blocks: [{ t: 'code', lang: 'js', file: 'JavaScript', text: CALL_JS }, { t: 'code', file: 'Python', text: CALL_PY }] }] },
        { button: 'Call hello()', say: 'JavaScript starts at once and prints `hello`. Python prints **nothing**. It only makes a coroutine and puts it in `x`.', view: [{ t: 'row', blocks: [{ t: 'code', lang: 'js', file: 'JavaScript', text: CALL_JS, on: 5 }, { t: 'code', file: 'Python', text: CALL_PY, on: 5 }] }, { t: 'row', blocks: [{ t: 'out', title: 'JS printed', text: 'hello' }, { t: 'out', title: 'Python printed', text: ' ', tone: 'warn' }] }] },
        { button: 'Run the next line', say: 'Both go on. In Python, `hello` still did not run.', view: [{ t: 'row', blocks: [{ t: 'code', lang: 'js', file: 'JavaScript', text: CALL_JS, on: 6 }, { t: 'code', file: 'Python', text: CALL_PY, on: 6 }] }, { t: 'row', blocks: [{ t: 'out', title: 'JS printed', text: 'hello\nafter the call' }, { t: 'out', title: 'Python printed', text: 'after the call' }] }] },
        { button: 'Now await it', say: '`await` is what makes Python run the coroutine. So the two lines come out the other way round.', view: [{ t: 'row', blocks: [{ t: 'code', lang: 'js', file: 'JavaScript', text: CALL_JS, on: 7 }, { t: 'code', file: 'Python', text: CALL_PY, on: 7 }] }, { t: 'row', blocks: [{ t: 'out', title: 'JS printed', text: 'hello\nafter the call' }, { t: 'out', title: 'Python printed', text: 'after the call\nhello', tone: 'good' }] }] },
      ],
      moral: 'In JS, a call starts the work. In Python, a call only **prepares** it. Forget the `await`, and it never happens.',
    },
    {
      kind: 'code',
      title: 'Two waits at the same time',
      intro: '`asyncio` is the part of Python that runs async code. Here we ask two services, first one after the other, then both together.',
      code: `
import asyncio
import time


async def ask(service, seconds):
    await asyncio.sleep(seconds)
    return f"{service} is ready"


async def main():
    start = time.monotonic()
    await ask("map", 2)
    await ask("weather", 1)
    print("in a row:", round(time.monotonic() - start), "s")

    start = time.monotonic()
    answers = await asyncio.gather(ask("map", 2), ask("weather", 1))
    print("together:", round(time.monotonic() - start), "s")
    print(answers)


asyncio.run(main())
`,
      js: `
async function main() {
  await ask("map", 2);
  await ask("weather", 1);

  const answers = await Promise.all([
    ask("map", 2),
    ask("weather", 1),
  ]);
}

main();
`,
      stops: [
        { line: 5, say: '`async def` makes an async function. It may use `await` inside, like in JS.' },
        { line: 6, say: 'This stands for a slow answer from another server. While we wait here, the event loop is free to do other work.' },
        { line: [12, 13], js: [2, 3], say: 'One after the other. The second question starts when the first answer is here. 2 + 1 = 3 seconds. (`time.monotonic()` is a clock for measuring, like `performance.now()` in JS.)', show: 'in a row: 3 s' },
        { line: 17, js: [5, 8], say: '`asyncio.gather` is Python’s `Promise.all`. It starts both, and waits for both. You give them side by side, not in a list.', show: 'together: 2 s, as long as the slowest one' },
        { line: 19, js: 5, say: 'The answers come in the order you **asked**, not in the order they arrived. The weather was faster, but it is still second.' },
        { line: 22, js: 11, say: 'JS always has an event loop. A Python program starts one with `asyncio.run(...)`, once, at the very bottom. In an async Django view you don’t write this line, the server does it for you.' },
      ],
      lab: {},
      output: `
in a row: 3 s
together: 2 s
['map is ready', 'weather is ready']
`,
    },
    {
      kind: 'sim',
      title: 'Four requests, one worker',
      intro: 'All of this happens in **one** thread. So it only works if everybody is polite: whoever waits must say `await`. Send the requests, and then let one of them be rude.',
      words: [['Thread', 'One line of work inside a process. It can do only one thing at a time.'], ['Blocking', 'Waiting while holding on to the only thread, so that nobody else can work.']],
      sim: 'eventloop',
      done: 'With `await`, a waiting request steps aside. Without it, the request keeps the thread, and **everybody** stands still. One bad line can slow down the whole server.',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Your JS feeling is right in one of these, and wrong in the other two.',
      questions: [
        { ask: 'Somebody forgot an `await`. What does this print?', code: 'async def get_seats():\n    return 12\n\nasync def main():\n    seats = get_seats()\n    print(seats)', options: [
          { text: '12', why: 'Without `await`, nobody ran the function. So there is no 12 yet.' },
          { text: '<coroutine object get_seats at 0x...>', right: true, why: 'You print the unopened box. When you see this text on a page or in a log, look for a missing `await`. Python also warns that it “was never awaited”.' },
          { text: 'None', why: 'It would be `None` if the function ran and gave nothing back. It did not even run.' },
        ] },
        { ask: 'Three of these run together with `asyncio.gather`. How long does it take?', code: 'async def ask_partner(name):\n    time.sleep(1)\n    return name', options: [
          { text: '1 second, because gather runs them together', why: 'That needs `await asyncio.sleep(1)`. `time.sleep` does not give the thread to the others.' },
          { text: '3 seconds, one after the other', right: true, why: '`time.sleep` blocks the only thread. The word `async` in front of the function does not help. The same is true for `requests.get`, and for long calculations.' },
          { text: 'It fails, `time.sleep` is not allowed there', why: 'Python lets you do it, with no error. That is why it is so easy to miss.' },
        ] },
        { ask: 'You gather a list of three calls. The second one raises an error. What do you get?', options: [
          { text: 'The error, right at your `await` line', right: true, why: 'Like `Promise.all`. The other two still run, but you don’t get their answers. With `return_exceptions=True` you get all three back, and the error is one of them.' },
          { text: 'Two answers, and `None` in the middle', why: 'You would never notice the error then. Python tells you.' },
          { text: 'Two answers, the broken one is skipped', why: 'Then the answers would no longer match the questions.' },
        ] },
      ],
    },
    {
      kind: 'code',
      title: 'Stop waiting, and work on the side',
      intro: 'Two more tools you will meet. One gives up when something takes too long. The other starts work that nobody waits for.',
      code: `
import asyncio

running = set()

async def write_log(text):
    await asyncio.sleep(1)
    print("log:", text)

async def get_weather():
    await asyncio.sleep(60)
    return "sunny"

async def main():
    task = asyncio.create_task(write_log("page opened"))
    running.add(task)
    task.add_done_callback(running.discard)
    try:
        async with asyncio.timeout(3):
            print(await get_weather())
    except TimeoutError:
        print("no weather today")

asyncio.run(main())
`,
      js: `
// In JS this is easy to start, and easy to forget:
writeLog("page opened");

// Giving up after 3 seconds:
const stop = AbortSignal.timeout(3000);
const weather = await fetch(url, { signal: stop });
`,
      jsTitle: 'Roughly the same in JavaScript',
      stops: [
        { line: 14, js: 2, say: '`create_task` puts the coroutine in the event loop, and we go straight on. It gets its first turn when we reach an `await`. This is the closest thing to a plain async call in JS, which starts right away.' },
        { line: [15, 16], say: 'Keep the task in a set, and take it out when it is done. Python’s event loop holds a task only loosely. If nobody else holds it, it can be thrown away in the middle of its work.' },
        { line: 18, js: 5, say: 'Everything inside this block gets 3 seconds. After that, the work inside is stopped.' },
        { line: 19, js: 6, say: 'The weather service needs a whole minute today. We don’t want people to wait for that.' },
        { line: [20, 21], say: 'The block ends with a `TimeoutError`. Catch it **outside** of the `async with`, and show the page without the weather.', show: 'after 3 s: "no weather today"' },
      ],
      lab: {},
      output: `
log: page opened
no weather today
`,
    },
    {
      kind: 'fill',
      title: 'A page that does not hang',
      intro: 'The event page also shows how many people are looking at it. That count comes from another service, and it is only nice to have. Give it 2 seconds.',
      template: `
import asyncio
from services import count_viewers

async def viewers_text(event_id):
    try:
        async with asyncio.{{1}}(2):
            count = {{2}} count_viewers(event_id)
    except {{3}}:
        return ""
    return f"{count} people are looking"
`,
      gaps: [
        { answer: 'timeout', hint: 'Give up when this many seconds are over.', wrong: 'sleep', tips: [[/^wait_for$/, 'That is real too, but it is used in another way. After `async with` you need the short word.'], [/^sleep$/, '`sleep` waits **always**. We want to give up when it takes too long.']] },
        { answer: 'await', hint: 'A call alone only makes a coroutine. What makes it run?', wrong: '', tips: [[/^async$/, '`async` goes in front of a function you write. To get the result of one, you need the other word.']] },
        { answer: 'TimeoutError', hint: 'The error that comes when the time is up.', wrong: 'ValueError', tips: [[/^(Timeout|TimeOutError|TimeoutException)$/, 'Close. Python writes it as one name, `Timeout` and then `Error`.']] },
      ],
      lab: {
        given: { 'services.py': `
import asyncio

seconds = 1     # how slow the other service is today


async def count_viewers(event_id):
    await asyncio.sleep(seconds)
    return 40 + event_id
` },
        demo: 'import services\n\nprint("quick day:", repr(await viewers_text(1)))\nservices.seconds = 30\nstart = elapsed()\nprint("slow day:", repr(await viewers_text(1)), "after", elapsed() - start, "s")',
      },
      checks: `
import services

@check("On a normal day it shows the count")
def _():
    services.seconds = 1
    eq(run(viewers_text(2)), "42 people are looking")

@check("On a slow day it gives up after 2 seconds, with an empty text")
def _():
    services.seconds = 30
    start = elapsed()
    eq(run(viewers_text(2)), "")
    eq(round(elapsed() - start), 2, "Seconds that the visitor waited:")
`,
      done: 'Every call to another service should have a time limit. If you don’t choose one, a bad day over there becomes your bad day.',
    },
    {
      kind: 'write',
      title: 'Make the event page three times faster',
      intro: 'This function works. But it asks three services one after the other, and each needs a second. Nobody depends on anybody else, so ask all three **at the same time**.',
      starter: `
import asyncio
from services import get_artists, get_event, get_reviews


async def event_page(event_id):
    event = await get_event(event_id)
    artists = await get_artists(event_id)
    reviews = await get_reviews(event_id)
    return {"event": event, "artists": artists, "reviews": reviews}
`,
      answer: `
import asyncio
from services import get_artists, get_event, get_reviews


async def event_page(event_id):
    event, artists, reviews = await asyncio.gather(
        get_event(event_id),
        get_artists(event_id),
        get_reviews(event_id),
    )
    return {"event": event, "artists": artists, "reviews": reviews}
`,
      hints: ['Which tool is Python’s `Promise.all`? You saw it in the second step.', 'Give the three calls to `asyncio.gather(...)`, **without** an `await` in front of each. One `await` goes in front of `gather`.', 'You get the three answers in the same order: `event, artists, reviews = await asyncio.gather(...)`.'],
      tips: [[/Promise/, 'Python’s name for it is `asyncio.gather`.'], [/gather\(\s*\[/, '`Promise.all` wants a list. `gather` wants the calls side by side, without the square brackets.'], [/gather\([^)]*await/, 'With `await` inside, each call is finished before the next one starts. Only put it in front of `asyncio.gather`.']],
      lab: {
        given: { 'services.py': `
import asyncio


async def get_event(event_id):
    await asyncio.sleep(1)
    return f"Event {event_id}"


async def get_artists(event_id):
    await asyncio.sleep(1)
    return ["Nila", "Sam Rao"]


async def get_reviews(event_id):
    await asyncio.sleep(1)
    return ["Loved it", "Too loud"]
` },
        demo: 'start = elapsed()\nprint(await event_page(1))\nprint("it took", elapsed() - start, "seconds")',
      },
      checks: `
@check("The page still has the event, the artists and the reviews")
def _():
    eq(run(event_page(4)), {"event": "Event 4", "artists": ["Nila", "Sam Rao"], "reviews": ["Loved it", "Too loud"]})

@check("It takes 1 second, not 3")
def _():
    start = elapsed()
    run(event_page(4))
    took = round(elapsed() - start)
    ok(took == 1, f"It took {took} seconds. The three calls still wait for each other.")
`,
      wrong: [
        { code: 'import asyncio\nfrom services import get_artists, get_event, get_reviews\n\n\nasync def event_page(event_id):\n    event, artists, reviews = asyncio.gather(\n        get_event(event_id), get_artists(event_id), get_reviews(event_id)\n    )\n    return {"event": event, "artists": artists, "reviews": reviews}\n', why: 'no await in front of gather' },
        { code: 'import asyncio\nfrom services import get_artists, get_event, get_reviews\n\n\nasync def event_page(event_id):\n    event = get_event(event_id)\n    artists = get_artists(event_id)\n    reviews = get_reviews(event_id)\n    return {"event": await event, "artists": await artists, "reviews": await reviews}\n', why: 'works in JS, but a Python call does not start the work' },
        { code: 'import asyncio\nfrom services import get_artists, get_event, get_reviews\n\n\nasync def event_page(event_id):\n    event, reviews, artists = await asyncio.gather(\n        get_event(event_id), get_artists(event_id), get_reviews(event_id)\n    )\n    return {"event": event, "artists": artists, "reviews": reviews}\n', why: 'mixes up the order of the answers' },
      ],
      alsoRight: [
        `
import asyncio
from services import get_artists, get_event, get_reviews


async def event_page(event_id):
    calls = [get(event_id) for get in (get_event, get_artists, get_reviews)]
    answers = await asyncio.gather(*calls)
    return dict(zip(["event", "artists", "reviews"], answers))
`,
        'import asyncio\nfrom services import get_artists, get_event, get_reviews\n\n\nasync def event_page(event_id):\n    event = asyncio.create_task(get_event(event_id))\n    artists = asyncio.create_task(get_artists(event_id))\n    reviews = asyncio.create_task(get_reviews(event_id))\n    return {"event": await event, "artists": await artists, "reviews": await reviews}\n',
        'import asyncio\nfrom services import get_artists, get_event, get_reviews\n\n\nasync def event_page(event_id):\n    async with asyncio.TaskGroup() as group:\n        event = group.create_task(get_event(event_id))\n        artists = group.create_task(get_artists(event_id))\n        reviews = group.create_task(get_reviews(event_id))\n    return {"event": event.result(), "artists": artists.result(), "reviews": reviews.result()}\n',
      ],
      done: 'From 3 seconds to 1, and no extra thread or server. This is where async is at its best: **waiting** for several things.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A page shows ticket prices from three partner sites. An agent made it async, to ask all three at once.',
      pr: 'Load partner prices at the same time',
      claim: 'Uses `asyncio.gather`, so the page waits for the slowest partner only, not for all three in a row.',
      file: 'partners.py',
      diff: `
-def get_price(url):
-    return requests.get(url, timeout=5).json()["price"]
+async def get_price(url):
+    answer = requests.get(url, timeout=5)
+    return answer.json()["price"]


-def all_prices(urls):
-    return [get_price(url) for url in urls]
+async def all_prices(urls):
+    return await asyncio.gather(*[get_price(url) for url in urls])
`,
      bug: [4],
      found: '`requests.get` is a normal, blocking call. It holds the only thread until the partner answers, so nothing runs at the same time.',
      miss: 'That line is fine. Find the place where we really wait for the partner. Does it say `await`?',
      questions: [
        { ask: 'Each partner needs 1 second. What happens on the live async server?', options: [
          { text: 'The page takes 1 second', why: 'That was the promise. But `gather` can only switch at an `await`, and there is none inside `get_price`.' },
          { text: 'The page takes 3 seconds, and all other visitors wait too', right: true, why: 'It is worse than before. The old version held up one worker. This one holds the thread that everybody shares.' },
          { text: 'The page gets an error', why: 'It gives the right prices, and the tests are green. Only the time is wrong.' },
        ] },
        { ask: 'Which fix makes it really run together?', options: [
          { text: 'Use an async HTTP package, and `await` its `get`', right: true, why: 'For example `httpx` with its `AsyncClient`. If you must keep `requests`, `await asyncio.to_thread(requests.get, url, timeout=5)` moves the waiting to another thread.' },
          { text: 'Write `await requests.get(url)`', why: '`requests.get` gives back a normal answer, not something you can await. That is an error, and it comes after the blocking wait.' },
          { text: 'Put `await asyncio.sleep(0)` in front of it', why: 'That lets others go first for a moment. Then the blocking call still holds the thread.' },
        ] },
      ],
      ask: 'Inside this `async def`, is there any slow line without `await`?',
    },
  ],
  simulated: 'The event loop here is Python’s real `asyncio`, but its clock is pretend. A wait of 60 seconds is over at once, and the lab counts the seconds for you. “Four requests, one worker” is a model with made-up times.',
  sources: [
    { label: 'Python 3.12: coroutines and tasks', url: 'https://docs.python.org/3.12/library/asyncio-task.html' },
    { label: 'Python 3.12: asyncio.create_task, and why to keep it', url: 'https://docs.python.org/3.12/library/asyncio-task.html#asyncio.create_task' },
    { label: 'Python 3.12: running blocking code', url: 'https://docs.python.org/3.12/library/asyncio-dev.html#running-blocking-code' },
    { label: 'MDN: async function', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function' },
  ],
} satisfies Lesson;
