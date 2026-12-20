import importlib.util
from copy import deepcopy
from pathlib import Path

import pytest

MODULE_SPEC = importlib.util.spec_from_file_location(
    "inspect_change_set",
    Path(__file__).resolve().parents[2] / "scripts" / "inspect_change_set.py",
)
assert MODULE_SPEC is not None and MODULE_SPEC.loader is not None
MODULE = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(MODULE)
cleanup_change_set = MODULE._cleanup_change_set
find_change_set = MODULE.find_change_set
inspect = MODULE.inspect
prepare_change_set = MODULE.prepare_change_set


class FakePaginator:
    def __init__(self, pages):
        self.pages = pages

    def paginate(self, **kwargs):
        yield from self.pages


class FakeCloudFormation:
    def __init__(
        self,
        changes=None,
        status="CREATE_COMPLETE",
        execution_status="AVAILABLE",
        status_reason="The submitted information didn't contain changes.",
    ):
        self.changes = changes or []
        self.status = status
        self.execution_status = execution_status
        self.status_reason = status_reason
        self.change_set_id = "arn:aws:cloudformation:region:account:changeSet/test/id"
        self.change_set_name = "winterlink-7-1"
        self.client_token = "7-1"
        self.pages = []
        self.deleted = []
        self.create_request = None
        self.current_template = None
        self.proposed_template = None

    def get_paginator(self, operation_name):
        assert operation_name == "list_change_sets"
        return FakePaginator(self.pages)

    def describe_stacks(self, StackName):
        return {
            "Stacks": [
                {
                    "StackStatus": "UPDATE_COMPLETE",
                    "Parameters": [{"ParameterKey": "EnableOptimizer"}],
                }
            ]
        }

    def create_change_set(self, **kwargs):
        self.create_request = kwargs
        return {"Id": self.change_set_id}

    def describe_change_set(self, ChangeSetName, StackName=None):
        matching_summary = next(
            (
                item
                for page in self.pages
                for item in page.get("Summaries", [])
                if item.get("ChangeSetId") == ChangeSetName
            ),
            {},
        )
        return {
            "ChangeSetId": self.change_set_id,
            "ChangeSetName": matching_summary.get("ChangeSetName", self.change_set_name),
            "ClientToken": self.client_token,
            "Status": matching_summary.get("Status", self.status),
            "StatusReason": self.status_reason,
            "ExecutionStatus": matching_summary.get("ExecutionStatus", self.execution_status),
            "Changes": self.changes,
        }

    def get_template(self, StackName=None, ChangeSetName=None, TemplateStage=None):
        assert TemplateStage == "Processed"
        template = self.current_template if StackName else self.proposed_template
        return {"TemplateBody": template}

    def delete_change_set(self, ChangeSetName, StackName):
        self.deleted.append((ChangeSetName, StackName))


def resource_change(action, resource_type, logical_id, replacement="False", details=None):
    resource = {
        "Action": action,
        "ResourceType": resource_type,
        "LogicalResourceId": logical_id,
        "Replacement": replacement,
    }
    if details is not None:
        resource["Details"] = details
    return {"ResourceChange": resource}


