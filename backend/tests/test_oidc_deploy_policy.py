from pathlib import Path
from typing import Any

import yaml


def test_deployment_role_policy_write_is_limited_to_membership_function_role() -> None:
    path = Path(__file__).resolve().parents[2] / "infra" / "github-oidc.yaml"
    template: dict[str, Any] = yaml.load(path.read_text(encoding="utf-8"), Loader=yaml.BaseLoader)
    statements = template["Resources"]["DeploymentRole"]["Properties"]["Policies"][0][
        "PolicyDocument"
    ]["Statement"]
    statement = next(
        statement
        for statement in statements
        if statement.get("Sid") == "UpdateMembershipFunctionInlinePolicy"
    )

    policy_write_statements = [
        item
        for item in statements
        if item.get("Action") == "iam:PutRolePolicy"
        or (
            isinstance(item.get("Action"), list)
            and "iam:PutRolePolicy" in item["Action"]
        )
    ]
    assert policy_write_statements == [statement]
    assert statement["Action"] == "iam:PutRolePolicy"
    assert (
        statement["Resource"]
        == "arn:aws:iam::774051615661:role/sheltergraph-dev-GetMembershipFunctionRole-*"
    )
