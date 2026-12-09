from tests.conftest import ClientFactory


async def test_health_without_token(client: ClientFactory) -> None:
    async with client() as c:
        r = await c.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