def api_body_role_dependency_changes():
    changes = [
        resource_change(
            "Modify",
            "AWS::ApiGatewayV2::Api",
            "ShelterGraphHttpApi",
            details=[
                {
                    "Target": {"Attribute": "Properties", "Name": "Body"},
                    "Evaluation": "Dynamic",
                    "ChangeSource": "ResourceAttribute",
                    "CausingEntity": f"{function_id}.Arn",
                }
                for function_id in ("CreatePlanFunction", "RunSimulationFunction")
            ],
        )
    ]
    for function_id, role_id in (
        ("CreatePlanFunction", "CreatePlanFunctionRole"),
        ("RunSimulationFunction", "RunSimulationFunctionRole"),
    ):
        changes.extend(
            [
                resource_change(
                    "Modify",
                    "AWS::Lambda::Function",
                    function_id,
                    details=[
                        {
                            "Target": {"Attribute": "Properties", "Name": "Role"},
                            "Evaluation": "Dynamic",
                            "ChangeSource": "ResourceAttribute",
                            "CausingEntity": f"{role_id}.Arn",
                        }
                    ],
                ),
                resource_change(
                    "Modify",
                    "AWS::IAM::Role",
                    role_id,
                    details=[
                        {
                            "Target": {"Attribute": "Properties", "Name": "Policies"},
                            "Evaluation": "Dynamic",
                            "ChangeSource": "ResourceAttribute",
                            "CausingEntity": "OptimizerFunction.Arn",
                        }
                    ],
                ),
            ]
        )
    changes.append(
        resource_change(
            "Modify",
            "AWS::Lambda::Function",
            "OptimizerFunction",
            details=[
                {
                    "Target": {"Attribute": "Properties", "Name": "Code"},
                    "Evaluation": "Static",
                    "ChangeSource": "DirectModification",
                }
            ],
        )
    )
    template = {
        "Resources": {
            "ShelterGraphHttpApi": {"Properties": {"Body": {"paths": {"/plans": {}}}}},
            "CreatePlanFunction": {
                "Properties": {"Role": {"Fn::GetAtt": ["CreatePlanFunctionRole", "Arn"]}}
            },
            "RunSimulationFunction": {
                "Properties": {"Role": {"Fn::GetAtt": ["RunSimulationFunctionRole", "Arn"]}}
            },
            "CreatePlanFunctionRole": {"Properties": {"Policies": [{"Action": ["read"]}]}},
            "RunSimulationFunctionRole": {"Properties": {"Policies": [{"Action": ["read"]}]}},
            "OptimizerFunction": {"Properties": {"Code": {"S3Key": "optimizer.zip"}}},
        }
    }
    return changes, template


def membership_profile_changes():
    permission_detail = {
        "Target": {
            "Attribute": "Properties",
            "Name": "Policies",
            "RequiresRecreation": "Never",
        },
        "Evaluation": "Static",
        "ChangeSource": "DirectModification",
    }
    api_detail = {
        "Target": {
            "Attribute": "Properties",
            "Name": "Body",
            "RequiresRecreation": "Never",
        },
        "Evaluation": "Static",
        "ChangeSource": "DirectModification",
    }
    changes = [
        resource_change(
            "Modify",
            "AWS::IAM::Role",
            "GetMembershipFunctionRole",
            details=[permission_detail],
        ),
        resource_change(
            "Modify",
            "AWS::ApiGatewayV2::Api",
            "ShelterGraphHttpApi",
            details=[api_detail],
        ),
    ]
    table_arn = {"Fn::GetAtt": ["UsersTable", "Arn"]}
    security = [{"CognitoAccessToken": ["winterlink/api"]}]
    integration = {
        "type": "aws_proxy",
        "httpMethod": "POST",
        "uri": {"Fn::Sub": "${GetMembershipFunction.Arn}"},
    }
    current_template = {
        "Resources": {
            "GetMembershipFunctionRole": {
                "Properties": {
                    "Policies": [
                        {
                            "PolicyName": "MembershipAccess",
                            "PolicyDocument": {
                                "Version": "2012-10-17",
                                "Statement": [
                                    {
                                        "Effect": "Allow",
                                        "Action": "dynamodb:GetItem",
                                        "Resource": table_arn,
                                    }
                                ],
                            },
                        }
                    ]
                }
            },
            "ShelterGraphHttpApi": {
                "Properties": {
                    "Body": {
                        "security": security,
                        "paths": {
                            "/me": {
                                "get": {
                                    "security": security,
                                    "x-amazon-apigateway-integration": integration,
                                }
                            }
                        },
                    }
                }
            },
        }
    }
    proposed_template = deepcopy(current_template)
    proposed_template["Resources"]["GetMembershipFunctionRole"]["Properties"]["Policies"][0][
        "PolicyDocument"
    ]["Statement"].append(
        {
            "Effect": "Allow",
            "Action": "dynamodb:UpdateItem",
            "Resource": table_arn,
        }
    )
    proposed_template["Resources"]["ShelterGraphHttpApi"]["Properties"]["Body"]["paths"]["/me"][
        "patch"
    ] = {
        "security": security,
        "x-amazon-apigateway-integration": integration,
    }
    return changes, current_template, proposed_template


