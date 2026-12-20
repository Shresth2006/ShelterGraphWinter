import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  ViewAnnotation,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import type { StyleSpecification } from "./mapStyle";
import { IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import {
  color,
  getElevationStyle,
  radius,
  space,
  type ColorToken,
  type ShadowToken,
} from "@/theme/tokens";
import { useMotion } from "@/theme/useMotion";
import { boundsOf, cellsToGeoJson, circlePolygon, clusterMarkers, linesToGeoJson } from "./geo";
import type { LatLng, MapMarkerItem, WinterMapProps } from "./WinterMap.types";
import { iconForKind, MAP_STYLE } from "./mapConfig";
import { loadWinterStyle } from "./mapStyle";

// Slow mobile data can take well over 10 s for the first style/tile fetch.
const MAP_LOAD_TIMEOUT_MS = 30_000;

export type { WinterMapProps };

const MARKER_SHADOW: Record<"selected" | "unselected", ShadowToken> = {
  selected: "ring",
  unselected: "pin",
};

const KIND_ICON_TOKEN: Record<MapMarkerItem["kind"], ColorToken> = {
  shelter: "primaryStrong",
  destination: "primaryStrong",
  request: "primaryStrong",
  team: "heavyInk",
  pickup: "warmInk",
};

const SELECTED_ICON_TOKEN: ColorToken = "onPrimary";
const CLOSED_ICON_TOKEN: ColorToken = "onSurfaceMuted";
const EMPTY_COLLECTION = { type: "FeatureCollection" as const, features: [] };

const LAYER_TYPES = {
  fill: "fill",
  line: "line",
} as const;

const SOURCE_IDS = {
  cells: "wg-cells",
  lines: "wg-lines",
  userAcc: "wg-user-acc",
} as const;

const CELLS_PAINT = {
  "fill-color": color.primary,
  "fill-opacity": ["get", "opacity"] as unknown as number,
};

const USER_ACC_PAINT = {
  "fill-color": color.atmospheric,
  "fill-opacity": 0.2,
};

const ROUTE_LINE_PAINT = {
  "line-color": color.primaryStrong,
  "line-width": 3.5,
  "line-cap": "round" as const,
  "line-join": "round" as const,
};

const ESTIMATE_LINE_PAINT = {
  "line-color": color.onSurfaceVariant,
  "line-width": 2.5,
  "line-dasharray": [2, 2],
};

const ROUTE_FILTER = ["==", ["get", "kind"], "route"] as unknown as ["==", ["get", string], string];
const ESTIMATE_FILTER = ["==", ["get", "kind"], "estimate"] as unknown as [
  "==",
  ["get", string],
  string,
];

function NativeMarkerPin({
  marker,
  selected,
  onPress,
}: {
  marker: MapMarkerItem;
  selected: boolean;
  onPress?: () => void;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const iconToken = selected
    ? SELECTED_ICON_TOKEN
    : marker.closed
      ? CLOSED_ICON_TOKEN
      : KIND_ICON_TOKEN[marker.kind];
  const shadowToken = selected ? MARKER_SHADOW.selected : MARKER_SHADOW.unselected;

  return (
    <Marker id={marker.id} lngLat={[marker.lng, marker.lat]} onPress={onPress}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={marker.label ?? marker.id}
        onPress={onPress}
        style={[
          styles.markerBox,
          getElevationStyle(shadowToken),
          selected ? styles.markerBoxSelected : undefined,
          marker.closed && !selected ? styles.markerBoxClosed : undefined,
        ]}
      >
        <Icon name={iconForKind(marker)} size={selected ? 22 : 20} colorToken={iconToken} />
      </Pressable>
    </Marker>
  );
}

export function WinterMap({
  center,
  zoom = 12,
  markers = [],
  lines = [],
  cells = [],
  userLocation = null,
  selectedId = null,
  draggablePin = null,
  fitToContent = false,
  showControls = true,
  attribution,
  onSelectMarker,
  onMapPress,
  onPinMoved,
  onLocateMe,
  onRecenter,
  onToggleLegend,
  onFallbackToList,
  onStatus,
  testID,
  style,
}: WinterMapProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const motionCfg = useMotion();
  const cameraRef = useRef<CameraRef | null>(null);
  const mapReadyRef = useRef(false);
  const onStatusRef = useRef(onStatus);
  const onFallbackToListRef = useRef(onFallbackToList);
  useEffect(() => {
    onStatusRef.current = onStatus;
    onFallbackToListRef.current = onFallbackToList;
  });

  const [mapFailed, setMapFailed] = useState(!environment.enableMap);
  const [regionZoom, setRegionZoom] = useState(zoom);
  const [resolvedStyle, setResolvedStyle] = useState<string | StyleSpecification>(
    () => MAP_STYLE as unknown as StyleSpecification,
  );

  useEffect(() => {
    if (!environment.enableMap) {
      onStatusRef.current?.("error");
      return;
    }
    let active = true;
    mapReadyRef.current = false;
    onStatusRef.current?.("loading");

    void loadWinterStyle(undefined, color).then((st) => {
      if (active) setResolvedStyle(st as unknown as string | StyleSpecification);
    });

    const timer = setTimeout(() => {
      if (!mapReadyRef.current) {
        setMapFailed(true);
        onStatusRef.current?.("error");
        onFallbackToListRef.current?.();
      }
    }, MAP_LOAD_TIMEOUT_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [color]);

  const clustered = useMemo(
    () => clusterMarkers(markers, regionZoom, undefined, 24),
    [markers, regionZoom],
  );

  const cellsGeoJson = useMemo(() => cellsToGeoJson(cells), [cells]);
  const linesGeoJson = useMemo(() => linesToGeoJson(lines), [lines]);
  const accGeoJson = useMemo(() => {
    const acc = userLocation?.accuracyMeters ?? 0;
    if (!userLocation || acc <= 0) return EMPTY_COLLECTION;
    return {
      ...EMPTY_COLLECTION,
      features: [circlePolygon(userLocation, acc)],
    };
  }, [userLocation]);

  const fitPoints = useMemo<LatLng[]>(() => {
    const pts: LatLng[] = markers.map((m) => ({ lat: m.lat, lng: m.lng }));
    for (const l of lines) pts.push(...l.points);
    if (userLocation) pts.push({ lat: userLocation.lat, lng: userLocation.lng });
    if (draggablePin) pts.push(draggablePin);
    return pts;
  }, [markers, lines, userLocation, draggablePin]);

  useEffect(() => {
    if (!fitToContent || fitPoints.length < 2 || !mapReadyRef.current) return;
    const b = boundsOf(fitPoints);
    if (!b) return;
    cameraRef.current?.fitBounds([b.sw.lng, b.sw.lat, b.ne.lng, b.ne.lat], {
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
      duration: motionCfg.ringMs,
    });
  }, [fitToContent, fitPoints, motionCfg.ringMs]);

  if (mapFailed) {
    return (
      <View testID={testID ?? "map-container"} style={[styles.fallbackContainer, style]}>
        <NoticeBanner
          variant="error"
          message={t("msg.mapLoadError")}
          actionLabel={onFallbackToList ? t("btn.openList") : t("btn.retry")}
          onAction={onFallbackToList ?? (() => setMapFailed(false))}
        />
        <Text variant="bodyMd" tone="muted">
          {t("msg.mapFallbackDetail")}
        </Text>
      </View>
    );
  }

  return (
    <View testID={testID ?? "map-container"} style={[styles.container, style]}>
      <Map
        style={styles.map}
        mapStyle={resolvedStyle as Parameters<typeof Map>[0]["mapStyle"]}
        logo={false}
        attribution
        compass={false}
        onRegionDidChange={(e) => {
          const z = e.nativeEvent?.zoom;
          if (typeof z === "number" && Number.isFinite(z)) {
            setRegionZoom(Math.round(z));
          }
        }}
        onPress={(e) => {
          const coords = e.nativeEvent?.lngLat;
          if (coords) onMapPress?.({ lat: coords[1], lng: coords[0] });
        }}
        onDidFinishLoadingMap={() => {
          mapReadyRef.current = true;
          setMapFailed(false);
          onStatusRef.current?.("ready");
        }}
        onDidFailLoadingMap={() => {
          setMapFailed(true);
          onStatusRef.current?.("error");
          onFallbackToListRef.current?.();
        }}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{ center: [center.lng, center.lat], zoom }}
          minZoom={4}
          maxZoom={18}
        />

        <GeoJSONSource id={SOURCE_IDS.cells} data={cellsGeoJson}>
          <Layer
            id="wg-cells-fill"
            type={LAYER_TYPES.fill}
            source={SOURCE_IDS.cells}
            paint={CELLS_PAINT}
          />
        </GeoJSONSource>

        <GeoJSONSource id={SOURCE_IDS.userAcc} data={accGeoJson}>
          <Layer
            id="wg-user-acc-fill"
            type={LAYER_TYPES.fill}
            source={SOURCE_IDS.userAcc}
            paint={USER_ACC_PAINT}
          />
        </GeoJSONSource>

        <GeoJSONSource id={SOURCE_IDS.lines} data={linesGeoJson}>
          <Layer
            id="wg-lines-route"
            type={LAYER_TYPES.line}
            source={SOURCE_IDS.lines}
            filter={ROUTE_FILTER}
            paint={ROUTE_LINE_PAINT}
          />
          <Layer
            id="wg-lines-estimate"
            type={LAYER_TYPES.line}
            source={SOURCE_IDS.lines}
            filter={ESTIMATE_FILTER}
            paint={ESTIMATE_LINE_PAINT}
          />
        </GeoJSONSource>

        {userLocation ? (
          <Marker id="wg-user-dot" lngLat={[userLocation.lng, userLocation.lat]}>
            <View style={[styles.userDot, getElevationStyle("ring")]} />
          </Marker>
        ) : null}

        {clustered.map((item) => {
          if (item.kind === "cluster") {
            return (
              <Marker
                key={item.id}
                id={item.id}
                lngLat={[item.lng, item.lat]}
                onPress={() => {
                  cameraRef.current?.easeTo({
                    center: [item.lng, item.lat],
                    zoom: item.expansionZoom,
                    duration: motionCfg.ringMs,
                  });
                }}
              >
                <View style={[styles.clusterBox, getElevationStyle("pin")]}>
                  <Text variant="dataSm" tone="primary">
                    {item.count}
                  </Text>
                </View>
              </Marker>
            );
          }

          return (
            <NativeMarkerPin
              key={item.marker.id}
              marker={item.marker}
              selected={selectedId === item.marker.id}
              onPress={() => onSelectMarker?.(item.marker.id)}
            />
          );
        })}

        {draggablePin ? (
          <ViewAnnotation
            id="wg-draggable-pin"
            draggable
            lngLat={[draggablePin.lng, draggablePin.lat]}
            onDragEnd={(e) => {
              const coords = e.nativeEvent?.lngLat;
              if (coords) onPinMoved?.({ lat: coords[1], lng: coords[0] });
            }}
          >
            <View style={[styles.dragPinBox, getElevationStyle("ring")]}>
              <Icon name="map-point" size={22} colorToken="onPrimary" />
            </View>
          </ViewAnnotation>
        ) : null}
      </Map>

      {showControls ? (
        <View style={styles.controlsColumn}>
          <IconButton
            icon="add"
            onPress={() =>
              cameraRef.current?.zoomTo(Math.min(18, regionZoom + 1), {
                duration: motionCfg.sheetMs,
              })
            }
            accessibilityLabel={t("label.recenterMap")}
          />
          <IconButton
            icon="minus"
            onPress={() =>
              cameraRef.current?.zoomTo(Math.max(4, regionZoom - 1), {
                duration: motionCfg.sheetMs,
              })
            }
            accessibilityLabel={t("label.recenterMap")}
          />
          {onLocateMe ? (
            <IconButton icon="gps" onPress={onLocateMe} accessibilityLabel={t("label.locateMe")} />
          ) : null}
          {onRecenter ? (
            <IconButton
              icon="map-point"
              onPress={() => {
                const b = boundsOf(fitPoints);
                if (b && fitPoints.length > 1) {
                  cameraRef.current?.fitBounds([b.sw.lng, b.sw.lat, b.ne.lng, b.ne.lat], {
                    padding: { top: 48, right: 48, bottom: 48, left: 48 },
                    duration: motionCfg.ringMs,
                  });
                } else {
                  cameraRef.current?.easeTo({
                    center: [center.lng, center.lat],
                    zoom,
                    duration: motionCfg.ringMs,
                  });
                }
                onRecenter();
              }}
              accessibilityLabel={t("label.recenterMap")}
            />
          ) : null}
          {onToggleLegend ? (
            <IconButton
              icon="layers"
              onPress={onToggleLegend}
              accessibilityLabel={t("label.toggleLegend")}
            />
          ) : null}
        </View>
      ) : null}

      {attribution ? (
        <View style={styles.attributionBar}>
          <Text variant="captionItalic" tone="muted" numberOfLines={1}>
            {attribution}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 240,
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.lg,
      overflow: "hidden",
    },
    fallbackContainer: {
      flex: 1,
      minHeight: 220,
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.lg,
      padding: space.md,
      gap: space.sm,
      justifyContent: "center",
    },
    map: {
      flex: 1,
    },
    controlsColumn: {
      position: "absolute",
      top: space.sm,
      right: space.sm,
      gap: space.xs,
    },
    markerBox: {
      width: 40,
      height: 40,
      borderRadius: radius.full,
      backgroundColor: color.surfaceAlt,
      borderWidth: 1.5,
      borderColor: color.border,
      alignItems: "center",
      justifyContent: "center",
    },
    markerBoxSelected: {
      width: 52,
      height: 52,
      backgroundColor: color.primary,
      borderWidth: 2.5,
      borderColor: color.surfaceAlt,
    },
    markerBoxClosed: {
      borderStyle: "dashed",
      borderColor: color.inkFaint,
    },
    clusterBox: {
      minWidth: 44,
      height: 44,
      paddingHorizontal: space.sm,
      borderRadius: radius.full,
      backgroundColor: color.surfaceAlt,
      borderWidth: 2,
      borderColor: color.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    dragPinBox: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      backgroundColor: color.primary,
      borderWidth: 2.5,
      borderColor: color.surfaceAlt,
      alignItems: "center",
      justifyContent: "center",
    },
    userDot: {
      width: 16,
      height: 16,
      borderRadius: radius.full,
      backgroundColor: color.atmospheric,
      borderWidth: 3,
      borderColor: color.surfaceAlt,
    },
    attributionBar: {
      backgroundColor: color.surfaceAlt,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
    },
  });
