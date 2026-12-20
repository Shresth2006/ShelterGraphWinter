import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any

import boto3
from botocore.exceptions import ClientError

PROTECTED_TYPES = {
    "AWS::DynamoDB::Table",
    "AWS::Cognito::UserPool",
    "AWS::Cognito::UserPoolClient",
    "AWS::Cognito::UserPoolDomain",
    "AWS::Cognito::UserPoolResourceServer",
    "AWS::ApiGatewayV2::Api",
    "AWS::IAM::Role",
    "AWS::IAM::Policy",
    "AWS::S3::Bucket",
}

DESTRUCTIVE_ACTIONS = {"Remove", "Replace"}
EXECUTABLE_STATUS = "AVAILABLE"
EMPTY_CHANGE_REASONS = (
    "didn't contain changes",
    "did not contain changes",
    "no changes",
    "no updates are to be performed",
)
CHANGE_SET_PREFIX = "winterlink-"
SAFE_DYNAMIC_UPDATE_PROPERTIES = {
    "AWS::IAM::Role": "Policies",
    "AWS::ApiGatewayV2::Api": "Body",
}

# Stack parameters whose value changes are reviewed and safe to roll out in place.
SAFE_PARAMETER_NAMES = {"PublicWorkspaceId"}


def _is_safe_parameter_detail(detail: dict[str, Any], property_name: str) -> bool:
    target = detail.get("Target", {})
    return (
        target.get("Attribute") == "Properties"
        and target.get("Name") == property_name
        and target.get("RequiresRecreation", "Never") == "Never"
        and detail.get("ChangeSource") == "ParameterReference"
        and detail.get("CausingEntity") in SAFE_PARAMETER_NAMES
    )


def _is_verified_parameter_role_update(resource: dict[str, Any]) -> bool:
    """IAM role whose only change is Policies driven by a safe stack parameter."""
    if (
        resource.get("ResourceType") != "AWS::IAM::Role"
        or resource.get("Action") != "Modify"
        or resource.get("Replacement") != "False"
    ):
        return False
    details = resource.get("Details", [])
    return bool(details) and all(
        _is_safe_parameter_detail(detail, "Policies")
        for detail in details
        if detail.get("Target", {}).get("Attribute") != "Metadata"
    )


def _template_property_is_unchanged(
    current_template: dict[str, Any],
    proposed_template: dict[str, Any],
    logical_id: str,
    property_name: str,
) -> bool:
    current_resource = current_template.get("Resources", {}).get(logical_id, {})
    proposed_resource = proposed_template.get("Resources", {}).get(logical_id, {})
    current_properties = current_resource.get("Properties", {})
    proposed_properties = proposed_resource.get("Properties", {})
    return (
        property_name in current_properties
        and property_name in proposed_properties
        and current_properties[property_name] == proposed_properties[property_name]
    )


def _is_verified_lambda_code_update(
    resource: dict[str, Any],
    current_template: dict[str, Any],
    proposed_template: dict[str, Any],
) -> bool:
    if (
        resource.get("ResourceType") != "AWS::Lambda::Function"
        or resource.get("Action") != "Modify"
        or resource.get("Replacement") != "False"
    ):
        return False

    details = resource.get("Details", [])
    if not details:
        return False
    has_code_update = False
    for detail in details:
        target = detail.get("Target", {})
        causing_entity = detail.get("CausingEntity")
        if target.get("Attribute") == "Metadata":
            continue
        if (
            target.get("Attribute") == "Properties"
            and target.get("Name") == "Code"
            and detail.get("Evaluation") == "Static"
            and detail.get("ChangeSource") == "DirectModification"
        ) or _is_safe_parameter_detail(detail, "Environment"):
            has_code_update = True
        elif (
            target.get("Attribute") == "Properties"
            and target.get("Name") == "Role"
            and detail.get("Evaluation") == "Dynamic"
            and detail.get("ChangeSource") == "ResourceAttribute"
            and isinstance(causing_entity, str)
            and causing_entity.endswith(".Arn")
            and _template_property_is_unchanged(
                current_template,
                proposed_template,
                resource.get("LogicalResourceId", ""),
                "Role",
            )
        ):
            continue
        else:
            return False
    return has_code_update


