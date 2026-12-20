import type { RequestLifecycleStatus } from "@/lib/stateMachines";

export const CONSENT_HEADLINE = "Who sees location?";

export const CONSENT_BODY_SELF = "Only rescue staff will see your exact location.";

export const CONSENT_BODY_REPORT = "Only an approximate area is shared.";

export const CONSENT_WHY_SELF =
  "Exact coordinates are shown only to verified coordinators and your assigned rescue team for this request, and are removed automatically after completion.";

export const CONSENT_WHY_REPORT =
  "Community reports snap your pin to an approximate neighborhood cell. No personal names, photos, or exact coordinates are saved.";

export const REPORT_APPROXIMATE_NOTICE = "Only an approximate area is shared.";

export const STATUS_SHORT_TITLE: Record<RequestLifecycleStatus, string> = {
  PENDING_VERIFICATION: "Waiting to check",
  VERIFIED: "Verified",
  RESERVED: "Reserved",
  PICKED_UP: "Picked up",
  ADMITTED: "Admitted",
  CANCELLED: "Cancelled",
};

export const STATUS_EXPLANATION_COPY: Record<RequestLifecycleStatus, string> = {
  PENDING_VERIFICATION: "A coordinator will review your request. This isn't a rescue yet.",
  VERIFIED: "Your request is verified and waiting for a place.",
  RESERVED: "A shelter place is reserved for your group.",
  PICKED_UP: "A responder picked up your group.",
  ADMITTED: "Your group has arrived at the shelter.",
  CANCELLED: "This request was cancelled and no beds are held.",
};
