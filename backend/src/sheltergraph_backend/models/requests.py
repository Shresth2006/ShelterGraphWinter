"""Community request inputs. Ownership, urgency and authorization are server decisions."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, TypeAdapter, field_validator

Requirement = Literal["general", "women", "family", "medical", "elderly"]
TransportMode = Literal["ASSISTED", "SELF_TRAVEL"]
Version = Annotated[int, Field(strict=True, ge=1)]
Urgency = Annotated[int, Field(strict=True, ge=1, le=5)]


class StrictInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Coordinates(StrictInput):
    lat: Annotated[float, Field(strict=True, ge=-90, le=90, allow_inf_nan=False)]
    lng: Annotated[float, Field(strict=True, ge=-180, le=180, allow_inf_nan=False)]


class PickupInput(StrictInput):
    preciseCoordinates: Coordinates
    accuracyMeters: Annotated[float, Field(strict=True, ge=0, allow_inf_nan=False)] | None = None
    capturedAt: AwareDatetime
    consentAt: AwareDatetime
    shareContact: bool | None = None

    @field_validator("capturedAt", "consentAt", mode="before")
    @classmethod
    def require_timestamp_text(cls, value: Any) -> Any:
        if not isinstance(value, str | datetime):
            raise ValueError("A timezone-aware ISO timestamp is required")
        return value

    @field_validator("capturedAt", "consentAt")
    @classmethod
    def to_utc(cls, value: datetime) -> datetime:
        return value.astimezone(UTC)

    @field_validator("consentAt")
    @classmethod
    def consent_follows_capture(cls, value: datetime, info: Any) -> datetime:
        captured_at = info.data.get("capturedAt")
        if captured_at is not None and value < captured_at:
            raise ValueError("Consent cannot precede capture")
        return value


class _RequestInput(StrictInput):
    groupSize: Annotated[int, Field(strict=True, ge=1)]
    requirements: list[Requirement]
    coarseCoordinates: Coordinates

    @field_validator("requirements")
    @classmethod
    def unique_requirements(cls, value: list[Requirement]) -> list[Requirement]:
        if len(set(value)) != len(value):
            raise ValueError("Requirements must be unique")
        return value


class SelfRequestInput(_RequestInput):
    source: Literal["SELF"]
    transportPreference: TransportMode | None = None
    pickup: PickupInput | None = None


class CommunityReportInput(_RequestInput):
    source: Literal["COMMUNITY"]


RequestInput = Annotated[SelfRequestInput | CommunityReportInput, Field(discriminator="source")]
request_input = TypeAdapter(RequestInput)


class VerifyRequestInput(StrictInput):
    urgency: Urgency
    approvedMode: TransportMode
    expectedVersion: Version
