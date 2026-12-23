import manifest from './manifest.json';
import type { Lesson, LessonInfo, Part, StepKind } from './types';

/** The order of the course. Lesson text lives in `lessons/<part>/<lesson>.ts`. */
export const parts: Part[] = [
  {
    id: 'python', title: 'Just enough Python', blurb: 'You know JavaScript. Here is what changes, and the few traps that catch JS people.',
    lessons: [
      { id: 'py-first', title: 'Your first Python', goal: 'Read and write simple Python, where spaces do the job of { }' },
      { id: 'py-lists-dicts', title: 'Lists and dicts', goal: 'Use the two boxes that hold almost all data' },
      { id: 'py-truthy', title: 'True, false and None', goal: 'Tell “empty” from “missing”, and dodge the [] trap' },
      { id: 'py-functions', title: 'Functions and named arguments', goal: 'Call functions the way Django code does' },
      { id: 'py-comprehensions', title: 'Comprehensions', goal: 'Write map and filter in one Python line' },
      { id: 'py-classes', title: 'Classes and self', goal: 'Write a class, and know what self is' },
      { id: 'py-inheritance', title: 'Inheritance and mixins', goal: 'Follow a method up through its parent classes' },
      { id: 'py-decorators', title: 'Decorators', goal: 'Explain what an @ line does to the function below it' },
      { id: 'py-exceptions', title: 'Errors and with', goal: 'Raise, catch and clean up after errors' },
      { id: 'py-modules', title: 'Imports and virtual environments', goal: 'Know where an import comes from, and why each project has its own box' },
      { id: 'py-types', title: 'Type hints and dataclasses', goal: 'Read typed Python and make small data classes' },
    ],
  },
  {
    id: 'web', title: 'How a backend works', blurb: 'What happens between a tap in the app and a row in the database.',
    lessons: [
      { id: 'web-request', title: 'Request and response', goal: 'Pick the right method and status code' },
      { id: 'web-json', title: 'JSON in, JSON out', goal: 'Turn text into Python data and back, safely' },
      { id: 'web-server', title: 'What a server process is', goal: 'Explain why data in a variable gets lost between requests' },
    ],
  },
  {
    id: 'basics', title: 'Django basics', blurb: 'A URL, a view, an answer. Then the free admin site.',
    lessons: [
      { id: 'dj-project', title: 'Projects, apps and settings', goal: 'Find your way around a Django project' },
      { id: 'dj-urls', title: 'URLs', goal: 'Send each address to the right view' },
      { id: 'dj-views', title: 'Function views', goal: 'Take a request and answer with JSON' },
      { id: 'dj-class-views', title: 'Class-based views', goal: 'Build a small base class that all JSON views share' },
      { id: 'dj-admin', title: 'The admin', goal: 'Get a working staff site from a few lines' },
    ],
  },
  {
    id: 'models', title: 'Models and the database', blurb: 'Tables, rows, and the Python classes that stand for them.',
    lessons: [
      { id: 'db-sql', title: 'Tables and just enough SQL', goal: 'Read the SQL that Django writes for you' },
      { id: 'db-models', title: 'Models and fields', goal: 'Turn a table into a Python class' },
      { id: 'db-migrations', title: 'Migrations', goal: 'Change a table safely, step by step' },
      { id: 'db-relations', title: 'Foreign keys and many-to-many', goal: 'Connect tables, and walk from one to the other' },
      { id: 'db-querysets', title: 'When a QuerySet hits the database', goal: 'Say exactly when the SQL runs' },
    ],
  },
  {
    id: 'orm', title: 'The ORM in real work', blurb: 'The queries you will read, write and review every week.',
    lessons: [
      { id: 'orm-filter', title: 'Filter and exclude', goal: 'Find the right rows, even across tables' },
      { id: 'orm-q-f', title: 'Q and F', goal: 'Say “or” in a query, and use a column’s own value' },
      { id: 'orm-pages', title: 'Order, slice and paginate', goal: 'Build pages that never skip or repeat a row' },
      { id: 'orm-annotate', title: 'Count and sum with annotate', goal: 'Let the database do the counting' },
      { id: 'orm-exists', title: 'Exists and subqueries', goal: 'Ask a question about related rows, for every row at once' },
      { id: 'orm-n1', title: 'The N+1 problem', goal: 'Spot and fix the most common slow page' },
      { id: 'orm-indexes', title: 'Indexes and constraints', goal: 'Make reads fast, and make bad data impossible' },
      { id: 'orm-json', title: 'JSONField', goal: 'Store loose data, and know when not to' },
      { id: 'orm-raw', title: 'Raw SQL and read-only tables', goal: 'Drop down to SQL safely when the ORM is not enough' },
    ],
  },
  {
    id: 'pressure', title: 'Correct under pressure', blurb: 'Two people, one seat, a payment that arrives twice. Money code lives here.',
    lessons: [
      { id: 'tx-atomic', title: 'Transactions', goal: 'Make several changes happen together, or not at all' },
      { id: 'tx-locks', title: 'Races and row locks', goal: 'Stop two workers from selling the same seat' },
      { id: 'tx-get-or-create', title: 'get_or_create', goal: 'Create a row only once, even in a race' },
      { id: 'tx-on-commit', title: 'After the commit', goal: 'Send emails and tasks only when the data is really saved' },
      { id: 'tx-webhooks', title: 'Webhooks that arrive twice', goal: 'Do the work once, however often you are told' },
      { id: 'tx-ledger', title: 'Append-only ledgers', goal: 'Keep money right by adding lines, never editing them' },
    ],
  },
  {
    id: 'safety', title: 'The request path and safety', blurb: 'What runs before your view, and how to keep the wrong people out.',
    lessons: [
      { id: 'req-middleware', title: 'Middleware', goal: 'Run code around every request' },
      { id: 'req-auth', title: 'Login and tokens', goal: 'Know who is asking, and check it on every request' },
      { id: 'req-csrf', title: 'CSRF', goal: 'Know when you need the CSRF check, and when it is safe to skip' },
      { id: 'req-validate', title: 'Check the input', goal: 'Turn bad input into a clear 400, never a crash' },
      { id: 'req-ratelimit', title: 'Rate limits', goal: 'Slow down people who ask too often' },
      { id: 'req-security', title: 'Common security mistakes', goal: 'Catch the holes that agents leave in code' },
      { id: 'req-drf', title: 'What Django REST Framework is', goal: 'Read DRF code when you meet it' },
    ],
  },
  {
    id: 'background', title: 'Outside the request', blurb: 'Caches, background workers and clocks. The work people should not wait for.',
    lessons: [
      { id: 'bg-cache', title: 'Caching with Redis', goal: 'Make a slow read fast without showing old data' },
      { id: 'bg-celery', title: 'Celery tasks', goal: 'Move slow work out of the request' },
      { id: 'bg-retries', title: 'Retries and crashes', goal: 'Write tasks that are safe to run twice' },
      { id: 'bg-schedule', title: 'Locks and scheduled jobs', goal: 'Run a job on time, and only once' },
      { id: 'bg-stores', title: 'Other queues and other databases', goal: 'Know what SQS, MongoDB and BigQuery are each good at' },
    ],
  },
  {
    id: 'live', title: 'Async and live connections', blurb: 'One thread doing many things, and servers that speak first.',
    lessons: [
      { id: 'as-async', title: 'async and await in Python', goal: 'Use what you know from promises, minus the surprises' },
      { id: 'as-django', title: 'Async in Django', goal: 'Mix async views and the database without errors' },
      { id: 'as-sockets', title: 'WebSockets and Socket.IO', goal: 'Send news to the right people without being asked' },
      { id: 'as-scale', title: 'Live updates on many servers', goal: 'Reach a phone that is connected to another server' },
    ],
  },
  {
    id: 'ship', title: 'Shipping it', blurb: 'Tests, logs, deploys, and code that is still easy to change next year.',
    lessons: [
      { id: 'ship-tests', title: 'Tests', goal: 'Write a test that fails when the code is wrong' },
      { id: 'ship-mocks', title: 'Mocks', goal: 'Test code that calls the outside world' },
      { id: 'ship-logs', title: 'Logs and tracebacks', goal: 'Find the broken line from an error report' },
      { id: 'ship-migrations', title: 'Safe migrations on a live table', goal: 'Change a busy table while the site is running' },
      { id: 'ship-versions', title: 'API versions', goal: 'Change an answer without breaking old apps' },
      { id: 'ship-pools', title: 'Workers and connection pools', goal: 'Explain what limits how many people you can serve' },
      { id: 'ship-ports', title: 'Ports and adapters', goal: 'Keep the business rules apart from Django' },
    ],
  },
  {
    id: 'final', title: 'Final project: a waitlist', blurb: 'One small feature, built all the way through: URL, database, background task, test.',
    lessons: [
      { id: 'fin-plan', title: 'Read the request, make a plan', goal: 'Turn a feature request into tables, URLs and tasks' },
      { id: 'fin-model', title: 'The table', goal: 'Build the model with a rule the database keeps' },
      { id: 'fin-api', title: 'The endpoint', goal: 'Build the URL and view people call to join' },
      { id: 'fin-offer', title: 'The hard part: offer the seat once', goal: 'Give one free seat to one person, safely' },
      { id: 'fin-task', title: 'The background task', goal: 'Tell that person, once, after the commit' },
      { id: 'fin-test', title: 'The tests and the last review', goal: 'Prove it works, then review an agent’s version' },
    ],
  },
];

export interface FlatLesson extends LessonInfo {
  part: Part;
  number: number;
  steps: StepKind[];
  django: boolean;
}
const facts = manifest as Record<string, { steps: StepKind[]; django: boolean } | undefined>;

export const lessons: FlatLesson[] = parts.flatMap((part) => part.lessons.map((l) => ({ ...l, part })))
  .map((l, i) => ({ ...l, number: i + 1, steps: facts[l.id]?.steps ?? [], django: facts[l.id]?.django ?? false }));
export const findLesson = (id: string) => lessons.find((l) => l.id === id);

const files = import.meta.glob<Lesson>('./lessons/*/*.ts', { import: 'default' });
const byId = new Map(Object.entries(files).map(([path, load]) => [/([^/]+)\.ts$/.exec(path)![1], load]));
export async function loadLesson(id: string): Promise<Lesson> {
  const load = byId.get(id);
  if (!load) throw new Error(`There is no lesson called ${id}`);
  return load();
}

export const stepNames: Record<StepKind, string> = {
  watch: 'Watch', code: 'See the code', guess: 'Guess', fill: 'Fill the gaps', write: 'Write it', review: 'Review a PR', sim: 'Try it',
};
