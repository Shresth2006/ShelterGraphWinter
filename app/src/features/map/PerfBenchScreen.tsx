import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { DataGrid } from "@/components/domain/DataGrid";
import { ButtonSecondary } from "@/components/ui/Button";
import { ChipStrip } from "@/components/ui/ChipStrip";
import { Strip } from "@/components/ui/HairlineGrid";
import { environment } from "@/config/environment";
import { useClusteredPoints, type ClusterablePoint } from "@/features/map/useClusteredPoints";
import { WinterMap } from "@/features/map/WinterMap";
import type { MapMarkerItem } from "@/features/map/WinterMap.types";
import { space } from "@/theme/tokens";

function generateSeededPoints(count: number): ClusterablePoint<{ id: string }>[] {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }).map((_, idx) => ({
    id: `bench-${idx}`,
    lat: 28.56 + rand() * 0.16,
    lng: 77.14 + rand() * 0.18,
    data: { id: `bench-${idx}` },
  }));
}

export function PerfBenchScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const [sampleSize, setSampleSize] = useState<100 | 500 | 1000>(500);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clusterMs, setClusterMs] = useState<number>(0);

  const points = useMemo(() => generateSeededPoints(sampleSize), [sampleSize]);
  const clustered = useClusteredPoints(points, environment.defaultRegion, 24);
  const benchMarkers = useMemo<MapMarkerItem[]>(
    () => points.map((p) => ({ id: p.id, kind: "shelter", lat: p.lat, lng: p.lng })),
    [points],
  );

  const handleBenchmarkPass = () => {
    const t0 = performance.now();
    const firstId = points[0]?.id ?? null;
    setSelectedId((prev) => (prev === firstId ? null : firstId));
    const t1 = performance.now();
    setClusterMs(Number((t1 - t0).toFixed(2)));
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Strip label={t("title.perfBench")} mono />

      <ChipStrip<`${100 | 500 | 1000}`>
        value={`${sampleSize}`}
        onChange={(v) => setSampleSize(Number(v) as 100 | 500 | 1000)}
        options={[
          { value: "100", label: t("label.ptsCount", { count: 100 }) },
          { value: "500", label: t("label.ptsCount", { count: 500 }) },
          { value: "1000", label: t("label.ptsCount", { count: 1000 }) },
        ]}
      />

      <DataGrid
        items={[
          { label: t("label.syntheticPoints"), value: String(sampleSize), mono: true },
          { label: t("label.renderedNodes"), value: String(clustered.length), mono: true },
          {
            label: t("label.selectionCommit"),
            value: t("label.msValue", { value: clusterMs }),
            mono: true,
          },
          { label: t("label.clustering"), value: t("label.supercluster") },
        ]}
      />

      <ButtonSecondary label={t("btn.measure")} onPress={handleBenchmarkPass} />

      <View style={styles.mapWrap}>
        <WinterMap
          testID="map-container"
          center={{
            lat: environment.defaultRegion.latitude,
            lng: environment.defaultRegion.longitude,
          }}
          markers={benchMarkers}
          selectedId={selectedId}
          onSelectMarker={(id) => setSelectedId(id)}
          showControls={false}
        />
      </View>
    </ScrollView>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: color.surface,
    },
    content: {
      padding: space.md,
      gap: space.md,
    },
    mapWrap: {
      height: 360,
    },
  });
