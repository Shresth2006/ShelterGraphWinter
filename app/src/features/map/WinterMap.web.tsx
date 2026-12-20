import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { Map as MLMap, Marker as MLMarker, MarkerOptions } from "maplibre-gl";
import { IconButton } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { Text } from "@/components/ui/Text";
import { environment } from "@/config/environment";
import { radius, space } from "@/theme/tokens";
import { useMotion } from "@/theme/useMotion";
import { boundsOf, circlePolygon, clusterMarkers } from "./geo";
import { MAP_STYLE } from "./mapConfig";
import { loadWinterStyle } from "./mapStyle";
import {
  bindActivateEvents,
  bindPinDragEnd,
  bindWebMapLifecycle,
  createClusterElement,
  createDomDiv,
  createPinElement,
  createUserDotElement,
  EMPTY_FEATURE_COLLECTION,
  setGeoJsonSourceData,
  setupMapSourcesAndLayers,
  styleDomMarker,
  updateCellsSource,
  updateLinesSource,
  USER_ACC_SOURCE_ID,
} from "./webDomMarkers";
import type { LatLng, WinterMapProps } from "./WinterMap.types";

export type { WinterMapProps };

// Generous: the first web load fetches the MapLibre bundle, style, sprites and
// fonts; on slow mobile data 10 s was not enough and the map was abandoned.
const LOAD_TIMEOUT_MS = 30_000;

interface MapLibreRuntime {
  Marker: new (options?: MarkerOptions) => MLMarker;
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MLMap | null>(null);
  const mlModuleRef = useRef<MapLibreRuntime | null>(null);
  const markersMapRef = useRef<Map<string, { marker: MLMarker; el: HTMLDivElement }>>(new Map());
  const clusterMarkersRef = useRef<MLMarker[]>([]);
  const userMarkerRef = useRef<MLMarker | null>(null);
  const pinMarkerRef = useRef<MLMarker | null>(null);
  const fallbackCalledRef = useRef(false);
  const initialCenterRef = useRef(center);
  const initialZoomRef = useRef(zoom);

  const onMapPressRef = useRef(onMapPress);
  const onSelectMarkerRef = useRef(onSelectMarker);
  const onPinMovedRef = useRef(onPinMoved);
  const onFallbackToListRef = useRef(onFallbackToList);
  const onStatusRef = useRef(onStatus);
  useEffect(() => {
    onMapPressRef.current = onMapPress;
    onSelectMarkerRef.current = onSelectMarker;
    onPinMovedRef.current = onPinMoved;
    onFallbackToListRef.current = onFallbackToList;
    onStatusRef.current = onStatus;
  });

  const [ready, setReady] = useState(false);
  const [hasError, setHasError] = useState(!environment.enableMap);
  const [retryToken, setRetryToken] = useState(0);
  const [viewportTick, setViewportTick] = useState(0);
  const motionCfg = useMotion();

