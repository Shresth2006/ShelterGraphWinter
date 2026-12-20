import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { CommittedAssignment, UpdateAssignmentInput } from "@/api/client";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { DashedDivider } from "@/components/ui/HairlineGrid";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { estimateTravelMinutes, haversineKm } from "@/lib/geo";
import { formatEta, type FormatLang } from "@/lib/format";
import { getNextResponderAction } from "@/lib/stateMachines";
import { usePrivatePickup } from "@/query/privatePickup";
import { queryKeys } from "@/state/queryClient";
import { useApiMutation } from "@/state/useApiMutation";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { useScreenCaptureGuard } from "./useScreenCaptureGuard";

export function ResponderTasksScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  // J7 privacy: block screenshots while viewing privileged pickup coordinates
  useScreenCaptureGuard();

  const { t, i18n: activeI18n } = useTranslation();
  const lang: FormatLang = activeI18n.language === "hi" ? "hi" : "en";
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
    gcTime: 30_000,
  });

  usePollWhileFocused({
    enabled: true,
    intervalMs: 5000,
    errorCount: assignmentsQuery.failureCount,
    refetch: () => assignmentsQuery.refetch(),
  });

  const assignments = useMemo(() => {
    const raw = assignmentsQuery.data ?? [];
    const rank = (s: CommittedAssignment["status"]) =>
      s === "NEEDS_REVIEW" ? 0 : s === "PICKED_UP" ? 1 : s === "RESERVED" ? 2 : 3;
    return [...raw].sort((a, b) => rank(a.status) - rank(b.status));
  }, [assignmentsQuery.data]);

  const activeAssignment = assignments[0] ?? null;

  const pickupQuery = usePrivatePickup(
    activeAssignment?.requestId ?? null,
    activeAssignment?.version ?? 0,
    activeAssignment?.status === "RESERVED" || activeAssignment?.status === "PICKED_UP",
  );

  const transitionMutation = useApiMutation({
    mutationFn: (vars: { id: string; body: UpdateAssignmentInput }, ctx) =>
      appTransport.updateAssignment(vars.id, vars.body, ctx),
    invalidateKeys: [queryKeys.assignments.mine()],
    onSuccess: () => {
      setConfirmOpen(false);
    },
  });

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.all,
    queryFn: appTransport.getShelters,
  });
  const shelters = sheltersQuery.data ?? [];
  const destShelter = activeAssignment
    ? shelters.find((s) => s.id === activeAssignment.shelterId)
    : undefined;

  const pickupCoords = pickupQuery.data?.preciseCoordinates ?? null;
  const estEta =
    pickupCoords && destShelter
      ? estimateTravelMinutes(haversineKm(pickupCoords, destShelter.coordinates))
      : null;

  const nextAction = activeAssignment
    ? getNextResponderAction(activeAssignment.status, activeAssignment.mode)
    : null;
  const friendlyActionLabel =
    nextAction?.nextStatus === "PICKED_UP"
      ? t("btn.pickedUp")
      : nextAction?.nextStatus === "ADMITTED"
        ? t("btn.droppedAtShelter")
        : null;

  const queryErr = assignmentsQuery.error ? mapErrorToAppError(assignmentsQuery.error) : null;

  if (assignmentsQuery.isLoading && !assignmentsQuery.data) {
    return (
      <View style={styles.skeletonWrap}>
        <View style={styles.skeletonHero} />
        <View style={styles.skeletonBox} />
      </View>
    );
  }

  if (assignmentsQuery.isError && !assignmentsQuery.data) {
    return (
      <View style={styles.pad}>
        <ErrorState
          body={queryErr?.message ?? t("title.unableToLoad")}
          requestId={queryErr?.requestId}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      </View>
    );
  }

  if (!activeAssignment) {
    return (
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.pad}
        refreshControl={
          <RefreshControl
            refreshing={assignmentsQuery.isRefetching}
            onRefresh={() => void assignmentsQuery.refetch()}
          />
        }
      >
        <EmptyState title={t("title.noAssignments")} body={t("msg.noAssignments")} />
        <View style={styles.freshnessWrap}>
          <FreshnessCaption updatedAt={assignmentsQuery.dataUpdatedAt} />
        </View>
      </ScrollView>
    );
  }

  const singleBanner = transitionMutation.conflictError ? (
    <NoticeBanner
      variant="stale"
      message={t("msg.stalePlan")}
      refId={transitionMutation.conflictError.requestId}
      actionLabel={t("btn.refresh")}
      onAction={() => {
        transitionMutation.clearErrors();
        void assignmentsQuery.refetch();
      }}
    />
  ) : activeAssignment.status === "NEEDS_REVIEW" ? (
    <NoticeBanner variant="stale" message={t("msg.needsReview")} />
  ) : null;

  const groupLabel = t("title.pickUpPeople", { count: activeAssignment.groupSize });
  const destName = destShelter?.name ?? activeAssignment.shelterId;

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView
          style={styles.root}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={assignmentsQuery.isRefetching}
              onRefresh={() => void assignmentsQuery.refetch()}
            />
          }
        >
          {singleBanner}

          <View
            style={[styles.jobCard, getElevationStyle("card")]}
            testID={TEST_IDS.responderHeroGroup}
          >
            <View style={styles.jobTopRow}>
              <Text variant="displayMd" style={styles.jobTitle}>
                {groupLabel}
              </Text>
              <StatusBadge status={activeAssignment.status} />
            </View>
            <Text variant="bodyMd">{destName}</Text>
            {pickupQuery.data &&
            "requesterContact" in pickupQuery.data &&
            pickupQuery.data.requesterContact ? (
              <View>
                <Text variant="label">{t("label.requesterContact")}</Text>
                <Text>{pickupQuery.data.requesterContact.fullName}</Text>
                <Text>{pickupQuery.data.requesterContact.phone}</Text>
              </View>
            ) : null}
            <Text variant="dataSm" tone="muted">
              {estEta !== null ? formatEta(estEta, lang) : t("label.etaUnavailable")}
            </Text>
          </View>

          {activeAssignment.status === "NEEDS_REVIEW" ? null : nextAction && friendlyActionLabel ? (
            <ButtonPrimary
              testID={TEST_IDS.responderNextActionBtn}
              label={isOnline ? friendlyActionLabel : t("msg.offlineDisabled")}
              icon={nextAction.nextStatus === "PICKED_UP" ? "bus" : "home-2"}
              disabled={!isOnline}
              onPress={() => {
                transitionMutation.clearErrors();
                setConfirmOpen(true);
              }}
            />
          ) : null}

          <ButtonSecondary
            label={t("btn.openMap")}
            icon="routing-2"
            onPress={() => router.push("/responder/map")}
          />

          <View style={[styles.detailsCard, getElevationStyle("card")]}>
            <View style={styles.detailsHeader}>
              <ButtonText
                label={t("btn.details")}
                icon={detailsOpen ? "alt-arrow-up" : "alt-arrow-down"}
                onPress={() => setDetailsOpen((v) => !v)}
              />
              <FreshnessCaption
                updatedAt={assignmentsQuery.dataUpdatedAt}
                isStale={assignmentsQuery.isError}
              />
            </View>
            {detailsOpen ? (
              <>
                <DashedDivider />
                <View style={styles.detailsBody}>
                  <Text variant="dataSm" tone="muted">
                    {t("label.pickupCoords")}:{" "}
                    {pickupCoords
                      ? `${pickupCoords.lat.toFixed(5)}, ${pickupCoords.lng.toFixed(5)}`
                      : t("label.approximate")}
                  </Text>
                  <Text variant="dataSm" tone="muted">
                    {`${activeAssignment.id.toUpperCase()} · ${activeAssignment.requestId.toUpperCase()} · v${activeAssignment.version}`}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      </PaperBackground>

      <BottomSheet
        visible={confirmOpen && Boolean(nextAction)}
        title={
          nextAction?.nextStatus === "PICKED_UP"
            ? t("title.confirmPickup")
            : t("title.confirmDropoff")
        }
        onClose={() => setConfirmOpen(false)}
        confirmAction={
          nextAction && friendlyActionLabel
            ? {
                label: t("btn.confirm"),
                testID: TEST_IDS.responderConfirmActionBtn,
                loading: transitionMutation.isPending,
                onConfirm: () => {
                  transitionMutation.mutate({
                    id: activeAssignment.id,
                    body: {
                      status: nextAction.nextStatus,
                      expectedVersion: activeAssignment.version,
                    },
                  });
                },
              }
            : undefined
        }
      >
        <View style={styles.sheetBody}>
          <Text variant="bodyMd">
            {nextAction?.nextStatus === "PICKED_UP"
              ? t("msg.confirmPickup")
              : t("msg.confirmDropoff")}
          </Text>
          {transitionMutation.appError ? (
            <NoticeBanner
              variant={describeAppError(transitionMutation.appError).bannerVariant}
              message={transitionMutation.appError.message}
              refId={transitionMutation.appError.requestId}
            />
          ) : null}
        </View>
      </BottomSheet>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: "transparent",
    },
    content: {
      padding: space.gutter,
      gap: space.md,
      paddingBottom: space.xxl,
    },
    pad: {
      padding: space.gutter,
      gap: space.md,
    },
    jobCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      gap: space.sm,
    },
    jobTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    jobTitle: {
      flex: 1,
    },
    detailsCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.md,
      gap: space.xs,
    },
    detailsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    detailsBody: {
      gap: space.xs,
      paddingTop: space.xs,
    },
    freshnessWrap: {
      alignItems: "flex-start",
    },
    sheetBody: {
      gap: space.md,
    },
    skeletonWrap: {
      padding: space.gutter,
      gap: space.md,
    },
    skeletonHero: {
      height: 150,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
    skeletonBox: {
      height: 180,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
  });
