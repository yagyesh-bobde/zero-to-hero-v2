"""The practice lab. It runs in Pyodide (Python in the browser) and in `npm test`.

One call to `run()` = one fresh start: new files, a new copy of the database, empty cache and queue.
Then it imports the learner's file, runs a small demo to have something to show, and runs the checks.

What is real: Python, Django, SQLite. What is changed, because a browser tab has no threads:
- waiting (`time.sleep`, `asyncio.sleep`) moves a pretend clock, so nothing really waits
- `sync_to_async` and `async_to_sync` run in place instead of in another thread
- `select_for_update` leaves a note in the SQL, because SQLite has no row locks
"""
import ast
import asyncio
import contextlib
import importlib
import importlib.machinery
import inspect
import io
import json
import linecache
import logging
import os
import re
import shutil
import sys
import textwrap
import time
import traceback
import types
from asyncio import events

LAB, WORK = "/lab", "/work"
LIMIT_SECONDS = 4.0
MAX_OUTPUT = 12000
MAX_TRACE = 400
sys.dont_write_bytecode = True
real_monotonic, real_time, real_perf = time.monotonic, time.time, time.perf_counter


class State:
    limit = LIMIT_SECONDS
    django = False
    with_django = False
    skew = 0.0          # how far the pretend clock has moved
    deadline = None
    trace = None        # list while recording
    trace_file = None
    panels = []
    module = None
    browser = None
    before_state = None


class LabTimeout(BaseException):
    """BaseException, so a learner's `except Exception` cannot swallow it."""


class CheckFailed(AssertionError):
    pass


# ---------- a clock that never really waits ----------

def _sleep(seconds):
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    State.skew += seconds


time.sleep = _sleep
time.time = lambda: real_time() + State.skew
time.monotonic = lambda: real_monotonic() + State.skew
time.perf_counter = lambda: real_perf() + State.skew


class LabLoop(asyncio.BaseEventLoop):
    """A real asyncio loop, minus sockets and threads."""

    def __init__(self):
        super().__init__()
        self._selector = self
        self._clock_resolution = 1e-6

    def time(self):
        return State.skew

    def select(self, timeout):
        if timeout is None:
            raise RuntimeError("Every task is waiting and nothing will ever wake them up.")
        State.skew += max(timeout, 0)
        return []

    def _process_events(self, event_list):
        pass

    def _write_to_self(self):
        pass

    def close(self):
        self._selector = None
        super().close()

    def run_in_executor(self, executor, func, *args):
        future = self.create_future()
        with paused_loop():
            try:
                future.set_result(func(*args))
            except Exception as error:
                future.set_exception(error)
        return future


@contextlib.contextmanager
def paused_loop():
    running = events._get_running_loop()
    events._set_running_loop(None)
    try:
        yield
    finally:
        events._set_running_loop(running)


def lab_run(main, *, debug=None, loop_factory=None):
    if events._get_running_loop() is not None:
        if inspect.iscoroutine(main):
            main.close()
        raise RuntimeError("asyncio.run() cannot be called from a running event loop")
    loop = LabLoop()
    try:
        if not inspect.iscoroutine(main):
            if not inspect.isawaitable(main):
                raise ValueError(f"a coroutine was expected, got {main!r}")
            awaitable = main

            async def wrap():
                return await awaitable
            main = wrap()
        return loop.run_until_complete(main)
    finally:
        left = asyncio.all_tasks(loop)
        for task in left:
            task.cancel()
        if left:
            loop.run_until_complete(asyncio.gather(*left, return_exceptions=True))
        loop.close()


asyncio.run = lab_run


# ---------- stop endless loops, and record steps ----------

TOOL = 3
_watched = set()


def _on_jump(code, *_where):
    """Also covers a loop that sits on one line, like `while True: pass`."""
    if State.deadline is not None and real_monotonic() > State.deadline:
        State.deadline = None
        raise LabTimeout()


def _on_line(code, line):
    _on_jump(code)
    if State.trace is not None and code.co_filename == State.trace_file and len(State.trace) < MAX_TRACE:
        frame = sys._getframe(1)
        State.trace.append({"line": line, "vars": _snapshot(frame), "fn": code.co_name})
    return None


