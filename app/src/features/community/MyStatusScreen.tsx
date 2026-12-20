import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { StatusTimeline } from "@/components/domain/StatusTimeline";
import { ButtonSecondary, ButtonText } from "@/components/ui/Button";
import { DashedDivider } from "@/components/ui/HairlineGrid";
import { Icon } from "@/components/ui/Icon";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { STATUS_META } from "@/components/ui/statusMeta";
import { formatLocalTime } from "@/lib/format";
import { isTerminalRequestStatus, type RequestLifecycleStatus } from "@/lib/stateMachines";
import { queryKeys } from "@/state/queryClient";
import { useCurrentRequestStore } from "@/state/stores";
import { useOnlineFocusWiring, usePollWhileFocused } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";

const STATUS_MSG_KEY: Record<RequestLifecycleStatus, string> = {
  PENDING_VERIFICATION: "msg.statusWaiting",
  VERIFIED: "msg.statusVerified",
  RESERVED: "msg.statusReserved",
  PICKED_UP: "msg.statusPickedUp",
  ADMITTED: "msg.statusAdmitted",
  CANCELLED: "msg.statusCancelled",
};

export function MyStatusScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const requestId = useCurrentRequestStore((s) => s.requestId);
  const hydrated = useCurrentRequestStore((s) => s.hydrated);
  const hydrate = useCurrentRequestStore((s) => s.hydrate);
  const setRequestId = useCurrentRequestStore((s) => s.setRequestId);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) {
      void hydrate();
    }
  }, [hydrated, hydrate]);

  const query = useQuery({
    queryKey: queryKeys.requests.detail(requestId ?? "none"),
    queryFn: () => appTransport.getRequest(requestId!, null),
    enabled: Boolean(requestId),
    staleTime: 5_000,
  });

  const appError = query.error ? mapErrorToAppError(query.error) : null;

  useEffect(() => {
    if (appError && (appError.status === 403 || appError.status === 404)) {
      void setRequestId(null);
    }
  }, [appError, setRequestId]);

  const currentStatus = query.data?.status ?? "PENDING_VERIFICATION";
  const lastAnnouncedRef = useRef<string | null>(null);

  useEffect(() => {
    if (query.data?.status && lastAnnouncedRef.current !== query.data.status) {
      if (lastAnnouncedRef.current !== null) {
        AccessibilityInfo.announceForAccessibility(t(STATUS_META[query.data.status].labelKey));
      }
      lastAnnouncedRef.current = query.data.status;
    }
  }, [query.data?.status, t]);
  const isTerminal = query.data ? isTerminalRequestStatus(query.data.status) : false;

  usePollWhileFocused({
    enabled: Boolean(requestId && query.data),
    isTerminal,
    intervalMs: 5000,
    errorCount: query.failureCount,
    refetch: () => query.refetch(),
  });

  if (!requestId) {
    return (
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <EmptyState
            title={t("title.noActiveRequest")}
            body={t("msg.noActiveRequest")}
            actionLabel={t("btn.getHelp")}
            onAction={() => router.push("/community/request")}
          />
        </ScrollView>
      </PaperBackground>
    );
  }

  if (query.isLoading && !query.data) {
    return (
      <View style={styles.content}>
        <View style={styles.skeletonHero} />
        <View style={styles.skeletonTimeline} />
      </View>
    );
  }

  const req = query.data;
  const selfTravel = req?.approvedMode === "SELF_TRAVEL";
  const isStale = query.isError || !isOnline;
  const statusMeta = STATUS_META[currentStatus];

  const singleBanner = !isOnline ? (
    <NoticeBanner variant="offline" message={t("msg.offlineStale")} refId={appError?.requestId} />
  ) : query.isError ? (
    <NoticeBanner variant="stale" message={t("msg.staleRetrying")} refId={appError?.requestId} />
  ) : currentStatus === "CANCELLED" ? (
    <NoticeBanner variant="info" message={t("msg.statusCancelled")} />
  ) : null;

  return (
    <PaperBackground>
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        {singleBanner}

        <View
          style={[styles.heroCard, getElevationStyle("card")]}
          testID={TEST_IDS.myStatusHeroStep}
        >
          <View style={[styles.statusWashWrap, getElevationStyle("ring")]}>
            <WatercolorWash
              variant={
                currentStatus === "ADMITTED"
                  ? "sage"
                  : currentStatus === "CANCELLED"
                    ? "clay"
                    : "terracotta"
              }
              size={88}
            >
              <Icon name={statusMeta.icon} size={36} colorToken="surface" />
            </WatercolorWash>
          </View>
          <Text testID={TEST_IDS.myStatusLabel} variant="displayMd" align="center">
            {t(statusMeta.labelKey)}
          </Text>
          <Text variant="bodyMd" tone="muted" align="center">
            {t(STATUS_MSG_KEY[currentStatus])}
          </Text>
        </View>

        <StatusTimeline
          testID={TEST_IDS.myStatusTimeline}
          currentStatus={currentStatus}
          selfTravel={selfTravel}
        />

        {req ? (
          <View style={[styles.detailsCard, getElevationStyle("card")]}>
            <ButtonText
              label={t("btn.details")}
              icon={detailsOpen ? "alt-arrow-up" : "alt-arrow-down"}
              onPress={() => setDetailsOpen((v) => !v)}
            />
            {detailsOpen ? (
              <>
                <DashedDivider />
                <View style={styles.detailsBody}>
                  <Text variant="captionItalic" tone="muted">
                    {t("label.people", { count: req.groupSize })}
                  </Text>
                  <Text variant="captionItalic" tone="muted">
                    {t("label.suitableFor")}:{" "}
                    {req.requirements.length > 0
                      ? req.requirements.join(" · ")
                      : t("label.general")}
                  </Text>
                  <Text variant="dataSm" tone="muted">
                    {`${req.id.toUpperCase()} · v${req.version} · ${formatLocalTime(req.createdAt)}`}
                  </Text>
                </View>
              </>
            ) : null}
          </View>
        ) : null}

        <View style={styles.footerRow}>
          <FreshnessCaption updatedAt={query.dataUpdatedAt || req?.createdAt} isStale={isStale} />
          <ButtonSecondary
            testID={TEST_IDS.myStatusRefreshBtn}
            label={t("btn.refresh")}
            icon="refresh"
            fullWidth={false}
            loading={query.isRefetching}
            onPress={() => void query.refetch()}
          />
        </View>
      </ScrollView>
    </PaperBackground>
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
    heroCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.xl,
      alignItems: "center",
      gap: space.sm,
    },
    statusWashWrap: {
      borderRadius: radius.full,
      marginBottom: space.xs,
    },
    detailsCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.md,
      gap: space.xs,
    },
    detailsBody: {
      gap: space.xs,
      paddingTop: space.xs,
    },
    footerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    skeletonHero: {
      height: 160,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
    skeletonTimeline: {
      height: 100,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
  });
