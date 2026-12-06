import httpx
import pytest

from oat.http import FetchError, PoliteClient


def test_ok_and_headers(make_client) -> None:  # type: ignore[no-untyped-def]
    seen = {}

    def h(req: httpx.Request) -> httpx.Response:
        seen["ua"] = req.headers["user-agent"]
        return httpx.Response(200, content=b"abc", headers={"content-type": "text/html; charset=ISO-8859-1",
                                                            "etag": '"e1"'})
    r = make_client(h).fetch("https://example.test/a")
    assert r.status == 200 and r.etag == '"e1"' and "ObservatoireAssuranceTN" in seen["ua"]
    assert r.text() == "abc" and len(r.sha256) == 64


def test_conditional_304(make_client) -> None:  # type: ignore[no-untyped-def]
    def h(req: httpx.Request) -> httpx.Response:
        assert req.headers["if-none-match"] == '"e1"'
        assert req.headers["if-modified-since"] == "lm"
        return httpx.Response(304)
    r = make_client(h).fetch("https://example.test/a", etag='"e1"', last_modified="lm")
    assert r.not_modified


def test_retries_on_5xx_then_success(make_client) -> None:  # type: ignore[no-untyped-def]
    calls = {"n": 0}

    def h(req: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(503) if calls["n"] < 3 else httpx.Response(200, content=b"ok")
    assert make_client(h).fetch("https://example.test/a").content == b"ok"
    assert calls["n"] == 3


def test_403_is_blocked_no_retry(make_client) -> None:  # type: ignore[no-untyped-def]
    calls = {"n": 0}

    def h(req: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(403)
    with pytest.raises(FetchError) as e:
        make_client(h).fetch("https://example.test/a")
    assert e.value.blocked and calls["n"] == 1


def test_connection_reset_is_blocked(make_client) -> None:  # type: ignore[no-untyped-def]
    def h(req: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection reset by peer", request=req)
    with pytest.raises(FetchError) as e:
        make_client(h).fetch("https://example.test/a")
    assert e.value.blocked


def test_politeness_delay() -> None:
    t = {"now": 0.0}
    slept: list[float] = []

    def sleep(s: float) -> None:
        slept.append(s)
        t["now"] += s

    c = PoliteClient(min_delay=10, sleep=sleep, clock=lambda: t["now"],
                     transport=httpx.MockTransport(lambda r: httpx.Response(200, content=b"x")))
    c.fetch("https://a.test/1")
    c.fetch("https://a.test/2")
    c.fetch("https://b.test/1")  # autre hôte : pas d'attente
    assert slept == [10]
    c.close()
    c.close()