def _snapshot(frame):
    names = {}
    scope = frame.f_locals
    for name, value in list(scope.items()):
        if name.startswith("_") or isinstance(value, (types.ModuleType, type, types.FunctionType)):
            continue
        try:
            text = repr(value)
        except Exception:
            text = f"<{type(value).__name__}>"
        names[name] = text if len(text) < 90 else text[:87] + "..."
    return names


def watch(code):
    if not hasattr(sys, "monitoring") or code in _watched:
        return
    _watched.add(code)
    sys.monitoring.set_local_events(TOOL, code, WATCHED)
    for const in code.co_consts:
        if isinstance(const, types.CodeType):
            watch(const)


if hasattr(sys, "monitoring"):
    sys.monitoring.use_tool_id(TOOL, "lab")
    _events = sys.monitoring.events
    WATCHED = _events.LINE | _events.JUMP | _events.BRANCH | _events.PY_START
    sys.monitoring.register_callback(TOOL, _events.LINE, _on_line)
    for _event in (_events.JUMP, _events.BRANCH, _events.PY_START):
        sys.monitoring.register_callback(TOOL, _event, _on_jump)


class WorkLoader(importlib.machinery.SourceFileLoader):
    def source_to_code(self, data, path, *, _optimize=-1):
        code = super().source_to_code(data, path, _optimize=_optimize)
        watch(code)
        return code


def _work_hook(path):
    if not path.startswith(WORK):
        raise ImportError
    return importlib.machinery.FileFinder(path, (WorkLoader, [".py"]))


sys.path_hooks.insert(0, _work_hook)
sys.path[:0] = [WORK, LAB]
os.makedirs(WORK, exist_ok=True)


# ---------- Django ----------

def start_django():
    """Set Django up once. Later runs only copy the database back."""
    if State.django:
        return
    events._set_running_loop(None)
    os.environ["DJANGO_SETTINGS_MODULE"] = "config.settings"
    import django
    django.setup()
    for name in ("config", "gigs", "shop"):
        package = importlib.import_module(name)
        package.__path__.insert(0, f"{WORK}/{name}")

    import asgiref.sync as sync
    from django.apps import apps
    from django.contrib import admin
    from django.db import connection
    from django.db.models import signals
    from django.db.models.sql.compiler import SQLCompiler
    from django.core.signals import request_started
    from django.db.transaction import TransactionManagementError
    from django.test.utils import setup_test_environment

    async def run_in_place(self, *args, **kwargs):
        await asyncio.sleep(0)
        with paused_loop():
            return self.func(*args, **kwargs)

    def run_loop(self, *args, **kwargs):
        if events._get_running_loop() is not None:
            raise RuntimeError("You cannot use AsyncToSync in the same thread as an async event loop - "
                               "just await the async function directly.")
        return lab_run(self.awaitable(*args, **kwargs))

    sync.SyncToAsync.__call__ = run_in_place
    sync.AsyncToSync.__call__ = run_loop

    plain_as_sql = SQLCompiler.as_sql

    def as_sql(self, *args, **kwargs):
        sql, params = plain_as_sql(self, *args, **kwargs)
        if self.query.select_for_update:
            if self.connection.get_autocommit():
                raise TransactionManagementError("select_for_update cannot be used outside of a transaction.")
            sql += " /* FOR UPDATE */"
        return sql, params

    SQLCompiler.as_sql = as_sql

    setup_test_environment(debug=True)
    connection.force_debug_cursor = True
    # Django empties its list of queries when a request starts. The lab shows that list, so it must stay.
    # assertNumQueries puts the cleaner back when it ends, so give it one that does nothing.
    request_started.disconnect(django.db.reset_queries)
    django.test.utils.reset_queries = lambda **kwargs: None
    # The "Not Found: /x/" lines would land in the browser console, next to real problems.
    logging.getLogger("django").handlers[:] = [logging.NullHandler()]
    connection.ensure_connection()
    with connection.schema_editor() as editor:
        for model in apps.get_models():
            if model._meta.managed and not model._meta.proxy:
                editor.create_model(model)
    from django.contrib.auth.models import User
    from gigs.seed import seed
    seed()
    User.objects.create_superuser("admin", "admin@example.com", "admin")
    State.base_db = _copy_db()
    State.admin_registry = dict(admin.site._registry)
    State.signals = {
        name: list(getattr(signals, name).receivers)
        for name in ("pre_save", "post_save", "pre_delete", "post_delete", "m2m_changed", "pre_init", "post_init")
    }
    State.django = True