def _is_verified_noop_lambda_role_update(
    resource: dict[str, Any],
    changes: list[dict[str, Any]],
    current_template: dict[str, Any],
    proposed_template: dict[str, Any],
) -> bool:
    if (
        resource.get("ResourceType") != "AWS::Lambda::Function"
        or resource.get("Action") != "Modify"
        or resource.get("Replacement") != "False"
    ):
        return False

    details = resource.get("Details", [])
    if not details:
        return False
    role_ids: set[str] = set()
    for detail in details:
        target = detail.get("Target", {})
        causing_entity = detail.get("CausingEntity")
        if target.get("Attribute") == "Metadata":
            continue
        if (
            target.get("Attribute") != "Properties"
            or target.get("Name") != "Role"
            or detail.get("Evaluation") != "Dynamic"
            or detail.get("ChangeSource") != "ResourceAttribute"
            or not isinstance(causing_entity, str)
            or not causing_entity.endswith(".Arn")
        ):
            return False
        role_ids.add(causing_entity[: -len(".Arn")])

    logical_id = resource.get("LogicalResourceId")
    if (
        not role_ids
        or not isinstance(logical_id, str)
        or not _template_property_is_unchanged(
            current_template,
            proposed_template,
            logical_id,
            "Role",
        )
    ):
        return False

    for role_id in role_ids:
        role_changes = [
            change["ResourceChange"]
            for change in changes
            if change.get("ResourceChange", {}).get("LogicalResourceId") == role_id
        ]
        if len(role_changes) != 1 or not _is_verified_noop_dependency_update(
            role_changes[0],
            changes,
            current_template,
            proposed_template,
        ):
            return False
    return True


def list_change_sets(client: Any, stack: str) -> list[dict[str, Any]]:
    paginator = client.get_paginator("list_change_sets")
    return [
        summary
        for page in paginator.paginate(StackName=stack)
        for summary in page.get("Summaries", [])
    ]


def find_change_set(client: Any, stack: str, change_set_name: str) -> str | None:
    matches = [
        summary
        for summary in list_change_sets(client, stack)
        if summary.get("ChangeSetName") == change_set_name
    ]
    if len(matches) > 1:
        raise RuntimeError(f"Multiple change sets found with exact name {change_set_name!r}")
    return matches[0].get("ChangeSetId") if matches else None


def _is_empty_failure(status: str, reason: str, changes: list[dict[str, Any]]) -> bool:
    lowered = reason.lower()
    return (
        not changes
        and status == "FAILED"
        and any(phrase in lowered for phrase in EMPTY_CHANGE_REASONS)
    )


def _is_verified_noop_dependency_update(
    resource: dict[str, Any],
    changes: list[dict[str, Any]],
    current_template: dict[str, Any] | None,
    proposed_template: dict[str, Any] | None,
) -> bool:
    resource_type = resource.get("ResourceType")
    if not isinstance(resource_type, str):
        return False
    property_name = SAFE_DYNAMIC_UPDATE_PROPERTIES.get(resource_type)
    if (
        not property_name
        or resource.get("Action") != "Modify"
        or resource.get("Replacement") != "False"
        or current_template is None
        or proposed_template is None
    ):
        return False

    details = resource.get("Details", [])
    if not details:
        return False
    dependency_ids: set[str] = set()
    for detail in details:
        target = detail.get("Target", {})
        causing_entity = detail.get("CausingEntity", "")
        if (
            target.get("Attribute") != "Properties"
            or target.get("Name") != property_name
            or detail.get("ChangeSource") != "ResourceAttribute"
            or detail.get("Evaluation") != "Dynamic"
            or not causing_entity.endswith(".Arn")
        ):
            return False
        dependency_ids.add(causing_entity[: -len(".Arn")])

    for dependency_id in dependency_ids:
        dependency_changes = [
            change["ResourceChange"]
            for change in changes
            if change.get("ResourceChange", {}).get("LogicalResourceId") == dependency_id
        ]
        if len(dependency_changes) != 1:
            return False
        dependency = dependency_changes[0]
        is_code_update = _is_verified_lambda_code_update(
            dependency,
            current_template,
            proposed_template,
        )
        is_noop_role_update = (
            resource_type == "AWS::ApiGatewayV2::Api"
            and _is_verified_noop_lambda_role_update(
                dependency,
                changes,
                current_template,
                proposed_template,
            )
        )
        if not is_code_update and not is_noop_role_update:
            return False

    logical_id = resource.get("LogicalResourceId")
    if not isinstance(logical_id, str):
        return False
    return _template_property_is_unchanged(
        current_template,
        proposed_template,
        logical_id,
        property_name,
    )