def summary(name, change_set_id, status="CREATE_COMPLETE", execution_status="AVAILABLE"):
    return {
        "ChangeSetName": name,
        "ChangeSetId": change_set_id,
        "Status": status,
        "ExecutionStatus": execution_status,
    }


def test_find_change_set_matches_exact_name_across_pages():
    client = FakeCloudFormation()
    client.pages = [
        {"Summaries": [summary("winterlink-old-1", "old-id")]},
        {"Summaries": [summary("winterlink-7-1", "exact-id")]},
    ]

    assert find_change_set(client, "sheltergraph-dev", "winterlink-7-1") == "exact-id"
    assert find_change_set(client, "sheltergraph-dev", "winterlink-7-2") is None


def test_find_change_set_rejects_duplicate_exact_names():
    client = FakeCloudFormation()
    client.pages = [
        {"Summaries": [summary("winterlink-7-1", "first-id")]},
        {"Summaries": [summary("winterlink-7-1", "second-id")]},
    ]

    with pytest.raises(RuntimeError, match="Multiple change sets"):
        find_change_set(client, "sheltergraph-dev", "winterlink-7-1")


def test_prepare_uses_returned_change_set_id_and_preserves_parameters(tmp_path):
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "HealthFunction")]
    )
    client.pages = [{"Summaries": []}]
    template = tmp_path / "packaged.yaml"
    template.write_text("AWSTemplateFormatVersion: '2010-09-09'\n", encoding="utf-8")
    output = tmp_path / "github-output"

    change_set_id, report = prepare_change_set(
        client,
        "sheltergraph-dev",
        str(template),
        "winterlink-7-1",
        "7-1",
        str(output),
    )

    assert change_set_id == client.change_set_id
    assert report["executable"] is True
    assert client.create_request["ChangeSetName"] == "winterlink-7-1"
    assert client.create_request["ClientToken"] == "7-1"
    assert client.create_request["ChangeSetType"] == "UPDATE"
    assert client.create_request["Parameters"] == [
        {"ParameterKey": "EnableOptimizer", "UsePreviousValue": True}
    ]
    assert f"change_set_id={client.change_set_id}" in output.read_text(encoding="utf-8")


def test_prepare_accepts_stack_recovered_by_rollback(tmp_path):
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "HealthFunction")]
    )
    client.pages = [{"Summaries": []}]
    client.describe_stacks = lambda StackName: {
        "Stacks": [{"StackStatus": "UPDATE_ROLLBACK_COMPLETE", "Parameters": []}]
    }
    template = tmp_path / "packaged.yaml"
    template.write_text("AWSTemplateFormatVersion: '2010-09-09'\n", encoding="utf-8")

    change_set_id, _ = prepare_change_set(
        client, "sheltergraph-dev", str(template), "winterlink-9-1", "9-1"
    )

    assert change_set_id == client.change_set_id


def test_parameter_override_replaces_previous_value(tmp_path):
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "PublicSheltersFunction")]
    )
    client.pages = [{"Summaries": []}]
    template = tmp_path / "packaged.yaml"
    template.write_text("AWSTemplateFormatVersion: '2010-09-09'\n", encoding="utf-8")

    prepare_change_set(
        client,
        "sheltergraph-dev",
        str(template),
        "winterlink-8-1",
        "8-1",
        None,
        {"EnableOptimizer": "true"},
    )

    assert client.create_request["Parameters"] == [
        {"ParameterKey": "EnableOptimizer", "ParameterValue": "true"}
    ]


def test_empty_change_set_is_a_safe_noop():
    client = FakeCloudFormation(
        changes=[],
        status="FAILED",
        execution_status="UNAVAILABLE",
    )

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["has_changes"] is False
    assert report["executable"] is False


