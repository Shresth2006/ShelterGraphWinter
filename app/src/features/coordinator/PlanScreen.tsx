import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { CoordinatorState, PlanningProposal } from "@/api/client";
import { describeAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { DataGrid } from "@/components/domain/DataGrid";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { Badge, StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Checkbox } from "@/components/ui/Inputs";
import { GroupHeader } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { formatDurationSeconds } from "@/lib/format";
import { queryKeys } from "@/state/queryClient";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { CoordinatorHeaderStrip, NeedsReviewStrip } from "./CoordinatorHeaderStrip";
import { useApprovePlanMutation, useCreatePlanMutation } from "./mutations";
import { translateUnassignedReason } from "./reasonCopy";

export const MAX_BATCH_APPROVAL = 5;

export function diffSnapshots(prev?: CoordinatorState, next?: CoordinatorState): string | null {
  if (!prev || !next || prev.snapshotVersion === next.snapshotVersion) return null;
  for (const nextShelter of next.shelters) {
    const prevShelter = prev.shelters.find((s) => s.id === nextShelter.id);
    if (prevShelter && prevShelter.availableBeds !== nextShelter.availableBeds) {
      return `SHELTER ${nextShelter.id.toUpperCase()} BEDS ${prevShelter.availableBeds} → ${nextShelter.availableBeds}`;
    }
    if (prevShelter && prevShelter.status !== nextShelter.status) {
      return `SHELTER ${nextShelter.id.toUpperCase()} STATUS ${prevShelter.status} → ${nextShelter.status}`;
    }
  }
  return `SNAPSHOT UPDATED V${prev.snapshotVersion} → V${next.snapshotVersion}`;
}

export function PlanScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const { workspaceId } = useEffectiveSession();
  const { isOnline } = useOnlineFocusWiring();

  const [solver, setSolver] = useState<"cpsat" | "greedy">("cpsat");
  const [plan, setPlan] = useState<PlanningProposal | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [staleConflict, setStaleConflict] = useState(false);
  const [approvalSummary, setApprovalSummary] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [stateDiffLine, setStateDiffLine] = useState<string | null>(null);
  const prevSnapshotRef = useRef<CoordinatorState | undefined>(undefined);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  const generateMutation = useCreatePlanMutation(workspaceId);
  const approveMutation = useApprovePlanMutation(workspaceId);

  const state = stateQuery.data;

  useEffect(() => {
    if (!generateMutation.isPending) return;
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [generateMutation.isPending]);

  const isPlanSnapshotStale =
    staleConflict ||
    (Boolean(plan) && Boolean(state) && plan!.snapshotVersion !== state!.snapshotVersion);

  const handleRefreshState = async () => {
    const previous = prevSnapshotRef.current ?? state;
    const res = await stateQuery.refetch();
    const diff = diffSnapshots(previous, res.data);
    if (diff) setStateDiffLine(diff);
    prevSnapshotRef.current = res.data;
  };

  const handleGenerate = () => {
    setElapsedSec(0);
    setStaleConflict(false);
    setApprovalSummary(null);
    setStateDiffLine(null);
    setSelectedIds([]);
    prevSnapshotRef.current = state;
    generateMutation.mutate(
      { solver, expectedSnapshotVersion: state?.snapshotVersion },
      {
        onSuccess: (created) => {
          setPlan(created);
          AccessibilityInfo.announceForAccessibility(
            `Plan generated with ${created.assignments.length} proposed assignments`,
          );
        },
      },
    );
  };

  const toggleCandidate = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= MAX_BATCH_APPROVAL) return prev;
      return [...prev, id];
    });
  };

  const selectedAssignments = useMemo(
    () => (plan?.assignments ?? []).filter((a) => selectedIds.includes(a.id)),
    [plan, selectedIds],
  );

  const handleApproveConfirmed = async () => {
    if (!plan || selectedIds.length === 0) return;
    prevSnapshotRef.current = state;
    let approvedCount = 0;
    let conflictCount = 0;
    let workingPlan = plan;

    for (const candidateId of selectedIds) {
      try {
        const res = await approveMutation.mutateAsync({
          planId: workingPlan.id,
          body: {
            assignmentIds: [candidateId],
            expectedPlanVersion: workingPlan.version,
            snapshotVersion: workingPlan.snapshotVersion,
          },
        });
        approvedCount += res.committedAssignmentIds.length;
        workingPlan = {
          ...workingPlan,
          version: res.planVersion,
          snapshotVersion: res.workspaceRevision,
          status: res.status,
          assignments: workingPlan.assignments.filter((a) => a.id !== candidateId),
        };
      } catch {
        conflictCount += 1;
        setStaleConflict(true);
        break;
      }
    }

    setPlan({
      ...workingPlan,
      status: conflictCount > 0 ? "STALE" : workingPlan.status,
    });
    setSelectedIds([]);
    setConfirmOpen(false);
    const summary =
      conflictCount > 0
        ? `${approvedCount} APPROVED · ${conflictCount} CONFLICT (PLAN STALE)`
        : `${approvedCount} APPROVED`;
    setApprovalSummary(summary);
    AccessibilityInfo.announceForAccessibility(summary);
  };

  const totalPeoplePlaced = useMemo(() => {
    if (!plan || !state) return 0;
    return plan.assignments.reduce((sum, a) => {
      const req = state.requests.find((r) => r.request.id === a.requestId);
      return sum + (req?.request.groupSize ?? 1);
    }, 0);
  }, [plan, state]);

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <CoordinatorHeaderStrip state={state} unmatchedCount={plan?.unassigned.length ?? 0} />
        <NeedsReviewStrip
          workspaceId={workspaceId}
          assignments={state?.committedAssignments ?? []}
          onReoptimize={handleGenerate}
        />

        <ScrollView contentContainerStyle={styles.content}>
          <View
            style={[styles.labEntryCard, getElevationStyle("card")]}
            testID={TEST_IDS.labEntryCard}
          >
            <View style={styles.labEntryText}>
              <Text variant="labelMd">{t("title.lab")}</Text>
              <Text variant="captionItalic" tone="muted">
                {t("msg.simBanner")}
              </Text>
            </View>
            <ButtonSecondary
              label={t("btn.openLab")}
              icon="test-tube"
              fullWidth={false}
              onPress={() => router.push("/coordinator/lab")}
            />
          </View>

          <ChipStrip
            value={solver}
            onChange={setSolver}
            options={[
              { value: "cpsat", label: t("label.cpsat"), icon: "routing-2" },
              { value: "greedy", label: t("label.greedy"), icon: "sort-vertical" },
            ]}
          />

          {isPlanSnapshotStale && plan ? (
            <NoticeBanner
              variant="stale"
              message={
                stateDiffLine ? t("msg.stalePlanDiff", { diff: stateDiffLine }) : t("msg.stalePlan")
              }
              actionLabel={t("btn.refresh")}
              onAction={() => void handleRefreshState()}
            />
          ) : null}

          {generateMutation.isPending ? (
            <NoticeBanner
              variant="info"
              message={t("btn.solvingSec", { sec: formatDurationSeconds(elapsedSec) })}
            />
          ) : null}

          {!isPlanSnapshotStale || !plan ? (
            plan && plan.assignments.length > 0 ? (
              <ButtonSecondary
                testID={TEST_IDS.planGenerateBtn}
                label={
                  !isOnline
                    ? t("btn.offlineCannotGenerate")
                    : generateMutation.isPending
                      ? t("btn.solvingSec", { sec: formatDurationSeconds(elapsedSec) })
                      : t("btn.reGeneratePlan")
                }
                icon="routing-2"
                disabled={!isOnline || generateMutation.isPending}
                loading={generateMutation.isPending}
                onPress={handleGenerate}
              />
            ) : (
              <ButtonPrimary
                testID={TEST_IDS.planGenerateBtn}
                label={
                  !isOnline
                    ? t("btn.offlineCannotGenerate")
                    : generateMutation.isPending
                      ? t("btn.solvingSec", { sec: formatDurationSeconds(elapsedSec) })
                      : t("btn.generatePlan")
                }
                icon="routing-2"
                disabled={!isOnline || generateMutation.isPending}
                loading={generateMutation.isPending}
                onPress={handleGenerate}
              />
            )
          ) : (
            <View style={styles.staleButtons}>
              <ButtonSecondary
                testID={TEST_IDS.planRefreshBtn}
                label={t("btn.refresh")}
                icon="refresh"
                onPress={() => void handleRefreshState()}
              />
              <ButtonPrimary
                testID={TEST_IDS.planReoptimizeBtn}
                label={isOnline ? t("btn.reOptimize") : t("btn.offlineCannotGenerate")}
                icon="routing-2"
                disabled={!isOnline}
                loading={generateMutation.isPending}
                onPress={handleGenerate}
              />
            </View>
          )}

          {approvalSummary ? (
            <NoticeBanner variant={staleConflict ? "stale" : "info"} message={approvalSummary} />
          ) : null}

          {generateMutation.isError && generateMutation.appError ? (
            <ErrorState
              title={`${t("label.solver")} ${generateMutation.appError.code}`}
              body={describeAppError(generateMutation.appError).message}
              requestId={generateMutation.appError.requestId}
              onRetry={handleGenerate}
            />
          ) : null}

          {!plan ? (
            <EmptyState title={t("title.noPlanYet")} body={t("msg.noPlanHint")} />
          ) : (
            <View style={styles.planSection}>
              <View style={styles.planMetaRow}>
                <StatusBadge status={isPlanSnapshotStale ? "STALE" : plan.status} />
                <Text variant="dataSm">
                  {plan.solver.toUpperCase()} · {plan.solverStatus} ·{" "}
                  {t("label.msValue", { value: plan.runtimeMs })}
                </Text>
              </View>

              <DataGrid
                items={[
                  { label: t("label.peoplePlaced"), value: String(totalPeoplePlaced), mono: true },
                  {
                    label: t("label.unassigned"),
                    value: String(plan.unassigned.length),
                    mono: true,
                  },
                  {
                    label: t("label.totalTravel"),
                    value: t("label.minValue", { value: plan.costBreakdown.travelMinutes }),
                    mono: true,
                  },
                  {
                    label: t("label.planStatus"),
                    value: isPlanSnapshotStale ? t("label.statusNeedsReview") : plan.status,
                  },
                ]}
              />

              <NoticeBanner variant="info" message={t("msg.proposalsNote")} />

              <GroupHeader
                label={t("label.proposedAssignments", { count: plan.assignments.length })}
                right={
                  <Text variant="captionItalic" tone="muted">
                    {t("label.selectUpTo", { count: MAX_BATCH_APPROVAL })}
                  </Text>
                }
              />

              {plan.assignments.map((asg) => {
                const checked = selectedIds.includes(asg.id);
                const expanded = expandedId === asg.id;
                const exp = asg.explanation;
                return (
                  <View
                    key={asg.id}
                    testID={TEST_IDS.planAssignmentRow(asg.id)}
                    style={[styles.proposedCard, getElevationStyle("cardSoft")]}
                  >
                    <View style={styles.proposedTop}>
                      <Checkbox
                        label={`${asg.requestId.toUpperCase()} → ${asg.shelterId.toUpperCase()}`}
                        checked={checked}
                        disabled={isPlanSnapshotStale}
                        onChange={() => toggleCandidate(asg.id)}
                        style={styles.proposedCheck}
                      />
                      <StatusBadge status="PROPOSED" dashed />
                    </View>
                    <View style={styles.proposedMeta}>
                      <Text variant="dataSm">
                        {t("label.teamColon", {
                          team: asg.teamId ? asg.teamId.toUpperCase() : t("label.selfTravel"),
                        })}
                      </Text>
                      {exp ? (
                        <Badge label={t("label.minValue", { value: exp.travelMinutes })} />
                      ) : null}
                      <ButtonText
                        testID={TEST_IDS.planExplanationToggle(asg.id)}
                        label={expanded ? t("btn.hideExplanations") : t("btn.showExplanations")}
                        onPress={() => setExpandedId(expanded ? null : asg.id)}
                      />
                    </View>
                    {expanded && exp ? (
                      <View style={styles.explainPanel}>
                        <DataGrid
                          items={[
                            {
                              label: t("label.travelEst"),
                              value: t("label.minValue", { value: exp.travelMinutes }),
                              mono: true,
                            },
                            {
                              label: t("label.bedsBefore"),
                              value: String(exp.freeBedsBefore),
                              mono: true,
                            },
                            { label: t("label.urgency"), value: String(exp.urgency), mono: true },
                            {
                              label: t("label.rejectedAlts"),
                              value: String(exp.rejected.length),
                              mono: true,
                            },
                          ]}
                        />
                        {exp.rejected.map((rej) => (
                          <Text key={rej.shelterId} variant="caption" tone="muted">
                            {`${rej.shelterId.toUpperCase()}: ${translateUnassignedReason(rej.reason)}`}
                          </Text>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}

              {plan.unassigned.length > 0 ? (
                <>
                  <GroupHeader
                    label={t("label.unmatchedRequests", { count: plan.unassigned.length })}
                  />
                  {plan.unassigned.map((item) => (
                    <View key={item.requestId} style={styles.unassignedRow}>
                      <Text variant="headlineMd">{item.requestId.toUpperCase()}</Text>
                      <Text variant="bodyMd" align="left">
                        {translateUnassignedReason(item.reason)}
                      </Text>
                    </View>
                  ))}
                </>
              ) : null}

              {plan.assignments.length > 0 && !isPlanSnapshotStale ? (
                <ButtonPrimary
                  testID={TEST_IDS.planApproveBtn}
                  label={
                    isOnline
                      ? t("btn.approveSelectedCount", { count: selectedIds.length })
                      : t("btn.offlineCannotGenerate")
                  }
                  icon="shield-check"
                  disabled={!isOnline || selectedIds.length === 0}
                  onPress={() => setConfirmOpen(true)}
                />
              ) : null}
            </View>
          )}
        </ScrollView>

        <BottomSheet
          visible={confirmOpen}
          title={t("title.approveBatch", { count: selectedAssignments.length })}
          onClose={() => setConfirmOpen(false)}
          confirmAction={{
            label: t("btn.confirm"),
            testID: TEST_IDS.planApproveConfirmBtn,
            loading: approveMutation.isPending,
            onConfirm: () => void handleApproveConfirmed(),
          }}
        >
          <View style={styles.planSection}>
            <Text variant="bodyMd" align="left">
              {t("msg.approveCommits", { version: plan?.snapshotVersion ?? 0 })}
            </Text>
            {selectedAssignments.map((a) => (
              <View key={a.id} style={[styles.confirmItem, getElevationStyle("cardSoft")]}>
                <Text variant="dataSm">
                  {a.requestId.toUpperCase()} → {a.shelterId.toUpperCase()} ·{" "}
                  {a.teamId ? a.teamId.toUpperCase() : t("label.selfTravel")}
                </Text>
              </View>
            ))}
          </View>
        </BottomSheet>
      </PaperBackground>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    content: {
      padding: space.gutter,
      gap: space.md,
      paddingBottom: space.xl,
    },
    labEntryCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.md,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    labEntryText: {
      flex: 1,
      gap: space.xs,
    },
    staleButtons: {
      gap: space.sm,
    },
    planSection: {
      gap: space.md,
    },
    planMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    proposedCard: {
      backgroundColor: color.surfaceAlt,
      borderWidth: 1.5,
      borderColor: color.inkFaint,
      borderStyle: "dashed",
      borderRadius: radius.lg,
      padding: space.sm,
      gap: space.xs,
    },
    proposedTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.xs,
    },
    proposedCheck: {
      flex: 1,
    },
    proposedMeta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: space.sm,
    },
    explainPanel: {
      paddingTop: space.xs,
      gap: space.xs,
    },
    unassignedRow: {
      backgroundColor: color.tintNeutral,
      borderRadius: radius.md,
      padding: space.md,
      gap: space.xs,
    },
    confirmItem: {
      padding: space.sm,
      borderRadius: radius.md,
      backgroundColor: color.surfaceAlt,
    },
  });