def inspect(client: Any, change_set_id: str, stack: str | None = None) -> dict[str, Any]:
    request: dict[str, str] = {"ChangeSetName": change_set_id}
    if stack:
        request["StackName"] = stack
    change_set = client.describe_change_set(**request)
    changes = change_set.get("Changes", [])
    status = change_set.get("Status", "UNKNOWN")
    reason = change_set.get("StatusReason", "")
    execution_status = change_set.get("ExecutionStatus", "UNKNOWN")
    change_set_name = change_set.get("ChangeSetName")
    if not change_set_name or not change_set_name.startswith(CHANGE_SET_PREFIX):
        raise RuntimeError(f"Refusing to inspect non-WinterLink change set {change_set_id}")
    is_empty = _is_empty_failure(status, reason, changes) or (
        status == "CREATE_COMPLETE" and not changes
    )
    report: dict[str, Any] = {
        "change_set_id": change_set.get("ChangeSetId", change_set_id),
        "change_set_name": change_set_name,
        "status": status,
        "status_reason": reason,
        "execution_status": execution_status,
        "has_changes": bool(changes),
        "executable": status == "CREATE_COMPLETE"
        and execution_status == EXECUTABLE_STATUS
        and bool(changes),
        "additions": [],
        "modifications": [],
        "removals": [],
        "replacements": [],
        "destructive": [],
        "verified_noop_dependency_updates": [],
    }

    if is_empty:
        report["has_changes"] = False
        report["executable"] = False
        return report

    if status != "CREATE_COMPLETE":
        raise RuntimeError(
            f"Change set {change_set_id} is not complete: {status}: {reason or 'no status reason'}"
        )
    if execution_status != EXECUTABLE_STATUS:
        raise RuntimeError(f"Change set {change_set_id} is not executable: {execution_status}")

    templates: tuple[dict[str, Any], dict[str, Any]] | None = None
    if stack and any(
        change.get("ResourceChange", {}).get("ResourceType") in SAFE_DYNAMIC_UPDATE_PROPERTIES
        for change in changes
    ):
        current_template = client.get_template(
            StackName=stack,
            TemplateStage="Processed",
        ).get("TemplateBody")
        proposed_template = client.get_template(
            ChangeSetName=change_set_id,
            TemplateStage="Processed",
        ).get("TemplateBody")
        if isinstance(current_template, dict) and isinstance(proposed_template, dict):
            templates = (current_template, proposed_template)

    for change in changes:
        resource = change["ResourceChange"]
        action = resource["Action"]
        logical_id = resource["LogicalResourceId"]
        resource_type = resource["ResourceType"]
        replacement = resource.get("Replacement", "False")
        item = {
            "logical_id": logical_id,
            "resource_type": resource_type,
            "action": action,
            "replacement": replacement,
        }
        if action == "Add":
            report["additions"].append(item)
        elif action == "Modify":
            report["modifications"].append(item)
        elif action == "Remove":
            report["removals"].append(item)
        if replacement != "False":
            report["replacements"].append(item)
        verified_noop_dependency = templates is not None and _is_verified_noop_dependency_update(
            resource,
            changes,
            templates[0],
            templates[1],
        )
        verified_parameter_role = _is_verified_parameter_role_update(resource)
        if verified_parameter_role:
            report["verified_noop_dependency_updates"].append(
                {"logical_id": logical_id, "property": "Policies"}
            )
        verified_property = SAFE_DYNAMIC_UPDATE_PROPERTIES.get(resource_type)
        if verified_noop_dependency and verified_property is not None:
            report["verified_noop_dependency_updates"].append(
                {"logical_id": logical_id, "property": verified_property}
            )
        if (
            action in DESTRUCTIVE_ACTIONS
            or replacement != "False"
            or action not in {"Add", "Modify"}
            or (
                action in {"Add", "Modify"}
                and resource_type in PROTECTED_TYPES
                and not verified_noop_dependency
                and not verified_parameter_role
            )
        ):
            report["destructive"].append(item)
    return report


