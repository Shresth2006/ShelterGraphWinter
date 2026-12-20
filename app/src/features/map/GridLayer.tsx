import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import type { MapRegion } from "@/config/environment";
import { coarsen } from "@/lib/geo";
import { space } from "@/theme/tokens";
import type {
  CoarseCellPolygonProps,
  DemandGridCell,
  GridLayerProps,
  RadiusOverlayProps,
} from "./GridLayer.types";

export type {
  CellBounds,
  CoarseCellPolygonProps,
  DemandGridCell,
  GridLayerProps,
  RadiusOverlayProps,
} from "./GridLayer.types";

const OPACITY_STEPS = [
  "rgba(199, 111, 74, 0.14)",
  "rgba(199, 111, 74, 0.28)",
  "rgba(199, 111, 74, 0.45)",
  "rgba(199, 111, 74, 0.62)",
] as const;

export function buildCoarseDemandGrid(
  points: readonly { lat: number; lng: number; weight?: number }[],
  cellMeters = 1000,
  minCount = 2,
): DemandGridCell[] {
  const buckets = new Map<string, DemandGridCell>();
  for (const pt of points) {
    const snapped = coarsen(pt.lat, pt.lng, cellMeters);
    const prev = buckets.get(snapped.cellId);
    const add = pt.weight ?? 1;
    if (prev) {
      prev.count += add;
    } else {
      buckets.set(snapped.cellId, {
        cellId: snapped.cellId,
        bounds: snapped.bounds,
        count: add,
      });
    }
  }
  return Array.from(buckets.values()).filter((cell) => cell.count >= minCount);
}

export function filterVisibleCells(
  cells: readonly DemandGridCell[],
  region?: MapRegion,
): DemandGridCell[] {
  if (!region) return [...cells];
  const minLat = region.latitude - region.latitudeDelta * 0.8;
  const maxLat = region.latitude + region.latitudeDelta * 0.8;
  const minLng = region.longitude - region.longitudeDelta * 0.8;
  const maxLng = region.longitude + region.longitudeDelta * 0.8;

  return cells.filter(
    (c) =>
      c.bounds.north >= minLat &&
      c.bounds.south <= maxLat &&
      c.bounds.east >= minLng &&
      c.bounds.west <= maxLng,
  );
}

export function stepFillForCount(count: number, maxCount: number): string {
  const ratio = maxCount > 0 ? count / maxCount : 0;
  if (ratio >= 0.75) return OPACITY_STEPS[3];
  if (ratio >= 0.5) return OPACITY_STEPS[2];
  if (ratio >= 0.25) return OPACITY_STEPS[1];
  return OPACITY_STEPS[0];
}

// Platform-neutral fallback: vector/tile overlays render nothing when native/web map runtime is absent.
export function GridLayer(_props: GridLayerProps): null {
  return null;
}

export function CoarseCellPolygon(_props: CoarseCellPolygonProps): null {
  return null;
}

export function RadiusOverlay(_props: RadiusOverlayProps): null {
  return null;
}

export function CoarseGridOverlayCaption(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  return (
    <View style={styles.captionStrip}>
      <Text variant="dataSm">{t("hint.coarseGrid")}</Text>
      <Text variant="captionItalic" tone="muted">
        14% / 28% / 45% / 62%
      </Text>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    captionStrip: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: color.surfaceAlt2,
      borderRadius: 0,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
    },
  });
