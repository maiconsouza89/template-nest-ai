"""Exercises a scenario of 01-lista against a running web (3911) and fake API (4911), outside the tests."""
import html
import json
import re
import sys
import urllib.request

API = "http://127.0.0.1:4911"
WEB = "http://localhost:3911"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = urllib.request.build_opener(NoRedirect)


def call(method, url, body=None, cookie=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    if cookie:
        req.add_header("Cookie", cookie)
    try:
        res = opener.open(req)
    except urllib.error.HTTPError as err:
        res = err
    return res.status, dict(res.headers), res.read().decode()


def reset():
    call("DELETE", f"{API}/__auth")


def login(email, password):
    status, headers, _ = call("POST", f"{API}/api/v1/auth/login", {"email": email, "password": password})
    assert status == 200, status
    token = re.search(r"__Host-sid=([^;]+)", headers["Set-Cookie"]).group(1)
    return f"__Host-Http-session={token}"


def page(path, cookie):
    status, headers, body = call("GET", f"{WEB}{path}", cookie=cookie)
    print(f"GET {path} -> {status}")
    assert status == 200, (status, headers.get("Location"))
    return html.unescape(body)


def org_links(body):
    # Each item of the list: <a href="/organizations/<uuid>">name</a> ... <span>role</span>
    return re.findall(r'<li[^>]*><a[^>]*href="(/organizations/[0-9a-f-]{36})"[^>]*>([^<]+)</a><span[^>]*>([^<]+)</span></li>', body)


def next_page(body):
    m = re.search(r'<a[^>]*href="(/organizations\?cursor=[^"]+)"[^>]*>Próxima página</a>', body)
    return m.group(1) if m else None


def create(name, members):
    status, _, body = call("POST", f"{API}/__organizations", {"name": name, "members": members})
    assert status == 201, status
    return json.loads(body)["id"]


scenario = sys.argv[1]
reset()
if scenario == "CA-01":
    cookie = login("ana@example.com", "senha-da-ana-123")
    body = page("/", cookie)
    # The menu of the header streams in after the shell (Suspense): its <nav>.
    nav = re.search(r'<nav aria-label="Conta".*?</nav>', body, re.S).group(0)
    links = re.findall(r'<a[^>]*href="([^"]+)"[^>]*>([^<]+)</a>', nav)
    print("header menu links:", links)
    assert ("/organizations", "Organizações") in links
elif scenario == "CA-02":
    globex = create("Globex", [{"email": "ana@example.com", "role": "member"}])
    cookie = login("ana@example.com", "senha-da-ana-123")
    body = page("/organizations", cookie)
    items = org_links(body)
    print("items:", items)
    print("next page:", next_page(body))
    assert items == [
        ("/organizations/0198c0de-0000-7000-8000-000000000010", "Acme", "proprietário"),
        (f"/organizations/{globex}", "Globex", "membro"),
    ]
    assert next_page(body) is None
elif scenario == "CA-03":
    ids = [create(f"Organização {i}", [{"email": "ana@example.com", "role": "member"}]) for i in range(1, 21)]
    cookie = login("ana@example.com", "senha-da-ana-123")
    body = page("/organizations", cookie)
    items = org_links(body)
    print("page 1:", len(items), "items; 20th:", items[-1])
    link = next_page(body)
    print("next page:", link)
    assert len(items) == 20
    assert link == f"/organizations?cursor={items[19][0].rsplit('/', 1)[1]}" == f"/organizations?cursor={ids[18]}"
    body = page(link, cookie)
    items2 = org_links(body)
    print("page 2:", items2, "next page:", next_page(body))
    assert items2 == [(f"/organizations/{ids[19]}", "Organização 20", "membro")]
    assert next_page(body) is None
elif scenario == "CA-04":
    status, _, _ = call("POST", f"{API}/api/v1/auth/register", {
        "email": "carla@example.com", "password": "senha-da-carla-123", "organizationName": "Oficina da Carla"})
    print("register carla ->", status)
    cookie = login("carla@example.com", "senha-da-carla-123")
    body = page("/organizations", cookie)
    print("items:", org_links(body))
    assert "Você não é membro de nenhuma organização." in body
    assert org_links(body) == []
    print('shows: "Você não é membro de nenhuma organização."')
elif scenario == "closed":
    status, headers, _ = call("GET", f"{WEB}/organizations")
    print("GET /organizations without session ->", status, headers.get("location"))
    assert status in (302, 303, 307) and headers["location"].startswith("/login?next=%2Forganizations")
reset()
print("OK", scenario)