def _write_output(path: str | None, key: str, value: str) -> None:
    if path:
        with Path(path).open("a", encoding="utf-8") as output:
            output.write(f"{key}={value}\n")


def _find_existing_run_change_set(
    client: Any,
    stack: str,
    change_set_name: str,
    client_token: str,
) -> str | None:
    change_set_id = find_change_set(client, stack, change_set_name)
    if not change_set_id:
        return None
    existing = client.describe_change_set(
        ChangeSetName=change_set_id,
        StackName=stack,
    )
    if existing.get("ClientToken") != client_token:
        raise RuntimeError(
            f"Change set name {change_set_name!r} exists with a different client token"
        )
    return change_set_id


def _cleanup_change_set(client: Any, stack: str, change_set_id: str) -> bool:
    change_set = client.describe_change_set(
        ChangeSetName=change_set_id,
        StackName=stack,
    )
    status = change_set.get("Status")
    execution_status = change_set.get("ExecutionStatus")
    change_set_name = change_set.get("ChangeSetName")
    if not change_set_name or not change_set_name.startswith(CHANGE_SET_PREFIX):
        raise ValueError(f"Refusing to clean non-WinterLink change set {change_set_id}")
    if status not in {"CREATE_COMPLETE", "FAILED"}:
        return False
    if execution_status not in {"AVAILABLE", "UNAVAILABLE"}:
        return False
    client.delete_change_set(
        ChangeSetName=change_set_name,
        StackName=stack,
    )
    return True


def cleanup_stale_change_sets(
    client: Any,
    stack: str,
    current_name: str,
    prefix: str = CHANGE_SET_PREFIX,
) -> list[str]:
    deleted = []
    for summary in list_change_sets(client, stack):
        name = summary.get("ChangeSetName", "")
        if name == current_name or not name.startswith(prefix):
            continue
        if summary.get("Status") not in {"CREATE_COMPLETE", "FAILED"}:
            continue
        change_set_id = summary.get("ChangeSetId")
        if change_set_id and _cleanup_change_set(client, stack, change_set_id):
            deleted.append(change_set_id)
    return deleted


def _wait_for_change_set(
    client: Any,
    stack: str,
    change_set_id: str,
    timeout_seconds: int = 900,
    poll_interval: float = 5,
) -> dict[str, Any]:
    deadline = time.monotonic() + timeout_seconds
    while True:
        change_set = client.describe_change_set(
            ChangeSetName=change_set_id,
            StackName=stack,
        )
        status = change_set.get("Status")
        if status in {"CREATE_COMPLETE", "FAILED"}:
            return inspect(client, change_set_id, stack)
        if status not in {"CREATE_PENDING", "CREATE_IN_PROGRESS"}:
            raise RuntimeError(f"Unexpected change-set status {status!r}")
        if time.monotonic() >= deadline:
            raise TimeoutError(f"Timed out creating change set {change_set_id}")
        time.sleep(poll_interval)


