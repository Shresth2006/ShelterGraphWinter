import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useCallback, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, StyleSheet, View } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { LatLng } from "@/lib/geo";
import { describeAppError, mapErrorToAppError } from "@/api/errorMap";
import { appTransport } from "@/api/transport";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { MapLegend } from "@/components/domain/MapLegend";
import { ShelterCard } from "@/components/domain/ShelterCard";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  ButtonPrimary,
  ButtonSecondary,
  ButtonText,
  IconButton,
  ScreenRedGuardProvider,
} from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { HeroNumeral } from "@/components/ui/HeroNumeral";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapLineItem, MapMarkerItem } from "@/features/map/WinterMap.types";
import { formatDistance, type FormatLang } from "@/lib/format";
import { getForegroundFix } from "@/location/foreground";
import { queryKeys } from "@/state/queryClient";
import {
  useCurrentRequestStore,
  useDevScenarioStore,
  useMapSelectionStore,
  useRequestDraftStore,
} from "@/state/stores";
import { useOnlineFocusWiring } from "@/state/useOnlineFocus";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { filterAndSortShelters, type FilterKey, type SortKey } from "./shelterFilters";

type ViewMode = "LIST" | "MAP";

export function SheltersHomeScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t, i18n: activeI18n } = useTranslation();
  const lang: FormatLang = activeI18n.language === "hi" ? "hi" : "en";
  const router = useRouter();
  const { isOnline } = useOnlineFocusWiring();
  const gpsDeniedForced = useDevScenarioStore((s) => s.gpsDenied);
  const currentRequestId = useCurrentRequestStore((s) => s.requestId);
  const setDraftSource = useRequestDraftStore((s) => s.setSource);
  const selectedShelterId = useMapSelectionStore((s) => s.selectedShelterId);
  const selectShelter = useMapSelectionStore((s) => s.selectShelter);
  const viewport = useMapSelectionStore((s) => s.viewport);
  const setViewport = useMapSelectionStore((s) => s.setViewport);

  const [viewMode, setViewMode] = useState<ViewMode>("LIST");
  const [filters, setFilters] = useState<FilterKey[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>("NEAREST");
  const [seeAll, setSeeAll] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locationAccuracy, setLocationAccuracy] = useState<number>(25);
  const [showLegend, setShowLegend] = useState(false);

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.list({}),
    queryFn: () => appTransport.getShelters(),
    staleTime: 30_000,
  });

  const currentReqQuery = useQuery({
    queryKey: queryKeys.requests.detail(currentRequestId ?? "none"),
    queryFn: () => appTransport.getRequest(currentRequestId!, null),
    enabled: Boolean(currentRequestId),
  });

  const handleLocate = useCallback(async () => {
    if (gpsDeniedForced) {
      setUserLocation(null);
      return;
    }
    const res = await getForegroundFix(6000);
    if (res.status === "available") {
      setUserLocation(res.fix.coordinates);
      setLocationAccuracy(res.fix.accuracyMeters ?? 25);
      setViewport({
        ...viewport,
        latitude: res.fix.coordinates.lat,
        longitude: res.fix.coordinates.lng,
      });
    }
  }, [gpsDeniedForced, setViewport, viewport]);

  const enriched = useMemo(
    () => filterAndSortShelters(sheltersQuery.data ?? [], filters, sortBy, userLocation),
    [sheltersQuery.data, filters, sortBy, userLocation],
  );

  const visibleList = useMemo(
    () => (viewMode === "LIST" ? (seeAll ? enriched : enriched.slice(0, 3)) : []),
    [viewMode, seeAll, enriched],
  );

  const totalOpenBeds = useMemo(
    () =>
      (sheltersQuery.data ?? [])
        .filter((shelter) => shelter.status === "OPEN")
        .reduce((sum, shelter) => sum + shelter.availableBeds, 0),
    [sheltersQuery.data],
  );

  const latestUpdatedAt = enriched[0]?.shelter.updatedAt;
  const selectedEntry = enriched.find((e) => e.shelter.id === selectedShelterId) ?? null;

  const mapMarkers = useMemo<MapMarkerItem[]>(
    () =>
      enriched.map((e) => ({
        id: e.shelter.id,
        kind: "shelter",
        lat: e.shelter.coordinates.lat,
        lng: e.shelter.coordinates.lng,
        closed: e.shelter.status === "CLOSED",
        label: e.shelter.name,
      })),
    [enriched],
  );

  const mapLines = useMemo<MapLineItem[]>(() => {
    if (!selectedEntry || !userLocation) return [];
    return [
      {
        id: "selected-shelter-est",
        kind: "estimate",
        points: [userLocation, selectedEntry.shelter.coordinates],
      },
    ];
  }, [selectedEntry, userLocation]);

  const mapCenter = useMemo(
    () => ({ lat: viewport.latitude, lng: viewport.longitude }),
    [viewport.latitude, viewport.longitude],
  );

  const mapUserLocation = useMemo(
    () => (userLocation ? { ...userLocation, accuracyMeters: locationAccuracy } : null),
    [userLocation, locationAccuracy],
  );

  const startAssistance = (source: "SELF" | "COMMUNITY") => {
    setDraftSource(source);
    router.push("/community/request");
  };

  const isStale = sheltersQuery.isError || (!isOnline && Boolean(sheltersQuery.data));
  const appErr = sheltersQuery.error ? mapErrorToAppError(sheltersQuery.error) : null;

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        {sheltersQuery.isLoading && !sheltersQuery.data ? (
          <View style={styles.skeletonWrap}>
            <View style={styles.skeletonHero} />
            <View style={styles.skeletonCard} />
            <View style={styles.skeletonCard} />
          </View>
        ) : sheltersQuery.isError && !sheltersQuery.data ? (
          <View style={styles.errorWrap}>
            <ErrorState
              title={appErr ? describeAppError(appErr).title : t("title.unableToLoad")}
              body={appErr?.message ?? t("title.unableToLoad")}
              requestId={appErr?.requestId}
              onRetry={() => void sheltersQuery.refetch()}
            />
          </View>
        ) : (
          <FlashList
            testID={TEST_IDS.communityShelterList}
            data={visibleList}
            keyExtractor={(item) => item.shelter.id}
            refreshControl={
              <RefreshControl
                refreshing={sheltersQuery.isRefetching}
                onRefresh={() => void sheltersQuery.refetch()}
              />
            }
            ListHeaderComponent={
              <View style={styles.headerStack}>
                <HeroNumeral
                  testID={TEST_IDS.communityHeroBeds}
                  value={totalOpenBeds}
                  kicker={t("label.bedsFreeNearby")}
                  showHairlines={false}
                  shelterLandscape
                  caption={t("label.capacityShelters", { count: sheltersQuery.data?.length ?? 0 })}
                  style={styles.capacityBanner}
                  accessibilityLabel={`${totalOpenBeds} ${t("label.bedsFreeNearby")}`}
                />

                {!selectedEntry ? (
                  <View style={styles.actionRow}>
                    <View style={styles.actionBtnWrap}>
                      <ButtonPrimary
                        testID={TEST_IDS.communityRequestBtn}
                        label={t("btn.getHelp")}
                        icon="hand-heart"
                        onPress={() => startAssistance("SELF")}
                      />
                    </View>
                    <View style={styles.actionBtnWrap}>
                      <ButtonSecondary
                        testID={TEST_IDS.communityReportBtn}
                        label={t("btn.report")}
                        icon="eye"
                        onPress={() => startAssistance("COMMUNITY")}
                      />
                    </View>
                  </View>
                ) : null}

                {currentRequestId && currentReqQuery.data ? (
                  <View
                    testID={TEST_IDS.communityCurrentRequestCard}
                    style={[styles.currentRequestCard, getElevationStyle("card")]}
                  >
                    <View style={styles.currentReqLeft}>
                      <Text variant="captionItalic" tone="muted">
                        {t("label.activeRequest")}
                      </Text>
                      <StatusBadge status={currentReqQuery.data.status} />
                      {currentReqQuery.data.status === "PENDING_VERIFICATION" ? (
                        <Text variant="caption" tone="muted">
                          {t("msg.statusWaiting")}
                        </Text>
                      ) : null}
                    </View>
                    <ButtonSecondary
                      label={t("btn.view")}
                      fullWidth={false}
                      onPress={() => router.push("/community/my-status")}
                    />
                  </View>
                ) : null}

                {isStale ? (
                  <View style={styles.bannerWrap}>
                    <NoticeBanner
                      variant="stale"
                      message={t("msg.offlineShelters")}
                      actionLabel={t("btn.refresh")}
                      onAction={() => void sheltersQuery.refetch()}
                    />
                  </View>
                ) : null}

                <View style={styles.sectionHeader}>
                  <Text variant="headlineMd" style={styles.sectionTitle}>
                    {t("label.nearestShelters")}
                  </Text>
                  <View style={styles.headerControls}>
                    <View style={styles.viewIcons} testID={TEST_IDS.communityViewToggle}>
                      <IconButton
                        icon="list"
                        active={viewMode === "LIST"}
                        onPress={() => setViewMode("LIST")}
                        accessibilityLabel={t("label.list")}
                      />
                      <IconButton
                        icon="map"
                        active={viewMode === "MAP"}
                        onPress={() => setViewMode("MAP")}
                        accessibilityLabel={t("label.map")}
                      />
                    </View>
                    <ButtonSecondary
                      label={
                        filters.length > 0
                          ? `${t("btn.filter")} (${filters.length})`
                          : t("btn.filter")
                      }
                      icon="tuning-2"
                      fullWidth={false}
                      onPress={() => setFilterSheetOpen(true)}
                    />
                  </View>
                </View>

                {viewMode === "MAP" ? (
                  <View style={styles.mapBlock}>
                    {showLegend ? <MapLegend onToggle={() => setShowLegend(false)} /> : null}
                    <WinterMap
                      testID="map-container"
                      center={mapCenter}
                      markers={mapMarkers}
                      lines={mapLines}
                      userLocation={mapUserLocation}
                      selectedId={selectedShelterId}
                      onSelectMarker={(id) => selectShelter(id)}
                      onMapPress={() => selectShelter(null)}
                      onFallbackToList={() => setViewMode("LIST")}
                      onLocateMe={() => void handleLocate()}
                      onRecenter={() => setViewport(environment.defaultRegion)}
                      onToggleLegend={() => setShowLegend((v) => !v)}
                    />
                  </View>
                ) : null}
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.listCardWrap}>
                <ShelterCard
                  testID={TEST_IDS.shelterCard(item.shelter.id)}
                  shelter={item.shelter}
                  variant="community"
                  distanceKm={item.distanceKm}
                  selected={selectedShelterId === item.shelter.id}
                  onPress={() => selectShelter(item.shelter.id)}
                />
              </View>
            )}
            ListFooterComponent={
              viewMode === "LIST" && enriched.length > 3 ? (
                <View style={styles.seeAllWrap}>
                  <ButtonText
                    label={seeAll ? t("btn.showLess") : t("btn.seeAll")}
                    icon={seeAll ? "alt-arrow-up" : "alt-arrow-right"}
                    onPress={() => setSeeAll((v) => !v)}
                  />
                </View>
              ) : null
            }
            ListEmptyComponent={
              viewMode === "LIST" ? (
                <View style={styles.emptyWrap}>
                  <EmptyState
                    title={t("title.noSheltersOpen")}
                    body={t("msg.noSheltersMatch")}
                    actionLabel={filters.length > 0 ? t("btn.clearFilters") : undefined}
                    onAction={filters.length > 0 ? () => setFilters([]) : undefined}
                  />
                </View>
              ) : null
            }
          />
        )}

        <BottomSheet
          visible={filterSheetOpen}
          title={t("btn.filter")}
          onClose={() => setFilterSheetOpen(false)}
        >
          <View style={styles.sheetBody}>
            <Text variant="labelMd" tone="muted">
              {t("label.suitableFor")}
            </Text>
            <ChipStrip
              mode="multi"
              testID={TEST_IDS.communityFilterStrip}
              value={filters}
              onChange={setFilters}
              options={[
                { value: "FAMILY", label: t("label.family"), icon: "users-group-rounded" },
                { value: "ACCESSIBLE", label: t("label.accessible"), icon: "accessibility" },
              ]}
            />

            <ChipStrip
              testID={TEST_IDS.communitySortStrip}
              value={sortBy}
              onChange={setSortBy}
              options={[
                {
                  value: "NEAREST",
                  label: t("label.nearest"),
                  icon: "map-point",
                  disabled: !userLocation,
                },
                {
                  value: "FASTEST",
                  label: t("label.fastest"),
                  icon: "clock-circle",
                  disabled: !userLocation,
                },
              ]}
            />

            {!userLocation ? (
              <ButtonSecondary
                label={t("btn.chooseOnMap")}
                icon="gps"
                onPress={() => void handleLocate()}
              />
            ) : null}

            <View style={styles.sheetRefreshRow}>
              <FreshnessCaption
                updatedAt={latestUpdatedAt}
                isStale={isStale}
                isCached={!isOnline && Boolean(sheltersQuery.data)}
              />
              <ButtonText
                testID={TEST_IDS.communityRefreshBtn}
                label={t("btn.refresh")}
                icon="refresh"
                onPress={() => void sheltersQuery.refetch()}
              />
            </View>
          </View>
        </BottomSheet>

        <BottomSheet
          visible={Boolean(selectedEntry)}
          title={selectedEntry ? selectedEntry.shelter.name : ""}
          testID={TEST_IDS.shelterSheet}
          onClose={() => selectShelter(null)}
        >
          {selectedEntry ? (
            <View style={styles.sheetBody}>
              <View style={styles.sheetFactsRow}>
                <StatusBadge status={selectedEntry.shelter.status} />
                <Text variant="headlineMd">
                  {t("label.bedsFree", { count: selectedEntry.shelter.availableBeds })}
                </Text>
                {selectedEntry.distanceKm !== null ? (
                  <Text variant="dataSm" tone="muted">
                    {formatDistance(selectedEntry.distanceKm, lang)}
                  </Text>
                ) : null}
              </View>

              <View style={styles.sheetActions}>
                {selectedEntry.shelter.status !== "CLOSED" ? (
                  <ButtonPrimary
                    testID={TEST_IDS.shelterSheetRequestBtn}
                    label={t("btn.getHelpHere")}
                    icon="hand-heart"
                    onPress={() => {
                      selectShelter(null);
                      startAssistance("SELF");
                    }}
                  />
                ) : null}
                <ButtonSecondary
                  testID={TEST_IDS.shelterSheetDirectionsBtn}
                  label={t("btn.details")}
                  icon="alt-arrow-right"
                  onPress={() => {
                    const id = selectedEntry.shelter.id;
                    selectShelter(null);
                    router.push(`/community/shelter/${id}`);
                  }}
                />
              </View>
            </View>
          ) : null}
        </BottomSheet>
      </PaperBackground>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    capacityBanner: { marginHorizontal: space.gutter },
    headerStack: {
      gap: space.md,
      paddingBottom: space.sm,
    },
    actionRow: {
      flexDirection: "row",
      paddingHorizontal: space.gutter,
      gap: space.md,
    },
    actionBtnWrap: {
      flex: 1,
    },
    currentRequestCard: {
      marginHorizontal: space.gutter,
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    currentReqLeft: {
      flex: 1,
      gap: space.xs,
    },
    bannerWrap: {
      paddingHorizontal: space.gutter,
    },
    sectionHeader: {
      paddingHorizontal: space.gutter,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: space.sm,
    },
    sectionTitle: {
      width: "100%",
      flexShrink: 1,
    },
    headerControls: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.xs,
    },
    viewIcons: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.xs,
    },
    mapBlock: {
      height: 320,
      marginHorizontal: space.gutter,
      borderRadius: radius.lg,
      overflow: "hidden",
    },
    listCardWrap: {
      paddingHorizontal: space.gutter,
      paddingBottom: space.md,
    },
    seeAllWrap: {
      alignItems: "center",
      paddingBottom: space.xl,
    },
    emptyWrap: {
      padding: space.gutter,
    },
    errorWrap: {
      padding: space.gutter,
    },
    skeletonWrap: {
      padding: space.gutter,
      gap: space.md,
    },
    skeletonHero: {
      height: 120,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
    skeletonCard: {
      height: 88,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
    sheetBody: {
      gap: space.md,
    },
    sheetRefreshRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: space.xs,
    },
    sheetFactsRow: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: space.sm,
    },
    sheetActions: {
      gap: space.sm,
    },
  });
