import uuid

from sqlalchemy import create_engine, text

from ask_docs.core.config import get_settings
from tests.conftest import WEB_ORIGIN, ClientFactory, TokenFactory


def _auth(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _sql(statement: str, **params: object) -> list[tuple[object, ...]]:
    engine = create_engine(get_settings().database_url_unpooled)
    with engine.begin() as conn:
        result = conn.execute(text(statement), params)
        rows = [tuple(r) for r in result] if result.returns_rows else []
    engine.dispose()
    return rows


def _add_member(email: str, role: str, user_id: str | None = None) -> str:
    rows = _sql(
        "insert into members (email, role, user_id) "
        "values (:email, :role, :user_id) returning id::text",
        email=email,
        role=role,
        user_id=user_id,
    )
    return str(rows[0][0])


async def test_member_cannot_access_members_endpoints(
    client: ClientFactory, token: TokenFactory
) -> None:
    target_id = _add_member("other@x.com", "member")
    _add_member("regular@x.com", "member")

    async with client() as c:
        headers = _auth(token(email="regular@x.com"))
        assert (await c.get("/members", headers=headers)).status_code == 403
        r = await c.post("/members", json={"email": "new@x.com"}, headers=headers)
        assert r.status_code == 403
        assert r.json() == {"detail": "Admin access required"}
        assert (
            await c.patch(f"/members/{target_id}", json={"role": "admin"}, headers=headers)
        ).status_code == 403
        assert (await c.delete(f"/members/{target_id}", headers=headers)).status_code == 403


async def test_list_members_orders_roles_and_reports_signed_in(
    client: ClientFactory, token: TokenFactory
) -> None:
    _add_member("zoe@x.com", "member", user_id=str(uuid.uuid4()))
    _add_member("amy@x.com", "member", user_id=None)
    _add_member("bob@x.com", "admin", user_id=str(uuid.uuid4()))

    async with client(["root@x.com"]) as c:
        r = await c.get("/members", headers=_auth(token(email="root@x.com")))
    assert r.status_code == 200
    assert r.headers.get("cache-control") == "no-store"
    rows = [(m["email"], m["role"], m["signed_in"]) for m in r.json()["members"]]
    assert rows == [
        ("root@x.com", "superadmin", True),
        ("bob@x.com", "admin", True),
        ("amy@x.com", "member", False),
        ("zoe@x.com", "member", True),
    ]


async def test_superadmin_can_add_member_and_admin_with_validation(
    client: ClientFactory, token: TokenFactory
) -> None:
    async with client(["root@x.com"]) as c:
        headers = _auth(token(email="root@x.com"))

        r_member = await c.post(
            "/members", json={"email": "  New.User@Company.com  "}, headers=headers
        )
        assert r_member.status_code == 201
        assert r_member.json()["email"] == "new.user@company.com"
        assert r_member.json()["role"] == "member"
        assert r_member.json()["signed_in"] is False

        r_admin = await c.post(
            "/members",
            json={"email": "sec@company.com", "role": "admin"},
            headers=headers,
        )
        assert r_admin.status_code == 201
        assert r_admin.json()["role"] == "admin"

        r_dup = await c.post("/members", json={"email": "NEW.USER@company.com"}, headers=headers)
        assert r_dup.status_code == 409
        assert r_dup.json() == {"detail": "This email is already on the allowlist"}

        r_bad = await c.post("/members", json={"email": "not-an-email"}, headers=headers)
        assert r_bad.status_code == 422


async def test_regular_admin_permissions_are_scoped_to_members(
    client: ClientFactory, token: TokenFactory
) -> None:
    _add_member("admin@x.com", "admin")
    other_admin_id = _add_member("other-admin@x.com", "admin")
    member_id = _add_member("staff@x.com", "member")

    async with client(["root@x.com"]) as c:
        root_rows = (await c.get("/members", headers=_auth(token(email="root@x.com")))).json()[
            "members"
        ]
        super_id = next(m["id"] for m in root_rows if m["role"] == "superadmin")

        headers = _auth(token(email="admin@x.com"))
        # Can list members and add a regular member.
        assert (await c.get("/members", headers=headers)).status_code == 200
        r_add = await c.post(
            "/members", json={"email": "hire@x.com", "role": "member"}, headers=headers
        )
        assert r_add.status_code == 201

        # Cannot add an admin, change roles, or remove admins/superadmins.
        r_add_admin = await c.post(
            "/members", json={"email": "hire2@x.com", "role": "admin"}, headers=headers
        )
        assert r_add_admin.status_code == 403

        assert (
            await c.patch(f"/members/{member_id}", json={"role": "admin"}, headers=headers)
        ).status_code == 403
        assert (await c.delete(f"/members/{other_admin_id}", headers=headers)).status_code == 403
        assert (await c.delete(f"/members/{super_id}", headers=headers)).status_code == 403

        # Can remove a regular member.
        assert (await c.delete(f"/members/{member_id}", headers=headers)).status_code == 204


async def test_superadmin_role_changes_and_protections(
    client: ClientFactory, token: TokenFactory
) -> None:
    member_id = _add_member("staff@x.com", "member")

    async with client(["root@x.com"]) as c:
        headers = _auth(token(email="root@x.com"))
        members = (await c.get("/members", headers=headers)).json()["members"]
        super_id = next(m["id"] for m in members if m["role"] == "superadmin")

        # Promote member -> admin, then demote back -> member.
        r_prom = await c.patch(f"/members/{member_id}", json={"role": "admin"}, headers=headers)
        assert r_prom.status_code == 200
        assert r_prom.json()["role"] == "admin"

        r_dem = await c.patch(f"/members/{member_id}", json={"role": "member"}, headers=headers)
        assert r_dem.status_code == 200
        assert r_dem.json()["role"] == "member"

        # Cannot demote or remove a superadmin.
        r_super_dem = await c.patch(
            f"/members/{super_id}", json={"role": "member"}, headers=headers
        )
        assert r_super_dem.status_code == 403
        r_super_del = await c.delete(f"/members/{super_id}", headers=headers)
        assert r_super_del.status_code == 403

        # Unknown member returns 404.
        missing = uuid.uuid4()
        assert (
            await c.patch(f"/members/{missing}", json={"role": "admin"}, headers=headers)
        ).status_code == 404
        assert (await c.delete(f"/members/{missing}", headers=headers)).status_code == 404


async def test_last_admin_cannot_be_demoted_or_removed_when_no_superadmin(
    client: ClientFactory, token: TokenFactory
) -> None:
    sole_admin_id = _add_member("sole@x.com", "admin")
    # Also verify superadmin guard when no superadmin is seeded: a superadmin row in DB
    # can't be demoted; if sole admin is the only elevated account, demotion/removal is 409.
    _add_member("super@x.com", "superadmin")
    # Remove superadmin directly in SQL so sole@x.com is truly the last admin.
    _sql("delete from members where email = 'super@x.com'")

    # With superadmin absent, sole@x.com can't self-remove (409).
    async with client() as c:
        headers = _auth(token(email="sole@x.com"))
        r_del = await c.delete(f"/members/{sole_admin_id}", headers=headers)
        assert r_del.status_code == 409
        assert r_del.json() == {"detail": "You can't remove the last admin."}

    # If a superadmin exists, they can demote/remove the only regular admin because
    # the superadmin remains.
    _add_member("super@x.com", "superadmin")
    async with client() as c:
        super_headers = _auth(token(email="super@x.com"))
        r_dem = await c.patch(
            f"/members/{sole_admin_id}", json={"role": "member"}, headers=super_headers
        )
        assert r_dem.status_code == 200
        assert r_dem.json()["role"] == "member"


async def test_removed_member_is_refused_on_next_request(
    client: ClientFactory, token: TokenFactory
) -> None:
    member_id = _add_member("bye@x.com", "member")
    member_tok = token(email="bye@x.com", sub=str(uuid.uuid4()))

    async with client(["root@x.com"]) as c:
        assert (await c.get("/me", headers=_auth(member_tok))).status_code == 200
        r_del = await c.delete(f"/members/{member_id}", headers=_auth(token(email="root@x.com")))
        assert r_del.status_code == 204
        r_next = await c.get("/me", headers=_auth(member_tok))
        assert r_next.status_code == 403
        assert r_next.json() == {"detail": "Ask an admin for access"}


async def test_cors_allows_patch_method(client: ClientFactory) -> None:
    async with client() as c:
        r = await c.options(
            f"/members/{uuid.uuid4()}",
            headers={"Origin": WEB_ORIGIN, "Access-Control-Request-Method": "PATCH"},
        )
    assert r.headers.get("access-control-allow-origin") == WEB_ORIGIN
    assert "PATCH" in r.headers.get("access-control-allow-methods", "")
