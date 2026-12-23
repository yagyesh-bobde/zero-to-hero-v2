"""A tiny stand-in for Celery, made for this course.

Real Celery needs a broker (like Redis) and a worker process, and a browser tab has neither.
This copy keeps the same names, so your code looks like real code. Tasks wait in a list until
the lab runs them, and nothing really waits for a countdown.
"""
import functools
import json

queue = []   # tasks that were sent and have not run yet
log = []     # what happened, in order
registry = {}


class Retry(Exception):
    pass


class MaxRetriesExceededError(Exception):
    pass


class _Request:
    retries = 0
    id = None


class Task:
    def __init__(self, fn, bind=False, name=None, max_retries=3, autoretry_for=(), default_retry_delay=180,
                 retry_backoff=False, **options):
        functools.update_wrapper(self, fn)
        self.fn, self.bind = fn, bind
        self.name = name or f"{fn.__module__}.{fn.__name__}"
        self.max_retries = max_retries
        self.autoretry_for = tuple(autoretry_for)
        self.default_retry_delay = default_retry_delay
        self.retry_backoff = retry_backoff
        self.options = options
        self.request = _Request()
        registry[self.name] = self

    def __call__(self, *args, **kwargs):
        return self.fn(self, *args, **kwargs) if self.bind else self.fn(*args, **kwargs)

    def delay(self, *args, **kwargs):
        return self.apply_async(args, kwargs)

    def delay_on_commit(self, *args, **kwargs):
        """Real Celery adds this to Django projects: send the task after the commit."""
        from django.db import transaction
        transaction.on_commit(lambda: self.delay(*args, **kwargs))

    def apply_async(self, args=(), kwargs=None, countdown=0, task_id=None, **options):
        try:  # real Celery turns arguments into JSON too
            args, kwargs = json.loads(json.dumps([list(args), kwargs or {}]))
        except TypeError as error:
            raise TypeError(f"Task arguments must be plain JSON values like numbers and text. {error}") from None
        message = {"task": self, "args": args, "kwargs": kwargs, "countdown": countdown, "retries": 0,
                   "id": task_id or f"task-{len(log) + 1}"}
        queue.append(message)
        log.append(f"sent {self.name.split('.')[-1]}{tuple(args)}")
        return message

    def retry(self, exc=None, countdown=None, max_retries=None, **options):
        limit = self.max_retries if max_retries is None else max_retries
        if limit is not None and self.request.retries >= limit:
            raise exc or MaxRetriesExceededError(f"{self.name} was tried {self.request.retries + 1} times")
        if countdown is None:
            countdown = 2 ** self.request.retries if self.retry_backoff else self.default_retry_delay
        raise Retry(countdown, exc)


def shared_task(*args, **options):
    if args and callable(args[0]):
        return Task(args[0])
    return lambda fn: Task(fn, **options)


class Celery:
    def __init__(self, *args, **kwargs):
        self.conf = type("Conf", (), {"beat_schedule": {}})()

    task = staticmethod(shared_task)

    def config_from_object(self, *args, **kwargs):
        pass

    def autodiscover_tasks(self, *args, **kwargs):
        pass


def run_one():
    """Take one task from the queue and run it, the way a worker would."""
    message = queue.pop(0)
    task = message["task"]
    short = task.name.split(".")[-1]
    task.request = _Request()
    task.request.retries, task.request.id = message["retries"], message["id"]
    try:
        try:
            result = task(*message["args"], **message["kwargs"])
        except task.autoretry_for as error:
            task.retry(exc=error)
    except Retry as again:
        log.append(f"retry {short} in {again.args[0]}s")
        queue.append({**message, "retries": message["retries"] + 1, "countdown": again.args[0]})
        return None
    except Exception as error:
        log.append(f"failed {short}: {type(error).__name__}: {error}")
        return None
    log.append(f"done {short}")
    return result


def run_all(limit=50):
    """Run tasks until the queue is empty."""
    while queue and limit:
        run_one()
        limit -= 1


def reset():
    queue.clear()
    log.clear()
