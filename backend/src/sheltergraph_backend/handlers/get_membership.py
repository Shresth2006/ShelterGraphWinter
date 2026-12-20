"""Return the authenticated user's effective membership."""

from __future__ import annotations

from typing import Any

from sheltergraph_backend.auth.identity import get_actor
from sheltergraph_backend.handlers._common import json_response
from sheltergraph_backend.handlers.http import serve


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    def action() -> dict[str, Any]:
        actor = get_actor(event)
        return json_response(
            200, {"id": actor.id, "workspaceId": actor.workspace_id, "role": actor.role}
        )

    return serve(event, action)
