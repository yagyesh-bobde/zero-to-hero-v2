import type { Lesson } from '../../types';

export default {
  id: 'py-decorators',
  steps: [
    {
      kind: 'watch',
      title: 'Put a guard in front of a function',
      intro: 'Only people who are logged in may buy. We don’t want to change `buy` itself. So we put another function in front of it.',
      words: [['Wrapper', 'A function that stands in front of another one. It can do something before and after, or not let the call through at all.'], ['Decorator', 'A function that takes a function and gives back a new one, usually with a wrapper around the old one.']],
      scenes: [
        { say: 'A function is a value, like in JS. `buy` without brackets is the function itself. `buy("Asha")` runs it. In React you do this too: `onClick={buy}`.', view: [{ t: 'code', text: 'def buy(user):\n    return "Ticket for " + user\n\nsame = buy\nprint(same("Asha"))' }, { t: 'out', text: 'Ticket for Asha' }] },
        { button: 'Build the guard', say: '`login_first` takes a function and makes a new one, `guard`. The guard checks the user. Only then it calls the old function. At the end we hand back the guard, **without** calling it.', view: [{ t: 'code', text: 'def login_first(func):\n    def guard(user):\n        if user is None:\n            return "Please log in"\n        return func(user)\n    return guard' }] },
        { button: 'Swap buy for the guard', say: 'Now the name `buy` points to the guard. The guard still knows the old function, under the name `func`.', view: [{ t: 'code', text: 'buy = login_first(buy)' }, { t: 'flow', nodes: [{ name: 'the name buy', icon: 'code' }, { name: 'guard', icon: 'shield', tone: 'good' }, { name: 'old buy', icon: 'card' }] }] },
        { button: 'Asha buys', say: 'The caller sees no difference. The call goes through the guard, reaches the old function, and the answer comes back the same way.', view: [{ t: 'code', text: 'print(buy("Asha"))' }, { t: 'flow', nodes: [{ name: 'buy("Asha")', icon: 'user' }, { name: 'guard', icon: 'shield', note: 'lets her in', tone: 'good' }, { name: 'old buy', icon: 'card' }], move: { from: 0, to: 2, label: 'Asha', tone: 'good' } }, { t: 'out', text: 'Ticket for Asha' }] },
        { button: 'A stranger buys', say: 'No user. The guard answers by itself, and the old function never runs.', view: [{ t: 'code', text: 'print(buy(None))' }, { t: 'flow', nodes: [{ name: 'buy(None)', icon: 'user' }, { name: 'guard', icon: 'shield', note: 'stops here', tone: 'bad' }, { name: 'old buy', icon: 'card', note: 'not called', tone: 'dim' }], move: { from: 0, to: 1, label: 'None', tone: 'bad' } }, { t: 'out', text: 'Please log in' }] },
        { button: 'The short way: @', say: '`@login_first` above a function does the same swap for you. It is only a shorter way to write `buy = login_first(buy)`.', view: [{ t: 'code', text: '@login_first\ndef buy(user):\n    return "Ticket for " + user', on: 1 }, { t: 'note', text: 'The same as writing `buy = login_first(buy)` below the function.' }] },
      ],
      moral: '`@x` above `def f` means **`f = x(f)`**. From then on, everyone who calls `f` talks to what `x` gave back.',
    },
    {
      kind: 'code',
      title: 'A decorator that fits any function',
      intro: 'The guard only worked for functions with one value. This one works for all. It writes a line before and after each call.',
      code: `
from functools import wraps

def log_calls(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print("start", func.__name__)
        result = func(*args, **kwargs)
        print("end")
        return result
    return wrapper

@log_calls
def buy(name, seats=1):
    return f"{name} has {seats}"

print(buy("Asha", seats=2))
print(buy.__name__)
`,
      js: `
function logCalls(func) {
  return function (...args) {
    console.log("start", func.name);
    const result = func(...args);
    console.log("end");
    return result;
  };
}

const buy = logCalls(function buy(name, seats = 1) {
  return \`\${name} has \${seats}\`;
});
console.log(buy("Asha", 2));
`,
      stops: [
        { line: 1, say: '`functools` is a toolbox that comes with Python. This line takes one tool out of it. More about `import` in a later lesson.' },
        { line: 3, js: 1, say: 'The decorator gets the old function. Python runs this part **once**, when it reads the `@log_calls` line.', show: 'func = the old buy' },
        { line: 5, js: 2, say: '`*args, **kwargs` means “take whatever comes”. So this wrapper fits a function with one value, five values or names.', show: 'args = ("Asha",)  kwargs = {"seats": 2}' },
        { line: 7, js: 4, say: 'Call the old function with exactly the same values, and keep its answer.', show: 'result = "Asha has 2"' },
        { line: 9, js: 6, say: 'Give the answer back. If you forget this line, everyone who calls `buy` gets `None`. This is the most common mistake in decorators.' },
        { line: 10, js: 2, say: 'Hand back the wrapper itself, with no brackets. You want to give away the function, not run it.' },
        { line: 4, say: '`@wraps(func)` copies the name and the help text of the old function to the wrapper. Without it, the last line would print “wrapper”, and so would your error reports.', show: 'buy.__name__ = "buy"' },
      ],
      lab: {},
      output: `
start buy
end
Asha has 2
buy
`,
      more: [{ title: 'Have I seen this in React?', text: 'Yes. `memo(Card)` takes a component and gives back a new one with something extra. A Python decorator is the same idea for functions, with a nicer way to write it.' }],
    },
    {
      kind: 'code',
      title: 'With a value, and two at once',
      intro: 'Some decorators take a value, like `@tag("login")`. And you can put several on one function. Look at the order in what it prints.',
      code: `
from functools import wraps

def tag(word):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            print("into", word)
            result = func(*args, **kwargs)
            print("out of", word)
            return result
        return wrapper
    return decorator

@tag("login")
@tag("log")
def orders():
    print("the orders page")

orders()
`,
      stops: [
        { line: 3, say: 'One more layer than before. The outer function takes the **value** and gives back a decorator. The decorator takes the function.', show: 'word = "login"' },
        { line: [4, 11], say: 'This inner part is the decorator you already know. It can use `word`, because inner functions see the names around them, like in JS.' },
        { line: 14, say: 'First `tag("login")` runs and gives back a decorator. Then that decorator is put on the function. So the brackets here are a normal call.' },
        { line: [14, 16], say: 'With two of them, the one **closest** to the function is put on first. Then the upper one goes around that.', show: 'orders = tag("login")(tag("log")(orders))' },
        { line: 19, say: 'So a call meets the **top** one first. Read them from top to bottom, like doors you walk through. On the way out it is the other way round.', show: 'login, then log, then the page' },
      ],
      lab: {},
      output: `
into login
into log
the orders page
out of log
out of login
`,
      more: [{ title: 'Where will I meet these in Django?', text: 'Everywhere. `@require_GET` lets only reading requests through. `@login_required` sends strangers to the login page. `@transaction.atomic` makes all database changes in a function happen together or not at all. Later you will write your own, to slow down people who ask too often.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Nobody calls `buy` here. What gets printed?', code: 'def loud(func):\n    print("wrapping")\n    return func\n\n@loud\ndef buy():\n    print("buying")', options: [
          { text: 'Nothing at all', why: '`buy` does not run, that is right. But the `@` line is a call to `loud`, and it runs when Python reads the file.' },
          { text: '`wrapping`', right: true, why: '`@loud` means `buy = loud(buy)`. That happens at once, when the file loads. The code **inside a wrapper** would wait until someone calls `buy`.' },
          { text: '`wrapping`, then `buying`', why: '`loud` gives the function back, but it never calls it.' },
        ] },
        { ask: '`lambda: x` is a tiny function, like `() => x` in JS. What does this print?', code: 'def round_ones(func):\n    return lambda: "(" + func() + ")"\n\ndef square_ones(func):\n    return lambda: "[" + func() + "]"\n\n@round_ones\n@square_ones\ndef text():\n    return "hi"\n\nprint(text())', options: [
          { text: '`([hi])`', right: true, why: 'The top one is on the outside. The square ones go on first, then the round ones go around them.' },
          { text: '`[(hi)]`', why: 'That is the order when `@square_ones` is on top.' },
          { text: '`(hi)`, the top one wins', why: 'No one replaces the other. Each goes around what is below it.' },
        ] },
        { ask: 'An agent ends a decorator with `return wrapper()`, with brackets. What goes wrong?', options: [
          { text: 'Nothing, brackets are always fine', why: 'Brackets mean “run it now”. It is the same slip as `onClick={buy()}` in React.' },
          { text: 'The function runs when the file loads', right: true, why: 'And the name now holds the **answer**, not a function. The next one who calls it gets an error.' },
          { text: 'The decorator is put on two times', why: 'It is still put on once. But it hands back the wrong thing.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Early tickets, for members only',
      intro: 'Members can buy one day earlier. Finish the decorator, then put it on the function.',
      template: `
from functools import wraps

def members_only(func):
    @wraps(func)
    def wrapper(user):
        if not user["member"]:
            return "Members only"
        return {{1}}
    return {{2}}

{{3}}
def early_tickets(user):
    return "Welcome " + user["name"]

print(early_tickets({"name": "Asha", "member": True}))
print(early_tickets({"name": "Ben", "member": False}))
`,
      gaps: [
        { answer: 'func(user)', hint: 'The user is a member. Now let the old function do its work, and pass its answer on.', wrong: 'func', tips: [[/^func$/, 'That hands back the function itself. You want to **run** it, with the user.'], [/^func\(\)$/, 'The old function needs to know the user.'], [/^early_tickets/, 'The decorator should fit any function, so use the name `func`.']] },
        { answer: 'wrapper', hint: 'Hand back the new function. Run it, or only give it away?', wrong: 'func', tips: [[/^wrapper\(/, 'No brackets. You want to give the function away, not run it now.'], [/^func$/, 'Then nothing changes: everyone gets the old function, without the check.']] },
        { answer: '@members_only', hint: 'One line that puts the decorator on the function below it.', wrong: '@wraps', tips: [[/^members_only/, 'It needs an `@` in front.'], [/^@members_only\(\)$/, 'This decorator takes no value, so it has no brackets.']] },
      ],
      lab: {},
      checks: `
@check("Asha is a member and gets in")
def _():
    eq(early_tickets({"name": "Asha", "member": True}), "Welcome Asha")

@check("Ben is not a member and is stopped")
def _():
    eq(early_tickets({"name": "Ben", "member": False}), "Members only")

@check("The decorator works on another function too")
def _():
    def lounge(user):
        return "Sit down, " + user["name"]
    guarded = members_only(lounge)
    eq(guarded({"name": "Asha", "member": True}), "Sit down, Asha")
    eq(guarded({"name": "Ben", "member": False}), "Members only")
`,
      done: 'The rule is written once. To protect one more function, you add one line above it.',
    },
    {
      kind: 'write',
      title: 'Write a decorator yourself',
      intro: 'Discounts sometimes push a price below 0. Write `never_negative`: it calls the function, and if the answer is below 0 it gives back 0. It must fit functions with **any** values, and keep their name.',
      starter: `
from functools import wraps


def never_negative(func):
    # Make a wrapper that calls func and looks at its answer
    return func


@never_negative
def price_after(price, discount=0):
    return price - discount
`,
      answer: `
from functools import wraps


def never_negative(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        result = func(*args, **kwargs)
        if result < 0:
            return 0
        return result
    return wrapper


@never_negative
def price_after(price, discount=0):
    return price - discount
`,
      hints: ['Same shape as `log_calls`: a function inside a function, and `return wrapper` at the end.', 'The wrapper takes `*args, **kwargs` and passes them on: `result = func(*args, **kwargs)`.', 'Then look at `result`. Below 0? Return 0. Otherwise return `result`. And put `@wraps(func)` above the wrapper.'],
      tips: [[/return\s+wrapper\(\)/, 'No brackets: `return wrapper`. You give the function away, you don’t run it.'], [/\.\.\.args/, 'Python uses a star: `*args`.']],
      lab: { demo: 'print("12 minus 5: ", price_after(12, 5))\nprint("2 minus 3:  ", price_after(2, discount=3))\nprint("its name:   ", price_after.__name__)' },
      checks: `
@check("2 minus 3 costs 0, not -1")
def _():
    got = price_after(2, 3)
    ok(got is not None, "The price is None now. Does your wrapper return something?")
    ok(got == 0, f"The customer would pay {got}. A price below 0 should become 0.")

@check("12 minus 5 is still 7")
def _():
    got = price_after(12, 5)
    ok(got is not None, "The price is None now. When it is not below 0, return the answer of the old function.")
    eq(got, 7)

@check("Values passed by name still work")
def _():
    eq(price_after(price=2, discount=3), 0)
    eq(price_after(9), 9)

@check("It fits a function with other values")
def _():
    @never_negative
    def left(room, sold, held):
        return room - sold - held
    eq(left(10, 8, held=4), 0)
    eq(left(10, 2, held=4), 4)

@check("The function keeps its name")
def _():
    eq(price_after.__name__, "price_after", "Put @wraps(func) above your wrapper.")
`,
      wrong: [
        { code: 'from functools import wraps\n\n\ndef never_negative(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        result = func(*args, **kwargs)\n        if result < 0:\n            return 0\n    return wrapper\n\n\n@never_negative\ndef price_after(price, discount=0):\n    return price - discount\n', why: 'forgets to return the normal answer' },
        { code: 'from functools import wraps\n\n\ndef never_negative(func):\n    @wraps(func)\n    def wrapper(price, discount):\n        return max(func(price, discount), 0)\n    return wrapper\n\n\n@never_negative\ndef price_after(price, discount=0):\n    return price - discount\n', why: 'only fits one kind of function' },
        { code: 'def never_negative(func):\n    def wrapper(*args, **kwargs):\n        return max(func(*args, **kwargs), 0)\n    return wrapper\n\n\n@never_negative\ndef price_after(price, discount=0):\n    return price - discount\n', why: 'loses the name of the function' },
      ],
      alsoRight: [
        'from functools import wraps\n\n\ndef never_negative(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        return max(0, func(*args, **kwargs))\n    return wrapper\n\n\n@never_negative\ndef price_after(price, discount=0):\n    return price - discount\n',
        'def never_negative(func):\n    def safe(*values, **named):\n        answer = func(*values, **named)\n        return answer if answer > 0 else 0\n    safe.__name__ = func.__name__\n    return safe\n\n\n@never_negative\ndef price_after(price, discount=0):\n    return price - discount\n',
      ],
      done: 'You wrote a real decorator, with all its parts: wrapper, any values in, answer out, name kept.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The team wants a line in the log for each sale. An agent wrote a decorator for it. The log looks perfect.',
      pr: 'Log every sale',
      claim: 'New decorator `log_sale`. It writes the name of the function for each sale. No change to how selling works.',
      file: 'sales.py',
      diff: `
+def log_sale(func):
+    @wraps(func)
+    def wrapper(*args, **kwargs):
+        print("sale:", func.__name__)
+        func(*args, **kwargs)
+    return wrapper
+
+@log_sale
 def sell(event, seats):
     event["seats"] -= seats
     return f"Your ticket: {seats} seats"
`,
      bug: [5],
      found: 'The wrapper calls the old function, but throws its answer away. The word `return` is missing, so `sell` now gives back `None`.',
      miss: 'That line is fine. Follow the ticket text on its way back to the customer. Where does it get lost?',
      questions: [
        { ask: 'Asha buys 2 seats. What happens?', options: [
          { text: 'The seats are not taken, and she gets an error', why: 'The old function does run, so the seats are gone. And there is no error.' },
          { text: 'The seats are taken, but she gets no ticket', right: true, why: 'She sees “None” or an empty page. She may well press Buy again, and take 2 more seats.' },
          { text: 'All is fine, only the log line is new', why: 'That is what the claim says. But the ticket text never reaches her.' },
        ] },
        { ask: 'Which test would have caught this?', options: [
          { text: 'Check that the log line is printed', why: 'The log line is there. This is the part that works.' },
          { text: 'Check that the seats go down by 2', why: 'They do. The old function still runs.' },
          { text: 'Check the text that `sell(...)` gives back', right: true, why: 'One look at the answer shows `None`. When something wraps your function, check what comes **out**.' },
        ] },
      ],
      ask: 'Does the wrapper return what the old function returned?',
    },
  ],
  sources: [
    { label: 'Python words: decorator', url: 'https://docs.python.org/3.12/glossary.html#term-decorator' },
    { label: 'Python: decorators, and the order of several', url: 'https://docs.python.org/3.12/reference/compound_stmts.html#function-definitions' },
    { label: 'Python: functools.wraps', url: 'https://docs.python.org/3.12/library/functools.html#functools.wraps' },
  ],
} satisfies Lesson;
