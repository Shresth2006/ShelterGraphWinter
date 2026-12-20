"""Prepare the judge identities in a dedicated synthetic workspace (dry run by default)."""

from __future__ import annotations

import argparse
import importlib.util
from pathlib import Path

from demo_support import deployment

from sheltergraph_backend.repositories.serialization import deserialize_item, serialize_item

ACCOUNTS = {
    "help@example.com": "COMMUNITY",
    "admin@example.com": "COORDINATOR",
    "helper@example.com": "RESPONDER",
}
WORKSPACE = "demo-judge"
PASSWORD = "WinterLink@AWS26"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--profile", default=None)
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--team", default="video-team-a")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    for email, role in ACCOUNTS.items():
        print(f"{'Apply' if args.apply else 'Dry run'}: {email} -> {role} in {WORKSPACE}")
    if not args.apply:
        return
    if args.stack not in {"sheltergraph-dev", "sheltergraph-staging"}:
        raise SystemExit("Use a dedicated development or staging stack.")
    session, outputs, tables = deployment(args.profile, args.region, args.stack)
    cognito = session.client("cognito-idp")
    database = session.client("dynamodb")
    pool = outputs["CognitoIssuer"].rsplit("/", 1)[-1]
    team = database.get_item(
        TableName=tables["TeamsTable"],
        Key=serialize_item({"workspaceId": WORKSPACE, "id": args.team}),
        ConsistentRead=True,
    ).get("Item")
    if not team:
        raise SystemExit("Seed the isolated synthetic workspace and team first.")
    spec = importlib.util.spec_from_file_location(
        "provision_demo_users", Path(__file__).with_name("provision-demo-users.py")
    )
    assert spec and spec.loader
    provision = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(provision)
    for email, role in ACCOUNTS.items():
        created = False
        try:
            user = cognito.admin_get_user(UserPoolId=pool, Username=email)
        except cognito.exceptions.UserNotFoundException:
            created = True
            cognito.admin_create_user(
                UserPoolId=pool,
                Username=email,
                MessageAction="SUPPRESS",
                TemporaryPassword=PASSWORD,
                UserAttributes=[{"Name": "email", "Value": email}],
            )
            cognito.admin_set_user_password(
                UserPoolId=pool, Username=email, Password=PASSWORD, Permanent=True
            )
            user = cognito.admin_get_user(UserPoolId=pool, Username=email)
        subject = next(item["Value"] for item in user["UserAttributes"] if item["Name"] == "sub")
        membership = {"id": subject, "workspaceId": WORKSPACE, "role": role, "active": True}
        if role == "RESPONDER":
            membership["teamId"] = args.team
        existing = database.get_item(
            TableName=tables["UsersTable"], Key={"id": {"S": subject}}, ConsistentRead=True
        ).get("Item")
        if existing:
            row = deserialize_item(existing)
            if any(row.get(key) != value for key, value in membership.items()):
                raise SystemExit(f"Conflicting membership for {email}; reconcile manually.")
        elif created and user["UserStatus"] == "CONFIRMED":
            # Never change passwords for existing accounts; only link explicitly named demo users.
            database.put_item(
                TableName=tables["UsersTable"],
                Item=serialize_item(membership),
                ConditionExpression="attribute_not_exists(id)",
            )
        else:
            raise SystemExit(
                f"{email} already exists without a matching membership; reconcile manually."
            )
        if role == "RESPONDER":
            provision.link_team(database, tables, WORKSPACE, args.team, subject)


if __name__ == "__main__":
    main()
