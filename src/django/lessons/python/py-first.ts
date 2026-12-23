import type { Lesson } from '../../types';

export default {
  id: 'py-first',
  steps: [
    {
      kind: 'watch',
      title: 'Python runs from top to bottom, like JS',
      intro: 'Here is a tiny program that decides what a ticket costs. Press the button and follow the marked line.',
      words: [['Python', 'A programming language, like JavaScript. Django is written in it.'], ['Variable', 'A name that holds a value. In Python you just write `price = 12`. There is no `const` or `let`.']],
      scenes: [
        { say: 'Nothing has run yet. There are no values.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)' }, { t: 'out', text: ' ' }] }] },
        { button: 'Run line 1', say: 'A name gets a value. No `const`, no `let`, no semicolon.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)', on: 1 }, { t: 'vars', items: [{ name: 'price', value: '12' }] }] }] },
        { button: 'Run line 2', say: 'A second name. Same idea.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)', on: 2 }, { t: 'vars', items: [{ name: 'price', value: '12' }, { name: 'age', value: '15' }] }] }] },
        { button: 'Check the if', say: 'Is 15 less than 18? Yes. So Python goes into the lines that are pushed to the right.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)', on: 3 }, { t: 'vars', items: [{ name: 'price', value: '12' }, { name: 'age', value: '15' }] }] }] },
        { button: 'Go inside', say: 'The price changes to 6. This line belongs to the `if` only because of the 4 spaces in front of it.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)', on: 4 }, { t: 'vars', items: [{ name: 'price', value: '6', tone: 'good' }, { name: 'age', value: '15' }] }] }] },
        { button: 'Print it', say: '`print` is Python’s `console.log`. This line has no spaces in front, so it always runs.', view: [{ t: 'row', blocks: [{ t: 'code', file: 'main.py', text: 'price = 12\nage = 15\nif age < 18:\n    price = 6\nprint(price)', on: 5 }, { t: 'out', text: '6' }] }] },
      ],
      moral: 'It reads like JavaScript with less punctuation. The big change: **spaces at the start of a line are part of the code**. They do the job of `{ }`.',
    },
    {
      kind: 'code',
      title: 'Here is the same thing as a function',
      intro: 'Go through it line by line. The JavaScript next to it does the same work.',
      code: `
def ticket_price(age, is_member):
    if age < 18:
        price = 6
    elif is_member and age < 65:
        price = 10
    else:
        price = 12
    return price

print(ticket_price(30, True))
`,
      js: `
function ticketPrice(age, isMember) {
  let price;
  if (age < 18) {
    price = 6;
  } else if (isMember && age < 65) {
    price = 10;
  } else {
    price = 12;
  }
  return price;
}

console.log(ticketPrice(30, true));
`,
      stops: [
        { line: 1, js: 1, say: '`def` means “define a function”. The colon at the end opens a block, like `{`. Python people write names with underscores: `ticket_price`, not `ticketPrice`.' },
        { line: 2, js: 3, say: 'No brackets are needed around the question. The colon is needed.', show: 'age = 30, so this is False' },
        { line: 4, js: 5, say: '`elif` is short for “else if”. And Python writes `and`, `or`, `not` as words, where JS has `&&`, `||`, `!`.', show: 'is_member = True, age = 30, so this is True' },
        { line: 5, js: 6, say: 'This line is inside the `elif` because it is pushed in by 4 more spaces.', show: 'price = 10' },
        { line: 8, js: 10, say: 'Back to 4 spaces, so this line is out of the `if`, but still inside the function. `price` works here too, even though it got its value inside the `if`. Python has no block scope like `let`.' },
        { line: 10, js: 13, say: 'No spaces, so this line is outside the function. And `True` has a capital T. So does `False` with F, and `None`, which is Python’s `null`.' },
      ],
      lab: {},
      output: '10',
      more: [{ title: 'What happens if I get the spaces wrong?', text: 'Python stops before running anything and says `IndentationError`. Use 4 spaces for each level, and never mix tabs and spaces. The editor on this page adds them for you when you press Enter after a colon.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Say the answer in your head before you tap.',
      code: `
def label(seats):
    if seats == 0:
        text = "Sold out"
    else:
        text = "Buy now"
    print("checked")
    return text
`,
      questions: [
        { ask: 'You call `label(0)`. Does it print `checked`?', options: [
          { text: 'Yes', right: true, why: 'The print line is only pushed in once. So it is in the function, but outside the `if` and the `else`. It always runs.' },
          { text: 'No, only for the else part', why: 'Look at the spaces. Lines in the `else` have 8 spaces. The print line has 4.' },
          { text: 'It gives an error', why: 'The spaces all line up, so Python is happy.' },
        ] },
        { ask: 'You type `if seats = 0:` with one equals sign. What does Python do?', options: [
          { text: 'It sets seats to 0 and goes on, like JS', why: 'JS lets you do that by accident. Python does not.' },
          { text: 'It stops with a SyntaxError', right: true, why: 'Python does not let you store a value inside an `if` with one `=`. That whole kind of JS bug is gone. Use `==` to compare.' },
          { text: 'It means the same as ==', why: 'One `=` always stores a value. Two compare.' },
        ] },
        { ask: 'In JS, `"5" + 1` gives `"51"`. What does Python give?', options: [
          { text: '"51"', why: 'JS turns the number into text for you. Python never does that by itself.' },
          { text: '6', why: 'Python does not turn text into a number for you either.' },
          { text: 'An error', right: true, why: 'Python refuses to mix text and numbers with `+`. You say what you want: `"5" + str(1)` or `int("5") + 1`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Fill the gaps',
      intro: 'Kids under 5 get in free. Everyone else pays 12. The results change as you type.',
      template: `
def ticket_price(age){{1}}
    if age < 5:
        return {{2}}
    {{3}}:
        return 12

print("age 3 pays", ticket_price(3))
print("age 30 pays", ticket_price(30))
`,
      gaps: [
        { answer: ':', hint: 'One small sign opens the block. In JS it would be `{`.', wrong: ';', tips: [[/\{/, 'That is the JS way. Python uses a colon.']] },
        { answer: '0', hint: 'What does a small kid pay? Type a number.', wrong: '5', tips: [[/free/i, 'Use a number, so we can add prices later.']] },
        { answer: 'else', hint: 'The word for “in every other case”.', wrong: 'elif', tips: [[/else if|elseif/i, 'You need no second question here, so just the short word.'], [/^\}/, 'No curly brackets in Python. Just the word.'], [/:$/, 'The colon is already there. Just the word.']] },
      ],
      lab: {},
      checks: `
@check("A 3 year old pays 0")
def _():
    eq(ticket_price(3), 0)

@check("A 5 year old pays 12")
def _():
    eq(ticket_price(5), 12)

@check("A 30 year old pays 12")
def _():
    eq(ticket_price(30), 12)
`,
      done: 'Right. A colon opens a block, and the spaces say what is inside it.',
    },
    {
      kind: 'write',
      title: 'Now write it yourself',
      intro: 'Write `seat_text(seats)`. It gives back a short text for a button. Lines that start with `#` are comments, like `//` in JS. The checks run while you type.',
      starter: `
def seat_text(seats):
    # 0 seats:       "Sold out"
    # 1 to 5 seats:  "Almost gone"
    # more than 5:   "Buy now"
    pass
`,
      answer: `
def seat_text(seats):
    if seats == 0:
        return "Sold out"
    elif seats <= 5:
        return "Almost gone"
    else:
        return "Buy now"
`,
      hints: ['`pass` means “do nothing”. Python needs at least one line in a block, so it is a placeholder. Delete it.', 'You need an `if`, an `elif` and an `else`. Each one ends with a colon.', 'The first two lines inside are `if seats == 0:` and then, pushed in more, `return "Sold out"`.'],
      tips: [[/else if/, 'Python joins those two words: `elif`.'], [/===/, 'Python has no `===`. Its `==` is already strict: `"5" == 5` is False.'], [/[{}]/, 'No curly brackets. Use a colon, and push the next line in by 4 spaces.']],
      lab: { demo: 'for seats in [0, 3, 5, 6]:\n    print(seats, "->", seat_text(seats))' },
      checks: `
@check("0 seats gives “Sold out”")
def _():
    eq(seat_text(0), "Sold out")

@check("1 and 5 seats give “Almost gone”")
def _():
    eq(seat_text(1), "Almost gone")
    eq(seat_text(5), "Almost gone")

@check("6 seats gives “Buy now”")
def _():
    eq(seat_text(6), "Buy now")
`,
      wrong: [
        { code: 'def seat_text(seats):\n    if seats == 0:\n        return "Sold out"\n    elif seats < 5:\n        return "Almost gone"\n    else:\n        return "Buy now"\n', why: '5 seats is left out' },
        { code: 'def seat_text(seats):\n    if seats == 0:\n        print("Sold out")\n    elif seats <= 5:\n        print("Almost gone")\n    else:\n        print("Buy now")\n', why: 'prints instead of returning' },
        { code: 'def seat_text(seats):\n    if seats <= 5:\n        return "Almost gone"\n    elif seats == 0:\n        return "Sold out"\n    else:\n        return "Buy now"\n', why: '0 is also 5 or less, so “Sold out” is never reached' },
      ],
      alsoRight: ['def seat_text(seats):\n    if seats > 5:\n        return "Buy now"\n    if seats:\n        return "Almost gone"\n    return "Sold out"\n'],
      done: 'All checks pass. You just wrote Python from memory.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent changed the code that adds up an order. It runs without any error.',
      pr: 'Add member discount to order total',
      claim: 'Members get 2 off their order. Everyone else pays the full price.',
      file: 'orders.py',
      diff: `
 def order_total(price, count, is_member):
     total = price * count
     if is_member:
+        print("member discount used")
+    total = total - 2
     return total
`,
      bug: [5],
      found: 'This line is not pushed in far enough. It sits outside the `if`, so it runs for everyone.',
      miss: 'That line does what it should. Look at how far each line is pushed in.',
      questions: [
        { ask: 'What does a real customer notice?', options: [
          { text: 'Everyone gets 2 off, members or not', right: true, why: 'The line has 4 spaces, so it belongs to the function, not to the `if`.' },
          { text: 'Members get no discount', why: 'They do get it. The trouble is who else gets it.' },
          { text: 'The page crashes', why: 'The spaces are valid Python, so there is no error. Only the price is wrong.' },
        ] },
        { ask: 'What is the smallest fix?', options: [
          { text: 'Add 4 spaces in front of `total = total - 2`', right: true, why: 'Now it is inside the `if`, next to the print line.' },
          { text: 'Put an `else` before it', why: 'Then only people who are not members would get the discount.' },
          { text: 'Delete the print line', why: 'Then the `if` would be empty, and Python would refuse to run the file.' },
        ] },
      ],
      ask: 'Is every line inside the block I think it is in?',
    },
  ],
  sources: [
    { label: 'Python tutorial: if statements', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#if-statements' },
    { label: 'Python tutorial: defining functions', url: 'https://docs.python.org/3.12/tutorial/controlflow.html#defining-functions' },
  ],
} satisfies Lesson;
