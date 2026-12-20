"""Return or update the authenticated user's own membership profile."""

from __future__ import annotations

import re
from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.errors import ApiProblem
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import json_body, serve
from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item
from sheltergraph_backend.runtime import dynamodb, setting


def validate_profile(body: dict[str, Any]) -> dict[str, str]:
    name, phone = body.get("fullName"), body.get("phone")
    if (
        not isinstance(name, str)
        or not 2 <= len(name.strip()) <= 100
        or not any(char.isalpha() for char in name)
        or any(ord(char) < 32 for char in name)
        or not isinstance(phone, str)
        or not re.fullmatch(r"\+[1-9][0-9]{7,14}", phone.strip())
    ):
        raise ApiProblem(400, "INVALID_INPUT", "Enter a full name and phone with country code.")
    return {"fullName": name.strip(), "phone": phone.strip()}


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    def action() -> dict[str, Any]:
        actor = get_actor(event)
        client = dynamodb()
        table = setting("USERS_TABLE")
        key = {"id": {"S": actor.id}}
        method = event.get("requestContext", {}).get("http", {}).get("method", "GET")
        profile: dict[str, str] | None
        if method == "PATCH":
            profile = validate_profile(json_body(event))
            client.update_item(
                TableName=table,
                Key=key,
                UpdateExpression="SET #profile = :profile",
                ConditionExpression=(
                    "#active = :active AND #workspace = :workspace AND #role = :role"
                ),
                ExpressionAttributeNames={
                    "#profile": "profile",
                    "#active": "active",
                    "#workspace": "workspaceId",
                    "#role": "role",
                },
                ExpressionAttributeValues={
                    ":profile": {"M": serialize_item(profile)},
                    ":active": {"BOOL": True},
                    ":workspace": {"S": actor.workspace_id},
                    ":role": {"S": actor.role},
                },
            )
        else:
            item = deserialize_item(
                client.get_item(TableName=table, Key=key, ConsistentRead=True).get("Item") or {}
            )
            stored_profile = item.get("profile")
            try:
                profile = (
                    validate_profile(stored_profile) if isinstance(stored_profile, dict) else None
                )
            except ApiProblem:
                profile = None
        payload = {"id": actor.id, "workspaceId": actor.workspace_id, "role": actor.role}
        response = json_response(200, {**payload, **({"profile": profile} if profile else {})})
        response["headers"]["Cache-Control"] = "no-store"
        return response

    return serve(event, action)
