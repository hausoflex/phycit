from phycit.cache import TTLCache


class FakeClock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now


def test_returns_stored_value():
    cache = TTLCache(clock=FakeClock())
    cache.set("k", "v")
    assert cache.get("k") == "v"


def test_expired_entries_are_dropped():
    clock = FakeClock()
    cache = TTLCache(ttl=10, clock=clock)
    cache.set("k", "v")
    clock.now = 11
    assert cache.get("k") is None


def test_oldest_entry_evicted_when_full():
    cache = TTLCache(maxsize=2, clock=FakeClock())
    cache.set("a", 1)
    cache.set("b", 2)
    cache.set("c", 3)
    assert cache.get("a") is None
    assert cache.get("c") == 3


def test_get_refreshes_recency():
    cache = TTLCache(maxsize=2, clock=FakeClock())
    cache.set("a", 1)
    cache.set("b", 2)
    cache.get("a")
    cache.set("c", 3)
    assert cache.get("b") is None
    assert cache.get("a") == 1
