"""A tiny stand-in for python-socketio, made for this course.

There is no network here. `LabClient` plays the browser side, and every message is kept in a list
so you can see who got what.
"""
import contextlib
import itertools


class ConnectionRefusedError(Exception):
    pass


class LabClient:
    """One pretend browser."""

    def __init__(self, server, sid):
        self.server, self.sid, self.received, self.connected = server, sid, [], False

    async def connect(self, auth=None, headers=None):
        handler = self.server.handlers.get("connect")
        environ = {"headers": headers or {}}
        if handler:
            try:
                answer = await _call(handler, self.sid, environ, auth)
            except ConnectionRefusedError:
                answer = False
            if answer is False:
                self.server.drop(self.sid)
                return False
        self.connected = True
        return True

    async def emit(self, event, data=None):
        handler = self.server.handlers.get(event)
        if not handler:
            raise LookupError(f"The server has no handler for {event!r}")
        return await _call(handler, self.sid, data)

    async def disconnect(self):
        handler = self.server.handlers.get("disconnect")
        if handler:
            await _call(handler, self.sid, "client disconnect")
        self.server.drop(self.sid)
        self.connected = False


async def _call(handler, *args):
    wanted = handler.__code__.co_argcount
    result = handler(*args[:wanted])
    return await result if hasattr(result, "__await__") else result


class AsyncServer:
    def __init__(self, async_mode="asgi", client_manager=None, **options):
        self.async_mode, self.client_manager, self.options = async_mode, client_manager, options
        self.handlers, self.rooms_by_name, self.sessions, self.clients = {}, {}, {}, {}
        self._ids = itertools.count(1)

    def on(self, event, handler=None):
        def register(fn):
            self.handlers[event] = fn
            return fn
        return register(handler) if handler else register

    def event(self, fn):
        return self.on(fn.__name__, fn)

    def lab_client(self):
        sid = f"client-{next(self._ids)}"
        self.clients[sid] = LabClient(self, sid)
        return self.clients[sid]

    async def enter_room(self, sid, room):
        self.rooms_by_name.setdefault(room, set()).add(sid)

    async def leave_room(self, sid, room):
        self.rooms_by_name.get(room, set()).discard(sid)

    def rooms(self, sid):
        return [name for name, members in self.rooms_by_name.items() if sid in members]

    async def save_session(self, sid, session):
        self.sessions[sid] = session

    async def get_session(self, sid):
        return self.sessions.get(sid, {})

    @contextlib.asynccontextmanager
    async def session(self, sid):
        """`async with sio.session(sid) as session:` reads the session, and saves it at the end."""
        session = await self.get_session(sid)
        yield session
        await self.save_session(sid, session)

    async def emit(self, event, data=None, to=None, room=None, skip_sid=None):
        target = to or room
        if target is None:
            sids = [c.sid for c in self.clients.values() if c.connected]
        elif target in self.clients:
            sids = [target]
        else:
            sids = sorted(self.rooms_by_name.get(target, set()))
        for sid in sids:
            if sid != skip_sid:
                self.clients[sid].received.append((event, data))

    def drop(self, sid):
        self.sessions.pop(sid, None)
        for members in self.rooms_by_name.values():
            members.discard(sid)


class AsyncRedisManager:
    def __init__(self, url="", write_only=False):
        self.url, self.write_only = url, write_only


class ASGIApp:
    def __init__(self, server, other_asgi_app=None, **options):
        self.server, self.other_asgi_app = server, other_asgi_app
