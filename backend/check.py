"""Run with python check.py. Uses an isolated temporary database."""
import asyncio
import json
import tempfile
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError
from websockets.asyncio.client import connect


def api(path, body=None, token=""):
    request = Request("http://127.0.0.1:8765/" + path,
                      None if body is None else json.dumps(body).encode(),
                      {"Content-Type": "application/json"})
    if token:
        request.add_header("Authorization", "Bearer " + token)
    return json.load(urlopen(request, timeout=3))


def expect_error(status, path, body=None, token=""):
    try:
        api(path, body, token)
    except HTTPError as error:
        assert error.code == status, error
        return
    raise AssertionError(path)


def check_accounts():
    assert api("auth/me")["name"] == "Tiya"
    fields = dict(email="test@example.com", password="test-only-pass")
    account = dict(name="Tester", **fields)
    token = api("auth/signup", account)["token"]
    expect_error(409, "auth/signup", account)
    assert api("auth/me", token=token)["name"] == "Tester"
    assert api("meetings", token=token) == []
    api("instant", {}, token)
    assert len(api("meetings", token=token)) == 1
    api("auth/logout", {}, token)
    expect_error(401, "auth/me", token=token)
    expect_error(401, "auth/login", dict(fields, password="incorrect"))
    new_token = api("auth/login", fields)["token"]
    assert len(api("meetings", token=new_token)) == 1
    print("Signup, login, account separation and logout passed")


async def test():
    check_accounts()
    assert len(api("meetings")) == 3
    scheduled = api("meetings", dict(title="Demo", scheduled_at="2099-01-01T12:00:00Z", duration_minutes=25))
    assert api("meetings/" + scheduled["code"]) == scheduled
    code = api("instant", {})["code"]
    url = "ws://127.0.0.1:8765/room/" + code + "?name="
    async with connect(url+"Tiya") as a, connect(url+"Guest") as b:
        host = json.loads(await a.recv())["id"]
        await a.recv()
        await a.recv()
        assert json.loads(await b.recv())["host"] == host
        await b.recv()
        await b.send(json.dumps({"type":"end"}))
        await b.send(json.dumps({"type":"signal","to":host,"data":"hello"}))
        assert json.loads(await a.recv())["data"] == "hello"
        await a.send('{"type":"mute"}')
        assert json.loads(await a.recv())["type"] == "mute"
        assert json.loads(await b.recv())["type"] == "mute"
        async with connect(url+"Third") as c:
            guest = json.loads(await c.recv())["id"]
            await a.send(json.dumps({"type":"remove","to":guest}))
            await c.wait_closed()
            assert c.close_code == 4001
        await a.send('{"type":"end"}')
        # Ignore the roster changes from removing the third client.
        for client in (a, b):
            while True:
                message = json.loads(await asyncio.wait_for(client.recv(), 2))
                if message["type"] == "ended":
                    break
                assert message["type"] in ("join", "leave")
        await a.wait_closed()
        assert a.close_code == 4002
        await b.wait_closed()
        assert b.close_code == 4002
    try:
        api("meetings/"+code)
        raise AssertionError()
    except HTTPError as error:
        assert error.code == 410
    print("API and two-client signaling passed")


with tempfile.TemporaryDirectory() as tmp:
    db = Path(tmp, "test.db").as_posix()
    setup = f"""import database, sqlalchemy, uvicorn
database.engine = sqlalchemy.create_engine('sqlite:///{db}')
database.SessionLocal.configure(bind=database.engine)
uvicorn.run('main:app', port=8765, log_level='error')"""
    server = subprocess.Popen([sys.executable, "-c", setup])
    try:
        for _ in range(50):
            if server.poll() is not None:
                raise RuntimeError("Test server failed")
            try:
                api("health")
                break
            except OSError:
                time.sleep(.2)
        asyncio.run(asyncio.wait_for(test(), 30))
    finally:
        server.terminate()
        server.wait()
