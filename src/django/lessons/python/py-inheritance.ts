import type { Lesson } from '../../types';

export default {
  id: 'py-inheritance',
  steps: [
    {
      kind: 'watch',
      title: 'Where does Python find the method?',
      intro: 'A VIP ticket is a normal ticket with small changes. So `VipTicket` builds on `Ticket`. Follow Python as it looks for each method.',
      words: [['Inherit', 'To get everything another class has. `class VipTicket(Ticket)` is `class VipTicket extends Ticket` in JS.'], ['Override', 'To write a method again in the child class. The child’s version is used instead of the parent’s.']],
      scenes: [
        { say: 'The brackets after the class name hold the parent. `VipTicket` has its own `label`. It has no `price`.', view: [{ t: 'code', text: 'class Ticket:\n    def price(self):\n        return 12\n\n    def label(self):\n        return "Ticket"\n\nclass VipTicket(Ticket):\n    def label(self):\n        return "VIP ticket"\n\nvip = VipTicket()' }] },
        { button: 'Call vip.label()', say: 'Python looks in the class of the object first. `label` is there, so the search ends. The parent’s `label` is hidden. This is **overriding**.', view: [{ t: 'flow', nodes: [{ name: 'vip.label()', icon: 'code' }, { name: 'VipTicket', icon: 'file', note: 'has label', tone: 'good' }, { name: 'Ticket', icon: 'file', note: 'not asked', tone: 'dim' }], move: { from: 0, to: 1, label: 'label?', tone: 'good' } }, { t: 'out', text: 'VIP ticket' }] },
        { button: 'Call vip.price()', say: '`VipTicket` has no `price`. So Python goes one step up, to the parent, and finds it there. This is **inheriting**.', view: [{ t: 'flow', nodes: [{ name: 'vip.price()', icon: 'code' }, { name: 'VipTicket', icon: 'file', note: 'no price here' }, { name: 'Ticket', icon: 'file', note: 'has price', tone: 'good' }], move: { from: 0, to: 2, label: 'price?', tone: 'good' } }, { t: 'out', text: '12' }] },
        { button: 'Call vip.refund()', say: 'Nobody in the family has `refund`. Python has looked everywhere, so it gives up with an error.', view: [{ t: 'flow', nodes: [{ name: 'vip.refund()', icon: 'code' }, { name: 'VipTicket', icon: 'file', note: 'no' }, { name: 'Ticket', icon: 'file', note: 'no', tone: 'bad' }], move: { from: 0, to: 2, label: 'refund?', tone: 'bad' } }, { t: 'out', tone: 'bad', text: "AttributeError: 'VipTicket' object\nhas no attribute 'refund'" }] },
      ],
      moral: 'Python starts at the class of the object and walks **up**. The first class that has the method wins, and the search stops there.',
    },
    {
      kind: 'code',
      title: 'Add to the parent with super()',
      intro: 'Often you don’t want to replace the parent’s work. You want to do it, and then a bit more.',
      code: `
class Ticket:
    def __init__(self, name):
        self.name = name

    def price(self):
        return 12

    def label(self):
        return f"Costs {self.price()}"

class VipTicket(Ticket):
    def __init__(self, name, drink):
        super().__init__(name)
        self.drink = drink

    def price(self):
        return super().price() + 20

vip = VipTicket("Asha", "tea")
print(vip.label())
print(vip.name, vip.drink)
print(isinstance(vip, Ticket))
`,
      js: `
class Ticket {
  constructor(name) {
    this.name = name;
  }
  price() {
    return 12;
  }
  label() {
    return \`Costs \${this.price()}\`;
  }
}
class VipTicket extends Ticket {
  constructor(name, drink) {
    super(name);
    this.drink = drink;
  }
  price() {
    return super.price() + 20;
  }
}
const vip = new VipTicket("Asha", "tea");
console.log(vip.label());
console.log(vip.name, vip.drink);
console.log(vip instanceof Ticket);
`,
      stops: [
        { line: 13, js: 14, say: '`super()` means “the next class up”. This line lets the parent do its part first: store the name. JS forces you to do this. **Python does not**, so it is easy to forget.', show: 'self.name = "Asha"' },
        { line: 14, js: 15, say: 'Then the child adds what is special about it.', show: 'self.drink = "tea"' },
        { line: [16, 17], js: [17, 19], say: 'The VIP price builds on the normal price. If the normal price goes up one day, this one follows by itself.', show: '12 + 20 = 32' },
        { line: 20, js: 22, say: '`label` is only in the parent. But inside it, `self` is still our VIP ticket. So `self.price()` starts looking in `VipTicket` again and finds the VIP price.', show: '"Costs 32", not "Costs 12"' },
        { line: 9, js: 9, say: 'Look at this line again. The parent calls a method that a child may change. Django’s own classes are full of this. You fill in one small method, and Django’s big method calls it.' },
        { line: 22, js: 24, say: '`isinstance` asks “is this a ticket?” A VIP ticket is also a ticket, so yes.', show: 'True' },
      ],
      lab: {},
      output: 'Costs 32\nAsha tea\nTrue',
    },
    {
      kind: 'code',
      title: 'Two parents: small helpers called mixins',
      intro: 'A Python class can have more than one parent. JS can’t do that. Django uses it all the time, for example to say “this page needs a login”.',
      words: [['Mixin', 'A small class with one extra skill. You don’t use it alone. You mix it into other classes.'], ['MRO', 'Method resolution order. The list of classes Python looks through, in order.']],
      code: `
class Page:
    def show(self):
        return ["page"]

class LoginMixin:
    def show(self):
        return ["login"] + super().show()

class LogMixin:
    def show(self):
        return ["log"] + super().show()

class Orders(LoginMixin, LogMixin, Page):
    pass

print(Orders().show())

for cls in Orders.__mro__:
    print(cls.__name__)
`,
      stops: [
        { line: 13, say: 'Three parents. Python reads them from **left to right**: first `LoginMixin`, then `LogMixin`, then `Page`.' },
        { line: 14, say: '`Orders` adds nothing of its own. All it does is mix the others together.' },
        { line: 16, say: '`Orders` has no `show`, so Python takes the first one from the left: the one in `LoginMixin`.', show: '["login"] + ...' },
        { line: 7, say: 'Here is the surprise. `LoginMixin` has no parent in its code. `super()` means “the **next** class in the line of this object”, and for `Orders` that is `LogMixin`.', show: '["login", "log"] + ...' },
        { line: 11, say: 'And from here `super()` goes on to `Page`. Each class does its bit and passes the call on, like people in a line.', show: '["login", "log", "page"]' },
        { line: [18, 19], say: 'When you are lost, print the MRO. It is the exact order in which Python looks. `cls.__name__` is the name of a class as text. `object` at the end is the parent of every class.' },
      ],
      lab: {},
      output: `
['login', 'log', 'page']
Orders
LoginMixin
LogMixin
Page
object
`,
    },
    {
      kind: 'guess',
      title: 'Follow the call',
      intro: 'Walk up from the class of the object. Stop at the first match.',
      questions: [
        { ask: 'What does this print?', code: 'class Ticket:\n    def price(self):\n        return 12\n    def label(self):\n        return f"Pay {self.price()}"\n\nclass KidTicket(Ticket):\n    def price(self):\n        return 6\n\nprint(KidTicket().label())', options: [
          { text: '`Pay 12`', why: '`label` is in `Ticket`, but `self` is a `KidTicket`. So `self.price()` starts its search in `KidTicket`.' },
          { text: '`Pay 6`', right: true, why: 'The search always starts at the class of the object, even when the call comes from inside the parent.' },
          { text: 'An error, KidTicket has no label', why: 'It gets `label` from its parent. That is what inheriting means.' },
        ] },
        { ask: 'Here the child has its own `__init__`. What happens?', code: 'class Ticket:\n    def __init__(self):\n        self.seats = 1\n\nclass VipTicket(Ticket):\n    def __init__(self):\n        self.drink = "tea"\n\nprint(VipTicket().seats)', options: [
          { text: 'It prints 1', why: 'That needs the parent’s `__init__` to run. Nobody called it.' },
          { text: 'It prints None', why: 'A missing attribute is not `None`. Python tells you it is missing.' },
          { text: 'An AttributeError', right: true, why: 'The child’s `__init__` hides the parent’s. So `seats` was never set. The fix is `super().__init__()` as its first line.' },
        ] },
        { ask: 'Take the page from before, but put `Page` first. `Page` never calls `super()`. What does `show()` give?', code: 'class Orders(Page, LoginMixin):\n    pass\n\nprint(Orders().show())', options: [
          { text: '`["page"]`, with no login', right: true, why: 'Python finds `show` in `Page` and stops. The login check is there in the code, but it never runs. In Django this is a real security hole. Mixins go on the **left**.' },
          { text: '`["page", "login"]`', why: 'The second class is only reached if the first one calls `super().show()`. `Page` does not.' },
          { text: '`["login", "page"]`', why: 'That is the order for `Orders(LoginMixin, Page)`.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'One mail for all, one for ticket buyers',
      intro: 'Every mail starts with a greeting. The ticket mail says hello too, and then adds the number of seats.',
      template: `
class Mail:
    def __init__(self, name):
        self.name = name

    def lines(self):
        return [f"Hi {self.name}"]

class TicketMail({{1}}):
    def __init__(self, name, seats):
        {{2}}.__init__(name)
        self.seats = seats

    def lines(self):
        return {{3}} + [f"Seats: {self.seats}"]

for line in TicketMail("Asha", 2).lines():
    print(line)
`,
      gaps: [
        { answer: 'Mail', hint: 'Which class do we build on?', wrong: 'object', tips: [[/extends/, 'No extra word is needed. Only the name of the parent.'], [/^super/, 'Here Python wants the name of the parent class.']] },
        { answer: 'super()', hint: 'Ask the next class up to do its part. Mind the brackets.', wrong: 'self', tips: [[/^super$/, 'In Python it needs brackets: `super()`.'], [/^self$/, 'That would call this same `__init__` again, not the one of the parent.']] },
        { answer: 'super().lines()', hint: 'We want the greeting from the parent. Same tool, other method.', wrong: 'self.lines()', tips: [[/^self\.lines/, 'That calls this same method again, and again, and never stops.'], [/^super\.lines/, 'Brackets after `super` too: `super()`.'], [/^super\(\)\.lines$/, 'You need to **call** it. Add brackets at the end.']] },
      ],
      lab: {},
      checks: `
@check("The ticket mail says hello, then shows the seats")
def _():
    eq(TicketMail("Asha", 2).lines(), ["Hi Asha", "Seats: 2"])

@check("A plain mail only says hello")
def _():
    eq(Mail("Ben").lines(), ["Hi Ben"])

@check("A ticket mail is also a mail")
def _():
    ok(isinstance(TicketMail("Ben", 1), Mail), "TicketMail does not build on Mail yet. Put Mail in the brackets after the class name.")
`,
      done: 'The greeting lives in one place. Change it in `Mail`, and every kind of mail changes with it.',
    },
    {
      kind: 'write',
      title: 'Write a mixin that hides sold-out shows',
      intro: 'Several pages list shows. Write `OpenOnlyMixin`: it takes the rows from the next class and keeps those with `seats` above 0. Then use it in `OpenShows`. You will do exactly this in Django later.',
      starter: `
class ShowList:
    def __init__(self, shows):
        self.shows = shows

    def rows(self):
        return self.shows


# 1. Write OpenOnlyMixin here, with its own rows()


# 2. Mix it in. Which one goes first?
class OpenShows(ShowList):
    pass
`,
      answer: `
class ShowList:
    def __init__(self, shows):
        self.shows = shows

    def rows(self):
        return self.shows


class OpenOnlyMixin:
    def rows(self):
        return [s for s in super().rows() if s["seats"] > 0]


class OpenShows(OpenOnlyMixin, ShowList):
    pass
`,
      hints: ['The mixin is a normal class with no parent: `class OpenOnlyMixin:`. It has one method, `rows(self)`.', 'Inside, get the rows from the next class with `super().rows()`. Then keep only some of them, for example with a comprehension.', 'Mixins go on the left: `class OpenShows(OpenOnlyMixin, ShowList):`.'],
      tips: [[/super\.rows/, '`super` needs brackets: `super().rows()`.'], [/\bextends\b/, 'Python puts the parents in brackets: `class OpenShows(OpenOnlyMixin, ShowList):`.'], [/class\s+OpenShows\(\s*ShowList\s*,/, 'Python reads the parents from left to right. With `ShowList` first, your mixin is never asked.']],
      lab: { demo: 'shows = [\n    {"title": "Folk Night", "seats": 12},\n    {"title": "Loud Fridays", "seats": 0},\n    {"title": "Attic Jazz", "seats": 3},\n]\nprint("all: ", [s["title"] for s in ShowList(shows).rows()])\nprint("open:", [s["title"] for s in OpenShows(shows).rows()])' },
      checks: `
@check("OpenShows leaves out the sold-out show")
def _():
    shows = [{"title": "Folk Night", "seats": 12}, {"title": "Loud Fridays", "seats": 0}]
    got = [s["title"] for s in OpenShows(shows).rows()]
    ok("Loud Fridays" not in got, "Loud Fridays has 0 seats, but people still see it in the list.")
    eq(got, ["Folk Night"])

@check("The normal list still shows everything")
def _():
    shows = [{"title": "Folk Night", "seats": 12}, {"title": "Loud Fridays", "seats": 0}]
    eq(len(ShowList(shows).rows()), 2)

@check("The mixin also works on another kind of list")
def _():
    mixin = need("OpenOnlyMixin")
    class FixedList:
        def rows(self):
            return [{"title": "Open Mic", "seats": 40}, {"title": "Old Show", "seats": 0}]
    class OpenFixed(mixin, FixedList):
        pass
    try:
        got = [s["title"] for s in OpenFixed().rows()]
    except (AttributeError, TypeError) as error:
        fail(f"I mixed it into another list, and it stopped: {error}. Give the mixin no parent, and get the rows with super().rows().")
    eq(got, ["Open Mic"])
`,
      wrong: [
        { code: 'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return self.shows\n\n\nclass OpenOnlyMixin:\n    def rows(self):\n        return [s for s in super().rows() if s["seats"] > 0]\n\n\nclass OpenShows(ShowList, OpenOnlyMixin):\n    pass\n', why: 'the mixin is on the right, so it never runs' },
        { code: 'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return self.shows\n\n\nclass OpenOnlyMixin:\n    def rows(self):\n        return [s for s in self.shows if s["seats"] > 0]\n\n\nclass OpenShows(OpenOnlyMixin, ShowList):\n    pass\n', why: 'only works with lists that have .shows' },
        { code: 'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return [s for s in self.shows if s["seats"] > 0]\n\n\nclass OpenOnlyMixin:\n    pass\n\n\nclass OpenShows(OpenOnlyMixin, ShowList):\n    pass\n', why: 'changes the parent, so every list hides shows' },
        { code: 'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return self.shows\n\n\nclass OpenOnlyMixin(ShowList):\n    def rows(self):\n        return [s for s in super().rows() if s["seats"] > 0]\n\n\nclass OpenShows(OpenOnlyMixin):\n    pass\n', why: 'a child of ShowList, so it can’t be mixed into other lists' },
      ],
      alsoRight: [
        'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return self.shows\n\n\nclass OpenOnlyMixin:\n    def rows(self):\n        found = []\n        for show in super().rows():\n            if show["seats"] > 0:\n                found.append(show)\n        return found\n\n\nclass OpenShows(OpenOnlyMixin, ShowList):\n    pass\n',
        'class ShowList:\n    def __init__(self, shows):\n        self.shows = shows\n\n    def rows(self):\n        return self.shows\n\n\nclass OpenOnlyMixin:\n    def rows(self):\n        rows = super().rows()\n        return list(filter(lambda s: s["seats"], rows))\n\n\nclass OpenShows(OpenOnlyMixin, ShowList):\n    pass\n',
      ],
      done: 'One small mixin, and any list page can hide sold-out shows. You will see this same shape in Django’s class-based views.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'A school can book 30 seats at once. When such an order is cancelled, everyone in the group should get a mail.',
      pr: 'Mail the whole group when a group order is cancelled',
      claim: 'Adds `cancel` to `GroupOrder`. It marks the order as cancelled and mails all people in the group.',
      file: 'orders.py',
      diff: `
 class Order:
     def cancel(self):
         self.status = "cancelled"
         self.event.seats += self.seats

 class GroupOrder(Order):
     people = ()

+    def cancel(self):
+        self.status = "cancelled"
+        for person in self.people:
+            send_mail(person, "Cancelled")
+
     def size(self):
         return len(self.people)
`,
      bug: [9, 10],
      found: 'The new `cancel` hides the one in `Order` and never calls it. The parent also **gives the seats back**, and that is now skipped.',
      miss: 'That line does what it says. Read what the parent’s `cancel` does, line by line. Does the new one do all of it?',
      questions: [
        { ask: 'A school cancels 30 seats. What do other customers notice?', options: [
          { text: 'The show still says “sold out”, with 30 empty chairs', right: true, why: 'The order is cancelled and the mails go out, so it all looks fine. But the 30 seats never come back.' },
          { text: 'The school can’t cancel any more', why: 'Cancelling works. The status changes and the mails are sent.' },
          { text: 'The seats come back two times', why: 'That would happen if both versions gave them back. Now none does.' },
        ] },
        { ask: 'What is the best fix?', options: [
          { text: 'Copy the line about seats into the new method', why: 'It works today. But the next time someone changes `Order.cancel`, group orders are forgotten again.' },
          { text: 'Start the new method with `super().cancel()`', right: true, why: 'The parent does all of its work, now and in the future. Then the child adds the mails.' },
          { text: 'Rename the new method to `cancel_group`', why: 'Then every place that calls `cancel()` sends no mails to the group.' },
        ] },
      ],
      ask: 'This method overrides a parent. What did the parent do, and does it still happen?',
    },
  ],
  sources: [
    { label: 'Python tutorial: inheritance', url: 'https://docs.python.org/3.12/tutorial/classes.html#inheritance' },
    { label: 'Python tutorial: more than one parent', url: 'https://docs.python.org/3.12/tutorial/classes.html#multiple-inheritance' },
    { label: 'Python: super', url: 'https://docs.python.org/3.12/library/functions.html#super' },
    { label: 'Python how-to: the method resolution order', url: 'https://docs.python.org/3.12/howto/mro.html' },
  ],
} satisfies Lesson;
