import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, StyleSheet, View, useWindowDimensions } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import type { CoordinatorState } from "@/api/client";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { DataGrid } from "@/components/domain/DataGrid";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { Badge, UrgencyBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonPrimary, ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { ListRow } from "@/components/ui/ListRow";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { URGENCY_META, type UrgencyLevel } from "@/components/ui/statusMeta";
import { Text } from "@/components/ui/Text";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapMarkerItem } from "@/features/map/WinterMap.types";
import { formatRelative } from "@/lib/format";
import { usePrivatePickup } from "@/query/privatePickup";
import { queryKeys } from "@/state/queryClient";
import { useMapSelectionStore } from "@/state/stores";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { space } from "@/theme/tokens";
import { CoordinatorHeaderStrip, NeedsReviewStrip } from "./CoordinatorHeaderStrip";
import { useVerifyRequestMutation } from "./mutations";

type QueueTab = "PENDING" | "VERIFIED" | "NEEDS_REVIEW";
type SortOrder = "OLDEST" | "LARGEST";

export function QueueScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const { workspaceId } = useEffectiveSession();
  const { isOnline } = useOnlineFocusWiring();
  const { width } = useWindowDimensions();
  const isTablet = width >= 600;

  const selectedRequestId = useMapSelectionStore((s) => s.selectedRequestId);
  const selectRequest = useMapSelectionStore((s) => s.selectRequest);

  const [tab, setTab] = useState<QueueTab>("PENDING");
  const [sortOrder, setSortOrder] = useState<SortOrder>("OLDEST");
  const [urgency, setUrgency] = useState<UrgencyLevel>("HIGH");
  const [approvedMode, setApprovedMode] = useState<"ASSISTED" | "SELF_TRAVEL">("ASSISTED");
  const [revealPickup, setRevealPickup] = useState(false);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  usePollWhileFocused({
    enabled: true,
    intervalMs: 8000,
    errorCount: stateQuery.failureCount,
    refetch: () => stateQuery.refetch(),
  });

  const verifyMutation = useVerifyRequestMutation(workspaceId);

  const state = stateQuery.data as CoordinatorState | undefined;
  const requests = useMemo(() => state?.requests ?? [], [state?.requests]);
  const needsReviewAssignments =
    state?.committedAssignments.filter((a) => a.status === "NEEDS_REVIEW") ?? [];

  const pendingList = useMemo(
    () => requests.filter((r) => r.request.status === "PENDING_VERIFICATION"),
    [requests],
  );
  const verifiedList = useMemo(
    () => requests.filter((r) => r.request.status === "VERIFIED"),
    [requests],
  );

  const activeRows = useMemo(() => {
    const base = tab === "PENDING" ? pendingList : tab === "VERIFIED" ? verifiedList : [];
    const copy = [...base];
    copy.sort((a, b) => {
      if (sortOrder === "LARGEST") {
        return b.request.groupSize - a.request.groupSize;
      }
      return Date.parse(a.request.createdAt) - Date.parse(b.request.createdAt);
    });
    return copy;
  }, [tab, pendingList, verifiedList, sortOrder]);

  const selectedEntry = requests.find((r) => r.request.id === selectedRequestId) ?? null;
  const pickupQuery = usePrivatePickup(
    selectedEntry?.request.id ?? null,
    selectedEntry?.request.version ?? 0,
    revealPickup,
  );
  const exactPickup = pickupQuery.data?.preciseCoordinates ?? null;

  const handleOpenRow = (id: string) => {
    setRevealPickup(false);
    verifyMutation.clearErrors();
    selectRequest(id);
  };

  const handleRevealExact = () => setRevealPickup(true);

  const handleVerify = () => {
    if (!selectedEntry) return;
    verifyMutation.mutate(
      {
        id: selectedEntry.request.id,
        body: {
          urgency: URGENCY_META[urgency].numeric,
          approvedMode,
          expectedVersion: selectedEntry.request.version,
        },
      },
      {
        onSuccess: () => {
          setRevealPickup(false);
          selectRequest(null);
        },
      },
    );
  };

  const errObj = stateQuery.error ? mapErrorToAppError(stateQuery.error) : null;

  const detailContent = selectedEntry ? (
    <View style={styles.sheetBody}>
      <DataGrid
        items={[
          {
            label: t("label.source"),
            value:
              selectedEntry.request.source === "SELF"
                ? t("label.selfRequest")
                : t("label.communityReport"),
          },
          {
            label: t("label.groupSize"),
            value: String(selectedEntry.request.groupSize),
            mono: true,
          },
          {
            label: t("label.requirements"),
            value:
              selectedEntry.request.requirements.length > 0
                ? selectedEntry.request.requirements.map((r) => r.toUpperCase()).join(" · ")
                : t("label.general"),
          },
          { label: t("label.version"), value: `V${selectedEntry.request.version}`, mono: true },
        ]}
      />

      {selectedEntry.possibleDuplicateIds.length > 0 ? (
        <NoticeBanner
          variant="info"
          message={t("msg.duplicateHint", {
            ids: selectedEntry.possibleDuplicateIds.join(", ").toUpperCase(),
          })}
        />
      ) : null}

      <View style={styles.miniMapBox}>
        <WinterMap
          testID="map-container"
          center={exactPickup ?? selectedEntry.coarseCoordinates}
          zoom={14}
          markers={[
            {
              id: selectedEntry.request.id,
              kind: exactPickup ? "pickup" : "request",
              lat: (exactPickup ?? selectedEntry.coarseCoordinates).lat,
              lng: (exactPickup ?? selectedEntry.coarseCoordinates).lng,
              label: selectedEntry.request.id.toUpperCase(),
            } satisfies MapMarkerItem,
          ]}
          selectedId={selectedEntry.request.id}
          showControls={false}
          attribution={exactPickup ? t("label.exactPickup") : t("label.coarseCellCenter")}
        />
      </View>

      {selectedEntry.request.source === "SELF" && !exactPickup ? (
        <ButtonSecondary
          testID={TEST_IDS.verifyShowExactBtn}
          label={t("btn.revealExact")}
          icon="map-point"
          onPress={() => void handleRevealExact()}
        />
      ) : null}
      {revealPickup && pickupQuery.isError ? (
        <NoticeBanner variant="info" message={t("msg.exactPickupUnavailable")} />
      ) : null}

      {selectedEntry.request.status === "PENDING_VERIFICATION" ? (
        <>
          <Text variant="label">{t("label.assignUrgency")}</Text>
          <ChipStrip<UrgencyLevel>
            testID={TEST_IDS.verifyUrgencyStrip}
            value={urgency}
            onChange={setUrgency}
            options={[
              { value: "LOW", label: t("label.low"), icon: URGENCY_META.LOW.icon },
              { value: "MEDIUM", label: t("label.medium"), icon: URGENCY_META.MEDIUM.icon },
              { value: "HIGH", label: t("label.high"), icon: URGENCY_META.HIGH.icon },
              { value: "CRITICAL", label: t("label.critical"), icon: URGENCY_META.CRITICAL.icon },
            ]}
          />

          <Text variant="label">{t("label.transportMode")}</Text>
          <ChipStrip
            value={approvedMode}
            onChange={setApprovedMode}
            options={[
              { value: "ASSISTED", label: t("label.assistedPickup"), icon: "bus" },
              { value: "SELF_TRAVEL", label: t("label.selfTravel"), icon: "user" },
            ]}
          />

          {verifyMutation.appError ? (
            <NoticeBanner
              variant={describeAppError(verifyMutation.appError).bannerVariant}
              message={verifyMutation.appError.message}
              refId={verifyMutation.appError.requestId}
            />
          ) : null}

          <ButtonPrimary
            testID={TEST_IDS.verifyConfirmBtn}
            label={isOnline ? t("btn.verify") : t("btn.offlineCannotVerify")}
            icon="checklist-minimalistic"
            disabled={!isOnline}
            loading={verifyMutation.isPending}
            onPress={handleVerify}
          />
        </>
      ) : (
        <NoticeBanner
          variant="info"
          message={t("msg.alreadyVerified", { urgency: selectedEntry.request.urgency ?? "--" })}
        />
      )}
    </View>
  ) : (
    <EmptyState title={t("title.selectRequest")} body={t("msg.selectRequestHelp")} />
  );

  const queuePane = (
    <View style={styles.pane}>
      <CoordinatorHeaderStrip state={state} />
      <NeedsReviewStrip workspaceId={workspaceId} assignments={state?.committedAssignments ?? []} />

      {stateQuery.isError && !state ? (
        <View style={styles.pad}>
          <ErrorState
            body={errObj?.message ?? t("msg.queueFetchError")}
            requestId={errObj?.requestId}
            onRetry={() => void stateQuery.refetch()}
          />
        </View>
      ) : (
        <FlashList
          data={activeRows}
          keyExtractor={(item) => item.request.id}
          refreshControl={
            <RefreshControl
              refreshing={stateQuery.isRefetching}
              onRefresh={() => void stateQuery.refetch()}
            />
          }
          ListHeaderComponent={
            <View style={styles.headerStack}>
              <HeroNumeral
                testID={TEST_IDS.coordQueueHero}
                value={pendingList.length}
                kicker={t("title.awaitingVerification")}
                caption={t("label.snapshotVersion", { version: state?.snapshotVersion ?? 0 })}
                accessibilityLabel={`${pendingList.length} ${t("title.awaitingVerification")}`}
              />

              <ChipStrip<QueueTab>
                testID={TEST_IDS.coordQueueSegment}
                value={tab}
                onChange={setTab}
                options={[
                  { value: "PENDING", label: `${t("label.pending")} (${pendingList.length})` },
                  {
                    value: "VERIFIED",
                    label: `${t("label.statusVerified")} (${verifiedList.length})`,
                  },
                  {
                    value: "NEEDS_REVIEW",
                    label: `${t("label.review")} (${needsReviewAssignments.length})`,
                  },
                ]}
              />

              <View style={styles.sortBar}>
                <ChipStrip<SortOrder>
                  value={sortOrder}
                  onChange={setSortOrder}
                  options={[
                    { value: "OLDEST", label: t("label.oldestFirst"), icon: "clock-circle" },
                    {
                      value: "LARGEST",
                      label: t("label.largestGroup"),
                      icon: "users-group-rounded",
                    },
                  ]}
                />
                <FreshnessCaption updatedAt={state?.generatedAt} isStale={stateQuery.isError} />
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const req = item.request;
            const urgencyLevel = req.urgency ?? undefined;
            return (
              <ListRow
                testID={TEST_IDS.coordQueueRow(req.id)}
                leadingIcon={req.source === "SELF" ? "users-group-rounded" : "eye"}
                title={t("label.people", { count: req.groupSize })}
                meta={formatRelative(req.createdAt)}
                selected={selectedRequestId === req.id}
                trailingSlot={
                  urgencyLevel ? (
                    <UrgencyBadge urgency={urgencyLevel} />
                  ) : (
                    <Badge label={req.id.toUpperCase()} />
                  )
                }
                onPress={() => handleOpenRow(req.id)}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.pad}>
              <EmptyState
                title={tab === "NEEDS_REVIEW" ? t("title.noReviewItems") : t("title.queueEmpty")}
                body={tab === "PENDING" ? t("msg.queueAllVerified") : t("msg.queueEmpty")}
              />
            </View>
          }
        />
      )}
    </View>
  );

  return (
    <ScreenRedGuardProvider>
      <View style={[styles.root, isTablet ? styles.tabletRow : undefined]}>
        {queuePane}
        {isTablet ? <View style={styles.detailPane}>{detailContent}</View> : null}
      </View>

      {!isTablet ? (
        <BottomSheet
          visible={Boolean(selectedEntry)}
          title={
            selectedEntry
              ? t("title.verifyRequest", { id: selectedEntry.request.id.toUpperCase() })
              : ""
          }
          testID={TEST_IDS.verifySheet}
          onClose={() => {
            setRevealPickup(false);
            selectRequest(null);
          }}
        >
          {detailContent}
        </BottomSheet>
      ) : null}
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: color.surface,
    },
    tabletRow: {
      flexDirection: "row",
    },
    pane: {
      flex: 1,
    },
    detailPane: {
      flex: 1,
      borderLeftWidth: 1,
      borderColor: color.border,
      padding: space.md,
      backgroundColor: color.surface,
    },
    headerStack: {
      gap: space.xs,
    },
    sortBar: {
      padding: space.md,
      gap: space.xs,
      borderBottomWidth: 1,
      borderColor: color.border,
      backgroundColor: color.surfaceAlt,
    },
    rowTrailing: {
      alignItems: "flex-end",
      gap: space.xs,
    },
    pad: {
      padding: space.md,
    },
    sheetBody: {
      gap: space.md,
    },
    miniMapBox: {
      height: 180,
    },
  });
