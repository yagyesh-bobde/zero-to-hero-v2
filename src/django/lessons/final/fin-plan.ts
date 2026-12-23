import type { Lesson } from '../../types';

export default {
  id: 'fin-plan',
  steps: [
    {
      kind: 'watch',
      title: 'It starts with a message',
      intro: 'In this last part you build one real feature, from the URL to the test. Before any code, you read the request. Watch what happens when nobody asks questions.',
      words: [['Waitlist', 'A line of people who want a ticket for a show that is sold out.'], ['Feature request', 'A message that asks for something new in the app. It is often short, and it often leaves things out.']],
      scenes: [
        { say: 'This lands in your chat on a Monday. It sounds easy.', view: [{ t: 'screen', title: 'Message from the ticket team', kind: 'message', lines: ['Loud Fridays is sold out.', 'Can we have a waitlist?', 'If someone cancels, the next', 'person should get the seat.'] }] },
        { button: 'Build it right away', say: 'An agent builds it in a minute. People can join. When Ben cancels one seat, the code emails everyone in line.', view: [{ t: 'compare', sides: [{ title: 'Dev, first in line', blocks: [{ t: 'screen', title: 'A seat is free!', kind: 'message', lines: ['Loud Fridays'] }] }, { title: 'Asha, second', tone: 'bad', blocks: [{ t: 'screen', title: 'A seat is free!', kind: 'message', lines: ['Loud Fridays'] }] }] }, { t: 'note', tone: 'bad', text: 'Two people hurry to the app. There is **one** seat. Asha is faster, so Dev waited in line for nothing.' }] },
        { button: 'What did nobody ask?', say: 'The code did what the message said. The message left out the hard parts. These are the questions to ask first.', view: [{ t: 'stack', name: 'Questions', items: [{ text: 'Do we tell one person, or everyone?' }, { text: 'How long is the seat theirs?' }, { text: 'Can other people buy it in that time?' }, { text: 'What if they never answer?' }, { text: 'Can one person be in line twice?' }] }] },
        { button: 'Read the answers', say: 'You ask, and the ticket team answers in five minutes. Now you know what to build.', view: [{ t: 'table', name: 'What we agreed', cols: ['Question', 'Answer'], rows: [{ cells: ['Who is told?', 'The first in line'] }, { cells: ['For how long?', '30 minutes'] }, { cells: ['Can others buy it?', 'No, the seat is held'] }, { cells: ['No answer?', 'Next person gets it'] }, { cells: ['In line twice?', 'No, once per show'] }] }] },
        { button: 'Follow one seat', say: 'Tell the answers as a story about one seat. If you can tell the story, you can build it.', view: [{ t: 'timeline', lanes: ['The site', 'People'], rows: [{ lane: 1, text: 'Ben cancels his seat' }, { lane: 0, text: 'Holds the seat for Dev, emails him' }, { lane: 1, text: 'Dev is asleep', tone: 'warn' }, { lane: 0, text: '30 minutes later: offers it to Asha' }, { lane: 1, text: 'Asha takes it', tone: 'good' }] }] },
      ],
      moral: 'Writing the code is the quick part now. **The questions decide if it is the right code.** An agent will not stop to ask them unless you do.',
    },
    {
      kind: 'code',
      title: 'Turn the answers into a plan',
      intro: 'This is the whole plan for version 1. It is short on purpose. The next five lessons build it, with these exact names.',
      words: [['Active entry', 'In this feature: a place in line that still counts. Its status is waiting or offered.']],
      file: 'PLAN.txt',
      lang: 'text',
      code: `
WAITLIST, VERSION 1

Table: WaitlistEntry
  event, customer
  status: waiting, offered,
          taken, expired
  created_at: when they joined
  offered_at: when we held a seat
  told_at:    when we emailed them
  Rule: one active entry per
        person and event

URLs (both are POST)
  events/<id>/waitlist/       join
  events/<id>/waitlist/take/  say yes

Status moves
  waiting -> offered  a seat is free
  offered -> taken    they said yes
  offered -> expired  30 minutes over

In the background
  send_offer: email one person
  pass_on_late_offers: every minute
`,
      stops: [
        { line: [3, 4], say: 'What must we still know tomorrow? That goes in a table. One row means “this person is in line for this show”.' },
        { line: [5, 6], say: 'Four words for the whole life of a place in line. Waiting, then a seat is held, then it ends in one of two ways.', show: 'Dev: waiting' },
        { line: [7, 9], say: 'Three times. `created_at` decides who is first. `offered_at` starts the 30 minutes. `told_at` stops us from sending the same email twice.' },
        { line: [10, 11], say: '“Once per show” from the answers becomes a rule about rows. The database will keep it for us.' },
        { line: [13, 15], say: 'What can a person **do**? Join, and say yes. That is two actions, so two URLs. Both change data, so both are POST.' },
        { line: [17, 20], say: 'Who may move from where to where? Every move has one reason. `taken` and `expired` are the end. To try again, a person joins again and gets a new row.' },
        { line: [22, 24], say: 'What should nobody have to wait for? The email. And what happens when nobody presses anything? The 30 minutes run out. So we need one task and one job on a clock.' },
      ],
      more: [
        { title: 'What did we leave out on purpose?', text: 'Groups that want two seats together. Showing “you are number 3”. Stopping the offers when the show has started. Each one is a fair wish, and each one can come later. Write them down as “not now”, so nobody thinks you forgot.' },
        { title: 'Who is the customer? A shortcut you should know about', text: 'In this practice site the request body says which customer is asking. That keeps the lessons small. On a real site **never** trust that. Take the customer from the login, like in the lesson on login and tokens. If not, anyone can join, or take a seat, as someone else.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Think about what can go wrong',
      intro: 'A good plan also covers the bad days. What would you decide?',
      questions: [
        { ask: 'Loud Fridays is sold out. One seat comes back and we hold it for Dev. What should `seats_left` say while he decides?', options: [
          { text: '1, because nobody has paid yet', why: 'Then the page says “Buy now” to everyone. A stranger can buy the seat that we promised to Dev.' },
          { text: '0, because it is not for sale to others', right: true, why: '`seats_left` means “seats anyone can buy”. A held seat is not one of them. It comes back only if the offer ends and nobody is waiting.' },
          { text: 'It does not matter, the email is enough', why: 'An email promises a seat, but it does not hold one. Only the data does that.' },
        ] },
        { ask: 'Two orders are cancelled in the same second. Two workers each look for the first person in line. What can go wrong?', options: [
          { text: 'Dev gets both seats and Asha gets nothing', right: true, why: 'Both workers can read “Dev is first” before either one saves. It is the last-seat race again, in a new place. So the plan needs a lock.' },
          { text: 'The second order can’t be cancelled', why: 'Both cancels work fine. The trouble starts one step later, when both pick a person.' },
          { text: 'Nothing, seconds are very short', why: 'For a computer a second is long. On a busy evening this happens for real.' },
        ] },
        { ask: 'The email server is down when we want to tell Dev. What is the best plan?', options: [
          { text: 'Undo the offer and forget it', why: 'Then the seat stays empty and nobody hears about it.' },
          { text: 'Make Ben wait until the email works', why: 'Ben only wanted to cancel. He should not wait for Dev’s email.' },
          { text: 'Keep the offer and try the email again soon', right: true, why: 'The offer is saved, so it is safe. A background task can try again until the email goes out.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Write down the allowed moves',
      intro: 'The status moves from the plan fit in one small dict. For each status it lists where you may go next. An empty list means: this is the end.',
      template: `
MOVES = {
    "waiting": ["offered"],
    "offered": ["taken", {{1}}],
    "taken": [],
    "expired": {{2}},
}


def can_move(old, new):
    return new {{3}} MOVES[old]


`,
      gaps: [
        { answer: '"expired"', hint: 'Dev did not answer for 30 minutes. What does his entry become? It is text, so use quotes.', wrong: '"waiting"', tips: [[/^expired$/, 'Right word. Put it in quotes, because it is text.'], [/waiting/, 'Then Dev would be first in line again, and Asha would never get her turn.']] },
        { answer: '[]', hint: 'An expired offer is the end of this entry. Look at how `"taken"` says that.', wrong: '["waiting"]', tips: [[/waiting/, 'In our plan the person joins again with a new entry. The old one stays as it is.'], [/None|null/, 'Then the last line breaks, because Python can’t look inside `None`. Use an empty list.']] },
        { answer: 'in', hint: 'Is `new` one of the things in the list? One short word. In JS you would use `.includes`.', wrong: 'not in', tips: [[/==/, 'That compares one status with a whole list. They are never equal.'], [/include/, 'That is the JS word. Python has a shorter one.']] },
      ],
      lab: { demo: 'for old, new in [("waiting", "offered"), ("waiting", "taken"), ("expired", "taken")]:\n    print(old, "->", new, can_move(old, new))' },
      checks: `
@check("A waiting person can get an offer")
def _():
    eq(can_move("waiting", "offered"), True)

@check("An offer can be taken, or it can run out")
def _():
    eq(can_move("offered", "taken"), True)
    eq(can_move("offered", "expired"), True)

@check("Nobody jumps from waiting to taken")
def _():
    eq(can_move("waiting", "taken"), False)

@check("An offer that ran out can’t come back")
def _():
    for new in ["waiting", "offered", "taken"]:
        eq(can_move("expired", new), False, f"expired -> {new} should not be allowed.")
`,
      done: 'Four lines, and the whole life of a place in line is clear. Small tables like this also make great questions for the person who asked for the feature.',
    },
    {
      kind: 'write',
      title: 'Who gets the seat?',
      intro: 'Try the main rule in plain Python first, with no database. `line` is a list of dicts, in **mixed** order. Give back the name of the person who gets the next seat.',
      words: [['Key function', '`min(people, key=f)` calls `f` for each person, and gives back the person with the smallest answer. Often `f` is a `lambda`: `lambda p: p["joined"]` is `(p) => p.joined` in JS.']],
      starter: `
line = [
    {"name": "Asha", "status": "waiting", "joined": "11:00"},
    {"name": "Sam", "status": "expired", "joined": "09:15"},
    {"name": "Dev", "status": "waiting", "joined": "10:00"},
]


def next_person(line, seats):
    # No free seats, or nobody waiting: return None.
    # Else return the name of the person who has waited longest.
    pass
`,
      answer: `
line = [
    {"name": "Asha", "status": "waiting", "joined": "11:00"},
    {"name": "Sam", "status": "expired", "joined": "09:15"},
    {"name": "Dev", "status": "waiting", "joined": "10:00"},
]


def next_person(line, seats):
    if seats == 0:
        return None
    waiting = [p for p in line if p["status"] == "waiting"]
    if not waiting:
        return None
    first = min(waiting, key=lambda p: p["joined"])
    return first["name"]
`,
      hints: ['Three steps: stop if there are no seats, keep only the people who wait, pick the one with the smallest time.', 'Keep the right people with `waiting = [p for p in line if p["status"] == "waiting"]`. If that list is empty, return `None`.', '`min(waiting, key=lambda p: p["joined"])` gives the person with the earliest time. The `key` says what to compare. Then return their `["name"]`.'],
      tips: [[/\bp\.(status|joined|name)\b/, 'A dict is read with square brackets: `p["name"]`. The dot does not work like in JS.'], [/=>/, 'Python writes a small function as `lambda p: ...`.'], [/\.filter\(/, 'Python lists have no `.filter`. Use a comprehension: `[p for p in line if ...]`.']],
      lab: { demo: 'print("1 seat free:", next_person(line, 1))\nprint("0 seats free:", next_person(line, 0))\nprint("nobody in line:", next_person([], 1))' },
      checks: `
@check("Dev joined first, so he gets the seat")
def _():
    eq(next_person(line, 1), "Dev", "Dev joined at 10:00, Asha at 11:00.")

@check("People whose offer ran out are skipped")
def _():
    old = [{"name": "Sam", "status": "expired", "joined": "09:15"}, {"name": "Chloe", "status": "waiting", "joined": "12:00"}]
    eq(next_person(old, 1), "Chloe", "Sam is not waiting any more.")

@check("No free seat gives None")
def _():
    eq(next_person(line, 0), None)

@check("Nobody waiting gives None, not an error")
def _():
    eq(next_person([], 2), None)
    eq(next_person([{"name": "Sam", "status": "taken", "joined": "09:15"}], 2), None)
`,
      wrong: [
        { code: 'line = [\n    {"name": "Asha", "status": "waiting", "joined": "11:00"},\n    {"name": "Sam", "status": "expired", "joined": "09:15"},\n    {"name": "Dev", "status": "waiting", "joined": "10:00"},\n]\n\n\ndef next_person(line, seats):\n    if seats == 0:\n        return None\n    for p in line:\n        if p["status"] == "waiting":\n            return p["name"]\n    return None\n', why: 'takes the first one in the list, not the one who waited longest' },
        { code: 'line = [\n    {"name": "Asha", "status": "waiting", "joined": "11:00"},\n    {"name": "Sam", "status": "expired", "joined": "09:15"},\n    {"name": "Dev", "status": "waiting", "joined": "10:00"},\n]\n\n\ndef next_person(line, seats):\n    if seats == 0 or not line:\n        return None\n    return min(line, key=lambda p: p["joined"])["name"]\n', why: 'forgets the status, so Sam gets a seat he let go' },
        { code: 'line = [\n    {"name": "Asha", "status": "waiting", "joined": "11:00"},\n    {"name": "Sam", "status": "expired", "joined": "09:15"},\n    {"name": "Dev", "status": "waiting", "joined": "10:00"},\n]\n\n\ndef next_person(line, seats):\n    if seats == 0:\n        return None\n    waiting = [p for p in line if p["status"] == "waiting"]\n    return min(waiting, key=lambda p: p["joined"])["name"]\n', why: 'breaks when nobody is waiting' },
      ],
      alsoRight: [
        `
line = [
    {"name": "Asha", "status": "waiting", "joined": "11:00"},
    {"name": "Sam", "status": "expired", "joined": "09:15"},
    {"name": "Dev", "status": "waiting", "joined": "10:00"},
]


def next_person(line, seats):
    waiting = []
    for person in line:
        if person["status"] == "waiting":
            waiting.append(person)
    if seats < 1 or len(waiting) == 0:
        return None
    waiting.sort(key=lambda person: person["joined"])
    return waiting[0]["name"]
`,
        'line = [\n    {"name": "Asha", "status": "waiting", "joined": "11:00"},\n    {"name": "Sam", "status": "expired", "joined": "09:15"},\n    {"name": "Dev", "status": "waiting", "joined": "10:00"},\n]\n\n\ndef next_person(line, seats):\n    if not seats:\n        return None\n    for p in sorted(line, key=lambda p: p["joined"]):\n        if p["status"] == "waiting":\n            return p["name"]\n    return None\n',
        'line = [\n    {"name": "Asha", "status": "waiting", "joined": "11:00"},\n    {"name": "Sam", "status": "expired", "joined": "09:15"},\n    {"name": "Dev", "status": "waiting", "joined": "10:00"},\n]\n\n\ndef next_person(line, seats):\n    best = None\n    for p in line:\n        if p["status"] != "waiting" or seats == 0:\n            continue\n        if best is None or p["joined"] < best["joined"]:\n            best = p\n    return best["name"] if best else None\n',
      ],
      done: 'That is the heart of the feature. Later the database will do the filtering and sorting, but the rule stays the same: free seat, still waiting, waited longest.',
    },
    {
      kind: 'review',
      title: 'Would you build this plan?',
      intro: 'You asked an agent to improve the part about offers. A plan can have a bug too, and this is the cheapest place to find it.',
      pr: 'Waitlist plan: keep seats selling',
      claim: 'A held seat earns nothing for 30 minutes. This version keeps sales going and is simpler to build.',
      file: 'PLAN.txt',
      lang: 'text',
      diff: `
 When a seat comes back
   1. Find the first in line
   2. Set their status to offered
-  3. Keep it out of seats_left
+  3. Add it to seats_left at once
   4. Email them after the commit
+  5. Write the time in told_at

 When 30 minutes are over
   1. Set the status to expired
   2. Offer the seat to the next one
`,
      bug: [4, 5],
      found: 'Now the seat is promised to Dev **and** on sale for everyone. Whoever is faster gets it.',
      miss: 'That step fits what we agreed. Ask of each step: who can buy the seat at this moment?',
      questions: [
        { ask: 'What does Dev see on a busy evening?', options: [
          { text: 'He opens the app after 5 minutes and it says “Sold out”', right: true, why: 'A stranger saw “1 seat left” and bought it. Our email said the seat was his for 30 minutes.' },
          { text: 'He never gets an email', why: 'The email still goes out. That makes it worse: we promised something that we don’t have.' },
          { text: 'He gets two seats', why: 'He gets one offer. The seat behind it may be gone.' },
        ] },
        { ask: 'The agent has a point: a held seat waits. What is a fair way to lose less time?', options: [
          { text: 'Ask the ticket team if 15 minutes is enough', right: true, why: 'The length is a choice for the people who run the shows. A shorter hold keeps the promise and still sells faster.' },
          { text: 'Email all people in line at once', why: 'That was the very first version. Everyone runs, and all but one are angry.' },
          { text: 'Take the seat back if someone else wants it', why: 'Then “yours for 30 minutes” is not true, and people stop trusting the emails.' },
        ] },
      ],
      ask: 'What did we promise a person, and which step in this plan **keeps** that promise?',
    },
  ],
  sources: [
    { label: 'Python tutorial: dictionaries', url: 'https://docs.python.org/3.12/tutorial/datastructures.html#dictionaries' },
    { label: 'Python: sorting with a key function', url: 'https://docs.python.org/3.12/howto/sorting.html#key-functions' },
    { label: 'Django 5.2: choices as a class (we use it for status next)', url: 'https://docs.djangoproject.com/en/5.2/ref/models/fields/#enumeration-types' },
  ],
} satisfies Lesson;
