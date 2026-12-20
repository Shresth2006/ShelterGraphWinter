import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { appTransport } from "@/api/transport";
import { useEffectiveSession } from "@/auth/RoleGate";
import { MapLegend } from "@/components/domain/MapLegend";
import { StatusBadge } from "@/components/ui/Badges";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapLineItem, MapMarkerItem } from "@/features/map/WinterMap.types";
import { formatLocalTime } from "@/lib/format";
import { DEMO_ROUTE_POLYLINES } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { useMapSelectionStore, type OperationalLayer } from "@/state/stores";
import { TEST_IDS } from "@/testing/ids";
import { space } from "@/theme/tokens";
import { CoordinatorHeaderStrip } from "./CoordinatorHeaderStrip";

export function OperationalMapScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const { workspaceId, isMockMode } = useEffectiveSession();
  const layers = useMapSelectionStore((s) => s.layers);
  const setLayers = useMapSelectionStore((s) => s.setLayers);
  const viewport = useMapSelectionStore((s) => s.viewport);
  const setViewport = useMapSelectionStore((s) => s.setViewport);
  const selectedRequestId = useMapSelectionStore((s) => s.selectedRequestId);
  const selectedShelterId = useMapSelectionStore((s) => s.selectedShelterId);
  const selectRequest = useMapSelectionStore((s) => s.selectRequest);
  const selectShelter = useMapSelectionStore((s) => s.selectShelter);
  const clearSelection = useMapSelectionStore((s) => s.clearSelection);

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(true);

  const stateQuery = useQuery({
    queryKey: queryKeys.state.snapshot(workspaceId),
    queryFn: () => appTransport.getCoordinatorState(null),
    staleTime: 5_000,
  });

  const state = stateQuery.data;
  const shelters = useMemo(() => state?.shelters ?? [], [state?.shelters]);
  const requests = useMemo(() => state?.requests ?? [], [state?.requests]);
  const teams = useMemo(() => state?.teams ?? [], [state?.teams]);
  const committed = useMemo(() => state?.committedAssignments ?? [], [state?.committedAssignments]);

  const connectors = useMemo(() => {
    return committed
      .map((asg) => {
        const req = requests.find((r) => r.request.id === asg.requestId);
        const sh = shelters.find((s) => s.id === asg.shelterId);
        if (!req || !sh) return null;
        const polyKey = `${asg.requestId}->${asg.shelterId}`;
        const realPoly = isMockMode ? DEMO_ROUTE_POLYLINES[polyKey] : undefined;
        return {
          id: asg.id,
          coordinates: realPoly ?? [req.coarseCoordinates, sh.coordinates],
          kind: realPoly ? ("route" as const) : ("estimate" as const),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [committed, requests, shelters, isMockMode]);

  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    const out: MapMarkerItem[] = [];
    if (layers.includes("SHELTERS")) {
      for (const sh of shelters) {
        out.push({
          id: sh.id,
          kind: "shelter",
          lat: sh.coordinates.lat,
          lng: sh.coordinates.lng,
          closed: sh.status === "CLOSED",
          label: sh.name,
        });
      }
    }
    if (layers.includes("REQUESTS")) {
      for (const r of requests) {
        out.push({
          id: r.request.id,
          kind: "request",
          lat: r.coarseCoordinates.lat,
          lng: r.coarseCoordinates.lng,
          label: r.request.id.toUpperCase(),
        });
      }
    }
    if (layers.includes("TEAMS")) {
      for (const team of teams) {
        out.push({
          id: team.id,
          kind: "team",
          lat: team.location.lat,
          lng: team.location.lng,
          label: team.id.toUpperCase(),
        });
      }
    }
    return out;
  }, [layers, shelters, requests, teams]);

  const mapLines = useMemo<MapLineItem[]>(() => {
    if (!layers.includes("PLAN")) return [];
    return connectors.map((c) => ({
      id: c.id,
      kind: c.kind,
      points: c.coordinates,
    }));
  }, [layers, connectors]);

  const mapCenter = useMemo(
    () => ({ lat: viewport.latitude, lng: viewport.longitude }),
    [viewport.latitude, viewport.longitude],
  );

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? null;

  return (
    <ScreenRedGuardProvider>
      <View style={styles.root}>
        <CoordinatorHeaderStrip state={state} />

        <View style={styles.layerControls}>
          <ChipStrip<OperationalLayer>
            mode="multi"
            scrollable
            testID={TEST_IDS.coordMapLayers}
            value={layers}
            onChange={setLayers}
            options={[
              { value: "SHELTERS", label: t("label.shelters"), icon: "home-2" },
              { value: "TEAMS", label: t("label.teams"), icon: "bus" },
              { value: "REQUESTS", label: t("label.requests"), icon: "map-point" },
              { value: "PLAN", label: t("label.plan"), icon: "routing-2" },
            ]}
          />
          {showLegend ? <MapLegend onToggle={() => setShowLegend(false)} /> : null}
        </View>

        <View style={styles.mapWrap}>
          <WinterMap
            testID="map-container"
            center={mapCenter}
            markers={mapMarkers}
            lines={mapLines}
            selectedId={selectedTeamId ?? selectedShelterId ?? selectedRequestId}
            onSelectMarker={(id) => {
              if (shelters.some((s) => s.id === id)) {
                selectShelter(id);
                return;
              }
              if (requests.some((r) => r.request.id === id)) {
                selectRequest(id);
                router.push("/coordinator");
                return;
              }
              if (teams.some((team) => team.id === id)) {
                setSelectedTeamId(id);
              }
            }}
            onMapPress={() => {
              clearSelection();
              setSelectedTeamId(null);
            }}
            onToggleLegend={() => setShowLegend((v) => !v)}
          />
        </View>

        <GroupHeader label={`${t("label.teams")} (${teams.length})`} />
        <ScrollView style={styles.teamsList}>
          {teams.map((team) => {
            const activeAsg = committed.find(
              (a) => a.teamId === team.id && a.status !== "ADMITTED",
            );
            return (
              <ListRow
                key={team.id}
                leadingIcon="bus"
                title={team.id.toUpperCase()}
                meta={`${t("label.seatsCount", { count: team.seats })} · ${
                  activeAsg ? activeAsg.requestId.toUpperCase() : t("label.unassigned")
                } · ${formatLocalTime(state?.generatedAt)}`}
                selected={selectedTeamId === team.id}
                trailingSlot={<StatusBadge status={team.availability} />}
                onPress={() => setSelectedTeamId(team.id)}
              />
            );
          })}
        </ScrollView>

        <BottomSheet
          visible={Boolean(selectedTeam)}
          title={selectedTeam ? t("title.teamId", { id: selectedTeam.id.toUpperCase() }) : ""}
          onClose={() => setSelectedTeamId(null)}
        >
          {selectedTeam ? (
            <View style={styles.sheetBody}>
              <StatusBadge status={selectedTeam.availability} />
              <ButtonSecondary
                label={t("btn.focusOnMap")}
                icon="map-point"
                onPress={() => {
                  setViewport({
                    latitude: selectedTeam.location.lat,
                    longitude: selectedTeam.location.lng,
                    latitudeDelta: 0.03,
                    longitudeDelta: 0.03,
                  });
                  setSelectedTeamId(null);
                }}
              />
            </View>
          ) : null}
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
    layerControls: {
      gap: 1,
    },
    mapWrap: {
      flex: 2,
      minHeight: 240,
    },
    teamsList: {
      flex: 1,
      maxHeight: 190,
    },
    sheetBody: {
      gap: space.md,
    },
  });
