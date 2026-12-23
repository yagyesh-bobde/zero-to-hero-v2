import type { Lesson } from '../../types';

export default {
  id: 'py-modules',
  steps: [
    {
      kind: 'watch',
      title: 'What happens on an import line',
      intro: 'Two files: `prices.py` holds prices, and `main.py` wants to use them. Watch which file runs, and when.',
      words: [['Module', 'One Python file. `prices.py` is the module `prices`.'], ['Package', 'A folder with modules in it. It usually has a file called `__init__.py`, which may be empty.']],
      scenes: [
        { say: 'We start `main.py`. Its first line asks for `prices`. Nothing else has run yet.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'import prices\n\nprint(prices.ADULT)', on: 1 }, { t: 'code', file: 'prices.py', text: 'print("loading prices")\nADULT = 12\nKID = 6' }] }] },
        { button: 'Follow the import', say: 'Python finds `prices.py` and runs it **from top to bottom**, like any other file. So its `print` line runs too.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'import prices\n\nprint(prices.ADULT)', on: 1 }, { t: 'code', file: 'prices.py', text: 'print("loading prices")\nADULT = 12\nKID = 6', on: [1, 3] }] }, { t: 'out', text: 'loading prices' }] },
        { button: 'Back to main.py', say: 'Now `prices` is an object with all the names from that file. There is no `export` in Python. Every name at the top level can be used.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'import prices\n\nprint(prices.ADULT)', on: 3 }, { t: 'vars', title: 'prices', items: [{ name: 'ADULT', value: '12', tone: 'good' }, { name: 'KID', value: '6' }] }] }, { t: 'out', text: 'loading prices\n12' }] },
        { button: 'Import it again elsewhere', say: 'Another file imports `prices` too. Python does **not** run the file again. It remembers the module and hands out the same one. JS modules work like this as well.', view: [{ t: 'flow', nodes: [{ name: 'main.py', icon: 'file' }, { name: 'prices', icon: 'file', note: 'ran once', tone: 'good' }, { name: 'cart.py', icon: 'file' }], move: { from: 1, to: 2, label: 'the same module' } }] },
        { button: 'Put files in a folder', say: 'A folder of modules is a package. In the import, dots take the place of slashes: `tickets/prices.py` becomes `tickets.prices`.', view: [{ t: 'code', lang: 'text', text: 'main.py\ntickets/\n    __init__.py\n    prices.py\n    cart.py' }, { t: 'code', file: 'main.py', text: 'from tickets.prices import ADULT' }] },
      ],
      moral: 'An import **runs** the other file, once, and then gives you its names. So a file that others import should only define things, not do things.',
    },
    {
      kind: 'code',
      title: 'Four ways to write an import',
      intro: 'All four are normal. The difference is only which name you get. You can open the files of the `tickets` folder below the code.',
      code: `
import math
from tickets import prices
from tickets.cart import total
from tickets.cart import total as add_up

print(math.ceil(7.2))
print(prices.ADULT)
print(total(["adult", "kid"]))
print(add_up(["kid"]))
print(__name__)
`,
      js: `
import * as prices from "./tickets/prices.js";
import { total } from "./tickets/cart.js";
import { total as addUp } from "./tickets/cart.js";

console.log(Math.ceil(7.2));
console.log(prices.ADULT);
console.log(total(["adult", "kid"]));
console.log(addUp(["kid"]));
`,
      stops: [
        { line: 1, js: 5, say: '`math` comes with Python, so there is nothing to install. You get the whole module, and write `math.` in front of each tool.', show: 'math.ceil(7.2) = 8' },
        { line: 2, js: 1, say: 'Take one module out of the package `tickets`. No path, no `./`, no file ending. Python looks next to the file you started, and in the installed packages.', show: 'prices = the module tickets/prices.py' },
        { line: 3, js: 2, say: 'Take one name out of a module. This is the way you will see most: `from django.http import JsonResponse`.', show: 'total = a function' },
        { line: 4, js: 3, say: '`as` gives it another name. Useful when two files both have a `total`.' },
        { line: 10, say: 'Every module knows its own name. This page **imports** your file, so it says `main`. If you start the file yourself with `python main.py`, it says `__main__`. You will use that soon.', show: 'main' },
      ],
      lab: {
        given: {
          'tickets/__init__.py': '# This file may be empty. It says: this folder is a package.',
          'tickets/prices.py': 'ADULT = 12\nKID = 6',
          'tickets/cart.py': 'from .prices import ADULT, KID\n\n\ndef total(kinds):\n    price_of = {"adult": ADULT, "kid": KID}\n    return sum(price_of[kind] for kind in kinds)',
        },
      },
      output: '8\n12\n18\n6\nmain',
      more: [
        { title: 'What is in the tickets folder?', text: 'Look at the first line of `tickets/cart.py`. The dot in `.prices` means “from the same folder as me”. This is a **relative import**. Two dots mean one folder up. It only works between files of the same package.', code: '# tickets/prices.py\nADULT = 12\nKID = 6\n\n\n# tickets/cart.py\nfrom .prices import ADULT, KID\n\n\ndef total(kinds):\n    price_of = {"adult": ADULT, "kid": KID}\n    return sum(price_of[kind] for kind in kinds)' },
      ],
    },
    {
      kind: 'watch',
      title: 'Two files that wait for each other',
      intro: 'Sooner or later you will see this error in a Django project. It looks scary. It only means that two files import each other.',
      scenes: [
        { say: '`cart.py` needs something from `prices.py`. And `prices.py` needs something from `cart.py`. We start with `import cart`.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'cart.py', text: 'from prices import ADULT\n\nclass Cart:\n    ...' }, { t: 'code', file: 'prices.py', text: 'from cart import Cart\n\nADULT = 12' }] }] },
        { button: 'Run cart.py', say: 'Its first line needs `prices`. So `cart.py` stops here and waits. The class `Cart` below does **not exist yet**.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'cart.py', text: 'from prices import ADULT\n\nclass Cart:\n    ...', on: 1 }, { t: 'code', file: 'prices.py', text: 'from cart import Cart\n\nADULT = 12' }] }, { t: 'note', tone: 'warn', text: '`cart.py` is waiting on line 1.' }] },
        { button: 'Run prices.py', say: 'The first line here wants `Cart` from `cart.py`. But that file is still stuck on its own first line. There is no `Cart` to give.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'cart.py', text: 'from prices import ADULT\n\nclass Cart:\n    ...', on: 1 }, { t: 'code', file: 'prices.py', text: 'from cart import Cart\n\nADULT = 12', on: 1 }] }, { t: 'out', tone: 'bad', text: "ImportError: cannot import name 'Cart'\nfrom partially initialized module 'cart'\n(most likely due to a circular import)" }] },
        { button: 'Fix it', say: 'Best: move what both need into a third file that imports neither of them. Quick: put one import **inside** the function that uses it. Then it runs later, when both files are ready.', view: [{ t: 'flow', nodes: [{ name: 'cart.py', icon: 'file' }, { name: 'basics.py', icon: 'file', note: 'imports nobody', tone: 'good' }, { name: 'prices.py', icon: 'file' }] }, { t: 'code', file: 'prices.py', text: 'def cart_price(items):\n    from cart import Cart\n    ...', on: 2 }] },
      ],
      moral: 'When you read **“partially initialized module”**, look for two files that import each other. Break the circle.',
    },
    {
      kind: 'code',
      title: 'Each project gets its own box',
      intro: 'Django is not part of Python. You install it. Project A may need Django 5.2 while project B needs another version, so each project keeps its packages apart. You type these lines in a **terminal**, not in Python.',
      words: [['Virtual environment', 'A folder with the packages of one project only. Short: venv.'], ['pip', 'The tool that installs Python packages. Like npm.']],
      file: 'terminal',
      lang: 'text',
      code: `
python3 -m venv .venv

source .venv/bin/activate

python -m pip install "Django==5.2.18"

python -m pip freeze > requirements.txt

python -m pip install -r requirements.txt
`,
      js: `
// No line for this in JS

// Node finds node_modules itself

// npm install express

// npm fills package-lock.json

// npm ci
`,
      jsTitle: 'What you would do with npm',
      stops: [
        { line: 1, js: 1, say: 'Make a new box in the folder `.venv`. It does the job of `node_modules`. Like that one, it does **not** go into git.' },
        { line: 3, js: 3, say: 'Step into the box. From now on, `python` means the one in this box. You do this again in **every new terminal**. On Windows the line is `.venv\\Scripts\\activate`.', show: '(.venv) shows up at the start of the line' },
        { line: 5, js: 5, say: 'Install Django into this box only. `==5.2.18` is the exact version. This is called **pinning** a version.' },
        { line: 7, js: 7, say: '`pip freeze` lists every installed package with its exact version. The `>` writes that list into a file. This file does go into git.', show: 'requirements.txt has the line Django==5.2.18, and more' },
        { line: 9, js: 9, say: 'On another laptop, or on the server, this one line installs the same versions. So all of you run the same code.' },
      ],
      more: [{ title: 'I see uv or poetry in my project. What are those?', text: 'Newer tools that do the job of venv and pip together, with a lock file like npm has. The idea stays the same: one box for each project, and exact versions in a file.' }],
    },
    {
      kind: 'guess',
      title: 'What is going on here?',
      intro: 'Three things that happen to everyone in the first month.',
      questions: [
        { ask: 'Yesterday it all worked. Today, in a new terminal, you see this. What is the most likely reason?', code: "ModuleNotFoundError:\nNo module named 'django'", lang: 'text', options: [
          { text: 'Django was deleted during the night', why: 'It is still there, in the `.venv` folder. Python is only looking in another place.' },
          { text: 'The virtual environment is not switched on', right: true, why: 'A new terminal starts outside the box. Run `source .venv/bin/activate`, and it works again.' },
          { text: 'You must write `import Django` with a capital', why: 'The package is called Django, but you import it as `django`, in small letters.' },
        ] },
        { ask: '`prices.py` has the line `print("loading")` at the top. Two files of your program import it. How often is it printed?', options: [
          { text: 'Once', right: true, why: 'The first import runs the file. After that, Python hands out the module it already has.' },
          { text: 'Twice, once for each import', why: 'Python remembers modules that are already loaded, so the file does not run again.' },
          { text: 'Never, an import only reads the names', why: 'To know the names, Python has to run the file. So the `print` runs too.' },
        ] },
        { ask: 'You name your own file `random.py`. Next to it, `main.py` says `import random`, to roll dice. What happens?', options: [
          { text: 'Python loads both and joins them', why: 'One name means one module. The first one found wins.' },
          { text: 'You get an error about two files', why: 'Python does not warn you. It takes the first one it finds.' },
          { text: 'You get your own file, not Python’s', right: true, why: 'Your folder is searched before Python’s own modules. So don’t name a file `random.py`, `json.py` or `email.py`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Connect three files',
      intro: 'You are inside the package `tickets`, in `cart.py`. The other two files are in the tabs. Have a look at them first.',
      template: `
from {{1}}prices import PRICES
from tickets.labels {{2}} make_label


def cart_lines(kinds):
    lines = []
    for kind in kinds:
        price = PRICES[kind]
        lines.append({{3}}(kind, price))
    return lines
`,
      gaps: [
        { answer: '.', hint: '`prices.py` is in the same folder as this file. Which small sign means “here”?', wrong: '..', tips: [[/\//, 'That is how JS writes a path. Python uses only a dot.'], [/^\.\.$/, 'Two dots go one folder **up**. We want to stay here.']] },
        { answer: 'import', hint: 'From that module, take this name. Which word is missing?', wrong: 'as', tips: [[/[{}]/, 'No curly brackets in a Python import. Only the word.']] },
        { answer: 'make_label', hint: 'Which name did line 2 give you? Use it as it is.', wrong: 'labels.make_label', tips: [[/\./, 'You imported the function itself, so you don’t write the module in front of it.'], [/\(/, 'The brackets are already there.']] },
      ],
      lab: {
        file: 'tickets/cart.py',
        given: {
          'tickets/prices.py': 'PRICES = {"adult": 12, "kid": 6}',
          'tickets/labels.py': 'def make_label(kind, price):\n    return f"{kind} ticket: {price}"',
          'tickets/__init__.py': '# This file may be empty. It says: this folder is a package.',
        },
        demo: 'for line in cart_lines(["adult", "kid"]):\n    print(line)',
      },
      checks: `
@check("One adult ticket gives one line")
def _():
    eq(cart_lines(["adult"]), ["adult ticket: 12"])

@check("Two tickets give two lines, in the same order")
def _():
    eq(cart_lines(["kid", "adult"]), ["kid ticket: 6", "adult ticket: 12"])
`,
      done: 'Three files, one small program. When you open a new project, the import lines tell you where everything lives.',
    },
    {
      kind: 'write',
      title: 'Stop the surprise mails',
      intro: 'Another file did `import remind` to use `reminder()`, and at once all guests got a mail. Change the file: an **import** sends nothing, but starting it with `python remind.py` still sends to all.',
      starter: `
from guests import GUESTS


def reminder(name):
    return f"Hi {name}, see you tonight!"


# print stands in for sending a mail here
for name in GUESTS:
    print(reminder(name))
`,
      answer: `
from guests import GUESTS


def reminder(name):
    return f"Hi {name}, see you tonight!"


def send_all():
    for name in GUESTS:
        print(reminder(name))


if __name__ == "__main__":
    send_all()
`,
      hints: ['Every module has a `__name__`. When you **start** the file it is `"__main__"`. When someone imports it, it is the name of the file.', 'So ask before you send: `if __name__ == "__main__":`. The loop goes inside, pushed in by 4 spaces.', 'Two underscores on each side, in both words. And quotes around `"__main__"`, because it is text.'],
      tips: [[/__name__\s*={1,2}\s*__main__/, '`"__main__"` is text, so it needs quotes.'], [/["']main["']/, 'The text has two underscores on each side: `"__main__"`.'], [/\b_name_\b/, 'Two underscores on each side: `__name__`.']],
      lab: {
        file: 'remind.py',
        given: { 'guests.py': 'GUESTS = ["Asha", "Ben", "Chloe"]' },
        demo: 'import runpy\nprint("--- python remind.py ---")\nrunpy.run_module("remind", run_name="__main__")\nprint("--- end ---")',
      },
      checks: `
@check("Importing the file sends nothing")
def _():
    import importlib
    with printed() as out:
        importlib.reload(module)
    count = len(out.getvalue().splitlines())
    ok(count == 0, f"An import still sent {count} mails. Put the loop behind: if __name__ == \\"__main__\\":")

@check("Starting the file sends one mail to each of the 3 guests")
def _():
    import runpy
    with printed() as out:
        runpy.run_module("remind", run_name="__main__")
    lines = out.getvalue().splitlines()
    eq(lines, ["Hi Asha, see you tonight!", "Hi Ben, see you tonight!", "Hi Chloe, see you tonight!"])

@check("Other files can still use reminder()")
def _():
    eq(need("reminder")("Dev"), "Hi Dev, see you tonight!")
`,
      wrong: [
        { code: 'from guests import GUESTS\n\n\ndef reminder(name):\n    return f"Hi {name}, see you tonight!"\n\n\ndef send_all():\n    for name in GUESTS:\n        print(reminder(name))\n\n\nsend_all()\n', why: 'a function, but it is still called on import' },
        { code: 'from guests import GUESTS\n\n\ndef reminder(name):\n    return f"Hi {name}, see you tonight!"\n\n\nif __name__ == "main":\n    for name in GUESTS:\n        print(reminder(name))\n', why: 'without the underscores it never runs' },
        { code: 'from guests import GUESTS\n\n\ndef reminder(name):\n    return f"Hi {name}, see you tonight!"\n\n\ndef send_all():\n    for name in GUESTS:\n        print(reminder(name))\n', why: 'nobody calls it, so starting the file sends nothing' },
      ],
      alsoRight: [
        'from guests import GUESTS\n\n\ndef reminder(name):\n    return f"Hi {name}, see you tonight!"\n\n\nif __name__ == "__main__":\n    for name in GUESTS:\n        print(reminder(name))\n',
        'import guests\n\n\ndef reminder(name):\n    return "Hi " + name + ", see you tonight!"\n\n\ndef main():\n    print("\\n".join(reminder(g) for g in guests.GUESTS))\n\n\nif "__main__" == __name__:\n    main()\n',
      ],
      done: 'Now the file is safe to import, and still works when you start it. Django’s own `manage.py` ends with these same lines.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A security fix for Django came out. An agent wants to make sure that you never miss one again.',
      pr: 'Always use the newest versions',
      claim: 'Takes the version numbers out of `requirements.txt`, so each deploy gets the latest fixes by itself.',
      file: 'requirements.txt',
      lang: 'text',
      diff: `
 # packages for the ticket site
-Django==5.2.18
-redis==8.2.1
+Django
+redis
`,
      bug: [4, 5],
      found: 'Without `==`, pip takes whatever is newest **on that day**. One deploy later you may run Django 6 with code that was only tested on 5.2.',
      miss: 'Look at what is written after the name of each package, before and after.',
      questions: [
        { ask: 'Nobody changes any code. A new server is set up two months later. What can happen?', options: [
          { text: 'It breaks, with versions nobody tested', right: true, why: 'Same code, other packages. The old server is fine, the new one is not, and nothing in git explains why.' },
          { text: 'Nothing, the code did not change', why: 'The packages are part of your program too. Those did change.' },
          { text: 'pip asks which version you want', why: 'pip never asks. It takes the newest one that fits.' },
        ] },
        { ask: 'How do you get security fixes and stay safe?', options: [
          { text: 'Never update, old versions are known to work', why: 'Then known security holes stay open. That is a risk too.' },
          { text: 'Raise the pinned number in a PR, and run the tests', right: true, why: 'Then everyone sees what changed, the tests run on it, and you can go back. There are bots that open such PRs for you.' },
          { text: 'Run `pip install --upgrade` on the live server', why: 'Then the server has versions that are written down nowhere, and the next server is different again.' },
        ] },
      ],
      ask: 'If we install this again next month, do we get exactly the same packages?',
    },
  ],
  simulated: 'A browser tab has no terminal, so the lines with venv and pip are only shown, not run. The imports are real: your files are loaded by real Python.',
  sources: [
    { label: 'Python tutorial: modules and packages', url: 'https://docs.python.org/3.12/tutorial/modules.html' },
    { label: 'Python tutorial: relative imports', url: 'https://docs.python.org/3.12/tutorial/modules.html#intra-package-references' },
    { label: 'Python FAQ: imports and circles', url: 'https://docs.python.org/3.12/faq/programming.html#what-are-the-best-practices-for-using-import-in-a-module' },
    { label: 'Python: if __name__ == "__main__"', url: 'https://docs.python.org/3.12/library/__main__.html#idiomatic-usage' },
    { label: 'Python tutorial: virtual environments and pip', url: 'https://docs.python.org/3.12/tutorial/venv.html' },
    { label: 'pip: the requirements file', url: 'https://pip.pypa.io/en/stable/reference/requirements-file-format/' },
  ],
} satisfies Lesson;
