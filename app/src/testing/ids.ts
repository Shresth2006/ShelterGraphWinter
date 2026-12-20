export const TEST_IDS = {
  // Navigation & shell
  topAppBar: "top-app-bar",
  topAppBarBack: "top-app-bar-back",
  roleChip: "role-chip",
  tabBar: "tab-bar",
  tabItem: (name: string) => `tab-${name}`,
  offlineBanner: "global-offline-banner",
  simulationBanner: "simulation-persistent-banner",

  // Community
  communityHeroBeds: "community-hero-beds",
  communityRequestBtn: "community-request-assistance-btn",
  communityReportBtn: "community-report-someone-btn",
  communityCurrentRequestCard: "community-current-request-card",
  communityViewToggle: "community-view-toggle",
  communityFilterStrip: "community-filter-strip",
  communitySortStrip: "community-sort-strip",
  communityRefreshBtn: "community-refresh-btn",
  communityShelterList: "community-shelter-list",
  shelterCard: (id: string) => `shelter-card-${id}`,
  shelterMarker: (id: string) => `shelter-marker-${id}`,
  shelterSheet: "shelter-bottom-sheet",
  shelterSheetRequestBtn: "shelter-sheet-request-btn",
  shelterSheetDirectionsBtn: "shelter-sheet-directions-btn",

  // Location Confirm & Request Form & Review
  locationUseGpsBtn: "location-use-gps-btn",
  locationManualPinBtn: "location-manual-pin-btn",
  locationConsentCheckbox: "location-consent-checkbox",
  locationConfirmBtn: "location-confirm-btn",
  requestSourceStrip: "request-source-strip",
  requestGroupStepper: "request-group-stepper",
  requestGroupMinus: "request-group-minus",
  requestGroupPlus: "request-group-plus",
  requestSelfTravelToggle: "request-self-travel-toggle",
  requestContinueBtn: "request-continue-btn",
  requestDiscardBtn: "request-discard-btn",
  reviewSubmitBtn: "review-submit-btn",
  reviewRetryBtn: "review-retry-btn",

  // My Status
  myStatusHeroStep: "my-status-hero-step",
  myStatusLabel: "my-status-label",
  myStatusTimeline: "my-status-timeline",
  myStatusRefreshBtn: "my-status-refresh-btn",

  // Coordinator
  coordStatusStrip: "coord-status-strip",
  coordQueueHero: "coord-queue-hero",
  coordQueueSegment: "coord-queue-segment",
  coordQueueRow: (id: string) => `coord-queue-row-${id}`,
  verifySheet: "verify-bottom-sheet",
  verifyShowExactBtn: "verify-show-exact-btn",
  verifyUrgencyStrip: "verify-urgency-strip",
  verifyConfirmBtn: "verify-confirm-btn",
  coordMapLayers: "coord-map-layers",
  planGenerateBtn: "plan-generate-btn",
  planApproveBtn: "plan-approve-btn",
  planApproveConfirmBtn: "plan-approve-confirm-btn",
  planReoptimizeBtn: "plan-reoptimize-btn",
  planRefreshBtn: "plan-refresh-btn",
  planAssignmentRow: (id: string) => `plan-assignment-row-${id}`,
  planExplanationToggle: (id: string) => `plan-explanation-toggle-${id}`,
  shelterCloseBtn: (id: string) => `shelter-close-btn-${id}`,
  shelterCloseConfirmBtn: "shelter-close-confirm-btn",
  needsReviewStrip: "needs-review-strip",

  // Responder
  responderHeroGroup: "responder-hero-group",
  responderNextActionBtn: "responder-next-action-btn",
  responderConfirmActionBtn: "responder-confirm-action-btn",
  responderSharingToggle: "responder-sharing-toggle",

  // Lab
  labEntryCard: "lab-entry-card",
  labControls: "lab-controls-strip",
  labComparisonTable: "lab-comparison-table",
  labEventRow: (index: number) => `lab-event-row-${index}`,

  // Dev
  devScenarioBtn: (name: string) => `dev-scenario-${name}`,
  devRoleBtn: (role: string) => `dev-role-${role}`,
} as const;
