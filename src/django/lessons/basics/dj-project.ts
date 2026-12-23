import type { Lesson } from '../../types';

const tree = `
manage.py
config/
    settings.py
    urls.py
    wsgi.py
    asgi.py
`;
const treeWithApp = `
manage.py
config/
    settings.py
    urls.py
    wsgi.py
    asgi.py
gigs/
    models.py
    views.py
    admin.py
    apps.py
    tests.py
    migrations/
`;

export default {
  id: 'dj-project',
  steps: [
    {
      kind: 'watch',
      title: 'A new Django project, file by file',
      intro: 'Django is a big set of ready-made Python parts for websites: addresses, database, login, a staff site. Two commands give you the starting files. Watch them appear.',
      words: [
        ['Framework', 'Ready-made code that runs the show and calls **your** code at the right moment. React does this for screens, Django for servers.'],
        ['Project', 'The whole website: its settings, its addresses and all its apps.'],
        ['App', 'One folder in the project, about one topic. Here `gigs` is about concerts. It is not an app on a phone.'],
      ],
      scenes: [
        { say: 'You have installed Django in your virtual environment. You type one command. `config` is the name you choose, and the dot means “right here”.', view: [{ t: 'code', lang: 'text', file: 'Terminal', text: 'django-admin startproject config .' }, { t: 'code', lang: 'text', file: 'Your folder now', text: tree }, { t: 'note', tone: 'dim', text: 'There are also empty `__init__.py` files. We leave them out here.' }] },
        { button: 'What is manage.py?', say: 'It is your remote control. Every command for this project goes through it. Think of `npm run something`, but the commands come with Django.', view: [{ t: 'code', lang: 'text', file: 'Your folder', text: tree, on: 1 }, { t: 'code', lang: 'text', file: 'Terminal', text: 'python manage.py runserver\npython manage.py check\npython manage.py test' }] },
        { button: 'What is in config/?', say: '`settings.py` holds the choices for the whole site. `urls.py` is the list of addresses. The last two files let a live server start your code. You rarely touch them.', view: [{ t: 'code', lang: 'text', file: 'Your folder', text: tree, on: [2, 6] }] },
        { button: 'Make an app', say: 'Your own code goes into apps. This command makes a folder with the usual files, each with one job. You will meet them one by one.', view: [{ t: 'code', lang: 'text', file: 'Terminal', text: 'python manage.py startapp gigs' }, { t: 'code', lang: 'text', file: 'Your folder now', text: treeWithApp, on: [7, 13] }] },
        { button: 'Tell Django about it', say: 'A new folder alone does nothing. You add its name to a list in `settings.py`. Forget this, and Django acts as if the app does not exist.', view: [{ t: 'code', file: 'config/settings.py', text: 'INSTALLED_APPS = [\n    "django.contrib.admin",\n    "django.contrib.auth",\n    "gigs",\n]', on: 4 }] },
        { button: 'Start it', say: '`runserver` starts a server on your laptop, at port 8000. It also starts again by itself when you save a Python file. It is for your laptop only, not for the live site.', view: [{ t: 'code', lang: 'text', file: 'Terminal', text: 'python manage.py runserver' }, { t: 'out', title: 'It prints, among other things', text: 'Starting development server at\nhttp://127.0.0.1:8000/' }] },
      ],
      moral: '**One project, several apps.** Settings and addresses live in the project folder. Your features live in the apps.',
    },
    {
      kind: 'code',
      title: 'Reading a settings file',
      intro: 'It is a plain Python file. Every name in CAPITALS is a setting. A real one is longer, but these lines are the ones to know.',
      words: [
        ['Settings', 'Values that decide how the whole site behaves: which apps, which database, how careful.'],
        ['Environment variable', 'A named text that the computer gives to a program when it starts. It is not in your code. `process.env` in Node reads the same thing.'],
      ],
      file: 'config/settings.py',
      code: `
import os

SECRET_KEY = os.environ["SECRET_KEY"]
DEBUG = os.environ.get("DEBUG") == "1"
ALLOWED_HOSTS = ["tickets.example"]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "gigs",
    "shop",
]

ROOT_URLCONF = "config.urls"

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": "db.sqlite3",
    },
}

MAX_TICKETS = 6
`,
      js: `
// A config file in a Node project
export const config = {
  secretKey: process.env.SECRET_KEY,
  debug: process.env.DEBUG === "1",
  maxTickets: 6,
};
`,
      jsTitle: 'You may have written something like this',
      stops: [
        { line: 3, js: 3, say: 'Django signs things with this key, for example the links to reset a password. Later it can see that nobody changed them. Whoever knows the key can make fakes. So it comes from outside the code. With square brackets, a missing key stops the site at once. That is good: you notice.' },
        { line: 4, js: 4, say: 'DEBUG shows detailed error pages. Great on your laptop, dangerous live. This line is True only if the variable is exactly `"1"`. If somebody forgets to set it, DEBUG is off. The safe side.', show: 'variable missing  ->  DEBUG = False' },
        { line: 5, say: 'The names this site answers to. A request that asks for any other name gets a 400.' },
        { line: [7, 12], say: 'The apps that are switched on. `django.contrib...` ones come with Django. `gigs` and `shop` are ours.' },
        { line: 14, say: 'Where the list of addresses is: the file `config/urls.py`. Python writes it with a dot, like an import. The next lesson opens that file.' },
        { line: [16, 21], say: 'Which database to use. SQLite is one file on your disk. Most live sites use Postgres, and read its password from an environment variable too.' },
        { line: 23, js: 5, say: 'You can add your own settings. This one is not secret and does not differ between computers, so it can be right here in the code.' },
      ],
      more: [{ title: 'What does startproject write here at first?', text: 'It makes a file with a random key in it that starts with `django-insecure-`, and `DEBUG = True`. That gets you going in a minute. Before the site goes live, change both to read from the environment, like above.' }],
    },
    {
      kind: 'code',
      title: 'Ask a running Django what it knows',
      intro: 'This runs inside the practice project of this course, so you see real values. Other files never import `settings.py` themselves. They ask `django.conf`.',
      code: `
from django.apps import apps
from django.conf import settings

print(settings.ROOT_URLCONF)
print(settings.MAX_TICKETS)

for app in apps.get_app_configs():
    print(app.name)
`,
      stops: [
        { line: 2, say: 'Always this import, in every file. It gives you the settings that Django really uses, with Django’s own defaults for all the ones you left out.' },
        { line: [4, 5], say: 'A setting is read with a dot. The second one is our own, and it works the same way.', show: 'settings.MAX_TICKETS = 6' },
        { line: [7, 8], say: 'These are the apps from `INSTALLED_APPS`, in order. Five came with Django. The last two are ours.' },
      ],
      lab: { file: 'gigs/look.py', django: true, settings: "{'MAX_TICKETS': 6}" },
      output: `
config.urls
6
django.contrib.admin
django.contrib.auth
django.contrib.contenttypes
django.contrib.sessions
django.contrib.messages
gigs
shop
`,
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'The same code runs on your laptop and on the live server. Only the environment variables are different.',
      questions: [
        { ask: 'DEBUG is on by mistake on the live site, and a page crashes. What does a visitor see?', options: [
          { text: 'A short “Server Error (500)” page', why: 'That is what people see with DEBUG **off**. It tells them nothing, and that is right.' },
          { text: 'A page with pieces of your code and values', right: true, why: 'The debug page shows the lines around the error, the variables and many settings. A gift for an attacker. So live means DEBUG off, always.' },
          { text: 'The page before it, from the cache', why: 'Django does not hide a crash like that.' },
        ] },
        { ask: 'The live server has a variable `DEBUG` with the text `False`. The settings say this. What is DEBUG?', code: 'DEBUG = bool(os.environ.get("DEBUG"))', options: [
          { text: 'False, it says so', why: 'It is only a **text** that looks like False. Environment variables are always text.' },
          { text: 'An error, a text is not a bool', why: '`bool()` takes anything. It asks one thing: is it empty or not?' },
          { text: 'True', right: true, why: 'Every text that is not empty is truthy, and `"False"` has 5 letters. Compare it with a text instead: `== "1"`.' },
        ] },
        { ask: 'You made an app `reviews` with `startapp`, and wrote code in it. You did not touch `INSTALLED_APPS`. What does Django do with its tables?', options: [
          { text: 'It finds the folder and makes them', why: 'Django does not search your folders. It only looks at the list.' },
          { text: 'Nothing. It does not know the app', right: true, why: 'No name in the list, no app. And when other code imports those tables, you get an error that talks about `INSTALLED_APPS`. Look there first.' },
          { text: 'It asks you if you want to add it', why: 'It would be nice, but Django never asks. You keep the list yourself.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Get a second site ready to go live',
      intro: 'A tiny new project called `mysite` uses our `gigs` app. Its addresses are in the `mysite/urls.py` tab. Finish its settings for the **live** server.',
      template: `
ROOT_URLCONF = "mysite.{{1}}"

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "{{2}}",
]

DEBUG = {{3}}
`,
      gaps: [
        { answer: 'urls', hint: 'Which file holds the addresses? Write it like an import, so without `.py`.', wrong: 'settings', tips: [[/\.py$/, 'Leave out `.py`. It is written like an import.'], [/\//, 'Use dots, not slashes. And `mysite.` is there already.']] },
        { answer: 'gigs', hint: 'The name of the folder with our concert code.', wrong: 'mysite', tips: [[/^mysite$/, '`mysite` is the project. Which **app** should be switched on?'], [/["']/, 'The quotes are there already.']] },
        { answer: 'False', hint: 'This is for the live site. On or off?', wrong: 'True', tips: [[/^true$|^True$/, 'Then every visitor could read your code when a page breaks.'], [/^false$/, 'Right idea. Python writes it with a capital F.'], [/^["']/, 'No quotes. A text with something in it counts as true!']] },
      ],
      lab: {
        file: 'mysite/settings.py',
        django: true,
        given: { 'mysite/urls.py': `
from django.http import HttpResponse
from django.urls import path


def home(request):
    return HttpResponse("Welcome to my site")


urlpatterns = [
    path("", home),
]
` },
        demo: `
from django.apps import apps
from django.test import override_settings

with override_settings(ROOT_URLCONF=ROOT_URLCONF, INSTALLED_APPS=INSTALLED_APPS, DEBUG=DEBUG):
    print("Apps:", [app.name for app in apps.get_app_configs()])
    show(client.get("/"), "The home page")
`,
      },
      checks: `
from django.apps import apps
from django.test import override_settings

def site(**extra):
    values = {"ROOT_URLCONF": ROOT_URLCONF, "INSTALLED_APPS": INSTALLED_APPS, "DEBUG": DEBUG, **extra}
    return override_settings(**values)

@check("The home page opens")
def _():
    with site():
        eq(client.get("/").status_code, 200)

@check("Django knows the gigs app")
def _():
    with site():
        ok(apps.is_installed("gigs"), "gigs is not in the list, so Django does not know it.")

@check("A wrong address does not show our code")
def _():
    with site():
        page = client.get("/no-such-page/").content.decode()
    ok("URLconf" not in page, "The visitor sees the yellow debug page, with a list of all our addresses on it.")
`,
      done: 'That is a working project: it knows its addresses, its app, and it keeps quiet in front of strangers.',
    },
    {
      kind: 'write',
      title: 'Read the settings from the environment',
      intro: 'Write the part that turns environment variables into settings. `env` is a dict of texts, the same shape as `os.environ`. Give back a dict with the three settings.',
      starter: `
def read_settings(env):
    # SECRET_KEY: must be there. If it is missing, stop
    #             with an error. Never make one up.
    # DEBUG: True only if the text is "1". Else False.
    # ALLOWED_HOSTS: the text "a.example,b.example"
    #             becomes a list. Missing: an empty list.
    #             "a,b".split(",") gives ["a", "b"]
    return {}


laptop = {"SECRET_KEY": "abc", "DEBUG": "1"}
print(read_settings(laptop))
`,
      answer: `
def read_settings(env):
    hosts = env.get("ALLOWED_HOSTS", "")
    return {
        "SECRET_KEY": env["SECRET_KEY"],
        "DEBUG": env.get("DEBUG") == "1",
        "ALLOWED_HOSTS": hosts.split(",") if hosts else [],
    }


laptop = {"SECRET_KEY": "abc", "DEBUG": "1"}
print(read_settings(laptop))
`,
      hints: ['Two ways to read a dict: `env["X"]` stops with a KeyError when X is missing, `env.get("X")` gives None. Which setting needs which?', 'DEBUG is a comparison: `env.get("DEBUG") == "1"`. That is already True or False.', 'Splitting an empty text gives `[""]`, a list with one empty text. So split only if there is something: `hosts.split(",") if hosts else []`.'],
      tips: [[/bool\(\s*env(\.get\([^()]*\)|\[[^\]]*\])\s*\)/, '`bool("0")` and `bool("False")` are both True, because the text is not empty. Compare it with `"1"`.'], [/process\.env/, 'In Python the variables come from `os.environ`. Here they are in the dict `env`.']],
      lab: { file: 'config/read_env.py' },
      checks: `
@check("On the laptop: DEBUG is on")
def _():
    got = read_settings({"SECRET_KEY": "abc", "DEBUG": "1"})
    eq(got.get("SECRET_KEY"), "abc")
    eq(got.get("DEBUG"), True)

@check("On the live server nobody set DEBUG, so it is off")
def _():
    eq(read_settings({"SECRET_KEY": "abc"}).get("DEBUG"), False)

@check("The texts 0 and False mean off too")
def _():
    for text in ["0", "False"]:
        got = read_settings({"SECRET_KEY": "abc", "DEBUG": text}).get("DEBUG")
        ok(got is False, f"The variable says “{text}”, but DEBUG became {got}. Compare the text with \\"1\\".")

@check("Without a SECRET_KEY the site refuses to start")
def _():
    try:
        got = read_settings({"DEBUG": "1"})
    except (Exception, SystemExit):
        return
    fail(f"There was no key, but the site started with {got.get('SECRET_KEY')!r}. Stop with an error instead.")

@check("Two hosts become a list of two")
def _():
    got = read_settings({"SECRET_KEY": "abc", "ALLOWED_HOSTS": "a.example,b.example"})
    eq(got.get("ALLOWED_HOSTS"), ["a.example", "b.example"])

@check("No hosts gives an empty list")
def _():
    eq(read_settings({"SECRET_KEY": "abc"}).get("ALLOWED_HOSTS"), [])
`,
      wrong: [
        { code: 'def read_settings(env):\n    hosts = env.get("ALLOWED_HOSTS", "")\n    return {\n        "SECRET_KEY": env["SECRET_KEY"],\n        "DEBUG": bool(env.get("DEBUG")),\n        "ALLOWED_HOSTS": hosts.split(",") if hosts else [],\n    }\n', why: 'the text "False" turns DEBUG on' },
        { code: 'def read_settings(env):\n    hosts = env.get("ALLOWED_HOSTS", "")\n    return {\n        "SECRET_KEY": env.get("SECRET_KEY"),\n        "DEBUG": env.get("DEBUG") == "1",\n        "ALLOWED_HOSTS": hosts.split(",") if hosts else [],\n    }\n', why: 'starts without a key' },
        { code: 'def read_settings(env):\n    return {\n        "SECRET_KEY": env["SECRET_KEY"],\n        "DEBUG": env.get("DEBUG") == "1",\n        "ALLOWED_HOSTS": env.get("ALLOWED_HOSTS", "").split(","),\n    }\n', why: 'no hosts gives a list with one empty text' },
      ],
      alsoRight: [
        'def read_settings(env):\n    if not env.get("SECRET_KEY"):\n        raise RuntimeError("Set SECRET_KEY first")\n    debug = False\n    if env.get("DEBUG", "0") == "1":\n        debug = True\n    hosts = [h.strip() for h in env.get("ALLOWED_HOSTS", "").split(",") if h.strip()]\n    return {"SECRET_KEY": env["SECRET_KEY"], "DEBUG": debug, "ALLOWED_HOSTS": hosts}\n',
        'def read_settings(env):\n    if "SECRET_KEY" not in env:\n        raise SystemExit("Set SECRET_KEY first")\n    hosts = []\n    if "ALLOWED_HOSTS" in env:\n        hosts = env["ALLOWED_HOSTS"].split(",")\n    return dict(\n        SECRET_KEY=env["SECRET_KEY"],\n        DEBUG=bool(env.get("DEBUG") == "1"),\n        ALLOWED_HOSTS=hosts,\n    )\n',
      ],
      done: 'The must-have stops loudly, the risky one is off unless you ask for it. That is a good rule for every setting.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A new teammate could not start the project. An agent fixed it, and now it starts for everybody.',
      pr: 'Make the project start without any setup',
      claim: 'New developers don’t need to set variables any more. It still uses the real key when there is one.',
      file: 'config/settings.py',
      diff: `
 import os

-SECRET_KEY = os.environ["SECRET_KEY"]
+SECRET_KEY = os.environ.get(
+    "SECRET_KEY", "tickets-default-key-2030"
+)
 DEBUG = os.environ.get("DEBUG") == "1"
+MAX_TICKETS = int(os.environ.get("MAX_TICKETS", "6"))
 ALLOWED_HOSTS = ["tickets.example"]
`,
      bug: [4, 5, 6],
      found: 'If the live server ever misses the variable, the site starts anyway, with a key that everyone who can read the code knows.',
      miss: 'A default is fine for some settings. Which one here must never have a default?',
      questions: [
        { ask: 'Someone sets up a new live server and forgets SECRET_KEY. What happens after this change?', options: [
          { text: 'The site stops at once, so they notice', why: 'That was the **old** version. A bit annoying, and very useful.' },
          { text: 'It works, and nobody notices the known key', right: true, why: 'No error, nothing in the logs. But anyone who can read the code now knows the key, and can fake the things that Django signs with it.' },
          { text: 'Django makes a random key by itself', why: 'It does not. It takes whatever you give it.' },
        ] },
        { ask: 'How can new teammates start easily, and the live site stay safe?', options: [
          { text: 'Keep the crash, and add a sample file with the variables', right: true, why: 'They copy `.env.example`, fill in any key, and go. A missing key still stops the live server.' },
          { text: 'Use a longer default key', why: 'Long or short, it is in the code. Everyone who reads the code has it.' },
          { text: 'Turn on DEBUG when the key is missing', why: 'Then a forgotten variable would also show your code to the world.' },
        ] },
      ],
      ask: 'If this variable is missing on the live server, do we find out, or does it go on quietly?',
    },
  ],
  sources: [
    { label: 'Django 5.2 tutorial: creating a project and an app', url: 'https://docs.djangoproject.com/en/5.2/intro/tutorial01/#creating-a-project' },
    { label: 'Django 5.2: settings', url: 'https://docs.djangoproject.com/en/5.2/topics/settings/' },
    { label: 'Django 5.2: SECRET_KEY', url: 'https://docs.djangoproject.com/en/5.2/ref/settings/#secret-key' },
    { label: 'Django 5.2: checklist before you go live', url: 'https://docs.djangoproject.com/en/5.2/howto/deployment/checklist/' },
    { label: 'Python 3.12: os.environ', url: 'https://docs.python.org/3.12/library/os.html#os.environ' },
  ],
} satisfies Lesson;