def _copy_db():
    import sqlite3
    from django.db import connection
    copy = sqlite3.connect(":memory:", check_same_thread=False)
    connection.connection.backup(copy)
    return copy


def _load_db(copy):
    from django.db import connection
    connection.ensure_connection()
    raw = connection.connection
    if raw.in_transaction:
        raw.rollback()
    connection.in_atomic_block = False
    connection.savepoint_ids = []
    connection.atomic_blocks = []
    connection.run_on_commit = []
    connection.needs_rollback = False
    connection.commit_on_exit = True
    connection.closed_in_transaction = False
    connection.autocommit = True
    connection.execute_wrappers = []
    copy.backup(raw)
    raw.execute("PRAGMA foreign_keys = ON")


def _forget_shop():
    from django.apps import apps
    apps.all_models["shop"].clear()
    apps.get_app_config("shop").models = apps.all_models["shop"]
    apps.clear_cache()


def _reset_django():
    from django.contrib import admin
    from django.contrib.contenttypes.models import ContentType
    from django.core import mail
    from django.core.cache import cache
    from django.db.models import signals
    from django.urls import clear_url_caches
    _forget_shop()
    admin.site._registry = dict(State.admin_registry)
    for name, receivers in State.signals.items():
        signal = getattr(signals, name)
        signal.receivers = list(receivers)
        signal.sender_receivers_cache.clear()
    clear_url_caches()
    ContentType.objects.clear_cache()
    cache.clear()
    mail.outbox = []
    _load_db(State.base_db)


def _make_shop_tables():
    from django.apps import apps
    from django.db import connection
    models = [m for m in apps.get_app_config("shop").get_models() if m._meta.managed and not m._meta.proxy]
    if models:
        with connection.schema_editor() as editor:
            for model in models:
                editor.create_model(model)


# ---------- migrations ----------

class MissingDefault(Exception):
    pass


def _questioner():
    from django.db.migrations.questioner import MigrationQuestioner

    class Questioner(MigrationQuestioner):
        def ask_not_null_addition(self, field_name, model_name):
            raise MissingDefault(
                f"It is impossible to add a non-nullable field '{field_name}' to {model_name} without specifying a "
                "default. The table already has rows, and the database needs to know what to put there.")

        def ask_not_null_alteration(self, field_name, model_name):
            from django.db.models import NOT_PROVIDED
            return NOT_PROVIDED

        def ask_auto_now_add_addition(self, field_name, model_name):
            return self.ask_not_null_addition(field_name, model_name)

    return Questioner({"ask_initial": True})


def make_migrations():
    """What `python manage.py makemigrations shop` would write. Returns Migration objects."""
    from django.apps import apps
    from django.db.migrations.autodetector import MigrationAutodetector
    from django.db.migrations.graph import MigrationGraph
    from django.db.migrations.state import ProjectState
    before = State.before_state or ProjectState()
    graph = MigrationGraph()
    if State.before_state:
        graph.add_node(("shop", "0001_initial"), None)
    found = MigrationAutodetector(before, ProjectState.from_apps(apps), _questioner())
    changes = found.changes(graph=graph, trim_to_apps={"shop"}, convert_apps={"shop"})
    return changes.get("shop", [])


def migration_text(migration):
    from django.db.migrations.writer import MigrationWriter
    text = MigrationWriter(migration, include_header=False).as_string()
    return text.strip() + "\n"


def migration_sql(migration):
    from django.db import connection
    from django.db.migrations.state import ProjectState
    state = State.before_state.clone() if State.before_state else ProjectState()
    with connection.schema_editor(collect_sql=True, atomic=migration.atomic) as editor:
        migration.apply(state, editor, collect_sql=True)
    return "\n".join(editor.collected_sql).replace('"', "")


