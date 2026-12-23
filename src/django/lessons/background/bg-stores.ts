import type { Lesson } from '../../types';

/** Plays Amazon SQS. Same method names, arguments and answers as boto3, the real Python package. */
const AWS = `
"""Plays Amazon SQS, with the names of the real package (boto3)."""
import json
import time

QUEUE_URL = "https://sqs.example/refunds"


class PretendSQS:
    def __init__(self):
        self.waiting = []   # every message that is not deleted
        self.receipts = 0

    def send_message(self, QueueUrl, MessageBody):
        self.waiting.append({"Body": MessageBody, "hidden_until": 0})

    def receive_message(self, QueueUrl, MaxNumberOfMessages=1,
                        WaitTimeSeconds=0, VisibilityTimeout=30):
        found = []
        for message in self.waiting:
            if len(found) < MaxNumberOfMessages and message["hidden_until"] <= time.time():
                self.receipts += 1
                message["ReceiptHandle"] = f"receipt-{self.receipts}"
                message["hidden_until"] = time.time() + VisibilityTimeout
                found.append({k: message[k] for k in ("Body", "ReceiptHandle")})
        return {"Messages": found} if found else {}

    def delete_message(self, QueueUrl, ReceiptHandle):
        self.waiting = [m for m in self.waiting
                        if m.get("ReceiptHandle") != ReceiptHandle]


sqs = PretendSQS()


def send(**data):
    sqs.send_message(QueueUrl=QUEUE_URL, MessageBody=json.dumps(data))
`;