def test_inspect_rejects_non_winterlink_change_set():
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "HealthFunction")]
    )
    client.change_set_name = "samcli-managed-change-set"

    with pytest.raises(RuntimeError, match="non-WinterLink"):
        inspect(client, client.change_set_id, "sheltergraph-dev")


def test_nonempty_failed_change_set_is_not_executable():
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "HealthFunction")],
        status="FAILED",
        execution_status="UNAVAILABLE",
    )

    with pytest.raises(RuntimeError, match="not complete"):
        inspect(client, client.change_set_id, "sheltergraph-dev")


def test_available_change_set_required_for_execution():
    client = FakeCloudFormation(
        [resource_change("Modify", "AWS::Lambda::Function", "HealthFunction")],
        execution_status="UNAVAILABLE",
    )

    with pytest.raises(RuntimeError, match="not executable"):
        inspect(client, client.change_set_id, "sheltergraph-dev")


def test_guard_accepts_only_safe_lambda_changes():
    client = FakeCloudFormation([resource_change("Add", "AWS::Lambda::Function", "HealthFunction")])

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"] == []
    assert len(report["additions"]) == 1


@pytest.mark.parametrize(
    ("resource_type", "logical_id", "property_name"),
    [
        ("AWS::IAM::Role", "CreatePlanFunctionRole", "Policies"),
        ("AWS::ApiGatewayV2::Api", "ShelterGraphHttpApi", "Body"),
    ],
)
def test_guard_allows_unchanged_dynamic_properties_from_lambda_code_updates(
    resource_type, logical_id, property_name
):
    dependency_details = [
        {
            "Target": {"Attribute": "Properties", "Name": "Code"},
            "Evaluation": "Static",
            "ChangeSource": "DirectModification",
        }
    ]
    if resource_type == "AWS::ApiGatewayV2::Api":
        dependency_details.append(
            {
                "Target": {"Attribute": "Properties", "Name": "Role"},
                "Evaluation": "Dynamic",
                "ChangeSource": "ResourceAttribute",
                "CausingEntity": "CreatePlanFunctionRole.Arn",
            }
        )
    client = FakeCloudFormation(
        [
            resource_change(
                "Modify",
                resource_type,
                logical_id,
                details=[
                    {
                        "Target": {"Attribute": "Properties", "Name": property_name},
                        "Evaluation": "Dynamic",
                        "ChangeSource": "ResourceAttribute",
                        "CausingEntity": "OptimizerFunction.Arn",
                    }
                ],
            ),
            resource_change(
                "Modify",
                "AWS::Lambda::Function",
                "OptimizerFunction",
                details=dependency_details,
            ),
        ]
    )
    existing_value = {"target": "unchanged"}
    template = {
        "Resources": {
            logical_id: {"Properties": {property_name: existing_value}},
            "OptimizerFunction": {"Properties": {"Role": {"Fn::GetAtt": ["Role", "Arn"]}}},
        }
    }
    client.current_template = template
    client.proposed_template = template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"] == []
    assert report["verified_noop_dependency_updates"] == [
        {"logical_id": logical_id, "property": property_name}
    ]


def test_guard_allows_unchanged_api_body_through_noop_lambda_role_updates():
    changes, template = api_body_role_dependency_changes()
    client = FakeCloudFormation(changes)
    client.current_template = template
    client.proposed_template = template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"] == []
    assert {
        "logical_id": "ShelterGraphHttpApi",
        "property": "Body",
    } in report["verified_noop_dependency_updates"]


@pytest.mark.parametrize(
    ("logical_id", "property_name"),
    [
        ("ShelterGraphHttpApi", "Body"),
        ("CreatePlanFunctionRole", "Policies"),
    ],
)
def test_guard_blocks_api_body_chain_when_protected_properties_change(logical_id, property_name):
    changes, current_template = api_body_role_dependency_changes()
    proposed_template = deepcopy(current_template)
    proposed_template["Resources"][logical_id]["Properties"][property_name] = {"changed": True}
    client = FakeCloudFormation(changes)
    client.current_template = current_template
    client.proposed_template = proposed_template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"]