  useEffect(() => {
    if (!environment.enableMap) {
      onStatusRef.current?.("error");
      return;
    }
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    fallbackCalledRef.current = false;
    onStatusRef.current?.("loading");

    const triggerError = () => {
      if (cancelled) return;
      if (timeoutHandle) clearTimeout(timeoutHandle);
      setHasError(true);
      onStatusRef.current?.("error");
      if (!fallbackCalledRef.current) {
        fallbackCalledRef.current = true;
        onFallbackToListRef.current?.();
      }
    };

    timeoutHandle = setTimeout(() => {
      triggerError();
    }, LOAD_TIMEOUT_MS);

    void (async () => {
      try {
        const [mod, resolvedStyle] = await Promise.all([
          import("maplibre-gl"),
          loadWinterStyle(undefined, color).catch(() => MAP_STYLE),
        ]);
        const maplibregl = (
          "default" in mod && mod.default
            ? (mod as unknown as { default: typeof mod }).default
            : mod
        ) as typeof mod;
        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl("/maplibre-gl-worker.js");
        }
        mlModuleRef.current = maplibregl;
        if (cancelled || !containerRef.current) return;

        const map = new maplibregl.Map({
          container: containerRef.current,
          style: resolvedStyle,
          center: [initialCenterRef.current.lng, initialCenterRef.current.lat],
          zoom: initialZoomRef.current,
          minZoom: 4,
          maxZoom: 18,
          attributionControl: { compact: true },
        });
        mapRef.current = map;

        bindWebMapLifecycle(map, {
          onReady: () => {
            if (cancelled) return;
            if (timeoutHandle) clearTimeout(timeoutHandle);
            setupMapSourcesAndLayers(map);
            setHasError(false);
            setReady(true);
            onStatusRef.current?.("ready");
          },
          onError: triggerError,
          onClick: (pt) => onMapPressRef.current?.(pt),
          onViewportMove: () => setViewportTick((v) => v + 1),
        });

        resizeObserver = new ResizeObserver(() => {
          map.resize();
        });
        resizeObserver.observe(containerRef.current);
      } catch {
        triggerError();
      }
    })();

    const markerStore = markersMapRef.current;
    return () => {
      cancelled = true;
      if (timeoutHandle) clearTimeout(timeoutHandle);
      resizeObserver?.disconnect();
      markerStore.forEach((item) => item.marker.remove());
      markerStore.clear();
      clusterMarkersRef.current.forEach((m) => m.remove());
      clusterMarkersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      pinMarkerRef.current?.remove();
      pinMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [retryToken, color]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || fitToContent) return;
    map.easeTo({ center: [center.lng, center.lat], duration: 0 });
  }, [center.lat, center.lng, ready, fitToContent]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    updateLinesSource(map, lines);
  }, [lines, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    updateCellsSource(map, cells);
  }, [cells, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = mlModuleRef.current;
    if (!ready || !map || !ml) return;

    if (!userLocation) {
      setGeoJsonSourceData(map, USER_ACC_SOURCE_ID, EMPTY_FEATURE_COLLECTION);
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      return;
    }

    const accuracy = userLocation.accuracyMeters ?? 0;
    const features = accuracy > 0 ? [circlePolygon(userLocation, accuracy)] : [];
    setGeoJsonSourceData(map, USER_ACC_SOURCE_ID, {
      ...EMPTY_FEATURE_COLLECTION,
      features,
    });

    if (!userMarkerRef.current) {
      userMarkerRef.current = new ml.Marker({ element: createUserDotElement() })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    }
  }, [userLocation, ready]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = mlModuleRef.current;
    if (!ready || !map || !ml) return;

    if (!draggablePin) {
      pinMarkerRef.current?.remove();
      pinMarkerRef.current = null;
      return;
    }

    if (!pinMarkerRef.current) {
      const el = createPinElement(t("title.shareLocation"));
      const pin = new ml.Marker({ element: el, draggable: true })
        .setLngLat([draggablePin.lng, draggablePin.lat])
        .addTo(map);
      bindPinDragEnd(pin, (pt) => onPinMovedRef.current?.(pt));
      pinMarkerRef.current = pin;
    } else {
      pinMarkerRef.current.setLngLat([draggablePin.lng, draggablePin.lat]);
    }
  }, [draggablePin, ready, t]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = mlModuleRef.current;
    if (!ready || !map || !ml) return;

    const currentZoom = map.getZoom();
    const mb = map.getBounds();
    const geoBounds = mb
      ? {
          sw: { lat: mb.getSouth(), lng: mb.getWest() },
          ne: { lat: mb.getNorth(), lng: mb.getEast() },
        }
      : null;

    const clustered = clusterMarkers(markers, currentZoom, geoBounds, 24);
    const activeSingleIds = new Set<string>();

    clusterMarkersRef.current.forEach((m) => m.remove());
    clusterMarkersRef.current = [];

    for (const item of clustered) {
      if (item.kind === "cluster") {
        const el = createClusterElement(item.count);
        bindActivateEvents(el, () => {
          map.easeTo({ center: [item.lng, item.lat], zoom: item.expansionZoom });
        });
        const cm = new ml.Marker({ element: el }).setLngLat([item.lng, item.lat]).addTo(map);
        clusterMarkersRef.current.push(cm);
        continue;
      }

      const m = item.marker;
      activeSingleIds.add(m.id);
      const isSelected = selectedId === m.id;
      const existing = markersMapRef.current.get(m.id);

      if (existing) {
        existing.marker.setLngLat([m.lng, m.lat]);
        styleDomMarker(existing.el, m, isSelected);
      } else {
        const el = createDomDiv();
        styleDomMarker(el, m, isSelected);
        bindActivateEvents(el, () => onSelectMarkerRef.current?.(m.id));
        const mlMarker = new ml.Marker({ element: el }).setLngLat([m.lng, m.lat]).addTo(map);
        markersMapRef.current.set(m.id, { marker: mlMarker, el });
      }
    }

    for (const [id, entry] of markersMapRef.current.entries()) {
      if (!activeSingleIds.has(id)) {
        entry.marker.remove();
        markersMapRef.current.delete(id);
      }
    }
  }, [markers, selectedId, viewportTick, ready]);

  const fitPoints = useMemo<LatLng[]>(() => {
    const pts: LatLng[] = markers.map((m) => ({ lat: m.lat, lng: m.lng }));
    for (const l of lines) pts.push(...l.points);
    if (userLocation) pts.push({ lat: userLocation.lat, lng: userLocation.lng });
    if (draggablePin) pts.push(draggablePin);
    return pts;
  }, [markers, lines, userLocation, draggablePin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !fitToContent || fitPoints.length === 0) return;
    const b = boundsOf(fitPoints);
    if (!b) return;
    if (fitPoints.length === 1) {
      map.easeTo({ center: [b.sw.lng, b.sw.lat], zoom: 14, duration: 0 });
      return;
    }
    map.fitBounds(
      [
        [b.sw.lng, b.sw.lat],
        [b.ne.lng, b.ne.lat],
      ],
      { padding: 48, maxZoom: 15, duration: 0 },
    );
  }, [fitToContent, fitPoints, ready]);

  return (
    <View testID={testID ?? "map-container"} style={[styles.container, style]}>
      {hasError ? (
        <View style={styles.errorWrap}>
          <NoticeBanner
            variant="error"
            message={t("msg.mapLoadError")}
            actionLabel={onFallbackToList ? t("btn.openList") : t("btn.retry")}
            onAction={
              onFallbackToList ??
              (() => {
                setHasError(false);
                setReady(false);
                setRetryToken((n) => n + 1);
              })
            }
          />
        </View>
      ) : null}

      <View style={styles.canvasWrap}>
        <div ref={containerRef} style={styles.webCanvas} />
      </View>

      {showControls && !hasError ? (
        <View style={styles.controlsColumn}>
          <IconButton
            icon="add"
            onPress={() => mapRef.current?.zoomIn()}
            accessibilityLabel={t("label.recenterMap")}
          />
          <IconButton
            icon="minus"
            onPress={() => mapRef.current?.zoomOut()}
            accessibilityLabel={t("label.recenterMap")}
          />
          {onLocateMe ? (
            <IconButton icon="gps" onPress={onLocateMe} accessibilityLabel={t("label.locateMe")} />
          ) : null}
          {onRecenter ? (
            <IconButton
              icon="map-point"
              onPress={() => {
                mapRef.current?.easeTo({
                  center: [center.lng, center.lat],
                  zoom,
                  duration: motionCfg.ringMs,
                });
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
    canvasWrap: {
      flex: 1,
      position: "relative",
      minHeight: 200,
    },
    webCanvas: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    } as unknown as Record<string, unknown>,
    errorWrap: {
      padding: space.sm,
      backgroundColor: color.surface,
    },
    controlsColumn: {
      position: "absolute",
      top: space.sm,
      right: space.sm,
      gap: space.xs,
      zIndex: 10,
    },
    attributionBar: {
      backgroundColor: color.surfaceAlt,
      paddingHorizontal: space.sm,
      paddingVertical: space.xs,
    },
  });
