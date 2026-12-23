from django.db import models


class Venue(models.Model):
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=60)
    capacity = models.PositiveIntegerField()

    def __str__(self):
        return self.name


class Artist(models.Model):
    name = models.CharField(max_length=100)
    genre = models.CharField(max_length=40)

    def __str__(self):
        return self.name


class Event(models.Model):
    title = models.CharField(max_length=120)
    venue = models.ForeignKey(Venue, on_delete=models.CASCADE, related_name="events")
    artists = models.ManyToManyField(Artist, related_name="events", blank=True)
    starts_at = models.DateTimeField()
    price_cents = models.PositiveIntegerField()
    seats_left = models.PositiveIntegerField()
    is_published = models.BooleanField(default=False)
    extras = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.title


class Customer(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)

    def __str__(self):
        return self.name


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending"
        PAID = "paid"
        CANCELLED = "cancelled"

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="orders")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="orders")
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order {self.pk}"


class GiftCardEntry(models.Model):
    """One line in the gift card ledger. Lines are added, never changed."""

    customer = models.ForeignKey(Customer, on_delete=models.PROTECT, related_name="gift_card_entries")
    amount_cents = models.IntegerField()
    reason = models.CharField(max_length=60)
    reference = models.CharField(max_length=80, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.amount_cents:+d} {self.reason}"


class WebhookEvent(models.Model):
    """One row for each webhook we accepted. The unique id is what stops doubles."""

    event_id = models.CharField(max_length=80, unique=True)
    payload = models.JSONField(default=dict)
    received_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.event_id
