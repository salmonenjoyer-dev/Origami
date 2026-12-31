"""Which websites may call the API from a browser."""

import pytest
from fastapi.testclient import TestClient

from app.main import app, allowed_origins

LIVE = "https://origami.example"


def test_live_sites_come_from_the_environment(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGINS", f" {LIVE}/ , https://two.example,")
    assert allowed_origins() == [LIVE, "https://two.example"]


def test_no_live_site_by_default(monkeypatch):
    monkeypatch.delenv("ALLOWED_ORIGINS", raising=False)
    assert allowed_origins() == []


@pytest.mark.parametrize(
    "origin, allowed", [("http://localhost:3000", True), ("https://other.example", False)]
)
def test_local_studio_is_allowed_and_strangers_are_not(origin, allowed):
    response = TestClient(app).get("/api/health", headers={"Origin": origin})
    assert (response.headers.get("access-control-allow-origin") == origin) is allowed
