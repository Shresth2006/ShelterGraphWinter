import json
from unittest.mock import Mock

import pytest

from sheltergraph_backend.auth.identity import Actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers.get_membership import handler, validate_profile
from sheltergraph_backend.repositories.serialization import serialize_item


@pytest.mark.parametrize(
    "name,phone",
    [
        ("", "+12345678901"),
        ("Jane Doe", "123"),
        ("123", "+12345678901"),
        ("Jane Doe", "+0123456789"),
    ],
)
def test_invalid_profile(name, phone):
    with pytest.raises(ApiProblem):
        validate_profile({"fullName": name, "phone": phone})


def test_profile_updates_only_authenticated_membership(monkeypatch):
    client = Mock()
    monkeypatch.setenv("USERS_TABLE", "users")
    monkeypatch.setattr("sheltergraph_backend.handlers.get_membership.dynamodb", lambda: client)
    monkeypatch.setattr(
        "sheltergraph_backend.handlers.get_membership.get_actor",
        lambda _: Actor("caller", "demo-test", "COMMUNITY"),
    )
    profile = {"fullName": "Jane Doe", "phone": "+12345678901"}
    result = handler(
        {
            "requestContext": {"http": {"method": "PATCH"}},
            "body": json.dumps({**profile, "id": "other", "role": "COORDINATOR"}),
        },
        None,
    )
    assert result["statusCode"] == 200
    assert result["headers"]["Cache-Control"] == "no-store"
    args = client.update_item.call_args.kwargs
    assert args["Key"] == {"id": {"S": "caller"}}
    assert args["ExpressionAttributeValues"][":profile"] == {"M": serialize_item(profile)}
    assert json.loads(result["body"])["role"] == "COMMUNITY"
    client.get_item.return_value = {"Item": serialize_item({"profile": profile})}
    assert json.loads(handler({}, None)["body"])["profile"] == profile


def test_legacy_profile_is_incomplete(monkeypatch):
    client = Mock()
    client.get_item.return_value = {"Item": {}}
    monkeypatch.setenv("USERS_TABLE", "users")
    monkeypatch.setattr("sheltergraph_backend.handlers.get_membership.dynamodb", lambda: client)
    monkeypatch.setattr(
        "sheltergraph_backend.handlers.get_membership.get_actor",
        lambda _: Actor("caller", "demo-test", "COMMUNITY"),
    )
    assert "profile" not in json.loads(handler({}, None)["body"])
