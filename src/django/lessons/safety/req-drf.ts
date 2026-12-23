import type { Lesson } from '../../types';

const asAsha = `
from gigs.models import Customer

# Practice only: everybody who comes in is Asha.
def always_asha(get_response):
    def middleware(request):
        request.customer = Customer.objects.get(name="Asha")
        return get_response(request)
    return middleware
`;

export default {
  id: 'req-drf',
  steps: [
    {
      kind: 'watch',
      title: 'The same jobs, already done for you',
      intro: 'You can now build a JSON API in plain Django. Many projects use a package on top, and its code looks quite different. Let’s match the pieces.',
      words: [['DRF', 'Django REST Framework. A popular package for building JSON APIs with Django. You install it yourself, it is not part of Django.'], ['Serializer', 'A class that checks JSON coming in, and turns rows into JSON going out.'], ['Viewset', 'One class that holds all the views for one kind of thing: list, create, read one, change, delete.']],
      scenes: [
        { say: 'Every endpoint has the same jobs. You did each one by hand: read, check, ask who it is, work, answer. DRF has a ready-made part for each.', view: [{ t: 'flow', nodes: [{ name: 'URL', icon: 'globe' }, { name: 'Who?', icon: 'shield' }, { name: 'Check', icon: 'file' }, { name: 'Database', icon: 'db' }], move: { from: 0, to: 3, label: 'POST /orders/' } }] },
        { button: 'Checking and answering', say: 'You wrote a form for the way in, and a dict for the way out. In DRF one **serializer** does both.', view: [{ t: 'compare', sides: [{ title: 'Plain Django', blocks: [{ t: 'code', text: 'form = OrderForm(data)\nform.is_valid()\n\n{"id": order.id,\n "status": order.status}' }] }, { title: 'DRF', blocks: [{ t: 'code', text: 'class OrderSerializer(\n        ModelSerializer):\n    class Meta:\n        model = Order\n        fields = [\n            "id", "status"]' }] }] }] },
        { button: 'Who may come in', say: 'Your `if` at the top of the view becomes a list of **permission** classes. DRF asks each one before the view runs.', view: [{ t: 'compare', sides: [{ title: 'Plain Django', blocks: [{ t: 'code', text: 'if request.customer is None:\n    return JsonResponse(\n        {}, status=401)' }] }, { title: 'DRF', blocks: [{ t: 'code', text: 'permission_classes = [\n    IsAuthenticated]\n ' }] }] }] },
        { button: 'The views', say: 'Your class had a `get` for the list and a `post` to create. A **viewset** has those, and also read one, change and delete. You may not see them in the code, but they are there.', view: [{ t: 'compare', sides: [{ title: 'Plain Django', blocks: [{ t: 'code', text: 'class OrderList(View):\n    def get(self, request):\n        ...\n    def post(self, request):\n        ...' }] }, { title: 'DRF', blocks: [{ t: 'code', text: 'class OrderViewSet(\n        ModelViewSet):\n    serializer_class = (\n        OrderSerializer)\n ' }] }] }] },
        { button: 'The URLs', say: 'And a **router** makes all the URLs for a viewset. One line, instead of a `path()` for each.', view: [{ t: 'compare', sides: [{ title: 'Plain Django', blocks: [{ t: 'code', text: 'path("orders/", ...)\npath("orders/<int:pk>/", ...)' }] }, { title: 'DRF', blocks: [{ t: 'code', text: 'router.register(\n    "orders", OrderViewSet)' }] }] }] },
      ],
      moral: 'DRF has nothing magic in it. It does the jobs you already know. The price for less code: **more happens that you can’t see on the page.**',
    },
    {
      kind: 'code',
      title: 'Read a real DRF endpoint',
      intro: 'This is for reading only. DRF is not installed in the lab on this page. In a real project, these parts live in several files.',
      file: 'gigs/api.py',
      code: `
class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["id", "event", "quantity", "status"]
        read_only_fields = ["status"]


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(
            customer=self.request.user)

    def perform_create(self, serializer):
        serializer.save(customer=self.request.user)


router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")
`,
      stops: [
        { line: [1, 4], say: 'The serializer reads the model and makes a check for each field in the list. The same list decides what goes **out**. A field that is not in here is never shown. (Extra rules, like “at most 10 tickets”, would go in here too. We left them out.)', show: '{"id": 1, "event": 1, "quantity": 2, "status": "paid"}' },
        { line: 5, say: 'People may see the status, but not set it. If they send `"status": "paid"`, DRF ignores it. That closes the hole from the last lesson.' },
        { line: [8, 9], say: '`ModelViewSet` brings six actions: list, create, read one, two ways to change, and delete. You see none of them here. When you review, ask about each one. Should a customer really be able to delete a paid order?' },
        { line: 10, say: 'Only people who are logged in. This asks “who are you?”. It does **not** ask “is this your order?”.' },
        { line: [12, 14], say: 'This is the line that keeps people apart. Every action starts from these rows. If Ben asks for Asha’s order, it is not in here, so he gets a 404. (We pretend that `request.user` is the customer.)' },
        { line: [16, 17], say: 'Runs when a new order gets saved. The customer comes from the login, not from the body.' },
        { line: [20, 21], say: 'The router makes the URLs for the list and for a single order. `basename` is the first part of their names, like `order-list`.' },
      ],
      more: [
        { title: 'All the URLs this makes', text: 'Two addresses, six actions. `<id>` is the number of an order.', lang: 'text', code: 'GET    /orders/       list\nPOST   /orders/       create\nGET    /orders/<id>/  read one\nPUT    /orders/<id>/  change all fields\nPATCH  /orders/<id>/  change some fields\nDELETE /orders/<id>/  delete' },
        { title: 'You will also meet APIView', text: '`APIView` is closer to what you know. It is a class-based view with `get` and `post` methods. DRF adds the login, the permissions and the JSON. You write the rest yourself, and give back `Response(data)`.', code: 'class OrderCountV1(APIView):\n    permission_classes = [permissions.IsAuthenticated]\n\n    def get(self, request):\n        mine = Order.objects.filter(customer=request.user)\n        return Response({"count": mine.count()})' },
        { title: 'Should my project use it?', text: 'Look at what is there. If the project has DRF, use it, so all endpoints work alike. If it has a small base class for JSON views, like you built earlier, then stay with that. Mixing both means two ways to log in and two shapes of errors. DRF pays off when you have many endpoints that all list, create and change rows.' },
      ],
    },
    {
      kind: 'guess',
      title: 'Read the invisible parts',
      questions: [
        { ask: 'Asha has a pending order. The app sends `PATCH /orders/9/` with `{"status": "paid"}`. The serializer is the one you just read. What happens?', options: [
          { text: 'The order is paid now', why: 'That would be the hole from the last lesson. The line `read_only_fields` closes it.' },
          { text: 'Nothing changes, and there is no error', right: true, why: 'DRF ignores read-only fields in the input. It is safe, but quiet. The answer still shows `pending`.' },
          { text: 'She gets a 400, status is not allowed', why: 'You might expect that. But DRF drops read-only fields without a word.' },
        ] },
        { ask: 'A viewset has no `permission_classes`, and the settings say nothing about it either. Who can use it?', options: [
          { text: 'Everybody on the internet', right: true, why: 'Without a setting, DRF allows everyone. Many projects change that default in the settings. Look there before you relax.' },
          { text: 'Nobody, until you add a permission', why: 'That would be a safe default. But it is not the one DRF has.' },
          { text: 'Everybody who is logged in', why: 'Only with `IsAuthenticated`, on the class or in the settings.' },
        ] },
        { ask: 'A serializer says `fields = "__all__"`. Next month somebody adds `staff_note` to the Order model. What happens?', options: [
          { text: 'Nothing, new fields must be added by hand', why: 'That is how it works when you write a list. `"__all__"` is not a list, it means “whatever is there”.' },
          { text: 'It crashes until somebody updates the serializer', why: 'A crash would be better, because you would notice it.' },
          { text: 'Customers can read the staff notes', right: true, why: 'And they can write them. The PR that adds the field does not even touch the API. So write the list of fields yourself.' },
        ] },
      ],
    },
    {
      kind: 'fill',
      title: 'Now do by hand what DRF did',
      intro: 'This is the same endpoint in plain Django, and this one really runs. The comments say which DRF part each piece stands for. You are Asha.',
      template: `
import json
from django.http import JsonResponse
from django.views import View
from gigs.forms import OrderForm
from gigs.models import Order

def to_dict(order):  # the serializer, going out
    return {"id": order.id, "event": order.event_id,
            "quantity": order.quantity, "status": order.status}


class OrderList(View):
    def get(self, request):  # list, with get_queryset
        mine = Order.objects.filter({{1}})
        rows = [{{2}} for o in mine.order_by("id")]
        return JsonResponse({"orders": rows})

    def post(self, request):  # create
        form = OrderForm(json.loads(request.body))
        if not form.is_valid():  # the serializer, coming in
            bad = {"errors": form.errors.get_json_data()}
            return JsonResponse(bad, status={{3}})
        order = Order.objects.create(  # perform_create
            customer={{4}}, **form.cleaned_data)
        return JsonResponse(to_dict(order), status=201)
`,
      gaps: [
        { answer: 'customer=request.customer', hint: 'Only the orders of the person who asks. Write it like in `filter(...)`: field, equals sign, value.', wrong: 'status="paid"', tips: [[/^request\.customer$/, '`filter` needs to know which field: `customer=...`.'], [/==/, 'One equals sign here. It is a named argument, not a comparison.'], [/request\.user/, 'In this project the login gives you `request.customer`.']] },
        { answer: 'to_dict(o)', hint: 'JSON can’t hold an Order object. Which function above turns one into a dict?', wrong: 'o', tips: [[/^o$/, 'That is the whole Order object. `JsonResponse` can’t turn it into JSON.'], [/^to_dict$/, 'Call it, and give it `o`.'], [/order\b/, 'In this loop each order is called `o`.']] },
        { answer: '400', hint: 'The data that came in is not right. Whose mistake is that?', wrong: '500', tips: [[/^5/, 'A 5xx says our server broke. Here the request was wrong.'], [/^20/, 'That tells the app that all went well.']] },
        { answer: 'request.customer', hint: 'It comes from the login. Never from the body.', wrong: 'json.loads(request.body).get("customer")', tips: [[/body|data/, 'Then people can order in somebody else’s name.'], [/request\.user/, 'In this project the login gives you `request.customer`.']] },
      ],
      lab: {
        file: 'gigs/views.py',
        django: true,
        given: {
          'gigs/forms.py': `
from django import forms
from gigs.models import Event

class OrderForm(forms.Form):
    # Turns an id into an event. Only shows on sale.
    event = forms.ModelChoiceField(
        Event.objects.filter(is_published=True))
    quantity = forms.IntegerField(min_value=1, max_value=10)
`,
          'config/urls.py': `
from django.urls import path
from gigs.views import OrderList

urlpatterns = [path("orders/", OrderList.as_view())]
`,
        },
        hidden: { 'gigs/middleware.py': asAsha },
        settings: "{'MIDDLEWARE': [*MIDDLEWARE, 'gigs.middleware.always_asha']}",
        demo: `
def send(body):
    return client.post("/orders/", body, content_type="application/json")

show(send({"event": 3, "quantity": 2, "status": "paid"}), "POST /orders/")
show(send({"event": 5, "quantity": 0}), "POST with bad data")
show(client.get("/orders/"), "GET /orders/")
`,
      },
      checks: `
def send(**body):
    return client.post("/orders/", body, content_type="application/json")

@check("Asha sees her two orders, and nobody else’s")
def _():
    orders = client.get("/orders/").json()["orders"]
    eq([o["id"] for o in orders], [1, 2])
    eq(orders[0], {"id": 1, "event": 1, "quantity": 2, "status": "paid"})

@check("A new order belongs to Asha")
def _():
    response = send(event=3, quantity=2)
    eq(response.status_code, 201)
    eq(Order.objects.get(pk=response.json()["id"]).customer.name, "Asha")

@check("Nobody can order for Ben, or start with a paid order")
def _():
    response = send(event=3, quantity=2, status="paid", customer=2)
    order = Order.objects.get(pk=response.json()["id"])
    eq((order.customer.name, order.status), ("Asha", "pending"))

@check("0 tickets, or a show that is not on sale, gives 400")
def _():
    eq(send(event=3, quantity=0).status_code, 400)
    eq(send(event=5, quantity=1).status_code, 400)
`,
      done: 'About 25 lines here, about 20 in DRF. The plain version has two actions, and you can see both. DRF gives you six. Now you can read either one. One check is left out here to keep it short: broken JSON still gives a 500.',
    },
    {
      kind: 'review',
      title: 'Would you merge this?',
      intro: 'An agent tidied up the viewset you read before. The tests still pass: they log in as Asha, make an order, and find it in the list.',
      pr: 'Simplify OrderViewSet',
      claim: 'Uses the standard `queryset` attribute, like the examples in the DRF docs. Login is still required.',
      file: 'gigs/api.py',
      diff: `
 class OrderViewSet(viewsets.ModelViewSet):
     serializer_class = OrderSerializer
     permission_classes = [permissions.IsAuthenticated]
-
-    def get_queryset(self):
-        return Order.objects.filter(
-            customer=self.request.user)
+    queryset = Order.objects.all()
 
     def perform_create(self, serializer):
         serializer.save(customer=self.request.user)
`,
      bug: [5, 6, 7, 8],
      found: 'The filter on the customer is gone. Now all six actions work on **everybody’s** orders.',
      miss: 'That line did not get worse. Which rows can each action reach now?',
      questions: [
        { ask: 'Ben is logged in. What can he do now?', options: [
          { text: 'See all orders, and also change and delete them', right: true, why: 'One line opened it all. `DELETE /orders/1/` removes Asha’s order, and the code never says the word “delete”.' },
          { text: 'See all orders, but change only his own', why: 'Reading and changing start from the same rows. If he can see it, he can change it.' },
          { text: 'Only his own, because of IsAuthenticated', why: '`IsAuthenticated` checks that somebody is logged in. Ben is. It never looks at the order.' },
        ] },
        { ask: 'Which test would have caught it?', options: [
          { text: 'One that asks for the list without a login', why: 'That still gives an error, as it should. The hole is for people who **are** logged in.' },
          { text: 'One that makes two orders for Asha', why: 'With only one customer, “all orders” and “her orders” are the same thing.' },
          { text: 'One where Ben asks for Asha’s order', right: true, why: 'It should give 404. For every endpoint with private data, write one test with **two** people.' },
        ] },
      ],
      ask: 'Which rows can this viewset reach, for each of its six actions, and who says so?',
    },
  ],
  simulated: 'Django REST Framework is not installed on this page, so its code is only for reading. The exercise is the same endpoint in plain Django, and that one really runs.',
  sources: [
    { label: 'DRF: ModelViewSet', url: 'https://www.django-rest-framework.org/api-guide/viewsets/#modelviewset' },
    { label: 'DRF: read-only fields and “__all__”', url: 'https://www.django-rest-framework.org/api-guide/serializers/#specifying-which-fields-to-include' },
    { label: 'DRF: what happens with no permission set', url: 'https://www.django-rest-framework.org/api-guide/permissions/#setting-the-permission-policy' },
    { label: 'DRF: only the rows of the current user', url: 'https://www.django-rest-framework.org/api-guide/filtering/#filtering-against-the-current-user' },
    { label: 'DRF: routers', url: 'https://www.django-rest-framework.org/api-guide/routers/' },
  ],
} satisfies Lesson;
