import type { Lesson } from '../../types';

export default {
  id: 'py-classes',
  steps: [
    {
      kind: 'watch',
      title: 'One plan, many tickets',
      intro: 'A class is a plan. From one plan you can make as many tickets as you like. Watch what happens to the word `self`.',
      words: [['Class', 'A plan for a kind of thing: what it knows, and what it can do.'], ['Instance', 'One thing made from that plan. Asha’s ticket and Ben’s ticket are two instances of `Ticket`.'], ['self', 'The instance we are working with right now. Like `this` in JS, but you write it yourself.'], ['Attribute', 'A value that belongs to an object, like `ticket.seats`.'], ['Method', 'A function inside a class.']],
      scenes: [
        { say: 'The plan says: a ticket knows a name and a number of seats, and it can add seats. No ticket exists yet.', view: [{ t: 'code', text: 'class Ticket:\n    def __init__(self, name, seats):\n        self.name = name\n        self.seats = seats\n\n    def add(self, count):\n        self.seats += count' }] },
        { button: 'Make Asha’s ticket', say: 'Call the class like a function. There is no `new`. Python makes an empty ticket, then runs `__init__` to fill it. In that moment, `self` is this new ticket.', view: [{ t: 'code', text: 'asha = Ticket("Asha", 2)' }, { t: 'vars', title: 'asha', items: [{ name: 'name', value: '"Asha"', tone: 'good' }, { name: 'seats', value: '2', tone: 'good' }] }] },
        { button: 'Make Ben’s ticket', say: 'The same plan again, but a new thing. Now `self` is Ben’s ticket. Each one has its own values.', view: [{ t: 'code', text: 'ben = Ticket("Ben", 5)' }, { t: 'row', blocks: [{ t: 'vars', title: 'asha', items: [{ name: 'name', value: '"Asha"' }, { name: 'seats', value: '2' }] }, { t: 'vars', title: 'ben', items: [{ name: 'name', value: '"Ben"', tone: 'good' }, { name: 'seats', value: '5', tone: 'good' }] }] }] },
        { button: 'Asha adds one seat', say: 'You pass one value, but `add` has two names: `self` and `count`. Python puts what is **before the dot** into `self`. So only Asha’s ticket changes.', view: [{ t: 'code', text: 'asha.add(1)\n\n# Python turns it into this:\nTicket.add(asha, 1)' }, { t: 'row', blocks: [{ t: 'vars', title: 'asha', items: [{ name: 'name', value: '"Asha"' }, { name: 'seats', value: '3', tone: 'good' }] }, { t: 'vars', title: 'ben', items: [{ name: 'name', value: '"Ben"' }, { name: 'seats', value: '5' }] }] }] },
      ],
      moral: '`self` is not magic. It is **the thing before the dot**, handed over as the first value. That is why every method starts with `self`.',
    },
    {
      kind: 'code',
      title: 'A complete small class',
      intro: 'Four new things: a value on the class itself, `@property`, `__str__` and text with an `f` in front.',
      words: [['Property', 'A method you read like a value, without brackets: `ticket.total`.']],
      code: `
class Ticket:
    price = 12

    def __init__(self, name, seats=1):
        self.name = name
        self.seats = seats

    def add(self, count):
        self.seats += count

    @property
    def total(self):
        return self.seats * self.price

    def __str__(self):
        return f"{self.name}: {self.seats}"

asha = Ticket("Asha", seats=2)
asha.add(1)
print(asha.seats)
print(asha.total)
print(asha)
`,
      js: `
class Ticket {
  static price = 12;

  constructor(name, seats = 1) {
    this.name = name;
    this.seats = seats;
  }
  add(count) {
    this.seats += count;
  }
  get total() {
    return this.seats * Ticket.price;
  }
  toString() {
    return \`\${this.name}: \${this.seats}\`;
  }
}

const asha = new Ticket("Asha", 2);
asha.add(1);
console.log(asha.seats);
console.log(asha.total);
console.log(String(asha));
`,
      stops: [
        { line: 2, js: 2, say: 'This value is on the **class**, not inside a method. All tickets share it. It is close to `static` in JS, but in Python you can also read it from a ticket, as `self.price`.', show: 'Ticket.price = 12' },
        { line: [4, 6], js: [4, 7], say: '`__init__` is the constructor. The two underscores on each side mean “Python calls this for you”. What you store on `self` belongs to this one ticket.', show: 'self.name = "Asha", self.seats = 2' },
        { line: [8, 9], js: [8, 10], say: 'A method. Always write `self` first. And inside, always write `self.seats`. Without `self.`, Python looks for a normal variable with that name.', show: 'after asha.add(1): self.seats = 3' },
        { line: [11, 13], js: [11, 13], say: '`@property` makes a method that you read like a value. It is worked out each time you ask, so it is never out of date. An `@` line is called a decorator. It gets its own lesson soon.', show: 'asha.total is 3 * 12 = 36' },
        { line: [15, 16], js: [14, 16], say: '`__str__` says how the object looks as text. The `f` before the quotes lets you put values in `{ }`. It is like a JS text with backticks and `${ }`.', show: '"Asha: 3"' },
        { line: 21, js: 22, say: 'No brackets after `total`, because it is a property. `asha.total()` would be an error.', show: '36' },
        { line: 22, js: 23, say: '`print` asks the object for its text, so `__str__` runs. Later you will see that Django’s staff pages do this too.', show: 'Asha: 3' },
      ],
      lab: {},
      output: '3\n36\nAsha: 3',
      more: [{ title: 'Can self get lost, like this in JS?', text: 'No, and that is nice. In JS, `const add = asha.add; add(1)` breaks, because `this` is gone. In Python, `add = asha.add` remembers Asha. `add(1)` still changes her ticket.' }],
    },
    {
      kind: 'guess',
      title: 'Whose value is it?',
      intro: 'The class has values, and each instance has values. This is where the bugs live.',
      questions: [
        { ask: 'What happens on the last line?', code: 'class Ticket:\n    seats = 1\n\n    def add(count):\n        print("added", count)\n\nTicket().add(2)', options: [
          { text: 'It prints `added 2`', why: 'It would if `add` had `self` as its first name.' },
          { text: 'A TypeError about 2 arguments', right: true, why: '“takes 1 positional argument but 2 were given”. You gave one value, and Python added the ticket itself. When you see this message, look for a missing `self`.' },
          { text: 'It prints `added` and the ticket', why: 'Close to the real reason: the ticket goes into `count`. But then there is no place left for the 2, so Python stops.' },
        ] },
        { ask: 'Asha’s ticket gets its own price. What does Ben pay?', code: 'class Ticket:\n    price = 12\n\nasha = Ticket()\nben = Ticket()\nasha.price = 9\nprint(ben.price)', options: [
          { text: '12', right: true, why: '`asha.price = 9` puts a new value on Asha’s ticket only. Ben has none of his own, so Python reads the one on the class.' },
          { text: '9', why: 'That would need `Ticket.price = 9`, which changes it for everyone.' },
          { text: 'An error, Ben has no price', why: 'When a ticket has no value of its own, Python looks at the class.' },
        ] },
        { ask: 'Now a **list** on the class. What does this print?', code: 'class Cart:\n    items = []\n\nasha = Cart()\nben = Cart()\nasha.items.append("Folk Night")\nprint(ben.items)', options: [
          { text: '`[]`', why: 'We never gave each cart its own list. There is only the one on the class.' },
          { text: '`[\'Folk Night\']`', right: true, why: 'Nobody wrote `asha.items = ...`. We only added to the list that all carts share. To give each cart its own, write `self.items = []` in `__init__`.' },
          { text: 'An error, `items` needs `self`', why: 'Reading it works, because Python finds it on the class.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'A venue that counts its seats',
      intro: 'A venue has room for some people. Each sale makes the number of free seats smaller.',
      template: `
class Venue:
    def __init__({{1}}, name, room):
        self.name = name
        {{2}} = room
        self.sold = 0

    def sell(self, count):
        self.sold += count

    {{3}}
    def free(self):
        return self.room - self.sold

attic = Venue("The Attic", 25)
attic.sell(4)
print(attic.name, attic.free)
`,
      gaps: [
        { answer: 'self', hint: 'The first name in every method. Which object is being filled?', wrong: 'room', tips: [[/^this$/, 'Python people call it `self`. The lines below use that name too.']] },
        { answer: 'self.room', hint: 'Store the number **on this venue**, so other methods can read it later.', wrong: 'room', tips: [[/^room$/, 'That is only a variable. It is gone when `__init__` ends. Put it on `self`.'], [/^this\./, 'Python says `self`.']] },
        { answer: '@property', hint: 'The last line reads `attic.free` with no brackets. Which line makes that work?', wrong: '@free', tips: [[/^property$/, 'It needs an `@` in front.'], [/^get\b|^@get/, 'JS uses `get`. Python uses another word, with an `@`.']] },
      ],
      lab: {},
      checks: `
@check("A new venue has all its seats free")
def _():
    eq(Venue("Blue Room", 40).free, 40)

@check("After selling 4 of 25 seats, 21 are free")
def _():
    venue = Venue("The Attic", 25)
    venue.sell(4)
    eq(venue.free, 21)

@check("Selling in one venue does not change another")
def _():
    one, two = Venue("Blue Room", 40), Venue("Old Mill", 80)
    one.sell(10)
    eq(one.free, 30)
    eq(two.free, 80)
`,
      done: 'Each venue keeps its own numbers, and `free` is always right, because it is worked out when you ask.',
    },
    {
      kind: 'write',
      title: 'Build a gift card',
      intro: 'A gift card has an `owner` and a `balance` (how much money is on it). Paying takes money off. A card must never go below 0.',
      starter: `
class GiftCard:
    # GiftCard("Asha", 20) stores owner and balance
    #
    # pay(amount): enough money? Take it off, return True
    #              not enough?   Change nothing, return False
    #
    # str(card) gives "Asha has 20"
    pass
`,
      answer: `
class GiftCard:
    def __init__(self, owner, balance):
        self.owner = owner
        self.balance = balance

    def pay(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True

    def __str__(self):
        return f"{self.owner} has {self.balance}"
`,
      hints: ['You need three methods: `__init__`, `pay` and `__str__`. Each one starts with `self`.', 'In `__init__`, store both values: `self.owner = owner` and `self.balance = balance`.', 'In `pay`, ask first: `if amount > self.balance: return False`. Then `self.balance -= amount` and `return True`.'],
      tips: [[/\bthis\./, 'Python uses `self`, not `this`.'], [/\bnew\s+GiftCard/, 'There is no `new` in Python. Write `GiftCard("Asha", 20)`.'], [/def\s+(constructor|toString)\b/, 'Python has its own names for these: `__init__` and `__str__`.'], [/def\s+_(init|str)_\(/, 'Two underscores on each side, not one.']],
      lab: { demo: 'card = GiftCard("Asha", 20)\nprint(card)\nprint("pay 12:", card.pay(12))\nprint(card)\nprint("pay 12 again:", card.pay(12))\nprint(card)' },
      checks: `
@check("A new card knows its owner and its balance")
def _():
    card = GiftCard("Asha", 20)
    eq(card.owner, "Asha")
    eq(card.balance, 20)

@check("Paying 12 from a card with 20 leaves 8")
def _():
    card = GiftCard("Asha", 20)
    eq(card.pay(12), True)
    eq(card.balance, 8)

@check("You can spend the card down to exactly 0")
def _():
    card = GiftCard("Asha", 20)
    eq(card.pay(20), True)
    eq(card.balance, 0)

@check("Too little money: False, and the card stays the same")
def _():
    card = GiftCard("Ben", 5)
    got = card.pay(12)
    ok(card.balance == 5, f"Ben had 5 and could not pay 12. But now his card says {card.balance}.")
    eq(got, False)

@check("Asha’s payment does not touch Ben’s card")
def _():
    asha, ben = GiftCard("Asha", 20), GiftCard("Ben", 30)
    asha.pay(5)
    eq(asha.balance, 15)
    eq(ben.balance, 30)

@check("As text it says “Asha has 20”")
def _():
    eq(str(GiftCard("Asha", 20)), "Asha has 20")
`,
      wrong: [
        { code: 'class GiftCard:\n    def __init__(self, owner, balance):\n        self.owner = owner\n        self.balance = balance\n\n    def pay(self, amount):\n        self.balance -= amount\n        return self.balance >= 0\n\n    def __str__(self):\n        return f"{self.owner} has {self.balance}"\n', why: 'takes the money before it checks' },
        { code: 'class GiftCard:\n    balance = 0\n\n    def __init__(self, owner, balance):\n        self.owner = owner\n        GiftCard.balance = balance\n\n    def pay(self, amount):\n        if amount > GiftCard.balance:\n            return False\n        GiftCard.balance -= amount\n        return True\n\n    def __str__(self):\n        return f"{self.owner} has {self.balance}"\n', why: 'one balance for all cards' },
        { code: 'class GiftCard:\n    def __init__(self, owner, balance):\n        self.owner = owner\n        self.balance = balance\n\n    def pay(self, amount):\n        if amount >= self.balance:\n            return False\n        self.balance -= amount\n        return True\n\n    def __str__(self):\n        return f"{self.owner} has {self.balance}"\n', why: 'the last bit of money can’t be spent' },
        { code: 'class GiftCard:\n    def __init__(self, owner, balance):\n        self.owner = owner\n        self.balance = balance\n\n    def pay(self, amount):\n        if amount > self.balance:\n            return False\n        self.balance -= amount\n        return True\n\n    def __str__(self):\n        print(f"{self.owner} has {self.balance}")\n', why: '__str__ prints and gives back None' },
      ],
      alsoRight: [
        'class GiftCard:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def pay(self, amount):\n        enough = self.balance >= amount\n        if enough:\n            self.balance = self.balance - amount\n        return enough\n\n    def __str__(self):\n        return self.owner + " has " + str(self.balance)\n',
      ],
      done: 'You built a class from memory. A Django model is a class like this one, where the attributes are saved in a database.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'Customers asked for a way to leave a note, like “aisle seat please”. An agent added it to the cart.',
      pr: 'Let customers add notes to their cart',
      claim: 'Adds `notes` and `add_note` to `Cart`. Tested: a new cart, one note, the note shows up.',
      file: 'cart.py',
      diff: `
 class Cart:
+    notes = []
+
     def __init__(self, customer):
         self.customer = customer
         self.tickets = []

+    def add_note(self, text):
+        self.notes.append(text)
+
     def add_ticket(self, ticket):
         self.tickets.append(ticket)
`,
      bug: [2, 9],
      found: '`notes` is on the class, so there is only **one** list. Every cart of every customer puts its notes in there.',
      miss: 'That line is fine. Compare the two lists, `tickets` and `notes`. Where is each one made?',
      questions: [
        { ask: 'Asha writes “I use a wheelchair”. Then Ben opens a new cart. What does Ben see?', options: [
          { text: 'An empty list of notes', why: 'That needs a new list for each cart, made in `__init__`.' },
          { text: 'Asha’s private note', right: true, why: 'Both carts read the same list. Ben now knows something private about Asha. With real customers, that is a serious leak.' },
          { text: 'An error, because he has no notes', why: 'Python finds `notes` on the class, so there is no error to warn you.' },
        ] },
        { ask: 'What is the right fix?', options: [
          { text: 'Write `notes = list()` on the class', why: 'It is still made once, on the class. Another way to write the same bug.' },
          { text: 'Empty the list at the end of `add_note`', why: 'Then nobody has any notes, not even Asha.' },
          { text: 'Put `self.notes = []` in `__init__`', right: true, why: '`__init__` runs for every new cart, so each customer gets a list of their own. That is how `tickets` already works.' },
        ] },
      ],
      ask: 'Is there a list or a dict directly under `class ...:`? Should everyone share it?',
    },
  ],
  sources: [
    { label: 'Python tutorial: classes', url: 'https://docs.python.org/3.12/tutorial/classes.html#class-objects' },
    { label: 'Python tutorial: class and instance variables', url: 'https://docs.python.org/3.12/tutorial/classes.html#class-and-instance-variables' },
    { label: 'Python: property', url: 'https://docs.python.org/3.12/library/functions.html#property' },
    { label: 'Python: __str__', url: 'https://docs.python.org/3.12/reference/datamodel.html#object.__str__' },
    { label: 'Python tutorial: f-strings', url: 'https://docs.python.org/3.12/tutorial/inputoutput.html#formatted-string-literals' },
  ],
} satisfies Lesson;
