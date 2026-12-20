import type { StyleSpecification } from "maplibre-gl";
import { environment } from "@/config/environment";
import type { ThemeColors } from "@/theme/appearance";
import { color } from "@/theme/tokens";
import { MAP_STYLE } from "./mapConfig";

export type { StyleSpecification };

export interface StyleLayerLike {
  id: string;
  type: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface MapLibreStyleLike {
  version: number;
  layers: StyleLayerLike[];
  [key: string]: unknown;
}

const cachedStyles = new Map<string, StyleSpecification>();

/**
 * Repaints an OpenStreetMap / OpenFreeMap vector style layer with design.md v3 map tokens
 * and hides noisy POI, transit, and aeroway clutter.
 */
export function patchLayer(layer: StyleLayerLike, palette: ThemeColors = color): StyleLayerLike {
  const id = String(layer.id ?? "").toLowerCase();
  const paint: Record<string, unknown> = { ...(layer.paint ?? {}) };
  const layout: Record<string, unknown> = { ...(layer.layout ?? {}) };

  if (layer.type === "background") {
    paint["background-color"] = palette.mapLand;
  } else if (layer.type === "fill" && /water/.test(id)) {
    paint["fill-color"] = palette.mapWater;
  } else if (layer.type === "fill" && /(park|wood|forest|grass|landcover|green|garden)/.test(id)) {
    paint["fill-color"] = palette.mapPark;
  } else if (layer.type === "fill" && /building/.test(id)) {
    paint["fill-color"] = palette.mapBuilding;
    paint["fill-outline-color"] = palette.mapRoadCasing;
  } else if (
    layer.type === "line" &&
    /(road|street|motorway|trunk|primary|secondary|tertiary|minor|service|path|bridge|tunnel)/.test(
      id,
    )
  ) {
    paint["line-color"] = /casing/.test(id) ? palette.mapRoadCasing : palette.mapRoad;
  } else if (layer.type === "symbol") {
    if (/(poi|transit|aeroway|rail|subway)/.test(id)) {
      layout.visibility = "none";
    } else {
      paint["text-color"] = palette.mapLabel;
      paint["text-halo-color"] = palette.mapLabelHalo;
      paint["text-halo-width"] = 1.2;
    }
  }

  return {
    ...layer,
    paint,
    ...(Object.keys(layout).length > 0 ? { layout } : {}),
  };
}

/**
 * Fetches and patches OpenFreeMap Liberty style with Warm Paper palette,
 * falling back cleanly to the offline-safe raster style on network or parse error.
 */
export async function loadWinterStyle(
  styleUrl: string = environment.mapStyleUrl,
  palette: ThemeColors = color,
): Promise<string | StyleSpecification> {
  const cacheKey = `${styleUrl}|${palette.mapLand}`;
  const cachedStyle = cachedStyles.get(cacheKey);
  if (cachedStyle) return cachedStyle;
  if (!styleUrl || styleUrl.includes("REPLACE_ME")) return MAP_STYLE;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(styleUrl, { signal: controller.signal });
    if (!res.ok) return MAP_STYLE;
    const raw = (await res.json()) as MapLibreStyleLike;
    if (!raw || !Array.isArray(raw.layers)) return MAP_STYLE;
    const patched = {
      ...raw,
      layers: raw.layers.map((layer) => patchLayer(layer, palette)),
    } as unknown as StyleSpecification;
    cachedStyles.set(cacheKey, patched);
    return patched;
  } catch {
    return MAP_STYLE;
  } finally {
    clearTimeout(timer);
  }
}
