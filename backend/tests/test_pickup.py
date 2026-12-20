import json
from datetime import UTC, datetime, timedelta
from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.get_pickup import handler
from sheltergraph_backend.repositories.serialization import serialize_item
from sheltergraph_backend.services.pickup import get_pickup


@pytest.fixture
def records(monkeypatch):
    for table in ("REQUESTS", "PRIVATE_PICKUPS", "TEAMS", "ASSIGNMENTS"):
        monkeypatch.setenv(f"{table}_TABLE", table.lower())
    request = {
        "workspaceId": "demo-test",
        "id": "request",
        "createdBy": "owner",
        "status": "RESERVED",
        "activeAssignmentId": "assignment",
    }
    pickup = {
        "workspaceId": "demo-test",
        "requestId": "request",
        "consentAt": datetime.now(UTC).isoformat(),
        "capturedAt": datetime.now(UTC).isoformat(),
        "expiresAt": int((datetime.now(UTC) + timedelta(hours=1)).timestamp()),
        "preciseCoordinates": {"lat": 28.61, "lng": 77.22},
    }
    team = {"id": "team", "activeAssignmentId": "assignment"}
    assignment = {
        "id": "assignment",
        "workspaceId": "demo-test",
        "teamId": "team",
        "requestId": "request",
        "status": "RESERVED",
    }
    rows = [request, pickup, team, assignment]
    client = Mock()
    client.transact_get_items.side_effect = lambda **kw: {
        "Responses": [{"Item": serialize_item(row)} for row in rows[: len(kw["TransactItems"])]]
    }
    monkeypatch.setattr("sheltergraph_backend.services.pickup.dynamodb", lambda: client)
    repository = Mock()
    repository.get.return_value = team
    monkeypatch.setattr(
        "sheltergraph_backend.services.pickup.workspace_repository",
        lambda *_: repository,
    )
    return rows, client


@pytest.mark.parametrize(
    "actor",
    [
        Actor("owner", "demo-test", "COMMUNITY"),
        Actor("staff", "demo-test", "COORDINATOR"),
        Actor("responder", "demo-test", "RESPONDER", "team"),
    ],
)
def test_authorized_pickup_is_minimal(records, actor):
    rows, client = records
    response = get_pickup(actor, "request")
    result = json.loads(response["body"])
    assert result["preciseCoordinates"] == rows[1]["preciseCoordinates"]
    assert set(result) == {"preciseCoordinates", "capturedAt", "expiresAt"}
    assert client.transact_get_items.call_count == 1


@pytest.mark.parametrize(
    "change",
    [
        "expired",
        "no_consent",
        "revoked",
        "completed",
        "wrong_team",
        "cross_workspace",
        "reassigned",
        "request_reassigned",
        "needs_review",
    ],
)
def test_changed_or_unconsented_assignment_cannot_reveal(records, change):
    rows, _ = records
    request, pickup, team, assignment = rows
    if change == "expired":
        pickup["expiresAt"] = 0
    elif change == "no_consent":
        pickup.pop("consentAt")
    elif change == "revoked":
        pickup["revoked"] = True
    elif change == "completed":
        request["status"] = assignment["status"] = "ADMITTED"
    elif change == "wrong_team":
        assignment["teamId"] = "other-team"
    elif change == "cross_workspace":
        assignment["workspaceId"] = "other-workspace"
    elif change == "reassigned":
        team["activeAssignmentId"] = "replacement"
    elif change == "request_reassigned":
        request["activeAssignmentId"] = "replacement"
    elif change == "needs_review":
        request["status"] = assignment["status"] = "NEEDS_REVIEW"
    with pytest.raises(ApiProblem) as error:
        get_pickup(Actor("responder", "demo-test", "RESPONDER", "team"), "request")
    assert error.value.status == 404


def test_unrelated_community_member_cannot_read(records):
    with pytest.raises(ApiProblem) as error:
        get_pickup(Actor("stranger", "demo-test", "COMMUNITY"), "request")
    assert error.value.status == 404


def test_unauthenticated_response_is_not_cacheable(monkeypatch):
    monkeypatch.setenv("USERS_TABLE", "users")
    monkeypatch.setattr("sheltergraph_backend.auth.identity.dynamodb", Mock())
    response = handler({}, None)
    assert response["statusCode"] == 401
    assert response["headers"]["Cache-Control"] == "no-store"
    assert "preciseCoordinates" not in response["body"]


def test_contact_requires_explicit_consent_and_matching_workspace(records, monkeypatch):
    rows, client = records
    monkeypatch.setenv("USERS_TABLE", "users")
    rows[0]["source"] = "SELF"
    rows[1]["shareContact"] = True
    profile = {"fullName": "Jane Doe", "phone": "+12345678901"}
    client.get_item.return_value = {
        "Item": serialize_item({"active": True, "workspaceId": "demo-test", "profile": profile})
    }
    responder = Actor("responder", "demo-test", "RESPONDER", "team")
    assert json.loads(get_pickup(responder, "request")["body"])["requesterContact"] == profile
    assert "requesterContact" not in json.loads(
        get_pickup(Actor("coordinator", "demo-test", "COORDINATOR"), "request")["body"]
    )
    rows[1]["shareContact"] = False
    assert "requesterContact" not in json.loads(get_pickup(responder, "request")["body"])
    rows[1]["shareContact"] = True
    client.get_item.return_value = {
        "Item": serialize_item({"active": True, "workspaceId": "other", "profile": profile})
    }
    assert "requesterContact" not in json.loads(get_pickup(responder, "request")["body"])
