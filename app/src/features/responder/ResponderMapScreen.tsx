import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { MapLegend } from "@/components/domain/MapLegend";
import { EmptyState } from "@/components/domain/StateEmptyError";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ToggleStrip } from "@/components/ui/Inputs";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapLineItem, MapMarkerItem } from "@/features/map/WinterMap.types";
import { DEMO_ROUTE_POLYLINES } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { TEST_IDS } from "@/testing/ids";
import { space } from "@/theme/tokens";
import { useScreenCaptureGuard } from "./useScreenCaptureGuard";
import { useSimulatedVehicle } from "./useSimulatedVehicle";
import { useEffectiveSession } from "@/auth/RoleGate";
import { usePrivatePickup } from "@/query/privatePickup";

export function ResponderMapScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  useScreenCaptureGuard();
  const { isMockMode } = useEffectiveSession();

  const [sharing, setSharing] = useState(false);
  const [consentModalOpen, setConsentModalOpen] = useState(false);

  const assignmentsQuery = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
    gcTime: 30_000,
  });

  const active = (assignmentsQuery.data ?? [])[0] ?? null;

  const pickupQuery = usePrivatePickup(
    active?.requestId ?? null,
    active?.version ?? 0,
    active?.status === "RESERVED" || active?.status === "PICKED_UP",
  );
  const sheltersQuery = useQuery({
    queryKey: queryKeys.shelters.all,
    queryFn: appTransport.getShelters,
  });

  const dest = active ? sheltersQuery.data?.find((s) => s.id === active.shelterId) : undefined;
  const pickup = useMemo(
    () => pickupQuery.data?.preciseCoordinates ?? null,
    [pickupQuery.data?.preciseCoordinates],
  );
  const destCoords = useMemo(() => dest?.coordinates ?? null, [dest]);

  const polyKey = active ? `${active.requestId}->${active.shelterId}` : "";
  const realPoly = isMockMode ? DEMO_ROUTE_POLYLINES[polyKey] : undefined;
  const routeCoords = useMemo(
    () => realPoly ?? (pickup && destCoords ? [pickup, destCoords] : []),
    [realPoly, pickup, destCoords],
  );
  const simPosition = useSimulatedVehicle(routeCoords, isMockMode && !sharing && Boolean(active));

  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    if (!active || !pickup || !destCoords) return [];
    const list: MapMarkerItem[] = [
      {
        id: active.requestId,
        kind: "pickup",
        lat: pickup.lat,
        lng: pickup.lng,
        label: active.requestId.toUpperCase(),
      },
      {
        id: active.shelterId,
        kind: "destination",
        lat: destCoords.lat,
        lng: destCoords.lng,
        closed: dest?.status === "CLOSED",
        label: dest?.name ?? active.shelterId,
      },
    ];
    if (isMockMode && simPosition) {
      list.push({
        id: active.teamId ?? active.id,
        kind: "team",
        lat: simPosition.lat,
        lng: simPosition.lng,
        label: active.teamId ?? t("label.teams"),
      });
    }
    return list;
  }, [active, pickup, destCoords, dest, isMockMode, simPosition, t]);

  const mapLines = useMemo<MapLineItem[]>(() => {
    if (!active || routeCoords.length < 2) return [];
    return [
      {
        id: active.id,
        kind: realPoly ? "route" : "estimate",
        points: routeCoords,
      },
    ];
  }, [active, realPoly, routeCoords]);

  const mapCenter = useMemo(
    () =>
      pickup && destCoords
        ? { lat: (pickup.lat + destCoords.lat) / 2, lng: (pickup.lng + destCoords.lng) / 2 }
        : { lat: 28.6139, lng: 77.209 },
    [pickup, destCoords],
  );

  if (!active) {
    return (
      <View style={styles.emptyPad}>
        <EmptyState title={t("title.noActiveRoute")} body={t("msg.noActiveRoute")} />
      </View>
    );
  }
  if (!pickup || !destCoords) {
    return (
      <View style={styles.emptyPad}>
        <EmptyState title={t("title.pickupUnavailable")} body={t("msg.pickupUnavailable")} />
      </View>
    );
  }

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        {dest?.status === "CLOSED" ? (
          <NoticeBanner variant="stale" message={t("msg.destClosed")} />
        ) : null}

        <View style={styles.sharingBar}>
          <NoticeBanner
            variant="info"
            message={
              !isMockMode
                ? t("msg.liveSharingUnavailable")
                : sharing
                  ? t("msg.sharingLocation")
                  : t("msg.simulatedMovement")
            }
          />
          {isMockMode ? (
            <View style={styles.togglePad}>
              <ToggleStrip
                testID={TEST_IDS.responderSharingToggle}
                value={sharing}
                onLabel={t("label.sharingLocation")}
                offLabel={t("label.stopped")}
                onChange={(next) => {
                  if (next) {
                    setConsentModalOpen(true);
                  } else {
                    setSharing(false);
                  }
                }}
              />
            </View>
          ) : null}
        </View>

        <MapLegend />

        <View style={styles.mapWrap}>
          <WinterMap
            testID="map-container"
            center={mapCenter}
            markers={mapMarkers}
            lines={mapLines}
            fitToContent
            showControls={false}
          />
        </View>

        <View style={styles.footer}>
          <ButtonSecondary
            label={t("btn.navigate")}
            icon="routing-2"
            onPress={() => {
              const url = `https://www.google.com/maps/dir/?api=1&destination=${destCoords.lat},${destCoords.lng}`;
              void Linking.openURL(url);
            }}
          />
        </View>

        <BottomSheet
          visible={consentModalOpen}
          title={t("title.enableSharing")}
          onClose={() => setConsentModalOpen(false)}
          confirmAction={{
            label: t("btn.startSharing"),
            onConfirm: () => {
              setSharing(true);
              setConsentModalOpen(false);
            },
          }}
        >
          <Text variant="bodyMd" align="left">
            {t("msg.sharingStopHelp")}
          </Text>
        </BottomSheet>
      </View>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: color.surface,
    },
    emptyPad: {
      flex: 1,
      padding: space.md,
      backgroundColor: color.surface,
    },
    sharingBar: {
      backgroundColor: color.surfaceAlt,
    },
    togglePad: {
      padding: space.sm,
    },
    mapWrap: {
      flex: 1,
    },
    footer: {
      padding: space.md,
      borderTopWidth: 1,
      borderColor: color.border,
      backgroundColor: color.surface,
    },
  });
