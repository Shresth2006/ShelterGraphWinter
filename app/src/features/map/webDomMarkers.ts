import type { GeoJSONSource, Map as MLMap, Marker as MLMarker } from "maplibre-gl";
import type { WinterIconName } from "@/components/ui/Icon";
import { logWarn } from "@/lib/logger";
import { color, radius, space } from "@/theme/tokens";
import { PHOSPHOR_MAP_SVGS, type MapSvgKey } from "../../../assets/icons/phosphorMapSvgs";
import { cellsToGeoJson, linesToGeoJson } from "./geo";
import { iconForKind } from "./mapConfig";
import type { LatLng, MapCellItem, MapLineItem, MapMarkerItem } from "./WinterMap.types";

export const CELLS_SOURCE_ID = "wg-cells";
export const USER_ACC_SOURCE_ID = "wg-user-acc";
export const LINES_SOURCE_ID = "wg-lines";

function mapIconToSvgKey(name: WinterIconName): MapSvgKey {
  switch (name) {
    case "lock-keyhole":
      return "lock-key";
    case "bus":
      return "bus";
    case "flag":
      return "flag";
    case "map-point":
      return "map-pin";
    case "home-2":
    default:
      return "house-line";
  }
}

function foregroundForKind(marker: MapMarkerItem): string {
  if (marker.closed) return color.onSurfaceMuted;
  switch (marker.kind) {
    case "team":
      return color.heavyInk;
    case "pickup":
      return color.warmInk;
    case "shelter":
    case "destination":
    case "request":
    default:
      return color.primaryStrong;
  }
}

export function createMarkerSvgHtml(
  name: WinterIconName,
  strokeColor: string,
  size: number,
): string {
  const key = mapIconToSvgKey(name);
  const body = PHOSPHOR_MAP_SVGS[key] ?? PHOSPHOR_MAP_SVGS["map-pin"];
  return `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" style="color:${strokeColor};display:block;pointer-events:none;">${body}</svg>`;
}

export function styleDomMarker(el: HTMLDivElement, marker: MapMarkerItem, selected: boolean): void {
  const size = selected ? 52 : 40;
  const bg = selected ? color.primary : color.surfaceAlt;
  const fg = selected ? color.onPrimary : foregroundForKind(marker);
  const ring = selected
    ? `0 0 0 6px ${color.tintAtmospheric}, 0 8px 20px ${color.border}`
    : `0 4px 12px ${color.border}`;

  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = `${radius.full}px`;
  el.style.backgroundColor = bg;
  el.style.border = marker.closed
    ? `1.5px dashed ${color.inkFaint}`
    : `2px solid ${selected ? color.surfaceAlt : color.border}`;
  el.style.outline = "none";
  el.style.boxShadow = ring;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "pointer";
  el.style.boxSizing = "border-box";
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("aria-label", marker.label ?? marker.id);
  el.setAttribute("data-testid", `map-marker-${marker.id}`);
  el.innerHTML = createMarkerSvgHtml(iconForKind(marker), fg, selected ? 24 : 20);
}

export function bindActivateEvents(el: HTMLDivElement, handler: () => void): void {
  const onActivate = (ev: Event) => {
    ev.stopPropagation();
    handler();
  };
  el.addEventListener("click", onActivate);
  el.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      onActivate(ev);
    }
  });
}

export function createClusterElement(count: number): HTMLDivElement {
  const el = document.createElement("div");
  el.style.minWidth = "44px";
  el.style.height = "44px";
  el.style.paddingLeft = `${space.sm}px`;
  el.style.paddingRight = `${space.sm}px`;
  el.style.borderRadius = `${radius.full}px`;
  el.style.backgroundColor = color.surfaceAlt;
  el.style.color = color.primaryStrong;
  el.style.border = `2px solid ${color.accentSoft}`;
  el.style.boxShadow = `0 4px 12px ${color.border}`;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "pointer";
  el.style.fontSize = "14px";
  el.setAttribute("role", "button");
  el.setAttribute("tabindex", "0");
  el.setAttribute("data-testid", `map-cluster-${count}`);
  el.textContent = String(count);
  return el;
}

export function createUserDotElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "16px";
  el.style.height = "16px";
  el.style.borderRadius = `${radius.full}px`;
  el.style.backgroundColor = color.atmospheric;
  el.style.border = `3px solid ${color.surfaceAlt}`;
  el.style.boxShadow = `0 0 0 6px ${color.tintAtmospheric}`;
  el.setAttribute("data-testid", "map-user-location");
  return el;
}

