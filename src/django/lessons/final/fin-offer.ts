import type { Lesson } from '../../types';
import { joinFunction } from './fin-api';
import { modelsFile, threeInLine } from './fin-model';

const offer = (tell: string) => `def offer_next_seat(event_id):
    """Hold one free seat for the first person in line."""
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        if event.seats_left == 0:
            return None
        waiting = event.waitlist.filter(status=Status.WAITING)
        entry = waiting.order_by("created_at", "id").first()
        if entry is None:
            return None
        event.seats_left -= 1
        event.save(update_fields=["seats_left"])
        entry.status = Status.OFFERED
        entry.offered_at = timezone.now()
        entry.save(update_fields=["status", "offered_at"])
${tell}        return entry
`;

/** `shop/services.py`. The next lesson adds the line that tells the person. */
export const services = (imports = { top: '', shop: '' }, tell = '') => `
from datetime import timedelta
${imports.top}
from django.db import transaction
from django.utils import timezone

from gigs.models import Event
from shop.models import WaitlistEntry
${imports.shop}
Status = WaitlistEntry.Status
HOLD = timedelta(minutes=30)


class SeatsForSale(Exception):
    """The show is not sold out, so there is no line to join."""


${joinFunction}

${offer(tell)}`;

const cancel = `def cancel_order(order_id):
    """Cancel, and pass the seats on."""
    event_id = Order.objects.get(pk=order_id).event_id
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        order = Order.objects.select_for_update().get(pk=order_id)
        if order.status == "cancelled":
            return False
        order.status = "cancelled"
        order.save(update_fields=["status"])
        event.seats_left += order.quantity
        event.save(update_fields=["seats_left"])
        for _ in range(order.quantity):
            offer_next_seat(event_id)
        return True
`;
const noOffer = `class NoOffer(Exception):
    """This person has no open offer right now."""
`;
const take = `def take_offer(event_id, customer_id):
    """Turn an open offer into an order."""
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        entry = event.waitlist.filter(
            customer_id=customer_id,
            status="offered",
            offered_at__gt=timezone.now() - HOLD,
        ).first()
        if entry is None:
            raise NoOffer
        entry.status = "taken"
        entry.save(update_fields=["status"])
        return Order.objects.create(event=event, customer_id=customer_id)
`;
export const ordersFile = `
from django.db import transaction
from django.utils import timezone

from gigs.models import Event, Order
from shop.services import HOLD, offer_next_seat


${noOffer}

${cancel}

${take}`;
const expire = `def expire_offers(event_id):
    """Pass on seats that nobody took in time. Returns how many."""
    with transaction.atomic():
        event = Event.objects.select_for_update().get(pk=event_id)
        late = event.waitlist.filter(
            status="offered",
            offered_at__lte=timezone.now() - HOLD,
        )
        count = late.update(status="expired")
        event.seats_left += count
        event.save(update_fields=["seats_left"])
        for _ in range(count):
            offer_next_seat(event_id)
        return count
`;
const expiryTop = `
from django.db import transaction
from django.utils import timezone

from gigs.models import Event
from shop.services import HOLD, offer_next_seat


`;
export const expiryFile = expiryTop + expire;

export const viewsFile = `
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_POST

from gigs.models import Event
from shop.inputs import customer_from
from shop.orders import NoOffer, take_offer
from shop.services import SeatsForSale, join_waitlist


@require_POST
def join(request, event_id):
    get_object_or_404(Event, pk=event_id, is_published=True)
    customer = customer_from(request)
    if customer is None:
        return JsonResponse({"error": "Unknown customer"}, status=400)
    try:
        entry, created = join_waitlist(event_id, customer.id)
    except SeatsForSale:
        return JsonResponse({"error": "Seats are for sale"}, status=409)
    code = 201 if created else 200
    return JsonResponse({"status": entry.status}, status=code)


@require_POST
def take(request, event_id):
    get_object_or_404(Event, pk=event_id, is_published=True)
    customer = customer_from(request)
    if customer is None:
        return JsonResponse({"error": "Unknown customer"}, status=400)
    try:
        order = take_offer(event_id, customer.id)
    except NoOffer:
        return JsonResponse({"error": "No open offer"}, status=409)
    return JsonResponse({"order": order.id}, status=201)
`;
export const urlsFile = `
from django.urls import path

from shop import views

urlpatterns = [
    path("events/<int:event_id>/waitlist/", views.join),
    path("events/<int:event_id>/waitlist/take/", views.take),
]
`;

