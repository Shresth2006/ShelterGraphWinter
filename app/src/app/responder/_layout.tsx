import { useMotion } from "@/theme/useMotion";
import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { RoleGate } from "../../auth/RoleGate";
import { TabBar, TopAppBar } from "../../components/ui/NavigationChrome";
import { NoticeBanner } from "../../components/ui/NoticeBanner";
import { useOnlineFocusWiring } from "../../state/useOnlineFocus";
import { TEST_IDS } from "../../testing/ids";

export { RouteErrorBoundary as ErrorBoundary } from "../../components/RouteErrorBoundary";

export default function ResponderLayout() {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const { reduceMotion } = useMotion();
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();

  const responderTabs = [
    { key: "index", label: t("label.tabTasks"), icon: "checklist-minimalistic" as const },
    { key: "map", label: t("label.tabMap"), icon: "map" as const },
    { key: "me", label: t("label.tabMe"), icon: "user" as const },
    { key: "settings", label: t("title.settings"), icon: "settings" as const },
  ];

  /* eslint-disable i18next/no-literal-string */
  const activeKey = pathname.includes("/settings")
    ? "settings"
    : pathname.includes("/map")
      ? "map"
      : pathname.includes("/me")
        ? "me"
        : "index";
  /* eslint-enable i18next/no-literal-string */

  return (
    <RoleGate allowedRole="RESPONDER">
      <View style={styles.container}>
        <TopAppBar
          title={t(pathname.includes("/settings") ? "title.settings" : "title.app")}
          role="RESPONDER"
          onBack={pathname.includes("/settings") ? () => router.replace("/responder") : undefined}
        />
        {!isOnline ? (
          <NoticeBanner
            testID={TEST_IDS.offlineBanner}
            variant="offline"
            message={t("msg.offlineDisabled")}
          />
        ) : null}
        <Tabs
          screenOptions={{ headerShown: false, animation: reduceMotion ? "none" : "fade" }}
          tabBar={() => (
            <TabBar
              items={responderTabs}
              activeKey={activeKey}
              onSelect={(key) => {
                if (key === "index") router.replace("/responder");
                else if (key === "map") router.replace("/responder/map");
                else if (key === "me") router.replace("/responder/me");
                else router.replace("/responder/settings");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="map" />
          <Tabs.Screen name="me" />
          <Tabs.Screen name="settings" />
        </Tabs>
      </View>
    </RoleGate>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: color.surface,
    },
  });
