import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useMemo, useReducer, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { MapLegend } from "@/components/domain/MapLegend";
import { EmptyState, ErrorState } from "@/components/domain/StateEmptyError";
import { ButtonSecondary } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { GroupHeader, ListRow } from "@/components/ui/ListRow";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { buildCoarseDemandGrid, CoarseGridOverlayCaption } from "@/features/map/GridLayer";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapCellItem, MapLineItem, MapMarkerItem } from "@/features/map/WinterMap.types";
import type { SimulationComparisonMetrics } from "@/mocks/fixtures/data";
import { queryKeys } from "@/state/queryClient";
import { TEST_IDS } from "@/testing/ids";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { INITIAL_PLAYBACK_STATE, playbackReducer, type PlaybackSpeed } from "./playbackReducer";

type LabLayer = "SHELTERS" | "DEMAND_GRID" | "FLOWS";

interface MetricRowSpec {
  label: string;
  greedy: number;
  optimized: number;
  unit?: string;
  lowerIsBetter: boolean;
}

export function ResilienceLabScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(playbackReducer, INITIAL_PLAYBACK_STATE);
  const [seed, setSeed] = useState(4821);
  const [layers, setLayers] = useState<LabLayer[]>(["SHELTERS", "DEMAND_GRID", "FLOWS"]);

  const runQuery = useQuery({
    queryKey: queryKeys.sim.run(`sim-${seed}`),
    queryFn: () => appTransport.createSimulationRun({ seed, scenarioId: "cold-wave-greedy-loses" }),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (runQuery.data) {
      dispatch({ type: "LOAD_RUN", run: runQuery.data });
    }
  }, [runQuery.data]);

  useEffect(() => {
    if (!state.isPlaying) return;
    const interval = Math.round(1600 / state.speed);
    const timer = setInterval(() => dispatch({ type: "STEP" }), interval);
    return () => clearInterval(timer);
  }, [state.isPlaying, state.speed]);

  const currentSnapshot = state.run?.snapshots[state.cursor] ?? null;

  const metricRows: MetricRowSpec[] = useMemo(() => {
    if (!currentSnapshot) return [];
    const g: SimulationComparisonMetrics = currentSnapshot.greedyMetrics;
    const o: SimulationComparisonMetrics = currentSnapshot.optimizedMetrics;
    return [
      {
        label: t("label.weightedUnmatched"),
        greedy: g.weightedUnmatchedPeople,
        optimized: o.weightedUnmatchedPeople,
        lowerIsBetter: true,
      },
      {
        label: t("label.peoplePlaced"),
        greedy: g.peoplePlaced,
        optimized: o.peoplePlaced,
        lowerIsBetter: false,
      },
      {
        label: t("label.travel"),
        greedy: g.travelMinutes,
        optimized: o.travelMinutes,
        lowerIsBetter: true,
      },
      {
        label: t("label.reassignmentChurn"),
        greedy: g.reassignmentChurn,
        optimized: o.reassignmentChurn,
        lowerIsBetter: true,
      },
      {
        label: t("label.runtime"),
        greedy: g.runtimeMs,
        optimized: o.runtimeMs,
        lowerIsBetter: true,
      },
      {
        label: t("label.hardViolations"),
        greedy: g.hardViolations,
        optimized: o.hardViolations,
        lowerIsBetter: true,
      },
    ];
  }, [currentSnapshot, t]);

  const demandCells = useMemo(() => {
    if (!currentSnapshot) return [];
    return buildCoarseDemandGrid(
      currentSnapshot.requests.map((r) => ({ lat: r.lat, lng: r.lng, weight: r.groupSize })),
      1000,
      1,
    );
  }, [currentSnapshot]);

  const mapCells = useMemo<MapCellItem[]>(() => {
    if (!layers.includes("DEMAND_GRID")) return [];
    return demandCells.map((c) => {
      const level: 0 | 1 | 2 | 3 = c.count >= 12 ? 3 : c.count >= 6 ? 2 : c.count >= 3 ? 1 : 0;
      return {
        id: c.cellId,
        sw: { lat: c.bounds.south, lng: c.bounds.west },
        ne: { lat: c.bounds.north, lng: c.bounds.east },
        level,
      };
    });
  }, [layers, demandCells]);

  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    if (!currentSnapshot) return [];
    const out: MapMarkerItem[] = [];
    if (layers.includes("SHELTERS")) {
      for (const sh of currentSnapshot.shelters) {
        out.push({
          id: sh.id,
          kind: "shelter",
          lat: sh.lat,
          lng: sh.lng,
          closed: sh.status === "closed",
          label: sh.id,
        });
      }
    }
    for (const r of currentSnapshot.requests) {
      out.push({ id: r.id, kind: "request", lat: r.lat, lng: r.lng, label: r.id });
    }
    for (const team of currentSnapshot.teams) {
      out.push({ id: team.id, kind: "team", lat: team.lat, lng: team.lng, label: team.id });
    }
    return out;
  }, [currentSnapshot, layers]);

  const mapLines = useMemo<MapLineItem[]>(() => {
    if (!currentSnapshot || !layers.includes("FLOWS")) return [];
    const out: MapLineItem[] = [];
    for (const r of currentSnapshot.requests) {
      const target = currentSnapshot.shelters.find((s) => s.id === r.assignedShelterId);
      if (!target) continue;
      out.push({
        id: `flow-${r.id}`,
        kind: "estimate",
        points: [
          { lat: r.lat, lng: r.lng },
          { lat: target.lat, lng: target.lng },
        ],
      });
    }
    return out;
  }, [currentSnapshot, layers]);

  const handleBranch = async () => {
    if (!state.run || !currentSnapshot) return;
    const nextSeed = seed + 17;
    setSeed(nextSeed);
    const branched = await appTransport.createSimulationRun({
      seed: nextSeed,
      scenarioId: state.run.scenarioId,
      parentRunId: state.run.id,
      branchFromT: currentSnapshot.t,
    });
    dispatch({ type: "LOAD_RUN", run: branched });
  };

  return (
    <PaperBackground>
      <Strip
        testID={TEST_IDS.simulationBanner}
        mono
        label={`${t("msg.simBanner")} · ${state.run?.seed ?? seed} · ${
          currentSnapshot?.timestampLabel ?? ""
        }`}
      />

      {runQuery.isError ? (
        <View style={styles.pad}>
          <ErrorState body={t("msg.simLoadError")} onRetry={() => void runQuery.refetch()} />
        </View>
      ) : !state.run || !currentSnapshot ? (
        <View style={styles.pad}>
          <EmptyState title={t("title.noSimulationRun")} body={t("msg.labLoading")} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {state.lineage.length > 1 ? (
            <Text variant="dataSm" tone="muted">
              {state.lineage[state.lineage.length - 1]}
            </Text>
          ) : null}

          <ChipStrip
            testID={TEST_IDS.labControls}
            scrollable
            value={state.isPlaying ? "PLAY" : "PAUSE"}
            onChange={(action) => {
              if (action === "PLAY") dispatch({ type: "PLAY" });
              else if (action === "PAUSE") dispatch({ type: "PAUSE" });
              else if (action === "STEP") dispatch({ type: "STEP" });
              else if (action === "RESET") dispatch({ type: "RESET" });
              else if (action === "BRANCH") void handleBranch();
            }}
            options={[
              { value: "PLAY", label: t("label.play"), icon: "play" },
              { value: "PAUSE", label: t("label.pause"), icon: "pause" },
              { value: "STEP", label: t("label.step"), icon: "skip-next" },
              { value: "RESET", label: t("label.reset"), icon: "restart" },
              { value: "BRANCH", label: t("label.branch"), icon: "git-branch" },
            ]}
          />

          <ChipStrip<`${PlaybackSpeed}`>
            value={`${state.speed}`}
            onChange={(val) => dispatch({ type: "SET_SPEED", speed: Number(val) as PlaybackSpeed })}
            options={[
              { value: "1", label: "1×" },
              { value: "2", label: "2×" },
              { value: "4", label: "4×" },
            ]}
          />

          <ProgressBar
            label={t("label.timeline")}
            value={state.cursor + 1}
            max={state.run.snapshots.length}
            valueLabel={`${currentSnapshot.timestampLabel} (${state.cursor + 1}/${
              state.run.snapshots.length
            })`}
          />

          <GroupHeader label={t("title.labCompare")} />
          <View
            testID={TEST_IDS.labComparisonTable}
            style={[styles.table, getElevationStyle("card")]}
          >
            <View style={styles.tableHeaderRow}>
              <Text variant="captionItalic" style={styles.colMetric}>
                {t("label.metric")}
              </Text>
              <Text variant="captionItalic" style={styles.colVal}>
                {t("label.greedy")}
              </Text>
              <Text variant="captionItalic" style={styles.colVal}>
                {t("label.optimized")}
              </Text>
            </View>
            {metricRows.map((row) => {
              const tie = row.greedy === row.optimized;
              const greedyBetter =
                !tie &&
                (row.lowerIsBetter ? row.greedy < row.optimized : row.greedy > row.optimized);
              const optBetter =
                !tie &&
                (row.lowerIsBetter ? row.optimized < row.greedy : row.optimized > row.greedy);
              return (
                <View key={row.label} style={styles.tableRow}>
                  <View style={styles.colMetric}>
                    <Text variant="captionItalic">{row.label}</Text>
                  </View>
                  <View style={[styles.colVal, greedyBetter ? styles.cellWinner : undefined]}>
                    <Text variant="dataSm" tone={greedyBetter ? "inverse" : "default"}>
                      {row.greedy}
                    </Text>
                  </View>
                  <View style={[styles.colVal, optBetter ? styles.cellWinner : undefined]}>
                    <Text variant="dataSm" tone={optBetter ? "inverse" : "default"}>
                      {row.optimized}
                    </Text>
                  </View>
                </View>
              );
            })}
            <View style={styles.tableFooter}>
              <Text variant="dataSm" tone="muted">
                {t("label.labCompareHint", {
                  seed: state.run.seed,
                  id: state.run.id.toUpperCase(),
                })}
              </Text>
            </View>
          </View>

          <GroupHeader label={t("label.mapLayers")} />
          <ChipStrip<LabLayer>
            mode="multi"
            value={layers}
            onChange={setLayers}
            options={[
              { value: "SHELTERS", label: t("label.shelters"), icon: "home-2" },
              { value: "DEMAND_GRID", label: t("label.coarseGrid"), icon: "layers" },
              { value: "FLOWS", label: t("label.flows"), icon: "routing-2" },
            ]}
          />
          <MapLegend />
          {layers.includes("DEMAND_GRID") ? <CoarseGridOverlayCaption /> : null}
          <View style={styles.mapBox}>
            <WinterMap
              testID="map-container"
              center={{ lat: 28.638, lng: 77.217 }}
              zoom={13}
              markers={mapMarkers}
              lines={mapLines}
              cells={mapCells}
              showControls={false}
              attribution={t("hint.coarseGrid")}
            />
          </View>

          <GroupHeader
            label={t("label.eventsCount", { count: state.run.events.length })}
            right={
              <ButtonSecondary
                label={t("btn.clearSim")}
                fullWidth={false}
                onPress={() => dispatch({ type: "RESET" })}
              />
            }
          />
          {state.run.events.map((ev, idx) => (
            <ListRow
              key={ev.seq}
              testID={TEST_IDS.labEventRow(idx)}
              leadingIcon="test-tube"
              title={ev.title}
              meta={`${ev.timestampLabel} · ${ev.detail}`}
              selected={idx === state.cursor}
              onPress={() => dispatch({ type: "SEEK", cursor: idx })}
            />
          ))}
        </ScrollView>
      )}
    </PaperBackground>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    pad: {
      padding: space.gutter,
    },
    content: {
      padding: space.gutter,
      gap: space.md,
      paddingBottom: space.xl,
    },
    table: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      overflow: "hidden",
      gap: 2,
    },
    tableHeaderRow: {
      flexDirection: "row",
      backgroundColor: color.tintNeutral,
    },
    tableRow: {
      flexDirection: "row",
      backgroundColor: color.surface,
      gap: 2,
    },
    colMetric: {
      flex: 2,
      backgroundColor: color.surfaceAlt,
      padding: space.sm,
      justifyContent: "center",
    },
    colVal: {
      flex: 1,
      backgroundColor: color.surfaceAlt,
      padding: space.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    cellWinner: {
      backgroundColor: color.primaryStrong,
    },
    tableFooter: {
      backgroundColor: color.tintNeutral,
      padding: space.sm,
    },
    mapBox: {
      height: 240,
      borderRadius: radius.lg,
      overflow: "hidden",
    },
  });