def apply_migration(migration=None):
    """Really run a migration on the practice database. No argument = the one in the learner's file."""
    from django.db import connection
    from django.db.migrations.state import ProjectState
    if migration is None:
        migration = State.module.Migration(State.module.__name__.split(".")[-1], "shop")
    state = State.before_state.clone() if State.before_state else ProjectState()
    with connection.schema_editor(atomic=migration.atomic) as editor:
        return migration.apply(state, editor)


# ---------- things to show ----------

def _cell(value):
    from datetime import datetime
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M")
    if isinstance(value, (dict, list)):
        return json.dumps(value, default=str)
    return str(value)


def _short(text, size=60):
    return text if len(text) <= size else text[: size - 1] + "…"


def show(thing, title=None):
    """Show a value in the results panel: a table for rows, a card for a response, text for the rest."""
    if State.django:
        from django.db.models import Model, QuerySet
        from django.http import HttpResponseBase
        if isinstance(thing, HttpResponseBase):
            return _show_response(thing, title)
        rows = list(thing) if isinstance(thing, (QuerySet, list, tuple)) else None
        if isinstance(thing, Model):
            rows = [thing]
        if rows is not None and all(isinstance(row, Model) for row in rows) and (rows or isinstance(thing, QuerySet)):
            model = type(rows[0]) if rows else thing.model
            hidden = {"extras", "payload"}
            fields = [f.attname for f in model._meta.concrete_fields if f.name not in hidden]
            extra = [k for k in rows[0].__dict__ if k not in fields and k not in hidden and k[0] != "_"] if rows else []
            cols = fields + extra
            _table(title or model.__name__, cols, [[_cell(getattr(r, c)) for c in cols] for r in rows])
            return
        if rows is not None and rows and isinstance(rows[0], dict):
            thing = rows
        elif isinstance(thing, QuerySet):
            thing = rows
    if isinstance(thing, (list, tuple)) and thing and all(isinstance(row, dict) for row in thing):
        cols = list(dict.fromkeys(key for row in thing for key in row))
        _table(title or "rows", cols, [[_cell(row.get(c, "")) for c in cols] for row in thing])
        return
    print(f"{title}: {thing}" if title else thing)


def _table(title, cols, rows):
    State.panels.append({"type": "table", "title": title, "cols": cols,
                         "rows": [[_short(c) for c in row] for row in rows[:30]], "more": max(0, len(rows) - 30)})


def _show_response(response, title):
    body = b"".join(response.streaming_content) if response.streaming else response.content
    text = body.decode("utf-8", "replace")
    if "json" in response.headers.get("Content-Type", ""):
        with contextlib.suppress(ValueError):
            text = json.dumps(json.loads(text), indent=2)
    keep = {k: v for k, v in response.headers.items()
            if k not in ("X-Frame-Options", "Content-Length", "X-Content-Type-Options", "Referrer-Policy",
                         "Cross-Origin-Opener-Policy", "Vary")}
    State.panels.append({"type": "http", "title": title or "Response", "status": response.status_code,
                         "reason": response.reason_phrase, "headers": keep, "body": _short(text, 3000)})


# ---------- SQL ----------

class Queries:
    """The SQL that ran inside a `with queries() as q:` block."""

    def __init__(self):
        self.all = []

    @property
    def sql(self):
        return [q for q in self.all if not re.match(r"(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE)", q)]

    def __len__(self):
        return len(self.sql)


@contextlib.contextmanager
def queries():
    from django.db import connection
    start = len(connection.queries_log)
    found = Queries()
    try:
        yield found
    finally:
        found.all = [q["sql"] for q in list(connection.queries_log)[start:]]


def _tidy_sql(sql):
    import sqlparse
    sql = sql.replace('"', "")
    match = re.match(r"SELECT (DISTINCT )?((?:\w+\.\w+(?: AS \w+)?, ){3,}\w+\.\w+(?: AS \w+)?)( FROM .*|, .*)$", sql, re.S)
    short = sql
    if match:
        count = match[2].count(",") + 1
        short = f"SELECT {match[1] or ''}… {count} columns{match[3]}"

    def pretty(text):
        text = sqlparse.format(text, reindent=True, keyword_case="upper")
        return re.sub(r"(?m)^/\* FOR", "/* FOR", text).strip()
    return {"sql": pretty(short), "full": pretty(sql)}


# ---------- plain words for errors ----------

