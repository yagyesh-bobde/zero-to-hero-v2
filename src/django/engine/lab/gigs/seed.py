"""The same small set of rows for every exercise."""
from datetime import datetime, timezone

from gigs.models import Artist, Customer, Event, GiftCardEntry, Order, Venue


def at(year, month, day, hour=19):
    return datetime(year, month, day, hour, tzinfo=timezone.utc)


def seed():
    blue, harbour, attic, mill = Venue.objects.bulk_create([
        Venue(name="Blue Room", city="Pune", capacity=40),
        Venue(name="Harbour Hall", city="Goa", capacity=120),
        Venue(name="The Attic", city="Pune", capacity=25),
        Venue(name="Old Mill", city="Leeds", capacity=80),
    ])
    nila, kelvin, boats, sam = Artist.objects.bulk_create([
        Artist(name="Nila", genre="folk"),
        Artist(name="Zero Kelvin", genre="electronic"),
        Artist(name="The Paper Boats", genre="indie"),
        Artist(name="Sam Rao", genre="jazz"),
    ])
    rows = [
        ("Folk Night", blue, at(2030, 5, 3), 1200, 12, True, {"age": "all", "tags": ["folk", "acoustic"]}),
        ("Loud Fridays", harbour, at(2030, 5, 10), 2500, 0, True, {"age": "18+", "tags": ["electronic"]}),
        ("Paper Boats Live", harbour, at(2030, 5, 12), 1800, 45, True, {"age": "all", "tags": ["indie"]}),
        ("Attic Jazz", attic, at(2030, 5, 4), 900, 3, True, {"age": "all", "tags": ["jazz", "acoustic"], "seated": True}),
        ("Secret Show", attic, at(2030, 5, 20), 3000, 25, False, {}),
        ("Mill Sessions", mill, at(2030, 6, 1), 1500, 60, True, {"tags": ["indie", "folk"], "seated": False}),
        ("Open Mic", blue, at(2030, 5, 17), 0, 40, True, {"age": "all"}),
        ("Winter Warmup", mill, at(2024, 12, 1), 1000, 5, True, {"age": "all"}),
    ]
    events = Event.objects.bulk_create([
        Event(title=t, venue=v, starts_at=s, price_cents=p, seats_left=left, is_published=pub, extras=x)
        for t, v, s, p, left, pub, x in rows
    ])
    line_up = [[nila], [kelvin], [boats], [sam], [nila, sam], [boats, nila], [], [sam]]
    link = Event.artists.through
    link.objects.bulk_create([
        link(event_id=e.pk, artist_id=a.pk) for e, group in zip(events, line_up) for a in group
    ])
    asha, ben, chloe, _dev = Customer.objects.bulk_create([
        Customer(name="Asha", email="asha@example.com"),
        Customer(name="Ben", email="ben@example.com"),
        Customer(name="Chloe", email="chloe@example.com"),
        Customer(name="Dev", email="dev@example.com"),
    ])
    orders = [
        (asha, events[0], 2, "paid"), (asha, events[3], 1, "paid"), (ben, events[0], 1, "pending"),
        (ben, events[2], 4, "paid"), (chloe, events[1], 2, "cancelled"), (chloe, events[2], 1, "paid"),
        (ben, events[1], 2, "paid"),
    ]
    made = Order.objects.bulk_create([
        Order(customer=c, event=e, quantity=q, status=s) for c, e, q, s in orders
    ])
    for day, order in enumerate(made, start=1):
        order.created_at = at(2030, 4, day, 9)
    Order.objects.bulk_update(made, ["created_at"])
    GiftCardEntry.objects.bulk_create([
        GiftCardEntry(customer=asha, amount_cents=5000, reason="gift", reference="gift-1"),
        GiftCardEntry(customer=asha, amount_cents=-2400, reason="order", reference="order-1"),
        GiftCardEntry(customer=ben, amount_cents=2000, reason="gift", reference="gift-2"),
    ])
    GiftCardEntry.objects.update(created_at=at(2030, 4, 1, 8))
