import type { Lesson } from '../../types';

const app = 'visits = 0\n\ndef home():\n    global visits\n    visits += 1\n    return f"Visit {visits}"';

export default {
  id: 'web-server',
  steps: [
    {
      kind: 'watch',
      title: 'A visit counter that can’t count',
      intro: 'A small site counts its visitors in a variable. On a laptop it works. On the live site it goes wrong. Watch where the number lives.',
      words: [
        ['Process', 'A program that is running right now. The file on disk is the recipe. The process is the cooking.'],
        ['Memory', 'Where a process keeps its variables. Very fast, private to that process, and gone when it stops.'],
        ['Worker', 'One of several processes that run the same server code, so more people can be helped at once.'],
      ],
      scenes: [
        { say: 'This is the whole site. `global visits` tells Python: use the variable from the top of the file. On your laptop, one process runs it, and the count goes 1, 2, 3.', view: [{ t: 'code', file: 'site.py', text: app, on: [4, 5] }] },
        { button: 'Go live', say: 'The live server starts the same file **twice**, as two workers. Each one runs line 1 for itself. So there are two variables called `visits`.', view: [{ t: 'compare', sides: [{ title: 'Worker A', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '0' }] }] }, { title: 'Worker B', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '0' }] }] }] }] },
        { button: 'Asha opens the page', say: 'Her request goes to worker A. A counts to 1. B does not hear about it.', view: [{ t: 'compare', sides: [{ title: 'Worker A', tone: 'good', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '1', tone: 'good' }] }, { t: 'screen', title: 'Asha sees', kind: 'message', lines: ['Visit 1'] }] }, { title: 'Worker B', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '0' }] }] }] }] },
        { button: 'Ben opens the page', say: 'His request goes to worker B, because B is free. He is visitor number 2, but he reads “Visit 1”.', view: [{ t: 'compare', sides: [{ title: 'Worker A', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '1' }] }] }, { title: 'Worker B', tone: 'bad', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '1', tone: 'bad' }] }, { t: 'screen', title: 'Ben sees', kind: 'message', lines: ['Visit 1'] }] }] }] },
        { button: 'Put a new version live', say: 'To run new code, the old processes stop and new ones start. That is a **deploy**. Line 1 runs again. Every count is back to 0.', view: [{ t: 'compare', sides: [{ title: 'New worker A', tone: 'warn', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '0', tone: 'warn' }] }] }, { title: 'New worker B', tone: 'warn', blocks: [{ t: 'vars', title: 'Its memory', items: [{ name: 'visits', value: '0', tone: 'warn' }] }] }] }] },
        { button: 'Move the number out', say: 'Now the count lives in the database, outside of both workers. It does not matter who answers, or who gets restarted.', view: [{ t: 'flow', nodes: [{ name: 'Worker A', icon: 'worker', note: 'keeps nothing' }, { name: 'Database', icon: 'db', note: 'visits = 2', tone: 'good' }, { name: 'Worker B', icon: 'worker', note: 'keeps nothing' }] }] },
      ],
      moral: 'A variable belongs to **one process**, and dies with it. What people care about goes to a place that all workers share: the database, or a shared cache.',
    },
    {
      kind: 'code',
      title: 'Two workers, side by side',
      intro: 'Here each worker is a small Python object, so you can watch both at once. Each one counts in its own memory **and** in a shared database.',
      code: `
class Worker:
    def __init__(self, name, database):
        self.name = name
        self.visits = 0
        self.database = database

    def handle(self):
        self.visits += 1
        self.database["visits"] += 1
        print(self.name, "| memory", self.visits,
              "| database", self.database["visits"])


database = {"visits": 0}
a = Worker("A", database)
b = Worker("B", database)
a.handle()
b.handle()
a.handle()

a = Worker("new A", database)  # a deploy
a.handle()
`,
      js: `
// A Node server has the same trap.
let visits = 0;

app.get("/", (req, res) => {
  visits += 1;  // only in this process
  res.send("Visit " + visits);
});

// In React you know it too: state in one tab
// is not the state in another tab.
`,
      jsTitle: 'You know this from JavaScript',
      stops: [
        { line: 4, js: 2, say: 'Every worker starts with its own zero. This is the `visits` from the story: one for each process.' },
        { line: 5, say: 'The database is given in from outside. Both workers get **the same one**.', show: 'a.database is b.database  ->  True' },
        { line: [17, 19], js: 5, say: 'Three requests: A, B, A. The number in memory says 1, 1, 2. The database says 1, 2, 3, and that is the truth.', show: 'A memory 2, B memory 1, database 3' },
        { line: 21, say: 'A deploy: the old process is gone and a fresh one takes its place. `__init__` runs again, so `self.visits` is 0.', show: 'new A memory 0, database 3' },
        { line: 22, say: 'The fresh worker says 1 for its own memory. The database goes on counting to 4, as if nothing had happened.' },
      ],
      lab: {},
      output: `
A | memory 1 | database 1
B | memory 1 | database 2
A | memory 2 | database 3
new A | memory 1 | database 4
`,
      more: [{ title: 'Why not run one single worker?', text: 'On your laptop you often do. But one simple worker helps one person at a time, and if it crashes, the site is down. So live sites start several, often on more than one computer. Write your code as if the next request always goes to a different one.' }],
    },
    {
      kind: 'watch',
      title: 'How a request finds the process',
      intro: 'You have seen `localhost:5173` when you start a React app. Here is what the two halves mean, and what happens when everybody comes at once.',
      words: [['localhost', 'A name for “this same computer”. On your friend’s computer it means your friend’s computer.'], ['Port', 'A door number on a computer. A server listens at one of them.']],
      scenes: [
        { say: 'One computer can run many servers. Each one listens at a door with a number. Your React tool may sit at 5173, and Django likes 8000.', view: [{ t: 'table', name: 'http://localhost:8000/events/', cols: ['Part', 'Means'], rows: [{ cells: ['localhost', 'this computer'] }, { cells: ['8000', 'the door Django listens at'] }, { cells: ['/events/', 'what you want from it'] }] }] },
        { button: 'Now the live site', say: 'On the live site you don’t type a port. For `https` the browser knocks at door 443. A program there hands each request to a free worker.', view: [{ t: 'flow', nodes: [{ name: 'Phones', icon: 'phone' }, { name: 'Door 443', icon: 'globe', note: 'hands out the work' }, { name: 'Workers', icon: 'worker', note: '2 of them' }], move: { from: 0, to: 2, label: 'request' } }] },
        { button: 'Two slow requests', say: 'A simple worker (people say “sync worker”) does **one request at a time**, from start to end. Two people ask for a big report. Both workers are busy now.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Second', rows: [{ lane: 0, text: 'Report for Asha', value: '0', tone: 'warn' }, { lane: 1, text: 'Report for Ben', value: '0', tone: 'warn' }] }] },
        { button: 'Chloe wants a tiny page', say: 'Her page takes no time to make. But nobody is free. She waits in line behind two reports she never asked for.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Second', rows: [{ lane: 0, text: 'Report for Asha', value: '0', tone: 'warn' }, { lane: 1, text: 'Report for Ben', value: '0', tone: 'warn' }, { lane: 0, text: 'Report done', value: '5' }, { lane: 0, text: 'Chloe’s page, at last', value: '5', tone: 'bad' }] }, { t: 'screen', title: 'Chloe’s phone, for 5 seconds', kind: 'loading', lines: [] }] },
      ],
      moral: 'A slow request does not only hurt the person who sent it. **It takes a worker away from everybody else.**',
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'The live site has 4 workers. On the laptop there is 1.',
      questions: [
        { ask: 'People upload photos. An agent keeps the progress of each upload in a dict at the top of a file. The app asks for it every second. What do people see on the live site?', code: 'progress = {}  # upload id -> percent\n\ndef get_progress(upload_id):\n    return progress.get(\n        upload_id, "not found"\n    )', options: [
          { text: 'It works, all workers run the same file', why: 'The same file, yes. But each worker made its own `progress` when it started.' },
          { text: 'Now and then the number, mostly “not found”', right: true, why: 'Only one of the 4 workers knows this upload. The other 3 have an empty dict. Bugs that come and go like this are a strong hint.' },
          { text: 'An error, because dicts can’t be shared', why: 'There is no error at all. That is what makes this bug hard to find.' },
        ] },
        { ask: 'Which of these is fine to keep in a variable at the top of a file?', options: [
          { text: 'How many seats are left', why: 'It changes, and every worker would have its own idea of it. Two people, one seat.' },
          { text: 'Who is logged in', why: 'The next request may go to another worker, and that one would ask you to log in again.' },
          { text: 'The most tickets one person may buy: 6', right: true, why: 'It never changes while the code runs. Each worker has its own 6, and they are all equal. That is fine.' },
        ] },
        { ask: 'At the same moment, four people each start a report that takes 10 seconds. Then you open the home page. What happens?', options: [
          { text: 'It loads at once, it is only a small page', why: 'Small or big, somebody has to make it. All 4 workers are busy.' },
          { text: 'It loads after about 10 seconds', right: true, why: 'You wait until one worker is free. Later in the course, slow work moves to the background, so this does not happen.' },
          { text: 'You get a 404', why: 'The page exists. There is just nobody free to answer yet.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Stay logged in on every worker',
      intro: 'Asha logs in on worker A. Her next request goes to worker B, and B must know her. Each phone sends along a secret code that says who it is. `shared` is a dict that all workers can reach.',
      template: `
class Worker:
    def __init__(self, shared):
        self.logins = {{1}}

    def login(self, code, name):
        {{2}}[code] = name

    def who(self, code):
        return self.logins.{{3}}(code, "nobody")

shared = {}
a = Worker(shared)
b = Worker(shared)
a.login("k7", "Asha")
print("worker A says:", a.who("k7"))
print("worker B says:", b.who("k7"))
`,
      gaps: [
        { answer: 'shared', hint: 'Don’t make a new dict here. Use the one that comes in from outside.', wrong: '{}', tips: [[/^\{\}$|^dict\(\)$/, 'That makes a new, empty dict for each worker. Then B will not know Asha.'], [/^self\./, 'It comes in as a plain argument, so there is no `self.` in front.']] },
        { answer: 'self.logins', hint: 'The same dict that `__init__` put on the object. Python needs a word in front of it.', wrong: 'logins', tips: [[/^logins$/, 'Almost. In Python you must say whose it is: `self.` in front.'], [/^this/, 'JS says `this`. Python says `self`.']] },
        { answer: 'get', hint: 'Read a key, with a second value for when it is missing.', wrong: 'find', tips: [[/^(find|fetch|read)$/, 'A dict has a short method for this, with three letters.']] },
      ],
      lab: {},
      checks: `
@check("The worker where Asha logged in knows her")
def _():
    shared = {}
    a = Worker(shared)
    a.login("k7", "Asha")
    eq(a.who("k7"), "Asha")

@check("The other worker knows her too")
def _():
    shared = {}
    a, b = Worker(shared), Worker(shared)
    a.login("k7", "Asha")
    ok(b.who("k7") == "Asha", f"Asha logged in on A, but worker B says “{b.who('k7')}”.")

@check("She is still logged in after a deploy")
def _():
    shared = {}
    Worker(shared).login("k7", "Asha")
    ok(Worker(shared).who("k7") == "Asha", "A fresh worker does not know Asha. Her login was lost in the deploy.")

@check("An unknown code is nobody")
def _():
    eq(Worker({}).who("zz"), "nobody")
`,
      done: 'Any worker can answer any request now. That is the goal: workers you can add, remove and restart whenever you like.',
    },
    {
      kind: 'write',
      title: 'One vote each, on every worker',
      intro: 'Fans vote for the artist of the month. The votes are in the database, but the list of people who voted is in memory. So Ben votes once **per worker**. Fix it.',
      starter: `
class Worker:
    def __init__(self, database):
        self.database = database
        self.voted = []

    def vote(self, name, artist):
        # Each person has one vote.
        # Give back True if it counted, False if not.
        if name in self.voted:
            return False
        self.voted.append(name)
        self.database["votes"][artist] += 1
        return True


# This is all the workers share:
# {"voted": [], "votes": {"Nila": 0, "Sam Rao": 0}}
`,
      answer: `
class Worker:
    def __init__(self, database):
        self.database = database

    def vote(self, name, artist):
        if name in self.database["voted"]:
            return False
        self.database["voted"].append(name)
        self.database["votes"][artist] += 1
        return True
`,
      hints: ['Which of the two, `self.voted` or `self.database`, do both workers see?', 'The database has a place for it already: the list under `"voted"`.', 'Change `self.voted` to `self.database["voted"]` in both lines, and delete the line in `__init__`.'],
      tips: [[/global /, 'A global variable has the same problem: every process has its own.'], [/^ {4}voted\s*=/m, 'A list on the class looks shared here, because both workers live in one small program. On a live site each process has its own copy of the class.']],
      lab: { demo: 'database = {"voted": [], "votes": {"Nila": 0, "Sam Rao": 0}}\na, b = Worker(database), Worker(database)\nprint("Ben on worker A:", a.vote("Ben", "Nila"))\nprint("Ben on worker B:", b.vote("Ben", "Nila"))\nprint(database)' },
      checks: `
def fresh():
    return {"voted": [], "votes": {"Nila": 0, "Sam Rao": 0}}

@check("A first vote counts")
def _():
    db = fresh()
    eq(Worker(db).vote("Asha", "Nila"), True)
    eq(db["votes"]["Nila"], 1)

@check("A second vote on the same worker does not")
def _():
    db = fresh()
    a = Worker(db)
    a.vote("Asha", "Nila")
    eq(a.vote("Asha", "Sam Rao"), False)
    eq(db["votes"], {"Nila": 1, "Sam Rao": 0})

@check("A second vote on another worker does not count either")
def _():
    db = fresh()
    a, b = Worker(db), Worker(db)
    a.vote("Ben", "Nila")
    again = b.vote("Ben", "Nila")
    ok(again is False and db["votes"]["Nila"] == 1, f"Ben voted on A and then on B. Nila now has {db['votes']['Nila']} votes.")

@check("Who voted is still known after a deploy")
def _():
    db = fresh()
    Worker(db).vote("Ben", "Nila")
    ok("Ben" in str(db["voted"]), "Ben is not in the database, so a restart would forget him. Put his name in database[\\"voted\\"].")
    eq(Worker(db).vote("Ben", "Nila"), False)

@check("Two different people can both vote")
def _():
    db = fresh()
    a, b = Worker(db), Worker(db)
    eq(a.vote("Asha", "Nila"), True)
    eq(b.vote("Chloe", "Nila"), True)
    eq(db["votes"]["Nila"], 2)
`,
      wrong: [
        { code: 'class Worker:\n    voted = []\n\n    def __init__(self, database):\n        self.database = database\n\n    def vote(self, name, artist):\n        if name in self.voted:\n            return False\n        self.voted.append(name)\n        self.database["votes"][artist] += 1\n        return True\n', why: 'a list on the class is still only in memory' },
        { code: 'class Worker:\n    def __init__(self, database):\n        self.database = database\n        self.voted = list(database["voted"])\n\n    def vote(self, name, artist):\n        if name in self.voted:\n            return False\n        self.voted.append(name)\n        self.database["voted"].append(name)\n        self.database["votes"][artist] += 1\n        return True\n', why: 'reads the shared list only once, when the worker starts' },
      ],
      alsoRight: [
        'class Worker:\n    def __init__(self, database):\n        self.database = database\n        self.voted = database["voted"]\n\n    def vote(self, name, artist):\n        if name in self.voted:\n            return False\n        self.voted.append(name)\n        self.database["votes"][artist] += 1\n        return True\n',
        'class Worker:\n    def __init__(self, database):\n        self.database = database\n\n    def vote(self, name, artist):\n        first = name not in self.database["voted"]\n        if first:\n            self.database["voted"] += [name]\n            self.database["votes"][artist] += 1\n        return first\n',
      ],
      done: 'The worker keeps nothing for itself now. In a real app the shared place is a table, and you will build one soon.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A payment company sometimes sends the same message twice. An agent made the second one harmless, and tested it on a laptop.',
      pr: 'Ignore repeated payment messages',
      claim: 'If the same payment comes in again, we skip it. Tested: sending it twice gives one ticket email.',
      file: 'payments.py',
      diff: `
+seen = set()
+
 def payment_arrived(payment_id, order_id):
+    if payment_id in seen:
+        return 200, "Already done"
+    seen.add(payment_id)
     mark_paid(order_id)
     send_ticket_email(order_id)
     return 200, "Thank you"
`,
      bug: [1, 4, 6],
      found: '`seen` is a variable in the memory of one process. The second message may go to another worker, and that one has never seen it.',
      miss: 'That line does its job. Ask where each value **lives**, and who else can see it.',
      questions: [
        { ask: 'The live site has 4 workers. The same payment message comes in twice. What does the customer get?', options: [
          { text: 'Always exactly one email', why: 'Only if both messages happen to reach the same worker. With 4 workers that is luck.' },
          { text: 'Often two emails', right: true, why: 'The second message mostly goes to a different worker, with an empty `seen`. The laptop test passed because a laptop runs one process.' },
          { text: 'No email at all', why: 'The first message always gets through. The trouble starts with the second one.' },
        ] },
        { ask: 'Where should the payment ids go?', options: [
          { text: 'Into the database', right: true, why: 'All workers see it, and it is still there after a deploy. There is a whole lesson on this later, about messages that arrive twice.' },
          { text: 'Into a bigger set, so none gets lost', why: 'The size is not the problem. Each worker has its own set, big or small.' },
          { text: 'Into a file next to the code', why: 'Many sites run on several computers, and each has its own disk. A deploy often starts with a clean disk too.' },
        ] },
      ],
      ask: 'Does this still work with two workers, and after a restart?',
    },
  ],
  simulated: 'The two workers here are two Python objects in one program, and the shared database is a dict. Real workers are separate processes, often on different computers. What the code shows about memory is the same.',
  sources: [
    { label: 'Gunicorn: how workers handle requests', url: 'https://gunicorn.org/design/' },
    { label: 'Django 5.2: the development server and its port', url: 'https://docs.djangoproject.com/en/5.2/ref/django-admin/#runserver' },
    { label: 'Django 5.2: local memory cache is private to each process', url: 'https://docs.djangoproject.com/en/5.2/topics/cache/#local-memory-caching' },
    { label: 'MDN: port', url: 'https://developer.mozilla.org/en-US/docs/Glossary/Port' },
  ],
} satisfies Lesson;