def _plain(error, source):
    name, text = type(error).__name__, str(error)
    if isinstance(error, LabTimeout):
        return "Your code ran for too long, so the lab stopped it. Look for a loop that never ends."
    if isinstance(error, RecursionError):
        return "A function kept calling itself and never stopped."
    if isinstance(error, IndentationError):
        return ("The spaces at the start of a line are off. In Python, spaces do the job that { } does in JS. "
                "Use 4 spaces for each level.")
    if isinstance(error, SyntaxError):
        line = (error.text or "").strip()
        if "expected ':'" in text:
            return "This line needs a colon (:) at the end. The colon opens a block, like { in JS."
        if "never closed" in text or "unmatched" in text:
            return f"A bracket is not matched. Python says: {text}."
        if re.search(r"===|!==|&&|\|\||=>|\b(const|let|function|var)\b", line):
            return "That looks like JS. Python uses == and !=, and, or, not, and def."
        if "unterminated string" in text:
            return "A piece of text is missing its closing quote."
        if "Maybe you meant '=='" in text or "cannot assign" in text:
            return "One = stores a value. To compare two values, use ==."
        return f"Python can't read this line. It says: {text}."
    if isinstance(error, NameError):
        missing = getattr(error, "name", "") or ""
        js = {"true": "Python writes True with a capital T.", "false": "Python writes False with a capital F.",
              "null": "Python calls it None.", "undefined": "Python has no undefined. It uses None.",
              "console": "Python uses print(...) instead of console.log(...).", "JSON": "In Python, use json.loads and json.dumps.",
              "this": "Python uses self."}
        if missing in js:
            return js[missing]
        if isinstance(error, UnboundLocalError):
            return f"{missing} is used before it gets a value inside this function."
        return f"Python doesn't know the name {missing}. Check the spelling, or import it at the top."
    if isinstance(error, ModuleNotFoundError):
        return f"Python can't find a module called {error.name}. Check the import line."
    if isinstance(error, ImportError):
        return f"The import failed: {text}."
    if name == "FieldError":
        return f"Django doesn't know that field. {text}"
    if name == "SynchronousOnlyOperation":
        return "You used the normal database API inside async code. Use the a-version (like aget) or sync_to_async."
    if name == "DoesNotExist":
        return f"get() found no row. {text}"
    if name == "MultipleObjectsReturned":
        return f"get() wants exactly one row, but found more. {text}"
    if name == "IntegrityError":
        return f"The database said no, because a rule was broken: {text}."
    if name == "NoReverseMatch" or name == "Resolver404" or name == "Http404":
        return f"No URL matched. {text}"
    if name == "TransactionManagementError":
        return text
    if isinstance(error, AttributeError):
        attr = getattr(error, "name", None)
        js = {"push": "Python lists use append(...).", "length": "Python counts with len(...).",
              "map": "Use a comprehension: [f(x) for x in items].", "includes": "Python uses the word in: x in items.",
              "toUpperCase": "Python calls it upper().", "toLowerCase": "Python calls it lower().", "log": "Python uses print(...)."}
        if attr in js:
            return js[attr]
        if "'NoneType'" in text:
            return f"You used .{attr} on None. Something gave you back nothing."
        if "'dict' object" in text:
            return f"A dict is read with square brackets: thing[\"{attr}\"]. The dot does not work like in JS."
        return text[:1].upper() + text[1:] + "."
    if isinstance(error, KeyError):
        return f"The dict has no key {text}. JS would give undefined, but Python stops with a KeyError."
    if isinstance(error, IndexError):
        return "You asked for a place in the list that does not exist."
    if isinstance(error, TypeError):
        if "missing" in text and "argument" in text:
            return f"A function was called without something it needs: {text}."
        if "can only concatenate str" in text or "unsupported operand" in text:
            return f"Python won't mix these types for you: {text}. JS would guess; Python asks you to be clear."
        return f"Wrong type or wrong arguments: {text}."
    if isinstance(error, AssertionError):
        return text or "An assert was False."
    return f"{name}: {text}" if text else name


