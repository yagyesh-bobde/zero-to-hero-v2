import type { Lesson } from '../../types';

const urls = 'from django.contrib import admin\nfrom django.urls import path\n\nurlpatterns = [\n    path("admin/", admin.site.urls),\n]';

export default {
  id: 'dj-admin',
  steps: [
    {
      kind: 'watch',
      title: 'A staff site from three lines',
      intro: 'Somebody has to fix the typo in a concert title, or look up an order. You could build pages for that. Or you let Django do it.',
      words: [
        ['Admin', 'A ready-made website inside Django where your team can see, search and change the data.'],
        ['Staff user', 'A user with `is_staff` switched on. Only they get into the admin.'],
        ['Superuser', 'A user who may do everything, without any limits. Keep them few.'],
      ],
      scenes: [
        { say: 'The admin comes with Django. A new project already has it at `/admin/`. But your own tables are not in it yet. Django does not know which ones you want there.', view: [{ t: 'screen', title: 'Site administration', lines: ['Users', 'Groups'] }] },
        { button: 'Register the events', say: 'You write this in the `admin.py` of your app. It says: put the table of events on the staff site.', view: [{ t: 'code', file: 'gigs/admin.py', text: 'from django.contrib import admin\nfrom gigs.models import Event\n\nadmin.site.register(Event)', on: 4 }, { t: 'screen', title: 'Site administration', lines: ['Users', 'Groups', 'Events   (new)'] }] },
        { button: 'Open the list', say: 'A list, a form to add one, a form to change one, a delete button, and a history of who changed what. All for one line. But the list is a bit bare.', view: [{ t: 'table', name: 'Select event to change', cols: ['Event'], rows: [{ cells: ['Winter Warmup'] }, { cells: ['Open Mic'] }, { cells: ['Mill Sessions'] }] }] },
        { button: 'Say what the list shows', say: 'With a small class you choose the columns, the filters and what the search box looks through. Now a colleague finds a sold-out show in seconds.', view: [{ t: 'table', name: 'Select event to change', cols: ['Title', 'City', 'Seats'], rows: [{ cells: ['Paper Boats Live', 'Goa', '45'] }, { cells: ['Loud Fridays', 'Goa', '0'], tone: 'changed' }, { cells: ['Folk Night', 'Pune', '12'] }] }] },
        { button: 'Who gets in?', say: 'Only staff users. You make the first one in the terminal. Customers can have a login on the same site, but the admin sends them back to its login page.', view: [{ t: 'code', lang: 'text', file: 'Terminal', text: 'python manage.py createsuperuser' }, { t: 'table', name: 'Who can do what', cols: ['User', 'In the admin'], rows: [{ cells: ['customer', 'no entry'] }, { cells: ['staff', 'only what you allow'] }, { cells: ['superuser', 'everything'] }] }] },
      ],
      moral: 'The admin is a tool for **your own team**. It is not a page for customers, and Django’s own docs say so too.',
    },
    {
      kind: 'code',
      title: 'Make the list useful',
      intro: 'This class describes the staff page for events. You write almost no logic, only lists of names.',
      file: 'gigs/admin.py',
      code: `
from django.contrib import admin

from gigs.models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ["title", "venue__city", "seats_left"]
    list_filter = ["is_published", "venue"]
    search_fields = ["title", "venue__name"]
    list_select_related = ["venue"]
    ordering = ["starts_at"]
`,
      js: `
// Like a table component that you
// configure with props:
<DataTable
  columns={["title", "city", "seatsLeft"]}
  filters={["isPublished", "venue"]}
  searchIn={["title", "venueName"]}
  sortBy="startsAt"
/>
`,
      jsTitle: 'If it was a React component',
      stops: [
        { line: 6, say: 'The same as `admin.site.register(Event, EventAdmin)`, written as a decorator. It connects the table with the class below.' },
        { line: 7, js: 3, say: '`ModelAdmin` knows how to build all the pages. We inherit from it and change a few settings.' },
        { line: 8, js: 4, say: 'The columns. `venue__city` has **two** underscores: go to the venue of this event, and take its city. You will see that sign a lot from now on. (In this list it works since Django 5.1.)', show: 'Folk Night | Pune | 12' },
        { line: 9, js: 5, say: 'Boxes at the side that make the list shorter: only published ones, or only one venue.' },
        { line: 10, js: 6, say: 'The search box looks through these. Text only. Without this line there is no search box at all.', show: 'search “harbour”  ->  2 events' },
        { line: 11, say: 'Without this line, Django asks the database for the city again and again, once for **each** row. With it, the venues come along in the same question.', show: '6 questions to the database, not 14' },
        { line: 12, js: 7, say: 'Which row comes first: here the earliest show. A minus sign in front, `"-starts_at"`, turns it around.' },
      ],
      lab: {
        file: 'gigs/admin.py',
        django: true,
        given: { 'config/urls.py': urls },
        demo: `
from django.contrib.auth.models import User
from django.db import reset_queries

client.force_login(User.objects.get(username="admin"))
page = client.get("/admin/gigs/event/")
found = client.get("/admin/gigs/event/?q=harbour")
print("events:", page.context["cl"].result_count)
print("search for harbour:", found.context["cl"].result_count)
reset_queries()
with queries() as q:
    client.get("/admin/gigs/event/")
print("questions to the database:", len(q))
`,
      },
      output: `
events: 8
search for harbour: 2
questions to the database: 6
`,
      more: [{ title: 'When do I need list_select_related?', text: 'If a column is the link itself, like `"venue"`, Django loads the venues in one go without being told. If a column goes **through** the link, like `"venue__city"` or a method that uses `event.venue`, you must say it. Name the links you need: `["venue"]`. Writing `True` works in 5.2, but the newest Django (6.1) tells you to stop doing that.' }],
    },
    {
      kind: 'guess',
      title: 'Guess what happens',
      questions: [
        { ask: 'Ben is a customer with a login. He types `/admin/` in his browser. What does he get?', options: [
          { text: 'The admin, but he can’t change anything', why: 'He does not get that far. Without `is_staff` the door stays shut.' },
          { text: 'The login page of the admin', right: true, why: 'The admin checks `is_staff`. It tells him that his account is not allowed here, and asks for another one.' },
          { text: 'A 404, so he doesn’t know it exists', why: 'By default the page is easy to find. Some teams move it to another address, or allow it only from the office.' },
        ] },
        { ask: 'You switch on `is_staff` for a new colleague, and nothing else. She logs in to the admin. What does she see?', options: [
          { text: 'All tables, like you', why: 'That is a superuser. `is_staff` only opens the front door.' },
          { text: 'All tables, but only to read', why: 'Even looking is a permission, one for each table.' },
          { text: 'An almost empty page', right: true, why: '“You don’t have permission to view or edit anything.” Now you tick what she needs, for example “Can change event”.' },
        ] },
        { ask: 'A list page shows 100 orders, with `"customer__email"` as a column. There is no `list_select_related`. How many times does Django ask for a customer?', options: [
          { text: '100 times, once for each row', right: true, why: 'Each row goes back to the database for its own customer. The page works, but it gets slower with every row. The lesson about N+1 shows this in detail.' },
          { text: 'Once, for all of them together', why: 'That is what you get **with** `list_select_related = ["customer"]`.' },
          { text: 'Never, the email is in the order', why: 'The order only holds the id of its customer. The email is in another table.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'A page for the artists',
      intro: 'Your team wants to look up artists by name and filter them by genre.',
      template: `
from django.contrib import admin
from gigs.models import Artist

@admin.{{1}}(Artist)
class ArtistAdmin(admin.{{2}}):
    list_display = ["name", "genre"]
    list_filter = ["genre"]
    {{3}} = ["name"]
`,
      gaps: [
        { answer: 'register', hint: 'The word that puts a table on the staff site.', wrong: 'site', tips: [[/^site/, 'That is part of the long way: `admin.site.register(...)`. As a decorator it is one word.'], [/^add$/, 'The idea is right, the word is a different one.']] },
        { answer: 'ModelAdmin', hint: 'The parent class that builds the pages. Two words in one, each with a capital.', wrong: 'Model', tips: [[/^AdminModel$/, 'The other way around.'], [/^modeladmin$/i, 'Watch the capitals: `ModelAdmin`.']] },
        { answer: 'search_fields', hint: 'Which fields should the search box look through? Two words with an underscore.', wrong: 'search', tips: [[/^(search|list_search|searchFields|search_field)$/, 'Django skips names it does not know, without a word. It is called `search_fields`.']] },
      ],
      lab: {
        file: 'gigs/admin.py',
        django: true,
        given: { 'config/urls.py': urls },
        demo: `
from django.contrib.auth.models import User

client.force_login(User.objects.get(username="admin"))
for word in ["", "nila", "o"]:
    rows = client.get("/admin/gigs/artist/", {"q": word}).context["cl"].result_list
    print(f"search “{word}”:", [str(artist) for artist in rows])
`,
      },
      checks: `
from django.contrib.auth.models import User

def staff_page(**query):
    client.force_login(User.objects.get(username="admin"))
    answer = client.get("/admin/gigs/artist/", query)
    ok(answer.status_code == 200, f"The artist page gave a {answer.status_code}. Is Artist registered?")
    return answer

@check("Staff can open the list of artists")
def _():
    eq(staff_page().context["cl"].result_count, 4)

@check("Searching for “nila” finds one artist")
def _():
    found = staff_page(q="nila").context["cl"].result_count
    ok(found == 1, f"The search gave {found} artists. Django did not know where to look, so it showed them all.")

@check("The genre is a column")
def _():
    ok("electronic" in staff_page().content.decode(), "I can't see the genre on the page.")
`,
      done: 'Eight lines, and your team can work with artists. Remember that a misspelled setting here gives no error. It is quietly ignored.',
    },
    {
      kind: 'write',
      title: 'Build the page your support team needs',
      intro: 'A customer writes: “Where is my ticket?” Support wants to search orders by **email**, and see who, what and which status. When all checks pass, your staff site opens below, and you can click around in it.',
      starter: `
from django.contrib import admin

from gigs.models import Order


# Columns: id, the email of the customer,
#          the title of the event, and the status
# Filter:  by status
# Search:  by the email of the customer
# Fast:    don't ask the database again for each row
admin.site.register(Order)
`,
      answer: `
from django.contrib import admin

from gigs.models import Order


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["id", "customer__email", "event__title", "status"]
    list_filter = ["status"]
    search_fields = ["customer__email"]
    list_select_related = ["customer", "event"]
`,
      hints: ['Replace the last line with a class like `EventAdmin`: `@admin.register(Order)`, then `class OrderAdmin(admin.ModelAdmin):`.', 'From an order to the email of its customer: `"customer__email"`, with two underscores. The title of the event works the same way.', 'Two links are used, so both need to come along: `list_select_related = ["customer", "event"]`.'],
      tips: [[/customer\.email["']/, 'Between quotes, Django uses two underscores, not a dot: `"customer__email"`.'], [/^(?![\s\S]*def (customer|event)_)[\s\S]*["'](customer|event)_(email|title)["']/, 'You need **two** underscores: `"customer__email"`.'], [/(list_filter|search_fields|list_display)\s*=\s*["']/, 'It must be a list, even with one name in it: `["status"]`.'], [/@admin\.register\(Order\)[\s\S]*admin\.site\.register\(Order/, 'Now Order is registered twice, and Django stops. Remove the old last line.']],
      lab: {
        file: 'gigs/admin.py',
        django: true,
        given: { 'config/urls.py': urls },
        demo: `
from django.contrib.auth.models import User

client.force_login(User.objects.get(username="admin"))
page = client.get("/admin/gigs/order/")
print("orders:", page.context["cl"].result_count)
print("columns:", page.context["cl"].list_display)
`,
        site: '/admin/gigs/order/',
      },
      checks: `
from django.contrib.auth.models import User
from django.db import reset_queries

def staff_page(**query):
    client.force_login(User.objects.get(username="admin"))
    answer = client.get("/admin/gigs/order/", query)
    ok(answer.status_code == 200, f"The order page gave a {answer.status_code}. Is Order registered?")
    return answer

@check("Support sees the email, the event and the status")
def _():
    text = staff_page().content.decode()
    ok("chloe@example.com" in text, "I can't see chloe@example.com on the page. Add a column for the email of the customer.")
    ok("Attic Jazz" in text, "I can't see the event “Attic Jazz” on the page. Add a column for it.")
    ok("Cancelled" in text or "cancelled" in text, "I can't see which order is cancelled. Add the status.")

@check("Searching for “chloe@” finds her 2 orders")
def _():
    found = staff_page(q="chloe@").context["cl"].result_count
    ok(found == 2, f"The search gave {found} orders, but Chloe has 2. Which field should it look through?")

@check("You can filter by status")
def _():
    titles = [str(spec.title) for spec in staff_page().context["cl"].filter_specs]
    ok("status" in titles, "There is no filter box for the status yet.")

@check("The page does not ask again for each row")
def _():
    staff_page()
    reset_queries()
    with queries() as q:
        client.get("/admin/gigs/order/")
    ok(len(q) <= 8, f"It asked the database {len(q)} times for 7 orders. Load the links up front with list_select_related.")
`,
      wrong: [
        { code: 'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\n@admin.register(Order)\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ["id", "customer__email", "event__title", "status"]\n    list_filter = ["status"]\n    search_fields = ["customer__email"]\n', why: 'asks for the customer and the event again for each row' },
        { code: 'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\n@admin.register(Order)\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ["id", "customer__email", "event__title", "status"]\n    list_filter = ["status"]\n    search_fields = ["status"]\n    list_select_related = ["customer", "event"]\n', why: 'searches in the wrong field' },
        { code: 'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ["id", "customer__email", "event__title", "status"]\n    list_filter = ["status"]\n    search_fields = ["customer__email"]\n    list_select_related = ["customer", "event"]\n\n\nadmin.site.register(Order)\n', why: 'the class is never connected to the table' },
      ],
      alsoRight: [
        'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ("id", "email", "event", "status")\n    list_filter = ("status",)\n    search_fields = ("customer__email", "customer__name")\n    list_select_related = ("customer", "event")\n\n    def email(self, order):\n        return order.customer.email\n\n\nadmin.site.register(Order, OrderAdmin)\n',
        'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\n@admin.register(Order)\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ["id", "customer__email", "event", "status", "quantity"]\n    list_filter = ["status", "event"]\n    search_fields = ["=customer__email", "customer__email"]\n',
        'from django.contrib import admin\n\nfrom gigs.models import Order\n\n\n@admin.register(Order)\nclass OrderAdmin(admin.ModelAdmin):\n    list_display = ["id", "customer_email", "event_title", "status"]\n    list_filter = ["status"]\n    search_fields = ["customer__email"]\n\n    def get_queryset(self, request):\n        return super().get_queryset(request).select_related("customer", "event")\n\n    @admin.display(description="Email")\n    def customer_email(self, order):\n        return order.customer.email\n\n    @admin.display(description="Event")\n    def event_title(self, order):\n        return order.event.title\n',
      ],
      done: 'Your staff site is open below. Search for `chloe@`, filter by status, then open an order. This is a real Django admin, made by your code.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'The owner of the Blue Room wants to fix the titles of her own events. An agent found a quick way.',
      pr: 'Let venue owners edit their events',
      claim: 'Venue owners can now log in to the admin. Tested: the owner of the Blue Room can edit Folk Night.',
      file: 'gigs/accounts.py',
      diff: `
 from django.contrib.auth.models import User


 def make_venue_login(name, password):
     user = User.objects.create_user(name, password=password)
+    user.is_staff = True
+    user.is_superuser = True
+    user.save()
     return user
`,
      bug: [7],
      found: 'A superuser may do **everything**: read every customer’s email, change every price, delete every order. She only wanted to fix a title.',
      miss: 'That line is not the big problem. Which one gives away much more than was asked for?',
      questions: [
        { ask: 'What can the owner of the Blue Room do after this?', options: [
          { text: 'Edit the events of the Blue Room, nothing else', why: 'Nothing in this code mentions the Blue Room. The test only looked at the one thing that should work.' },
          { text: 'Edit the events of all venues, nothing else', why: 'It goes much further than events. A superuser has no limits at all.' },
          { text: 'See and delete all customers and orders', right: true, why: 'Superusers skip every permission check. One wrong click by a friendly person is enough to lose real orders.' },
        ] },
        { ask: 'What is a good way to give her what she asked for?', options: [
          { text: 'A small page of our own, with only her events on it', right: true, why: 'She works for a venue, not for us. Our view can check that the event belongs to her venue.' },
          { text: 'Remove `is_superuser` and keep `is_staff`', why: 'Safer, but now she sees an empty admin. And with “Can change event” she could edit the events of **all** venues.' },
          { text: 'Keep it, and ask her to be careful', why: 'If her password is stolen, the thief does not have to be careful.' },
        ] },
      ],
      ask: 'Who gets into the admin with this change, and what is the worst thing they could do there?',
    },
  ],
  sources: [
    { label: 'Django 5.2: the admin site', url: 'https://docs.djangoproject.com/en/5.2/ref/contrib/admin/' },
    { label: 'Django 5.2: list_display', url: 'https://docs.djangoproject.com/en/5.2/ref/contrib/admin/#django.contrib.admin.ModelAdmin.list_display' },
    { label: 'Django 5.2: list_select_related', url: 'https://docs.djangoproject.com/en/5.2/ref/contrib/admin/#django.contrib.admin.ModelAdmin.list_select_related' },
    { label: 'Django 5.2: is_staff and is_superuser', url: 'https://docs.djangoproject.com/en/5.2/ref/contrib/auth/#django.contrib.auth.models.User.is_staff' },
    { label: 'Django 6.1 release notes: list_select_related', url: 'https://docs.djangoproject.com/en/6.1/releases/6.1/' },
  ],
} satisfies Lesson;
