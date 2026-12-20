import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { appTransport } from "@/api/transport";
import { FreshnessCaption } from "@/components/domain/FreshnessCaption";
import { ErrorState } from "@/components/domain/StateEmptyError";
import { StatusBadge } from "@/components/ui/Badges";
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
import { WinterMap } from "@/features/map/WinterMap";
import type { MapLineItem, MapMarkerItem } from "@/features/map/WinterMap.types";
import { formatDistance, formatEta, type FormatLang } from "@/lib/format";
import { estimateTravelMinutes, haversineKm, type LatLng } from "@/lib/geo";
import { getForegroundFix } from "@/location/foreground";
import { queryKeys } from "@/state/queryClient";
import { useDevScenarioStore, useRequestDraftStore } from "@/state/stores";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export function ShelterDetailScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t, i18n: activeI18n } = useTranslation();
  const lang: FormatLang = activeI18n.language === "hi" ? "hi" : "en";
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const shelterId = typeof params.id === "string" ? params.id : "";
  const gpsDenied = useDevScenarioStore((s) => s.gpsDenied);
  const setDraftSource = useRequestDraftStore((s) => s.setSource);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.list({}),
    queryFn: () => appTransport.getShelters(),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (gpsDenied) return;
    let active = true;
    void getForegroundFix(4000).then((res) => {
      if (active && res.status === "available") {
        setUserLocation(res.fix.coordinates);
      }
    });
    return () => {
      active = false;
    };
  }, [gpsDenied]);

  const shelter = sheltersQuery.data?.find((s) => s.id === shelterId);

  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    if (!shelter) return [];
    return [
      {
        id: shelter.id,
        kind: "shelter",
        lat: shelter.coordinates.lat,
        lng: shelter.coordinates.lng,
        closed: shelter.status === "CLOSED",
        label: shelter.name,
      },
    ];
  }, [shelter]);

  const mapLines = useMemo<MapLineItem[]>(() => {
    if (!shelter || !userLocation) return [];
    return [
      {
        id: "shelter-detail-est",
        kind: "estimate",
        points: [userLocation, shelter.coordinates],
      },
    ];
  }, [shelter, userLocation]);

  if (!shelter && !sheltersQuery.isLoading) {
    return (
      <View style={styles.pad}>
        <ErrorState
          title={t("title.shelterNotFound")}
          body={t("msg.shelterNotFound")}
          onRetry={() => router.back()}
          retryLabel={t("btn.back")}
        />
      </View>
    );
  }

  if (!shelter) {
    return (
      <View style={styles.pad}>
        <View style={styles.skeleton} />
      </View>
    );
  }

  const distanceKm = userLocation ? haversineKm(userLocation, shelter.coordinates) : null;
  const etaMin = distanceKm !== null ? estimateTravelMinutes(distanceKm) : null;
  const isClosed = shelter.status === "CLOSED";
  const bedsLabel = t("label.bedsFree", { count: shelter.availableBeds });

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <View style={[styles.heroCard, getElevationStyle("card")]}>
            <View style={styles.heroTop}>
              <Text variant="displayMd" style={styles.titleText}>
                {shelter.name}
              </Text>
              <StatusBadge status={shelter.status} />
            </View>
            <View style={styles.factsRow}>
              <Text variant="headlineMd" tone="primary">
                {bedsLabel}
              </Text>
              {distanceKm !== null ? (
                <Text variant="dataSm" tone="muted">
                  {formatDistance(distanceKm, lang)}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={[styles.mapBox, getElevationStyle("cardSoft")]}>
            <WinterMap
              testID="map-container"
              center={shelter.coordinates}
              markers={mapMarkers}
              lines={mapLines}
              userLocation={userLocation}
              selectedId={isClosed ? null : shelter.id}
              fitToContent
              showControls={false}
            />
          </View>

          {!isClosed ? (
            <ButtonPrimary
              label={t("btn.getHelpHere")}
              icon="hand-heart"
              onPress={() => {
                setDraftSource("SELF");
                router.push("/community/request");
              }}
            />
          ) : null}

          <ButtonSecondary
            label={t("btn.directions")}
            icon="routing-2"
            onPress={() => {
              const url = `https://www.google.com/maps/dir/?api=1&destination=${shelter.coordinates.lat},${shelter.coordinates.lng}`;
              void Linking.openURL(url);
            }}
          />

          <View style={[styles.detailsCard, getElevationStyle("card")]}>
            <View style={styles.detailsHeader}>
              <ButtonText
                label={t("btn.details")}
                icon={detailsOpen ? "alt-arrow-up" : "alt-arrow-down"}
                onPress={() => setDetailsOpen((v) => !v)}
              />
              <FreshnessCaption updatedAt={shelter.updatedAt} />
            </View>
            {detailsOpen ? (
              <>
                <DashedDivider />
                <View style={styles.detailsBody}>
                  <Text variant="captionItalic" tone="muted">
                    {t("label.suitableFor")}:{" "}
                    {shelter.suitability.length > 0
                      ? shelter.suitability.join(" · ")
                      : t("label.general")}
                  </Text>
                  <Text variant="captionItalic" tone="muted">
                    {etaMin !== null
                      ? `${t("label.routeEstimate")}: ${formatEta(etaMin, lang)} · ${t("msg.estimateWarning")}`
                      : t("msg.routeUnavailable")}
                  </Text>
                  <NoticeBanner variant="info" message={t("msg.bedsNotHeld")} />
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      </PaperBackground>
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
      flex: 1,
      padding: space.gutter,
      backgroundColor: color.surface,
    },
    skeleton: {
      height: 220,
      backgroundColor: color.tintNeutral,
      borderRadius: radius.lg,
    },
    heroCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      gap: space.sm,
    },
    heroTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    titleText: {
      flex: 1,
    },
    factsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    mapBox: {
      height: 200,
      borderRadius: radius.lg,
      overflow: "hidden",
    },
    detailsCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.md,
      gap: space.sm,
    },
    detailsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    detailsBody: {
      gap: space.sm,
      paddingTop: space.xs,
    },
  });