def _describe(error, source, main):
    path = f"{WORK}/{main}"
    line, where = None, None
    if isinstance(error, SyntaxError):
        line, where = error.lineno, error.filename
    else:
        for frame in traceback.extract_tb(error.__traceback__):
            if frame.filename.startswith(WORK):
                line, where = frame.lineno, frame.filename
        for frame in reversed(traceback.extract_tb(error.__traceback__)):
            if frame.filename == path:
                line, where = frame.lineno, path
                break
    lines = traceback.format_exception(type(error), error, error.__traceback__)
    text = "".join(part for part in lines if "harness.py" not in part and 'File "<exec>"' not in part)
    kind = "Timeout" if isinstance(error, LabTimeout) else type(error).__name__
    return {"kind": kind, "message": str(error), "plain": _plain(error, source),
            "line": line if where == path else None,
            "traceback": text.replace(WORK + "/", "").replace(LAB + "/", "")[-6000:] if kind != "Timeout" else ""}


# ---------- checks ----------

def _brief(value):
    text = repr(value)
    return text if len(text) <= 160 else text[:157] + "..."


def eq(got, want, hint=None):
    if got != want:
        raise CheckFailed((hint + " " if hint else "") + f"Got {_brief(got)}, but wanted {_brief(want)}.")


def ok(condition, message):
    if not condition:
        raise CheckFailed(message)


def fail(message):
    raise CheckFailed(message)


def raises(kind, action, message=None):
    try:
        action()
    except kind as error:
        return error
    except Exception as error:
        raise CheckFailed(f"Wanted {kind.__name__}, but got {type(error).__name__}: {error}.") from None
    raise CheckFailed(message or f"Wanted a {kind.__name__}, but no error came.")


def need(name):
    if not hasattr(State.module, name):
        raise CheckFailed(f"I can't find {name}. Keep that exact name, so the checks can use it.")
    return getattr(State.module, name)


@contextlib.contextmanager
def printed():
    """Catch what gets printed inside the block. Read it with .getvalue()."""
    spot = io.StringIO()
    with contextlib.redirect_stdout(spot):
        yield spot


def uses(name):
    """Is this name used in the code? Comments and text do not count."""
    for node in ast.walk(ast.parse(State.source)):
        if isinstance(node, ast.Name) and node.id == name or isinstance(node, ast.Attribute) and node.attr == name:
            return True
        if isinstance(node, ast.keyword) and node.arg == name:
            return True
    return False


def run_tests(module=None):
    """Run the TestCase classes in the learner's file. Returns .ran, .ok and .problems."""
    import unittest
    module = module or State.module
    suite = unittest.TestSuite()
    for value in vars(module).values():
        if isinstance(value, type) and issubclass(value, unittest.TestCase) and value.__module__ == module.__name__:
            suite.addTests(unittest.defaultTestLoader.loadTestsFromTestCase(value))
    log = io.StringIO()
    result = unittest.TextTestRunner(stream=log, verbosity=2).run(suite)
    problems = [(test.id().split(".")[-1], text.strip().splitlines()[-1]) for test, text in result.failures + result.errors]
    return types.SimpleNamespace(ran=result.testsRun, ok=result.wasSuccessful(), problems=problems, log=log.getvalue())


def _run_checks(source, spec, scope):
    found = []

    def check(label):
        def add(fn):
            found.append((label, fn))
            return fn
        return add

    scope["check"] = check
    exec(compile(textwrap.dedent(source), "/lab/checks.py", "exec"), scope)
    results = []
    for label, fn in found:
        _fresh_check(scope)
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                answer = fn()
                if inspect.iscoroutine(answer):
                    lab_run(answer)
            results.append({"label": label, "ok": True, "message": ""})
        except CheckFailed as error:
            results.append({"label": label, "ok": False, "message": str(error)})
        except LabTimeout as error:
            results.append({"label": label, "ok": False, "message": _plain(error, "")})
            break
        except SystemExit:
            results.append({"label": label, "ok": False, "message": "Your code asked Python to exit."})
        except Exception as error:
            info = _describe(error, State.source, spec["main"])
            at = f" (line {info['line']})" if info["line"] else ""
            results.append({"label": label, "ok": False, "message": f"{info['plain']}{at}"})
    return results


def _fresh_check(scope):
    State.deadline = real_monotonic() + spec_limit()
    if State.with_django:
        from django.core import mail
        from django.core.cache import cache
        from django.test import Client
        _load_db(State.run_db)
        cache.clear()
        mail.outbox = []
        scope["client"] = Client()
    if "celery" in sys.modules:
        sys.modules["celery"].reset()