const line = (status: [string, string, string], tones: ('keep' | 'changed' | 'drop' | undefined)[] = []) => ({
  t: 'table' as const, name: 'waitlist for Loud Fridays', cols: ['customer', 'joined', 'status'],
  rows: ['Dev', 'Asha', 'Chloe'].map((who, i) => ({ cells: [who, `1${i}:00`, status[i]], tone: tones[i] })),
});
const takeTop = `
from django.db import transaction
from django.utils import timezone

from gigs.models import Event, Order
from shop.services import HOLD


${noOffer}

`;
const takeWith = (body: string) => `${takeTop}def take_offer(event_id, customer_id):\n${body}`;
const expireWith = (body: string) => `${expiryTop}def expire_offers(event_id):\n${body}`;
const lateFilter = 'event.waitlist.filter(status="offered", offered_at__lte=timezone.now() - HOLD)';
const lock = '    with transaction.atomic():\n        event = Event.objects.select_for_update().get(pk=event_id)\n';

export default {
  id: 'fin-offer',
  steps: [
    {
      kind: 'watch',
      title: 'One seat, one person',
      intro: 'Three people wait for Loud Fridays. Then seats start to come back. This is the part where a small gap gives one person two seats, and another person none.',
      scenes: [
        { say: 'Dev joined first, then Asha, then Chloe. The show is sold out.', view: [line(['waiting', 'waiting', 'waiting']), { t: 'vars', items: [{ name: 'seats_left', value: '0' }] }] },
        { button: 'Two people cancel at once', say: 'Two workers each have one free seat to give. Without a lock, both ask “who is first?” at the same time. Both hear “Dev”.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Offers', rows: [{ lane: 0, text: 'Who is first? Dev', value: '' }, { lane: 1, text: 'Who is first? Dev', value: '' }, { lane: 0, text: 'Offer to Dev', value: 'Dev' }, { lane: 1, text: 'Offer to Dev', value: 'Dev', tone: 'bad' }] }, { t: 'note', tone: 'bad', text: 'Two seats are used up, but only Dev has an offer. One chair stays empty, and Asha never hears about it.' }] },
        { button: 'Now with a lock', say: 'Each worker must first lock the **event row**. Worker B waits at that line. When it gets in, Dev has his offer already, so it finds Asha.', view: [{ t: 'timeline', lanes: ['Worker A', 'Worker B'], shared: 'Offers', rows: [{ lane: 0, text: 'Lock event 2', value: '' }, { lane: 1, text: 'Wait for event 2', value: '', tone: 'warn' }, { lane: 0, text: 'Offer to Dev, commit', value: 'Dev', tone: 'good' }, { lane: 1, text: 'Lock, first is Asha', value: 'Dev' }, { lane: 1, text: 'Offer to Asha, commit', value: 'Dev, Asha', tone: 'good' }] }] },
        { button: 'Hold the seat', say: 'An offer takes the seat out of `seats_left` in the same transaction. So the seat is never on sale, not even for a moment, and no stranger can buy it.', view: [line(['offered', 'offered', 'waiting'], ['changed', 'changed']), { t: 'vars', items: [{ name: 'seats_left', value: '0', tone: 'good' }] }] },
        { button: '30 minutes later', say: 'Asha said yes in time. Dev did not. His offer ends, and the seat goes to Chloe, who is next.', view: [line(['expired', 'taken', 'offered'], ['drop', undefined, 'changed']), { t: 'vars', items: [{ name: 'seats_left', value: '0' }] }] },
      ],
      moral: 'Think of the event row as **one door**. Everyone who changes the seats or the line goes through it, one at a time.',
    },
    {
      kind: 'code',
      title: 'Offer the next seat',
      intro: 'The heart of the feature. `Status` is a short name for `WaitlistEntry.Status`. Read it as: lock, check, pick, hold, write it down. (`join_waitlist` is in this file too, but not shown.)',
      file: 'shop/services.py',
      code: `
from django.db import transaction
from django.utils import timezone

from gigs.models import Event
from shop.models import WaitlistEntry

Status = WaitlistEntry.Status


${offer('')}`,
      stops: [
        { line: [12, 13], say: 'Go through the door. From here on, no other worker can change the seats or the line of this event, as long as it uses the same door.', show: 'SELECT ... FROM gigs_event WHERE id = 2 FOR UPDATE' },
        { line: [14, 15], say: 'Is there really a free seat? We ask **after** the lock, so the number is true now. No seat means nothing to do.', show: 'seats_left = 1' },
        { line: [16, 17], say: 'Only people who still wait, oldest first. If two joined at the very same time, the smaller id wins. `first()` gives one entry, or `None`.', show: 'entry.customer = Dev' },
        { line: [18, 19], say: 'Nobody is waiting? Then leave the seat in `seats_left`. It is on sale for everyone again.' },
        { line: [20, 21], say: 'Hold the seat: take it out of the number that anyone can buy.', show: 'seats_left = 0' },
        { line: [22, 24], say: 'Write down who has it and since when. The 30 minutes count from `offered_at`.', show: 'Dev: waiting -> offered' },
        { line: 25, say: 'The block ends, everything is saved together, and the lock is gone. If you call the function again now, it finds 0 seats and stops. So calling it once too often does no harm.' },
      ],
      lab: {
        file: 'shop/services.py', django: true, before: modelsFile, rows: threeInLine, given: { 'shop/models.py': modelsFile },
        demo: `
Event.objects.filter(pk=2).update(seats_left=1)
for n in (1, 2):
    entry = offer_next_seat(2)
    print("call", n, "->", entry and entry.customer.name)
print("seats left:", Event.objects.get(pk=2).seats_left)
`,
      },
      output: `
call 1 -> Dev
call 2 -> None
seats left: 0
`,
      more: [{ title: 'What if a thousand people wait for the same show?', text: 'The lock is on one event, so other shows are not slowed down. For this one show, joins and offers go one after the other. Each takes a few milliseconds, because nothing slow happens inside: no email, no call to another service. That is why the email comes later, in a task.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      intro: 'Dev, Asha and Chloe are waiting, in this order. The function is the one you have seen.',
      questions: [
        { ask: '2 seats are free and `offer_next_seat(2)` is called **5 times** by mistake. How many people get an offer?', options: [
          { text: '5 offers, one for each call', why: 'There are only three people. And each call checks the seats first.' },
          { text: '3, everyone in line', why: 'The third call finds `seats_left = 0` and stops before it looks at the line.' },
          { text: '2: Dev and Asha', right: true, why: 'Each offer takes one seat out. After two offers no seat is left, so the other calls do nothing.' },
        ] },
        { ask: 'Dev has had his offer for 10 minutes. Ben opens the page of the show. What does he see?', options: [
          { text: 'Sold out', right: true, why: '`seats_left` is 0, because the held seat was taken out. Ben can join the line.' },
          { text: '1 seat left', why: 'That would be true if an offer only changed the status. Ours also takes the seat out of the number.' },
          { text: '1 seat left, but buying it fails', why: 'Then the page would make people angry. Holding the seat in the same transaction avoids that.' },
        ] },
        { ask: 'The code crashes right after `event.save(...)`, before the entry is saved. What is in the database?', options: [
          { text: 'One seat is gone, and nobody has an offer', why: 'That is what you would get without a transaction. The seat would be lost.' },
          { text: 'Everything is as before: 1 seat, Dev waiting', right: true, why: 'Both saves are in one `atomic()` block. A crash in the middle undoes the first one too.' },
          { text: 'Dev has an offer, and the seat is still for sale', why: 'His entry was never saved, so he has no offer.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Ben cancels his order',
      intro: 'Now the code that frees seats. Ben’s order 7 has **two** seats for Loud Fridays. We need two locks, always in the same order: event first, then the order. If two workers took them in a different order, each could wait for the other. That is a deadlock.',
      template: `
from django.db import transaction

from gigs.models import Event, Order
from shop.services import offer_next_seat


def cancel_order(order_id):
    """Cancel, and pass the seats on."""
    event_id = Order.objects.get(pk=order_id).event_id
    with transaction.atomic():
        event = Event.objects.{{1}}().get(pk=event_id)
        order = Order.objects.select_for_update().get(pk=order_id)
        if order.status == {{2}}:
            return False
        order.status = "cancelled"
        order.save(update_fields=["status"])
        event.seats_left += {{3}}
        event.save(update_fields=["seats_left"])
        for _ in range(order.quantity):
            offer_next_seat({{4}})
        return True
`,
      gaps: [
        { answer: 'select_for_update', hint: 'Go through the door first. How do you read a row **and** lock it?', wrong: 'all', tips: [[/^lock$/, 'Good thought. Django’s name for it is longer: it is on the line below.']] },
        { answer: '"cancelled"', hint: 'Ben taps “Cancel” twice. When should the second tap do nothing?', wrong: '"paid"', tips: [[/^cancelled$/, 'Right word. It is text, so put it in quotes.'], [/canceled/, 'So close. In our model the word has two l’s: `cancelled`.'], [/paid/, 'Then nobody could cancel an order that they paid for.']] },
        { answer: 'order.quantity', hint: 'How many seats does this order give back? It is a field of the order.', wrong: '1', tips: [[/^1$/, 'Ben has two seats. One of them would be lost for ever.'], [/^quantity$/, 'It belongs to the order: `order.quantity`.']] },
        { answer: 'event_id', hint: 'Which show has a free seat now? The function wants the id of the event.', wrong: 'order_id', tips: [[/^order(_id|\.id|\.pk)?$/, 'That is the number of the order. Order 7 and event 2 are different things.'], [/^event$/, 'The function wants the id, not the whole object.']] },
      ],
      lab: {
        file: 'shop/orders.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'shop/services.py': services(), 'shop/models.py': modelsFile },
        demo: `
from shop.models import WaitlistEntry
print("Ben cancels:", cancel_order(7))
print("Ben taps again:", cancel_order(7))
show(WaitlistEntry.objects.all())
show(Event.objects.filter(pk=2))
`,
      },
      checks: `
from gigs.models import Event
from shop.models import WaitlistEntry

def line():
    return list(WaitlistEntry.objects.order_by("id").values_list("status", flat=True))

@check("Two seats come back, so Dev and Asha each get an offer")
def _():
    eq(cancel_order(7), True)
    eq(line(), ["offered", "offered", "waiting"])
    eq(Event.objects.get(pk=2).seats_left, 0, "Both seats are held, so none is for sale.")

@check("Cancelling twice frees the seats only once")
def _():
    cancel_order(7)
    eq(cancel_order(7), False)
    eq(line(), ["offered", "offered", "waiting"])

@check("With nobody in line, the seats go back on sale")
def _():
    eq(cancel_order(1), True)
    eq(Event.objects.get(pk=1).seats_left, 14, "Folk Night had 12 seats, and Asha’s order had 2.")

@check("The event is locked first, then the order")
def _():
    with queries() as q:
        cancel_order(7)
    locks = [s for s in q.sql if "FOR UPDATE" in s]
    ok(locks and "gigs_event" in locks[0], "The first lock should be on the event. Use select_for_update() there too.")
`,
      done: 'We read the order twice. The first time only to learn which event to lock. The second time after the locks, because only then its status is sure to be true.',
    },
    {
      kind: 'write',
      title: 'Dev says yes',
      intro: 'Dev opens the app and takes his seat. Write `take_offer`. It makes an order, but only if his offer is still **open**: status offered, and less than 30 minutes old. (`cancel_order` is in the same file, but not shown here.)',
      starter: takeWith(`    # Lock the event, like all the others do.
    # Find this person's open offer. None? raise NoOffer.
    # Mark the entry as taken, and return a new Order.
    # HOLD is 30 minutes. timezone.now() is the time now.
    pass
`),
      answer: takeTop + take,
      hints: ['The shape is the one you know: `with transaction.atomic():`, lock the event, look, change, return.', 'Search in the line of this event: `event.waitlist.filter(customer_id=customer_id, status="offered", ...)`, then `.first()`.', '“Less than 30 minutes old” means: offered **after** the time it was 30 minutes ago. That is `offered_at__gt=timezone.now() - HOLD`.', 'End with `entry.status = "taken"`, save it, and `return Order.objects.create(event=event, customer_id=customer_id)`. The seat was taken out of `seats_left` when it was offered, so don’t touch that number.'],
      tips: [[/seats_left\s*(-=|=(?!=))/, 'The seat was already taken out when it was offered. If you subtract again, one more seat is lost.'], [/\bthrow\b/, 'Python says `raise`, not `throw`.']],
      lab: {
        file: 'shop/orders.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'shop/services.py': services(), 'shop/models.py': modelsFile },
        demo: `
from shop.models import WaitlistEntry
from shop.services import offer_next_seat
Event.objects.filter(pk=2).update(seats_left=1)
offer_next_seat(2)
def try_it(name, customer_id):
    try:
        print(name, "gets", take_offer(2, customer_id))
    except NoOffer:
        print(name, "has no open offer")
try_it("Dev", 4)
try_it("Dev, again,", 4)
try_it("Asha", 1)
show(WaitlistEntry.objects.all())
`,
      },
      checks: `
from datetime import timedelta
from django.utils import timezone
from gigs.models import Event, Order
from shop.models import WaitlistEntry
from shop.services import offer_next_seat

def offer(minutes_ago=0):
    """One seat is free, and Dev has had his offer for some minutes."""
    Event.objects.filter(pk=2).update(seats_left=1)
    entry = offer_next_seat(2)
    WaitlistEntry.objects.filter(pk=entry.pk).update(offered_at=timezone.now() - timedelta(minutes=minutes_ago))
    return entry

@check("Dev takes his seat and gets an order")
def _():
    entry = offer(minutes_ago=5)
    order = take_offer(2, 4)
    ok(isinstance(order, Order), "Return the new order.")
    eq((order.event_id, order.customer_id, order.quantity), (2, 4, 1))
    entry.refresh_from_db()
    eq(entry.status, "taken")

@check("Two taps give one order")
def _():
    offer()
    take_offer(2, 4)
    raises(NoOffer, lambda: take_offer(2, 4), "Dev tapped twice and got two orders for one seat. Is the entry saved as taken?")
    eq(Order.objects.filter(event_id=2, customer_id=4).count(), 1)

@check("Asha can’t take Dev’s seat")
def _():
    offer()
    raises(NoOffer, lambda: take_offer(2, 1), "Asha is still waiting, but she got an order.")

@check("After 31 minutes it is too late")
def _():
    offer(minutes_ago=31)
    raises(NoOffer, lambda: take_offer(2, 4), "The offer was 31 minutes old, and Dev still got the seat. Compare offered_at with the time 30 minutes ago.")

@check("No extra seat is used up")
def _():
    offer()
    Event.objects.filter(pk=2).update(seats_left=3)
    take_offer(2, 4)
    eq(Event.objects.get(pk=2).seats_left, 3, "The seat was taken out when it was offered.")

@check("The event is locked first")
def _():
    offer()
    with queries() as q:
        take_offer(2, 4)
    locks = [s for s in q.sql if "FOR UPDATE" in s]
    ok(locks and "gigs_event" in locks[0], "Go through the same door as everyone else: lock the event first.")
`,
      wrong: [
        { code: takeWith(`${lock}        entry = event.waitlist.filter(customer_id=customer_id, status="offered").first()\n        if entry is None:\n            raise NoOffer\n        entry.status = "taken"\n        entry.save(update_fields=["status"])\n        return Order.objects.create(event=event, customer_id=customer_id)\n`), why: 'never looks at the 30 minutes' },
        { code: takeWith(`${lock}        entry = event.waitlist.filter(customer_id=customer_id, status="offered", offered_at__gt=timezone.now() - HOLD).first()\n        if entry is None:\n            raise NoOffer\n        entry.status = "taken"\n        return Order.objects.create(event=event, customer_id=customer_id)\n`), why: 'changes the status but forgets to save it' },
        { code: takeWith(`${lock}        entry = event.waitlist.filter(customer_id=customer_id, status="offered", offered_at__lt=timezone.now() - HOLD).first()\n        if entry is None:\n            raise NoOffer\n        entry.status = "taken"\n        entry.save()\n        return Order.objects.create(event=event, customer_id=customer_id)\n`), why: 'the comparison is the wrong way round' },
        { code: takeWith(`${lock}        entry = event.waitlist.filter(customer_id=customer_id, status="offered", offered_at__gt=timezone.now() - HOLD).first()\n        if entry is None:\n            raise NoOffer\n        entry.status = "taken"\n        entry.save()\n        event.seats_left = max(0, event.seats_left - 1)\n        event.save()\n        return Order.objects.create(event=event, customer_id=customer_id)\n`), why: 'takes the seat out a second time' },
      ],
      alsoRight: [
        `${takeTop}@transaction.atomic
def take_offer(event_id, customer_id):
    Event.objects.select_for_update().get(pk=event_id)
    try:
        entry = WaitlistEntry.objects.get(event_id=event_id, customer_id=customer_id, status="offered")
    except WaitlistEntry.DoesNotExist:
        raise NoOffer
    if entry.offered_at + HOLD <= timezone.now():
        raise NoOffer
    entry.status = WaitlistEntry.Status.TAKEN
    entry.save()
    return Order.objects.create(event_id=event_id, customer_id=customer_id)
`.replace('from shop.services', 'from shop.models import WaitlistEntry\nfrom shop.services'),
        takeWith(`${lock}        entry = event.waitlist.select_for_update().filter(customer_id=customer_id, status="offered").first()\n        if not entry or timezone.now() - entry.offered_at >= HOLD:\n            raise NoOffer("too late")\n        entry.status = "taken"\n        entry.save()\n        return Order.objects.create(event_id=event_id, customer_id=customer_id, quantity=1)\n`),
        takeWith(`${lock}        changed = event.waitlist.filter(\n            customer_id=customer_id, status="offered", offered_at__gt=timezone.now() - HOLD\n        ).update(status="taken")\n        if changed == 0:\n            raise NoOffer\n        return event.orders.create(customer_id=customer_id)\n`),
      ],
      done: 'An offer became an order. The order starts as pending, and paying for it works like for any other order. From the next step on there is also a URL for this: `waitlist/take/`, with a view just like the one you know.',
    },
    {
      kind: 'write',
      title: 'Dev did not answer',
      intro: 'Write `expire_offers`. It ends all offers of one event that are 30 minutes old or more, and passes each seat on. Return how many offers ended.',
      starter: expireWith(`    # Lock the event.
    # Late offers become "expired". Count them.
    # Give that many seats back to event.seats_left.
    # Then call offer_next_seat once for each seat.
    # Return the count.
    pass
`),
      answer: expiryFile,
      hints: ['Late means `status="offered"` and `offered_at__lte=timezone.now() - HOLD`. Use `event.waitlist.filter(...)`.', '`update(...)` changes all found rows at once, and gives back how many it changed. That is your count: `count = late.update(status="expired")`.', 'Add `count` to `event.seats_left` and save the event **before** you call `offer_next_seat`. That function reads the seats from the database.', 'The last part is `for _ in range(count): offer_next_seat(event_id)`, then `return count`.'],
      tips: [[/\.length\b/, 'Python has no `.length`. For rows use `.count()`, or the number that `update(...)` gives back.']],
      lab: {
        file: 'shop/expiry.py', django: true, before: modelsFile, rows: threeInLine,
        given: { 'shop/services.py': services(), 'shop/orders.py': ordersFile, 'shop/models.py': modelsFile, 'shop/views.py': viewsFile, 'config/urls.py': urlsFile },
        demo: `
from datetime import timedelta
from shop.models import WaitlistEntry
Event.objects.filter(pk=2).update(seats_left=1)
offer_next_seat(2)
WaitlistEntry.objects.filter(status="offered").update(offered_at=timezone.now() - timedelta(minutes=31))
show(WaitlistEntry.objects.all(), "Dev had 31 minutes")
print("offers ended:", expire_offers(2))
print("run it again:", expire_offers(2))
show(WaitlistEntry.objects.all(), "after expire_offers(2)")
`,
      },
      checks: `
from datetime import timedelta
from django.utils import timezone
from gigs.models import Event
from shop.models import WaitlistEntry
from shop.services import offer_next_seat

def offer(seats, *minutes_ago):
    Event.objects.filter(pk=2).update(seats_left=seats)
    for minutes in minutes_ago:
        entry = offer_next_seat(2)
        WaitlistEntry.objects.filter(pk=entry.pk).update(offered_at=timezone.now() - timedelta(minutes=minutes))

def line():
    return list(WaitlistEntry.objects.order_by("id").values_list("status", flat=True))

def seats():
    return Event.objects.get(pk=2).seats_left

@check("Dev is too late, so Asha gets the offer")
def _():
    offer(1, 31)
    eq(expire_offers(2), 1)
    eq(line(), ["expired", "offered", "waiting"])
    eq(seats(), 0, "The seat is held for Asha now, so it is not for sale.")

@check("An offer that is 10 minutes old stays")
def _():
    offer(1, 10)
    eq(expire_offers(2), 0)
    eq(line(), ["offered", "waiting", "waiting"])

@check("Running it twice changes nothing more")
def _():
    offer(1, 31)
    expire_offers(2)
    eq(expire_offers(2), 0)
    eq(line(), ["expired", "offered", "waiting"])

@check("Two late offers and one person left: one seat goes on sale")
def _():
    offer(2, 40, 35)
    eq(expire_offers(2), 2)
    eq(line(), ["expired", "expired", "offered"])
    eq(seats(), 1, "Chloe holds one seat. Nobody waits for the other one, so everyone may buy it.")

@check("Two late offers and two people waiting: both get one")
def _():
    WaitlistEntry.objects.create(event_id=2, customer_id=2)
    offer(2, 40, 35)
    expire_offers(2)
    eq(line(), ["expired", "expired", "offered", "offered"], "Two seats came back, so call offer_next_seat two times.")

@check("The event is locked first")
def _():
    offer(1, 31)
    with queries() as q:
        expire_offers(2)
    locks = [s for s in q.sql if "FOR UPDATE" in s]
    ok(locks and "gigs_event" in locks[0], "Go through the door first: lock the event.")
`,
      wrong: [
        { code: expireWith(`${lock}        ended = 0
        for entry in ${lateFilter}:
            entry.status = "expired"
            entry.save()
            event.seats_left += 1
            event.save()
            offer_next_seat(event_id)
            ended += 1
        return ended
`), why: 'the loop saves an old seat number over the new one' },
        { code: expireWith(`${lock}        late = ${lateFilter}\n        late.update(status="expired")\n        count = late.count()\n        event.seats_left += count\n        event.save(update_fields=["seats_left"])\n        for _ in range(count):\n            offer_next_seat(event_id)\n        return count\n`), why: 'counts after the update, when no row is late any more' },
        { code: expireWith(`${lock}        count = ${lateFilter}.update(status="expired")\n        for _ in range(count):\n            offer_next_seat(event_id)\n        return count\n`), why: 'never gives the seats back, so there is nothing to offer' },
        { code: expireWith(`${lock}        count = event.waitlist.filter(status="offered").update(status="expired")\n        event.seats_left += count\n        event.save(update_fields=["seats_left"])\n        for _ in range(count):\n            offer_next_seat(event_id)\n        return count\n`), why: 'ends all offers, also fresh ones' },
        { code: expireWith(`${lock}        count = ${lateFilter}.update(status="expired")\n        event.seats_left += count\n        event.save(update_fields=["seats_left"])\n        offer_next_seat(event_id)\n        return count\n`), why: 'offers only one seat, even when two came back' },
      ],
      alsoRight: [
        expireWith(`${lock}        ended = 0
        for entry in ${lateFilter}:
            entry.status = "expired"
            entry.save()
            event.refresh_from_db()
            event.seats_left += 1
            event.save()
            offer_next_seat(event_id)
            ended += 1
        return ended
`),
        expireWith(`${lock}        count = 0\n        for entry in ${lateFilter}:\n            entry.status = "expired"\n            entry.save(update_fields=["status"])\n            count += 1\n        event.seats_left += count\n        event.save()\n        for _ in range(count):\n            offer_next_seat(event_id)\n        return count\n`),
        `${expiryTop.replace('from django.db import transaction', 'from django.db import transaction\nfrom django.db.models import F')}def expire_offers(event_id):\n${lock}        count = ${lateFilter}.update(status="expired")\n        Event.objects.filter(pk=event_id).update(seats_left=F("seats_left") + count)\n        for _ in range(count):\n            offer_next_seat(event.id)\n    return count\n`,
      ],
      done: 'The line moves by itself now. And because the function looks at how old each offer is, it does not matter if it runs one minute late or two times in a row.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent looked for speed. It says the order of these two things does not matter, because they are in the same transaction.',
      pr: 'Save the event once, at the end',
      claim: 'Moves `event.save` to the end of `cancel_order`, next to the return. Easier to read, same result.',
      file: 'shop/orders.py',
      diff: `
         order.status = "cancelled"
         order.save(update_fields=["status"])
         event.seats_left += order.quantity
-        event.save(update_fields=["seats_left"])
         for _ in range(order.quantity):
             offer_next_seat(event_id)
+        event.save()
         return True
`,
      bug: [4, 7],
      found: 'The new number is only in Python when `offer_next_seat` runs. That function reads the database, sees 0 seats, and offers nothing.',
      miss: 'That line did not move. At the moment `offer_next_seat` runs, what does the database say about `seats_left`?',
      questions: [
        { ask: 'Ben cancels his two seats. What happens now?', options: [
          { text: 'Both seats go on sale, and the line gets nothing', right: true, why: 'No offers are made, then `seats_left` is saved as 2. Whoever opens the page buys them, while Dev and Asha still wait.' },
          { text: 'Dev and Asha get offers, like before', why: '`offer_next_seat` reads the event fresh from the database. There it still says 0.' },
          { text: 'The site hangs, because the row is locked', why: 'It is the same transaction, so it holds the lock already. It does not wait for itself.' },
        ] },
        { ask: 'What do you tell the agent?', options: [
          { text: 'Pass the seats to the function as a number', why: 'Then the function trusts a number from outside. Reading it from the locked row is what makes it safe.' },
          { text: 'Save before calling code that reads the same row', right: true, why: 'A Python object and its row are two things. Other code only sees what was saved.' },
          { text: 'Use two transactions, one for each part', why: 'Then there is a moment where the seats are free for anyone, right between the two.' },
        ] },
      ],
      ask: 'When this helper reads the database, is everything that it needs already saved?',
    },
  ],
  simulated: 'The two workers in the first step are a drawing. SQLite, which runs in this page, has no row locks. The lab checks that you lock the right row first. The seats, the offers and the orders are real rows in a real database.',
  sources: [
    { label: 'Django 5.2: select_for_update', url: 'https://docs.djangoproject.com/en/5.2/ref/models/querysets/#select-for-update' },
    { label: 'Django 5.2: transactions', url: 'https://docs.djangoproject.com/en/5.2/topics/db/transactions/' },
    { label: 'PostgreSQL: deadlocks, and why the order of locks matters', url: 'https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-DEADLOCKS' },
  ],
} satisfies Lesson;