def test_guard_blocks_dynamic_protected_property_changes():
    client = FakeCloudFormation(
        [
            resource_change(
                "Modify",
                "AWS::IAM::Role",
                "CreatePlanFunctionRole",
                details=[
                    {
                        "Target": {"Attribute": "Properties", "Name": "Policies"},
                        "Evaluation": "Dynamic",
                        "ChangeSource": "ResourceAttribute",
                        "CausingEntity": "OptimizerFunction.Arn",
                    }
                ],
            ),
            resource_change(
                "Modify",
                "AWS::Lambda::Function",
                "OptimizerFunction",
                details=[
                    {
                        "Target": {"Attribute": "Properties", "Name": "Code"},
                        "Evaluation": "Static",
                        "ChangeSource": "DirectModification",
                    }
                ],
            ),
        ]
    )
    client.current_template = {
        "Resources": {"CreatePlanFunctionRole": {"Properties": {"Policies": ["read"]}}}
    }
    client.proposed_template = {
        "Resources": {"CreatePlanFunctionRole": {"Properties": {"Policies": ["admin"]}}}
    }

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"]


@pytest.mark.parametrize(
    ("action", "resource_type", "logical_id", "replacement"),
    [
        ("Modify", "AWS::DynamoDB::Table", "RequestsTable", "True"),
        ("Remove", "AWS::Cognito::UserPool", "UserPool", "False"),
        ("Modify", "AWS::Cognito::UserPoolResourceServer", "ApiResourceServer", "False"),
        ("Modify", "AWS::ApiGatewayV2::Api", "ShelterGraphHttpApi", "Conditional"),
        ("Add", "AWS::IAM::Role", "NewFunctionRole", "False"),
        ("Modify", "AWS::S3::Bucket", "ArtifactsBucket", "False"),
        ("Import", "AWS::Lambda::Function", "HealthFunction", "False"),
    ],
)
def test_guard_blocks_destructive_or_protected_changes(
    action, resource_type, logical_id, replacement
):
    client = FakeCloudFormation([resource_change(action, resource_type, logical_id, replacement)])

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"]


def test_cleanup_deletes_only_unexecuted_exact_change_set():
    client = FakeCloudFormation()

    deleted = cleanup_change_set(client, "sheltergraph-dev", client.change_set_id)

    assert deleted is True
    assert client.deleted == [(client.change_set_name, "sheltergraph-dev")]


def test_cleanup_rejects_non_winterlink_change_set():
    client = FakeCloudFormation()
    client.change_set_name = "samcli-managed-change-set"

    with pytest.raises(ValueError, match="non-WinterLink"):
        cleanup_change_set(client, "sheltergraph-dev", client.change_set_id)

    assert client.deleted == []


@pytest.mark.parametrize(
    "execution_status",
    ["EXECUTE_IN_PROGRESS", "EXECUTE_COMPLETE", "EXECUTE_FAILED"],
)
def test_cleanup_never_deletes_executed_or_running_change_sets(execution_status):
    client = FakeCloudFormation(execution_status=execution_status)

    deleted = cleanup_change_set(client, "sheltergraph-dev", client.change_set_id)

    assert deleted is False
    assert client.deleted == []


def test_stale_cleanup_paginates_and_only_deletes_owned_unexecuted_sets():
    client = FakeCloudFormation()
    client.pages = [
        {
            "Summaries": [
                summary("other-stack-work", "not-owned"),
                summary("winterlink-old-1", "stale-id"),
            ]
        },
        {
            "Summaries": [
                summary(
                    "winterlink-running-2",
                    "running-id",
                    execution_status="EXECUTE_IN_PROGRESS",
                ),
                summary("winterlink-7-1", "current-id"),
            ]
        },
    ]

    deleted = MODULE.cleanup_stale_change_sets(
        client,
        "sheltergraph-dev",
        current_name="winterlink-7-1",
    )

    assert deleted == ["stale-id"]
    assert client.deleted == [("winterlink-old-1", "sheltergraph-dev")]