export function createPinElement(label: string): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "44px";
  el.style.height = "44px";
  el.style.borderRadius = `${radius.full}px`;
  el.style.backgroundColor = color.primary;
  el.style.border = `2.5px solid ${color.surfaceAlt}`;
  el.style.boxShadow = `0 0 0 6px ${color.tintAtmospheric}, 0 6px 16px ${color.border}`;
  el.style.display = "flex";
  el.style.alignItems = "center";
  el.style.justifyContent = "center";
  el.style.cursor = "grab";
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", label);
  el.setAttribute("data-testid", "map-draggable-pin");
  el.innerHTML = createMarkerSvgHtml("map-point", color.onPrimary, 22);
  return el;
}

export function setupMapSourcesAndLayers(map: MLMap): void {
  if (!map.getSource(CELLS_SOURCE_ID)) {
    map.addSource(CELLS_SOURCE_ID, {
      type: "geojson",
      data: cellsToGeoJson([]),
    });
    map.addLayer({
      id: "wg-cells-fill",
      type: "fill",
      source: CELLS_SOURCE_ID,
      paint: {
        "fill-color": color.primary,
        "fill-opacity": ["get", "opacity"],
      },
    });
  }

  if (!map.getSource(USER_ACC_SOURCE_ID)) {
    map.addSource(USER_ACC_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    map.addLayer({
      id: "wg-user-acc-fill",
      type: "fill",
      source: USER_ACC_SOURCE_ID,
      paint: {
        "fill-color": color.atmospheric,
        "fill-opacity": 0.2,
      },
    });
  }

  if (!map.getSource(LINES_SOURCE_ID)) {
    map.addSource(LINES_SOURCE_ID, {
      type: "geojson",
      data: linesToGeoJson([]),
    });
    map.addLayer({
      id: "wg-lines-route",
      type: "line",
      source: LINES_SOURCE_ID,
      filter: ["==", ["get", "kind"], "route"],
      paint: {
        "line-color": color.primaryStrong,
        "line-width": 3.5,
      },
    });
    map.addLayer({
      id: "wg-lines-estimate",
      type: "line",
      source: LINES_SOURCE_ID,
      filter: ["==", ["get", "kind"], "estimate"],
      paint: {
        "line-color": color.onSurfaceVariant,
        "line-width": 2.5,
        "line-dasharray": [2, 2],
      },
    });
  }
}

export function bindWebMapLifecycle(
  map: MLMap,
  handlers: {
    onReady: () => void;
    onError: () => void;
    onClick: (pt: LatLng) => void;
    onViewportMove: () => void;
  },
): void {
  map.on("load", handlers.onReady);
  let loaded = false;
  map.on("load", () => {
    loaded = true;
  });
  map.on("error", (e) => {
    // A single tile, glyph or sprite failing (slow network, rate limit, a new
    // region being fetched) must not tear down a working map. Only a failure
    // before the first successful load that isn't tied to one source is fatal.
    const sourceScoped = Boolean((e as { sourceId?: string; tile?: unknown }).sourceId);
    if (loaded || sourceScoped) {
      logWarn("map", (e as { error?: unknown }).error ?? "non-fatal map error");
      return;
    }
    handlers.onError();
  });
  map.on("click", (e) => handlers.onClick({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
  map.on("zoomend", handlers.onViewportMove);
  map.on("moveend", handlers.onViewportMove);
}

export function setGeoJsonSourceData(map: MLMap, sourceId: string, data: unknown): void {
  const src = map.getSource(sourceId) as GeoJSONSource | undefined;
  src?.setData(data as Parameters<GeoJSONSource["setData"]>[0]);
}

export function updateCellsSource(map: MLMap, cells: readonly MapCellItem[]): void {
  setGeoJsonSourceData(map, CELLS_SOURCE_ID, cellsToGeoJson(cells));
}

export const EMPTY_FEATURE_COLLECTION = {
  type: "FeatureCollection" as const,
  features: [],
};

export function createDomDiv(): HTMLDivElement {
  return document.createElement("div");
}

export function bindPinDragEnd(pin: MLMarker, onMove: (pt: LatLng) => void): void {
  pin.on("dragend", () => {
    const next = pin.getLngLat();
    onMove({ lat: next.lat, lng: next.lng });
  });
}

export function updateLinesSource(map: MLMap, lines: readonly MapLineItem[]): void {
  setGeoJsonSourceData(map, LINES_SOURCE_ID, linesToGeoJson(lines));
}