def prepare_change_set(
    client: Any,
    stack: str,
    template_file: str,
    change_set_name: str,
    client_token: str,
    output_file: str | None = None,
    parameter_overrides: dict[str, str] | None = None,
) -> tuple[str, dict[str, Any]]:
    overrides = parameter_overrides or {}
    stack_detail = client.describe_stacks(StackName=stack)["Stacks"][0]
    if stack_detail.get("StackStatus") not in {"CREATE_COMPLETE", "UPDATE_COMPLETE"}:
        raise RuntimeError(
            f"Refusing to create a change set for stack in state {stack_detail.get('StackStatus')}"
        )

    deleted = cleanup_stale_change_sets(client, stack, change_set_name)
    _write_output(output_file, "cleaned_change_sets", ",".join(deleted))

    change_set_id = _find_existing_run_change_set(
        client,
        stack,
        change_set_name,
        client_token,
    )
    if not change_set_id:
        template_body = Path(template_file).read_text(encoding="utf-8")
        if len(template_body.encode("utf-8")) > 51_200:
            raise ValueError(
                "Packaged CloudFormation template exceeds the 51,200-byte TemplateBody limit"
            )
        parameters = [
            (
                {"ParameterKey": parameter["ParameterKey"], "ParameterValue": overrides[key]}
                if (key := parameter["ParameterKey"]) in overrides
                else {"ParameterKey": key, "UsePreviousValue": True}
            )
            for parameter in stack_detail.get("Parameters", [])
        ]
        try:
            response = client.create_change_set(
                StackName=stack,
                ChangeSetName=change_set_name,
                ClientToken=client_token,
                ChangeSetType="UPDATE",
                TemplateBody=template_body,
                Parameters=parameters,
                Capabilities=["CAPABILITY_IAM"],
                Description=f"GitHub Actions run {change_set_name}",
            )
            change_set_id = response["Id"]
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") != "AlreadyExistsException":
                raise
            change_set_id = _find_existing_run_change_set(
                client,
                stack,
                change_set_name,
                client_token,
            )
            if not change_set_id:
                raise RuntimeError(
                    f"Change set {change_set_name!r} already exists but could not be found"
                ) from error

    _write_output(output_file, "change_set_id", change_set_id)
    report = _wait_for_change_set(client, stack, change_set_id)
    _write_output(output_file, "has_changes", str(report["has_changes"]).lower())
    return change_set_id, report


def _print_report(report: dict[str, Any]) -> None:
    print(json.dumps(report, indent=2, default=str))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["prepare", "inspect", "cleanup"])
    parser.add_argument("--stack", default="sheltergraph-dev")
    parser.add_argument("--region", default="ap-southeast-2")
    parser.add_argument("--template-file")
    parser.add_argument("--change-set-id")
    parser.add_argument("--change-set-name")
    parser.add_argument("--client-token")
    parser.add_argument("--github-output")
    parser.add_argument(
        "--parameter-override",
        action="append",
        default=[],
        metavar="KEY=VALUE",
        help="Set a stack parameter explicitly instead of reusing its previous value",
    )
    args = parser.parse_args()
    client = boto3.client("cloudformation", region_name=args.region)

    if args.command == "prepare":
        if not args.template_file or not args.change_set_name or not args.client_token:
            parser.error("prepare requires --template-file, --change-set-name, and --client-token")
        overrides = dict(item.split("=", 1) for item in args.parameter_override)
        change_set_id, report = prepare_change_set(
            client,
            args.stack,
            args.template_file,
            args.change_set_name,
            args.client_token,
            args.github_output,
            overrides,
        )
        _print_report(report)
        if not report["executable"] and report["has_changes"]:
            return 3
        return 0

    if args.command == "inspect":
        if args.change_set_id:
            change_set_id = args.change_set_id
        elif args.change_set_name:
            found_change_set_id = find_change_set(client, args.stack, args.change_set_name)
            if not found_change_set_id:
                raise RuntimeError(f"No change set found with exact name {args.change_set_name!r}")
            change_set_id = found_change_set_id
        else:
            parser.error("inspect requires --change-set-id or --change-set-name")
        report = inspect(client, change_set_id, args.stack)
        _print_report(report)
        if not report["has_changes"]:
            _write_output(args.github_output, "has_changes", "false")
            return 0
        _write_output(args.github_output, "change_set_id", change_set_id)
        _write_output(args.github_output, "has_changes", "true")
        if report["destructive"]:
            print(
                "Deployment blocked: destructive or protected-resource changes detected.",
                file=sys.stderr,
            )
            return 2
        return 0

    if not args.change_set_id:
        parser.error("cleanup requires --change-set-id")
    deleted = _cleanup_change_set(client, args.stack, args.change_set_id)
    print(json.dumps({"change_set_id": args.change_set_id, "deleted": deleted}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