def public_workspace_parameter_changes():
    def param(name):
        return {
            "Target": {"Attribute": "Properties", "Name": name, "RequiresRecreation": "Never"},
            "Evaluation": "Static",
            "ChangeSource": "ParameterReference",
            "CausingEntity": "PublicWorkspaceId",
        }

    changes = [
        resource_change(
            "Modify",
            "AWS::IAM::Role",
            "PublicSheltersFunctionRole",
            details=[param("Policies")],
        ),
        resource_change(
            "Modify",
            "AWS::Lambda::Function",
            "PublicSheltersFunction",
            details=[
                param("Environment"),
                {
                    "Target": {"Attribute": "Properties", "Name": "Role"},
                    "Evaluation": "Dynamic",
                    "ChangeSource": "ResourceAttribute",
                    "CausingEntity": "PublicSheltersFunctionRole.Arn",
                },
            ],
        ),
        resource_change(
            "Modify",
            "AWS::ApiGatewayV2::Api",
            "ShelterGraphHttpApi",
            details=[
                {
                    "Target": {"Attribute": "Properties", "Name": "Body"},
                    "Evaluation": "Dynamic",
                    "ChangeSource": "ResourceAttribute",
                    "CausingEntity": "PublicSheltersFunction.Arn",
                }
            ],
        ),
    ]
    template = {
        "Resources": {
            "ShelterGraphHttpApi": {"Properties": {"Body": {"paths": {"/shelters": {}}}}},
            "PublicSheltersFunction": {
                "Properties": {"Role": {"Fn::GetAtt": ["PublicSheltersFunctionRole", "Arn"]}}
            },
        }
    }
    return changes, template


def test_guard_allows_public_workspace_parameter_rollout():
    changes, template = public_workspace_parameter_changes()
    client = FakeCloudFormation(changes)
    client.current_template = template
    client.proposed_template = template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"] == []


def test_guard_allows_only_the_paired_membership_profile_route_and_permission():
    changes, current_template, proposed_template = membership_profile_changes()
    client = FakeCloudFormation(changes)
    client.current_template = current_template
    client.proposed_template = proposed_template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"] == []
    assert report["verified_safe_updates"] == [
        {
            "logical_id": "GetMembershipFunctionRole",
            "property": "Policies",
            "grant": "dynamodb:UpdateItem on UsersTable",
        },
        {
            "logical_id": "ShelterGraphHttpApi",
            "property": "Body",
            "route": "PATCH /me",
        },
    ]


@pytest.mark.parametrize(
    "unsafe_change",
    ["broad_permission", "unauthenticated_route", "extra_route"],
)
def test_guard_blocks_membership_profile_changes_outside_the_narrow_allowlist(unsafe_change):
    changes, current_template, proposed_template = membership_profile_changes()
    if unsafe_change == "broad_permission":
        statements = proposed_template["Resources"]["GetMembershipFunctionRole"]["Properties"][
            "Policies"
        ][0]["PolicyDocument"]["Statement"]
        statements[-1]["Resource"] = "*"
    elif unsafe_change == "unauthenticated_route":
        proposed_template["Resources"]["ShelterGraphHttpApi"]["Properties"]["Body"]["paths"]["/me"][
            "patch"
        ]["security"] = []
    else:
        proposed_template["Resources"]["ShelterGraphHttpApi"]["Properties"]["Body"]["paths"][
            "/admin"
        ] = {"post": {"security": [{"CognitoAccessToken": []}]}}
    client = FakeCloudFormation(changes)
    client.current_template = current_template
    client.proposed_template = proposed_template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert {item["logical_id"] for item in report["destructive"]} == {
        "GetMembershipFunctionRole",
        "ShelterGraphHttpApi",
    }


def test_guard_blocks_policy_change_from_unlisted_parameter():
    changes, template = public_workspace_parameter_changes()
    changes[0]["ResourceChange"]["Details"][0]["CausingEntity"] = "SomeOtherParameter"
    client = FakeCloudFormation(changes)
    client.current_template = template
    client.proposed_template = template

    report = inspect(client, client.change_set_id, "sheltergraph-dev")

    assert report["destructive"]
