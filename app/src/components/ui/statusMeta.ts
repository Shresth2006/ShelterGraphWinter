import type { WinterIconName } from "./Icon";

export type AllStatusKey =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "RESERVED"
  | "PICKED_UP"
  | "ADMITTED"
  | "CANCELLED"
  | "NEEDS_REVIEW"
  | "PROPOSED"
  | "PARTIALLY_APPROVED"
  | "APPROVED"
  | "STALE"
  | "FAILED"
  | "OPEN"
  | "CLOSED"
  | "FULL"
  | "AVAILABLE"
  | "BUSY"
  | "OFFLINE";

export type PillSemanticTone =
  | "amber"
  | "ice"
  | "success"
  | "muted"
  | "danger"
  | "navy"
  | "default"
  | "atmospheric"
  | "heavy"
  | "positive"
  | "warm";

export interface StatusMeta {
  label: string;
  labelKey: string;
  icon: WinterIconName;
  a11yText: string;
  pillTone: PillSemanticTone;
  inverted?: boolean;
  hatched?: boolean;
  muted?: boolean;
}

export const STATUS_META: Record<AllStatusKey, StatusMeta> = {
  PENDING_VERIFICATION: {
    label: "Awaiting verification",
    labelKey: "label.statusWaiting",
    icon: "hourglass",
    a11yText: "Awaiting verification",
    pillTone: "atmospheric",
  },
  VERIFIED: {
    label: "Verified",
    labelKey: "label.statusVerified",
    icon: "check-circle",
    a11yText: "Verified",
    pillTone: "heavy",
  },
  RESERVED: {
    label: "Reserved",
    labelKey: "label.statusReserved",
    icon: "house-line",
    a11yText: "Reserved",
    pillTone: "positive",
  },
  PICKED_UP: {
    label: "Picked up",
    labelKey: "label.statusPickedUp",
    icon: "bus",
    a11yText: "Picked up",
    pillTone: "heavy",
  },
  ADMITTED: {
    label: "Admitted",
    labelKey: "label.statusAdmitted",
    icon: "shield-check",
    a11yText: "Admitted to shelter",
    pillTone: "positive",
  },
  CANCELLED: {
    label: "Cancelled",
    labelKey: "label.statusCancelled",
    icon: "x-circle",
    a11yText: "Cancelled",
    pillTone: "muted",
    muted: true,
  },
  NEEDS_REVIEW: {
    label: "Needs review",
    labelKey: "label.statusNeedsReview",
    icon: "warning",
    a11yText: "Needs human review",
    pillTone: "warm",
  },
  PROPOSED: {
    label: "Proposed",
    labelKey: "label.statusProposed",
    icon: "path",
    a11yText: "Proposed assignment, not yet reserved",
    pillTone: "heavy",
  },
  PARTIALLY_APPROVED: {
    label: "Partial",
    labelKey: "label.statusReserved",
    icon: "list-checks",
    a11yText: "Partially approved",
    pillTone: "heavy",
  },
  APPROVED: {
    label: "Approved",
    labelKey: "label.statusReserved",
    icon: "shield-check",
    a11yText: "Approved",
    pillTone: "positive",
  },
  STALE: {
    label: "Stale",
    labelKey: "label.statusNeedsReview",
    icon: "arrows-clockwise",
    a11yText: "Stale data, refresh required",
    pillTone: "warm",
  },
  FAILED: {
    label: "Failed",
    labelKey: "label.statusUnknown",
    icon: "warning-circle",
    a11yText: "Failed",
    pillTone: "danger",
  },
  OPEN: {
    label: "Open",
    labelKey: "label.open",
    icon: "house-line",
    a11yText: "Shelter open",
    pillTone: "positive",
  },
  CLOSED: {
    label: "Closed",
    labelKey: "label.closed",
    icon: "lock-key",
    a11yText: "Shelter closed",
    pillTone: "warm",
    hatched: true,
  },
  FULL: {
    label: "Full",
    labelKey: "label.closed",
    icon: "bed",
    a11yText: "Shelter full",
    pillTone: "warm",
  },
  AVAILABLE: {
    label: "Available",
    labelKey: "label.open",
    icon: "bus",
    a11yText: "Team available",
    pillTone: "positive",
  },
  BUSY: {
    label: "Busy",
    labelKey: "label.closed",
    icon: "bus",
    a11yText: "Team busy",
    pillTone: "navy",
    inverted: true,
  },
  OFFLINE: {
    label: "Offline",
    labelKey: "label.closed",
    icon: "wifi-slash",
    a11yText: "Offline",
    pillTone: "muted",
    muted: true,
  },
};

export function normalizeStatusKey(raw: string): AllStatusKey {
  const upper = raw.trim().toUpperCase().replace(/\s+/g, "_");
  if (upper in STATUS_META) {
    return upper as AllStatusKey;
  }
  if (upper === "REQUESTED") return "PENDING_VERIFICATION";
  if (upper === "PLANNED") return "PROPOSED";
  return "PENDING_VERIFICATION";
}

export type UrgencyLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface UrgencyMeta {
  level: UrgencyLevel;
  numeric: number;
  label: string;
  labelKey: string;
  icon: WinterIconName;
  variant: "duotone" | "regular";
  pillTone: PillSemanticTone;
  inverted: boolean;
  a11yText: string;
}

export const URGENCY_META: Record<UrgencyLevel, UrgencyMeta> = {
  LOW: {
    level: "LOW",
    numeric: 1,
    label: "Low",
    labelKey: "label.low",
    icon: "arrow-down",
    variant: "duotone",
    pillTone: "default",
    inverted: false,
    a11yText: "Urgency low",
  },
  MEDIUM: {
    level: "MEDIUM",
    numeric: 3,
    label: "Medium",
    labelKey: "label.medium",
    icon: "minus",
    variant: "duotone",
    pillTone: "atmospheric",
    inverted: false,
    a11yText: "Urgency medium",
  },
  HIGH: {
    level: "HIGH",
    numeric: 4,
    label: "High",
    labelKey: "label.high",
    icon: "arrow-up",
    variant: "duotone",
    pillTone: "warm",
    inverted: false,
    a11yText: "Urgency high",
  },
  CRITICAL: {
    level: "CRITICAL",
    numeric: 5,
    label: "Critical",
    labelKey: "label.critical",
    icon: "warning-circle",
    variant: "duotone",
    pillTone: "danger",
    inverted: false,
    a11yText: "Urgency critical",
  },
};

export function numericUrgencyToLevel(urgency?: number): UrgencyLevel {
  if (!urgency || urgency <= 2) return "LOW";
  if (urgency === 3) return "MEDIUM";
  if (urgency === 4) return "HIGH";
  return "CRITICAL";
}
