export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

function parseRegion(raw?: string): MapRegion {
  const fallback: MapRegion = {
    latitude: 28.6448,
    longitude: 77.2167,
    latitudeDelta: 0.08,
    longitudeDelta: 0.08,
  };
  if (!raw) return fallback;
  const parts = raw.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return fallback;
  }
  return {
    latitude: parts[0]!,
    longitude: parts[1]!,
    latitudeDelta: parts[2]!,
    longitudeDelta: parts[3]!,
  };
}

const rawStyleUrl = process.env.EXPO_PUBLIC_MAP_STYLE_URL?.trim();

export const environment = {
  apiUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? process.env.EXPO_PUBLIC_API_URL,
  useMocks: (process.env.EXPO_PUBLIC_USE_MOCKS ?? "true") !== "false",
  enableDevPanel:
    (process.env.EXPO_PUBLIC_ENABLE_DEV_PANEL ??
      (typeof __DEV__ !== "undefined" && __DEV__ ? "true" : "false")) === "true",
  enableMap: process.env.EXPO_PUBLIC_ENABLE_MAP !== "false",
  lowFx: process.env.EXPO_PUBLIC_LOW_FX === "true",
  mapProvider: (process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "maplibre") as "google" | "maplibre",
  mapStyleUrl:
    rawStyleUrl && !rawStyleUrl.includes("REPLACE_ME")
      ? rawStyleUrl
      : "https://tiles.openfreemap.org/styles/liberty",
  defaultRegion: parseRegion(process.env.EXPO_PUBLIC_DEFAULT_REGION),
  enableJudgeAccess: process.env.EXPO_PUBLIC_ENABLE_JUDGE_ACCESS === "true",
  cognitoUrl: process.env.EXPO_PUBLIC_COGNITO_AUTH_URL,
  cognitoClientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID,
  callback: "sheltergraph://auth/callback",
  logout: "sheltergraph://auth/logout",
};

export function getConfigValidationIssues(): string[] {
  const issues: string[] = [];
  if (!environment.useMocks) {
    if (!environment.apiUrl || environment.apiUrl.includes("REPLACE_ME")) {
      issues.push("EXPO_PUBLIC_API_BASE_URL");
    }
  }
  return issues;
}