def spec_limit():
    return State.limit


# ---------- one run ----------

def _module_name(path):
    return path[:-3].replace("/", ".")


def _write_files(files):
    for name in [n for n, m in sys.modules.items() if (getattr(m, "__file__", None) or "").startswith(WORK)
                 or n in ("config.urls", "shop.models") or n.startswith("celery")]:
        parent, _, leaf = name.rpartition(".")
        if parent in sys.modules and hasattr(sys.modules[parent], leaf):
            delattr(sys.modules[parent], leaf)
        del sys.modules[name]
    # Folders without an __init__.py have no __file__, so forget them by path.
    for name, module in list(sys.modules.items()):
        where = getattr(module, "__path__", None)
        if where is not None and getattr(module, "__file__", None) is None and any(str(p).startswith(WORK) for p in where):
            del sys.modules[name]
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK)
    for path, text in files.items():
        full = f"{WORK}/{path}"
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w") as handle:
            handle.write(text)
    linecache.clearcache()
    sys.path_importer_cache.clear()
    importlib.invalidate_caches()
    if hasattr(sys, "monitoring"):
        for code in _watched:
            sys.monitoring.set_local_events(TOOL, code, 0)
    _watched.clear()


class _Out(io.StringIO):
    def write(self, text):
        room = MAX_OUTPUT - self.tell()
        if room > 0:
            super().write(text[:room])
        return len(text)


def _helpers():
    scope = {"show": show, "queries": queries, "eq": eq, "ok": ok, "fail": fail, "raises": raises, "need": need,
             "printed": printed, "uses": uses, "run": lab_run, "elapsed": lambda: State.skew, "run_tests": run_tests,
             "source": State.source, "make_migrations": make_migrations, "migration_text": migration_text,
             "migration_sql": migration_sql, "apply_migration": apply_migration, "module": State.module}
    if State.django:
        from django.test import AsyncClient, Client
        from gigs.seed import at
        scope.update(client=Client(), AsyncClient=AsyncClient, Client=Client, at=at)
    return scope


def _loose_main(scope):
    """The learner's names first, then our helpers. Our helper names win, except `client`."""
    return {**vars(State.module), **scope}


def run(raw):
    spec = json.loads(raw)
    main = spec["main"]
    files = spec["files"]
    State.source = files[main]
    State.panels, State.trace, State.module, State.browser, State.before_state = [], None, None, None, None
    State.skew = 0.0
    State.limit = spec.get("limit", LIMIT_SECONDS)
    result = {"ok": False, "error": None, "stdout": "", "panels": State.panels, "sql": [], "checks": [], "trace": []}
    out = _Out()
    with_django = State.with_django = spec.get("django", False)
    settings_change = None
    started = real_monotonic()
    with paused_loop():
        _write_files(files)
        if with_django:
            start_django()
            _reset_django()
            if spec.get("settings"):
                from django.conf import settings
                from django.test import override_settings
                base = {name: getattr(settings, name) for name in ("MIDDLEWARE", "INSTALLED_APPS", "CACHES")}
                settings_change = override_settings(**eval(spec["settings"], base))
                settings_change.enable()
        try:
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
                _run_main(spec, main, with_django, result)
        except LabTimeout as error:
            result["error"] = _describe(error, State.source, main)
        except SystemExit:
            result["error"] = {"kind": "SystemExit", "message": "", "plain": "Your code asked Python to exit.", "line": None, "traceback": ""}
        except Exception as error:
            result["error"] = _describe(error, State.source, main)
        finally:
            State.deadline = None
            if State.trace is not None:
                result["trace"], State.trace = State.trace, None
            if settings_change:
                settings_change.disable()
    result["stdout"] = out.getvalue()
    result["ms"] = round((real_monotonic() - started) * 1000)
    result["ok"] = not result["error"] and all(c["ok"] for c in result["checks"])
    return json.dumps(result, default=str)