export default {
  id: 'bg-stores',
  steps: [
    {
      kind: 'watch',
      title: 'One sale, and four places that want to know',
      intro: 'Ben buys two tickets. The order goes into Postgres, like always. But in a bigger company, other people and programs want that news too.',
      words: [
        ['SQS', 'A queue that Amazon runs for you. You don’t start a server, you only send and fetch messages. The full name is Simple Queue Service.'],
        ['Document database', 'A database that keeps whole JSON-like documents instead of rows. MongoDB is the best known.'],
        ['Data warehouse', 'A database made for big questions over years of data. BigQuery, from Google, is one.'],
      ],
      scenes: [
        { say: 'First, the truth. Orders, seats and money live in **Postgres**. It has transactions, locks and rules. Everything else on this page is a copy, or a message about it.', view: [{ t: 'table', name: 'order (Postgres)', cols: ['id', 'customer_id', 'event_id', 'quantity', 'status'], rows: [{ cells: ['8', '2', '3', '2', 'paid'], tone: 'new' }] }] },
        { button: 'The accounting team', say: 'Another team has its own program, not even in Python. We can’t call their code. So we put a message in an **SQS** queue. Their program fetches it when it has time.', view: [{ t: 'flow', nodes: [{ name: 'Our Django', icon: 'server' }, { name: 'SQS', icon: 'queue', note: 'run by Amazon' }, { name: 'Their program', icon: 'worker', note: 'written in Go' }], move: { from: 0, to: 1, label: 'order 8 was paid' } }] },
        { button: 'The search page', say: 'The app shows an event with its place, artists and photos. In **MongoDB** you can keep all of that as one document, and read it in one go. Two documents may even have different fields.', view: [{ t: 'code', lang: 'json', file: 'one document', text: '{\n  "_id": 3,\n  "title": "Paper Boats Live",\n  "venue": {"name": "Harbour Hall", "city": "Goa"},\n  "artists": ["The Paper Boats"],\n  "photos": ["boats-1.jpg", "boats-2.jpg"]\n}' }] },
        { button: 'The boss', say: '“How much did we sell in each city, for the last five years?” That reads every order ever made. We ask **BigQuery**, which has a copy of all of them. Postgres stays free for the people who are buying.', view: [{ t: 'flow', nodes: [{ name: 'Postgres', icon: 'db', note: 'busy selling' }, { name: 'BigQuery', icon: 'db', note: '2 billion rows' }, { name: 'The boss', icon: 'user', note: 'one report' }], move: { from: 1, to: 2, label: 'sales per city' } }] },
        { button: 'All together', say: 'Four tools, four jobs. Most sites start with Postgres and Redis only. Add another one when you have a problem that these two can’t solve.', view: [{ t: 'table', name: 'Which one?', cols: ['store', 'good at', 'not for'], rows: [{ cells: ['Postgres', 'orders, money, rules', 'huge reports'] }, { cells: ['SQS', 'news for other programs', 'looking things up'] }, { cells: ['MongoDB', 'documents with mixed shapes', 'many linked tables'] }, { cells: ['BigQuery', 'questions over years', 'pages people wait for'] }] }] },
      ],
      moral: 'Keep the truth in **one** place. Before you add another store, say what it does better, and how it gets its data.',
    },
    {
      kind: 'watch',
      title: 'Why BigQuery is fast at one thing, and slow at another',
      intro: 'It is about how the data lies on the disk. Postgres keeps a whole row together. BigQuery keeps a whole **column** together.',
      scenes: [
        { say: 'Here are three orders. Same data, two ways to store it.', view: [{ t: 'compare', sides: [{ title: 'Postgres: row by row', blocks: [{ t: 'stack', name: 'On the disk', items: [{ text: '1, Asha, Pune, 2400' }, { text: '2, Ben, Goa, 7200' }, { text: '3, Chloe, Goa, 1800' }] }] }, { title: 'BigQuery: column by column', blocks: [{ t: 'stack', name: 'On the disk', items: [{ text: 'id: 1, 2, 3' }, { text: 'name: Asha, Ben, Chloe' }, { text: 'city: Pune, Goa, Goa' }, { text: 'cents: 2400, 7200, 1800' }] }] }] }] },
        { button: 'Add up all the cents', say: 'For a sum, Postgres walks through every row, with all the names and cities in it. BigQuery opens the `cents` column and nothing else. With a billion rows, that is a huge difference.', view: [{ t: 'compare', sides: [{ title: 'Postgres reads all of it', tone: 'bad', blocks: [{ t: 'stack', name: 'Read', items: [{ text: '1, Asha, Pune, 2400', tone: 'bad' }, { text: '2, Ben, Goa, 7200', tone: 'bad' }, { text: '3, Chloe, Goa, 1800', tone: 'bad' }] }] }, { title: 'BigQuery reads one part', tone: 'good', blocks: [{ t: 'stack', name: 'Read', items: [{ text: 'cents: 2400, 7200, 1800', tone: 'good' }] }] }] }] },
        { button: 'Show me order 2', say: 'Now one single order. Postgres looks in its index and jumps to one row. BigQuery has to open every column to put the row back together. That is a lot of work for one row.', view: [{ t: 'compare', sides: [{ title: 'Postgres: one jump', tone: 'good', blocks: [{ t: 'stack', name: 'Read', items: [{ text: '2, Ben, Goa, 7200', tone: 'good' }] }] }, { title: 'BigQuery: every column', tone: 'bad', blocks: [{ t: 'stack', name: 'Read', items: [{ text: 'id: 1, 2, 3', tone: 'bad' }, { text: 'name: Asha, Ben, Chloe', tone: 'bad' }, { text: 'city: Pune, Goa, Goa', tone: 'bad' }, { text: 'cents: 2400, 7200, 1800', tone: 'bad' }] }] }] }] },
        { button: 'How does the data get there?', say: 'Often a job copies new orders every night. So the numbers can be hours old. Fine for a report about five years. Not fine for “did my payment work?”.', view: [{ t: 'flow', nodes: [{ name: 'Postgres', icon: 'db', note: 'the truth, now' }, { name: 'A nightly job', icon: 'clock' }, { name: 'BigQuery', icon: 'db', note: 'as of last night' }], move: { from: 0, to: 2, label: 'new orders' } }] },
      ],
      moral: 'Postgres: **few rows, right now**. BigQuery: **all rows, a few columns, and some patience**.',
    },
    {
      kind: 'fill',
      title: 'Turn rows into one document',
      intro: 'In our database, one event is spread over three tables. For the search page we want it as **one** document, with everything inside. It is a plain Python dict.',
      template: `
from gigs.models import Event

def event_document(event_id):
    event = Event.objects.select_related("venue").get(pk=event_id)
    return {
        "_id": event.{{1}},
        "title": event.title,
        "venue": {
            "name": event.venue.name,
            "city": {{2}},
        },
        "artists": [artist.{{3}} for artist in event.artists.all()],
    }
`,
      gaps: [
        { answer: 'id', hint: 'Every MongoDB document has an `_id` of its own. Our row already has a number like that.', wrong: 'title', tips: [[/^_id$/, 'That is MongoDB’s name for it. What does Django call it?']] },
        { answer: 'event.venue.city', hint: 'Look at the line above. Same place, other field.', wrong: 'event.city', tips: [[/^event\.city$/, 'An event has no city. Its venue does.'], [/^venue\.city$/, 'There is no name `venue` here. Start from `event`.'], [/^["']/, 'No quotes. You want the real city, not the word.']] },
        { answer: 'name', hint: 'We only want text in the list, not whole artist objects.', wrong: 'pk', tips: [[/^genre$/, 'That gives “folk”, not who is playing.']] },
      ],
      lab: { file: 'gigs/search.py', django: true, demo: 'import json\n\nprint(json.dumps(event_document(6), indent=2))' },
      checks: `
import json

@check("Folk Night knows its place and its artist")
def _():
    doc = event_document(1)
    eq(doc["_id"], 1)
    eq(doc["venue"], {"name": "Blue Room", "city": "Pune"})
    eq(doc["artists"], ["Nila"])

@check("Mill Sessions lists both artists by name")
def _():
    eq(sorted(event_document(6)["artists"]), ["Nila", "The Paper Boats"])

@check("It is plain data that can leave our program")
def _():
    json.dumps(event_document(5))
`,
      done: 'With the real package you would save it with `collection.insert_one(document)`. Now the search page reads one thing instead of three. The price: when Blue Room changes its name, somebody must update **every** document that holds the old one.',
    },
    {
      kind: 'code',
      title: 'Fetch, do the work, then delete',
      intro: 'Now the program that reads from SQS. The rule to remember: fetching a message does **not** remove it. You delete it yourself, when you are done.',
      words: [['Visibility timeout', 'After you fetch a message, SQS hides it from others for a while, 30 seconds if you change nothing. Not deleted by then? It shows up again.']],
      file: 'worker.py',
      code: `
import json
from aws import QUEUE_URL, sqs


def work_once(save_sale):
    answer = sqs.receive_message(
        QueueUrl=QUEUE_URL,
        MaxNumberOfMessages=10,
        WaitTimeSeconds=20,
    )
    for message in answer.get("Messages", []):
        sale = json.loads(message["Body"])
        save_sale(sale)
        sqs.delete_message(
            QueueUrl=QUEUE_URL,
            ReceiptHandle=message["ReceiptHandle"],
        )
`,
      stops: [
        { line: [6, 7], say: 'Ask SQS for messages. In a real program, `sqs` comes from Amazon’s Python package, `boto3`, and the names look exactly like this, capital letters too.' },
        { line: 8, say: 'Up to 10 at once. That is the most SQS gives you in one go.' },
        { line: 9, say: 'If the queue is empty, wait up to 20 seconds for something to come. That is better than asking “anything new?” a hundred times a second.' },
        { line: 11, say: 'For an empty queue the answer may have no `Messages` at all. So we use `.get` with an empty list, and the loop does nothing.', show: 'answer = {"Messages": [{"Body": ..., "ReceiptHandle": ...}]}' },
        { line: [12, 13], say: 'The body is text, so turn it into a dict. Then do the work. While we do this, the message is **hidden**, not gone.', show: 'sale = {"id": 8, "cents": 3600}' },
        { line: [14, 17], say: 'Only now, with the work done, delete it. The receipt handle proves that you are the one who fetched it. If we crash before this line, the message comes back, and another worker can do it.' },
      ],
      lab: {
        hidden: { 'aws.py': AWS },
        demo: 'import time\nfrom aws import send\n\ndef crash(sale):\n    print("got sale", sale["id"], "and the power went out")\n    raise SystemError\n\ndef save(sale):\n    print("saved sale", sale["id"])\n\nsend(id=8, cents=3600)\ntry:\n    work_once(crash)\nexcept SystemError:\n    pass\nprint("right after the crash:")\nwork_once(save)\nprint("31 seconds later:")\ntime.sleep(31)\nwork_once(save)',
        file: 'worker.py',
      },
      output: `
got sale 8 and the power went out
right after the crash:
31 seconds later:
saved sale 8
`,
      more: [
        { title: 'We already have Celery. Why SQS?', text: 'They fit together. Celery can even use SQS as its broker. But Celery tasks are Python functions, so both sides need your Python code. A plain SQS message is only JSON text. Any program, in any language, from any team, can read it.' },
        { title: 'What about a message that fails every time?', text: 'It comes back again and again. So you give the queue a second one, a dead letter queue, and a limit called `maxReceiveCount`. After that many fetches, SQS moves the message to the side, where a person can look at it.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'A worker fetches a message, and the work takes 45 seconds. The visibility timeout is 30 seconds. What happens?', options: [
          { text: 'SQS sees that the worker is busy, and waits', why: 'SQS can’t see your worker. It only counts the seconds since the fetch.' },
          { text: 'After 30 seconds, another worker gets it too', right: true, why: 'Now two workers do the same job. Make the timeout longer than your slowest job. And make the work safe to do twice, because it can also happen on other days.' },
          { text: 'The message is deleted after 30 seconds', why: 'The other way round: it is shown again. Only a delete makes it go away.' },
        ] },
        { ask: 'After paying, people open “My tickets”. An agent reads that page from BigQuery, because “it has all the orders”. What do people notice?', options: [
          { text: 'It is faster, BigQuery is made for big data', why: 'It is fast for big **questions**. For one person’s three orders, it is much slower than Postgres.' },
          { text: 'The page is slow, and the new ticket is missing', right: true, why: 'Each lookup reads whole columns, and the copy is from last night. People will think that their payment got lost, and pay again.' },
          { text: 'Nothing, the data is the same in both', why: 'It is the same data, but later. Between now and the next copy, the new order is only in Postgres.' },
        ] },
        { ask: 'You run `SELECT * FROM orders LIMIT 10` on a huge, normal BigQuery table, and pay for the data that each query reads. What does it cost?', options: [
          { text: 'Almost nothing, it is only 10 rows', why: 'You **see** 10 rows. In a plain table, `LIMIT` does not make BigQuery read less.' },
          { text: 'As much as reading the whole table', right: true, why: '`*` opens every column, from top to bottom. Name only the columns you need. That is what makes the query cheaper.' },
          { text: 'It is free, as long as you do not save the result', why: 'You pay for what the query reads, not for what you keep.' },
        ] },
      ],
    },
    {
      kind: 'write',
      title: 'Write the worker for refunds',
      intro: 'Each message is one refund. `pay_back(refund)` sends the money, and the bank ignores a refund id it has seen before. Sometimes the bank is down for one of them. Then **leave that message in the queue**, and go on with the others.',
      starter: `
import json
from aws import QUEUE_URL, sqs
from bank import pay_back


def work_once():
    answer = sqs.receive_message(
        QueueUrl=QUEUE_URL, MaxNumberOfMessages=10,
    )
    # For each message: pay back, then delete the message.
    # pay_back raises ConnectionError when the bank is down.
`,
      answer: `
import json
from aws import QUEUE_URL, sqs
from bank import pay_back


def work_once():
    answer = sqs.receive_message(
        QueueUrl=QUEUE_URL, MaxNumberOfMessages=10,
    )
    for message in answer.get("Messages", []):
        refund = json.loads(message["Body"])
        try:
            pay_back(refund)
        except ConnectionError:
            continue
        sqs.delete_message(
            QueueUrl=QUEUE_URL,
            ReceiptHandle=message["ReceiptHandle"],
        )
`,
      hints: ['Start with the loop: `for message in answer.get("Messages", []):`. The refund is JSON text in `message["Body"]`.', 'Put `try:` around `pay_back(refund)`. In `except ConnectionError:` write `continue`, which means “go on with the next one”.', 'Delete at the very end of the loop, with `sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])`.'],
      tips: [[/message\.(Body|ReceiptHandle)/, 'A message is a dict. Read it with square brackets: `message["Body"]`.'], [/JSON\.parse/, 'Python’s way is `json.loads(...)`.']],
      lab: {
        file: 'worker.py',
        given: {
          'bank.py': `
paid = {}          # refund id -> cents
bank_down_for = set()


def pay_back(refund):
    if refund["id"] in bank_down_for:
        raise ConnectionError("the bank does not answer")
    paid[refund["id"]] = refund["cents"]
`,
          'aws.py': AWS,
        },
        demo: 'import bank, time\nfrom aws import send\n\nsend(id=1, cents=1200)\nsend(id=2, cents=900)\nsend(id=3, cents=2500)\nbank.bank_down_for.add(2)\nwork_once()\nprint("paid:", bank.paid, "| still in the queue:", len(sqs.waiting))\n\nbank.bank_down_for.clear()\ntime.sleep(31)\nwork_once()\nprint("31 seconds later:", bank.paid, "| still in the queue:", len(sqs.waiting))',
      },
      checks: `
import time
import bank
from aws import send

def start(*ids, down=()):
    sqs.waiting.clear()
    bank.paid.clear()
    bank.bank_down_for.clear()
    bank.bank_down_for.update(down)
    for i in ids:
        send(id=i, cents=i * 100)

@check("Three refunds: all paid, and the queue is empty")
def _():
    start(1, 2, 3)
    work_once()
    eq(bank.paid, {1: 100, 2: 200, 3: 300})
    ok(not sqs.waiting, f"{len(sqs.waiting)} messages are still in the queue. They will come back, and the work starts again. Delete each one when it is done.")

@check("The bank is down for refund 1: refunds 2 and 3 are still paid")
def _():
    start(1, 2, 3, down=[1])
    work_once()
    eq(bank.paid, {2: 200, 3: 300}, "One failed refund must not stop the others.")

@check("The failed refund stays in the queue, and is paid later")
def _():
    start(1, 2, down=[1])
    work_once()
    ok(len(sqs.waiting) == 1, f"There are {len(sqs.waiting)} messages left, but it should be 1: the refund that failed. If you delete that one, the customer never gets the money.")
    bank.bank_down_for.clear()
    time.sleep(31)
    work_once()
    eq(bank.paid, {1: 100, 2: 200})
    eq(len(sqs.waiting), 0)

@check("An empty queue is no problem")
def _():
    start()
    work_once()
    eq(bank.paid, {})
`,
      wrong: [
        { code: 'import json\nfrom aws import QUEUE_URL, sqs\nfrom bank import pay_back\n\n\ndef work_once():\n    answer = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10)\n    for message in answer.get("Messages", []):\n        sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])\n        try:\n            pay_back(json.loads(message["Body"]))\n        except ConnectionError:\n            continue\n', why: 'deletes before the work is done' },
        { code: 'import json\nfrom aws import QUEUE_URL, sqs\nfrom bank import pay_back\n\n\ndef work_once():\n    answer = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10)\n    for message in answer.get("Messages", []):\n        pay_back(json.loads(message["Body"]))\n        sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])\n', why: 'one failure stops all the others' },
        { code: 'import json\nfrom aws import QUEUE_URL, sqs\nfrom bank import pay_back\n\n\ndef work_once():\n    answer = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10)\n    for message in answer["Messages"]:\n        try:\n            pay_back(json.loads(message["Body"]))\n        except ConnectionError:\n            continue\n        sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])\n', why: 'crashes when the queue is empty' },
      ],
      alsoRight: [
        'import json\nfrom aws import QUEUE_URL, sqs\nfrom bank import pay_back\n\n\ndef work_once():\n    answer = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10)\n    for message in answer.get("Messages", []):\n        try:\n            pay_back(json.loads(message["Body"]))\n        except ConnectionError as error:\n            print("try again later:", error)\n        else:\n            sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])\n',
        'import json\nfrom aws import QUEUE_URL, sqs\nfrom bank import pay_back\n\n\ndef handle(message):\n    pay_back(json.loads(message["Body"]))\n    sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=message["ReceiptHandle"])\n\n\ndef work_once():\n    answer = sqs.receive_message(QueueUrl=QUEUE_URL, MaxNumberOfMessages=10)\n    if "Messages" not in answer:\n        return\n    for message in answer["Messages"]:\n        try:\n            handle(message)\n        except ConnectionError:\n            pass\n',
      ],
      done: 'Fetch, work, delete. If something fails, do nothing, and SQS brings the message back by itself.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Sometimes a sale was saved twice in the accounting program. An agent looked at the SQS worker, and has a fix.',
      pr: 'Stop handling the same message twice',
      claim: 'We were too slow with deleting, so other workers got the same message. Now we delete it right away.',
      file: 'worker.py',
      diff: `
     for message in answer.get("Messages", []):
+        receipt = message["ReceiptHandle"]
+        sqs.delete_message(QueueUrl=QUEUE_URL, ReceiptHandle=receipt)
         sale = json.loads(message["Body"])
         save_sale(sale)
-        sqs.delete_message(
-            QueueUrl=QUEUE_URL,
-            ReceiptHandle=message["ReceiptHandle"],
-        )
`,
      bug: [2, 3],
      found: 'The message is gone before the work is done. If `save_sale` fails now, nobody has that sale any more.',
      miss: 'That line is the same as before. Look at what moved, and imagine that the worker dies in the middle.',
      questions: [
        { ask: 'The accounting database is down for a minute. What happens to the sales that come in?', options: [
          { text: 'They wait in the queue until it is back', why: 'That is how it was before. Now they are deleted first, so there is nothing left to wait.' },
          { text: 'They are lost, and the numbers are too low', right: true, why: 'Doubles are easy to see. Missing sales are not. Somebody finds out weeks later, when the money does not add up.' },
          { text: 'They are saved twice when it is back', why: 'That was the old problem. The new one is worse.' },
        ] },
        { ask: 'What is a better fix for the doubles?', options: [
          { text: 'Keep the delete at the end, and give the sale id a unique rule in the table', right: true, why: 'Then a second try changes nothing. SQS itself says that a normal queue can hand out a message more than once, so your code must be ready for it.' },
          { text: 'Run only one worker', why: 'Then you are slow, and a message can still come twice: when the timeout ends, or when SQS sends a spare copy.' },
          { text: 'Make the visibility timeout one second', why: 'That gives **more** doubles. After one second, others can fetch a message you are still working on.' },
        ] },
      ],
      ask: 'If the worker dies on any line, is the message still in the queue?',
    },
  ],
  simulated: 'SQS, MongoDB and BigQuery are services on the internet, so none of them runs here. `aws.py` is a small pretend SQS with the same names and the same 30 second rule, on a pretend clock. Real SQS can, on rare days, also hand out a message a second time. The Python and Django you write is real.',
  sources: [
    { label: 'Amazon SQS: visibility timeout', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html' },
    { label: 'Amazon SQS: at-least-once delivery', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html' },
    { label: 'boto3: receive_message', url: 'https://docs.aws.amazon.com/boto3/latest/reference/services/sqs/client/receive_message.html' },
    { label: 'MongoDB: documents', url: 'https://www.mongodb.com/docs/manual/core/document/' },
    { label: 'BigQuery: how data is stored', url: 'https://docs.cloud.google.com/bigquery/docs/storage_overview#storage_layout' },
    { label: 'BigQuery: what a query costs', url: 'https://docs.cloud.google.com/bigquery/docs/best-practices-costs' },
  ],
} satisfies Lesson;
