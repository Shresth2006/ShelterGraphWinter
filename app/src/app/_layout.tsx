import "@/i18n";
import { useMotion } from "@/theme/useMotion";
import { useDarkMode, useThemeColors } from "@/theme/appearance";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider, type Metrics } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../auth/AuthProvider";
import { MembershipProvider } from "../auth/MembershipProvider";
import { useEffectiveSession } from "../auth/RoleGate";
import { environment } from "../config/environment";
import { installGlobalErrorHandler } from "../lib/logger";
import { createAppQueryClient } from "../state/queryClient";
import { useLanguageStore } from "../state/languageStore";
import { useCurrentRequestStore, useDevScenarioStore } from "../state/stores";
import { useAppFonts } from "../theme/useAppFonts";

export { RouteErrorBoundary as ErrorBoundary } from "../components/RouteErrorBoundary";

installGlobalErrorHandler();

const WEB_INITIAL_METRICS: Metrics = {
  frame: {
    x: 0,
    y: 0,
    width: typeof window !== "undefined" ? window.innerWidth : 390,
    height: typeof window !== "undefined" ? window.innerHeight : 844,
  },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function Routes() {
  const colors = useThemeColors();
  const { reduceMotion } = useMotion();
  const { role, membership, isMockMode } = useEffectiveSession();
  const ready = Boolean(membership && (isMockMode || membership.profile));
  const useMocks = useDevScenarioStore((s) => s.useMocks);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? "none" : "fade",
        contentStyle: { backgroundColor: colors.surface },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="demo" />
      <Stack.Screen name="auth/callback" />
      <Stack.Screen name="auth/logout" />
      <Stack.Protected guard={Boolean(membership) && !ready}>
        <Stack.Screen name="complete-profile" />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="account" />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === "COMMUNITY"}>
        <Stack.Screen name="community" />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === "COORDINATOR"}>
        <Stack.Screen name="coordinator" />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === "RESPONDER"}>
        <Stack.Screen name="responder" />
      </Stack.Protected>
      <Stack.Protected guard={environment.enableDevPanel || useMocks}>
        <Stack.Screen name="dev" />
      </Stack.Protected>
    </Stack>
  );
}

function SessionQueries() {
  const [client] = useState(createAppQueryClient);
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <Routes />
    </QueryClientProvider>
  );
}

function ScopedRoutes() {
  const { membership, isMockMode } = useEffectiveSession();
  const scope = isMockMode
    ? "synthetic"
    : JSON.stringify([membership?.workspaceId, membership?.id, membership?.role]);
  return <SessionQueries key={scope} />;
}

function MembershipRoutes() {
  const { status, sessionVersion } = useAuth();
  return (
    <MembershipProvider key={`${status}:${sessionVersion}`} enabled={status === "signed-in"}>
      <ScopedRoutes />
    </MembershipProvider>
  );
}

export default function RootLayout() {
  const dark = useDarkMode();
  const { ready } = useAppFonts(3000);
  const langHydrated = useLanguageStore((s) => s.hydrated);
  const hydrateLanguage = useLanguageStore((s) => s.hydrate);
  const hydrateRequest = useCurrentRequestStore((s) => s.hydrate);
  const applyScenarioPreset = useDevScenarioStore((s) => s.applyScenarioPreset);

  useEffect(() => {
    void hydrateLanguage();
    void hydrateRequest();
  }, [hydrateLanguage, hydrateRequest]);

  useEffect(() => {
    if (ready && langHydrated) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready, langHydrated]);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      if (parsed.path?.includes("dev/scenario")) {
        const name = typeof parsed.queryParams?.name === "string" ? parsed.queryParams.name : "";
        if (name) applyScenarioPreset(name);
      }
    };
    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener("url", ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, [applyScenarioPreset]);

  if (Platform.OS !== "web" && (!ready || !langHydrated)) {
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={Platform.OS === "web" ? WEB_INITIAL_METRICS : undefined}>
      <StatusBar style={dark ? "light" : "dark"} />
      <AuthProvider>
        <MembershipRoutes />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