def _run_main(spec, main, with_django, result):
    if with_django:
        from django.db import connection
        if spec.get("before"):
            _run_before(spec)
    compile(State.source, f"{WORK}/{main}", "exec")
    State.deadline = real_monotonic() + spec_limit()
    if spec.get("trace"):
        State.trace, State.trace_file = [], f"{WORK}/{main}"
    mark = 0
    if with_django:
        connection.queries_log.clear()
    import builtins
    if spec.get("builtins"):
        builtins.show = show
    try:
        State.module = importlib.import_module(_module_name(main))
    finally:
        if spec.get("builtins"):
            del builtins.show
    if with_django:
        import_sql = [q["sql"] for q in connection.queries_log]
        State.deadline = None
        if not spec.get("before"):
            _make_shop_tables()
        elif main.endswith("models.py"):
            for migration in make_migrations():
                apply_migration(migration)
        State.run_db = _copy_db()
        connection.queries_log.clear()
    scope = _loose_main(_helpers())
    if spec.get("demo"):
        State.deadline = real_monotonic() + spec_limit()
        demo = compile(textwrap.dedent(spec["demo"]), f"{WORK}/demo.py", "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
        answer = eval(demo, scope)
        if inspect.iscoroutine(answer):
            lab_run(answer)
    State.deadline = None
    if State.trace is not None:
        result["trace"], State.trace = State.trace, None
    if with_django:
        demo_sql = [q["sql"] for q in connection.queries_log]
        result["sql"] = [_tidy_sql(sql) for sql in (import_sql + demo_sql)[:40]]
    if spec.get("checks"):
        scope = _loose_main(_helpers())
        result["checks"] = _run_checks(spec["checks"], spec, scope)
        State.deadline = None


def _run_before(spec):
    """Load the old models, make their tables and rows, then forget the classes."""
    from django.apps import apps
    from django.db.migrations.state import ProjectState
    path = f"{WORK}/shop/models.py"
    current = spec["files"].get("shop/models.py")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as handle:
        handle.write(spec["before"])
    sys.modules.pop("shop.models", None)
    importlib.invalidate_caches()
    old = importlib.import_module("shop.models")
    _make_shop_tables()
    State.before_state = ProjectState.from_apps(apps)
    if spec.get("rows"):
        exec(textwrap.dedent(spec["rows"]), {**vars(old)})
    if current is None:
        return
    _forget_shop()
    sys.modules.pop("shop.models", None)
    with open(path, "w") as handle:
        handle.write(current)
    linecache.clearcache()
    importlib.invalidate_caches()


# ---------- a mini browser, used for the admin lesson ----------

def _inline_css(html):
    base = f"{LAB}/django/contrib/admin/static/admin/css"

    def read(name):
        try:
            with open(f"{base}/{name}") as handle:
                css = handle.read()
        except OSError:
            return ""
        return re.sub(r'@import url\("?([^")]+)"?\);', lambda m: read(m[1]), css)

    html = re.sub(r'<link rel="stylesheet" href="/static/admin/css/([^"]+)"[^>]*>', lambda m: f"<style>{read(m[1])}</style>", html)
    # The admin's little pictures are not in the bundle, so show a sign or their text instead of a broken image.
    signs = {"True": "✔", "False": "✘", "Search": "⌕"}

    def sign(match):
        alt = re.search(r'alt="([^"]*)"', match[0])
        return signs.get(alt[1], alt[1]) if alt else ""
    html = re.sub(r'<img src="/static/admin/[^>]*>', sign, html)
    return re.sub(r"<script\b.*?</script>", "", html, flags=re.S)


def browse(raw):
    """Open a page of the learner's site as the admin user. State stays until the next run()."""
    ask = json.loads(raw)
    with paused_loop():
        if State.browser is None or ask.get("fresh"):
            from django.contrib.auth.models import User
            from django.test import Client
            _load_db(State.run_db)
            State.browser = Client(raise_request_exception=False)
            State.browser.force_login(User.objects.get(username="admin"))
        url = ask["url"]
        if ask.get("method") == "POST":
            response = State.browser.post(url, ask.get("data") or {}, follow=True)
        else:
            response = State.browser.get(url, follow=True)
        chain = getattr(response, "redirect_chain", [])
        return json.dumps({"status": response.status_code, "url": chain[-1][0] if chain else url,
                           "html": _inline_css(response.content.decode("utf-8", "replace"))})
