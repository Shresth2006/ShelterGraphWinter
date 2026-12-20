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

export default function CoordinatorLayout() {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const { reduceMotion } = useMotion();
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();

  const coordinatorTabs = [
    { key: "index", label: t("label.tabQueue"), icon: "checklist-minimalistic" as const },
    { key: "map", label: t("label.tabMap"), icon: "map" as const },
    { key: "plan", label: t("label.tabPlan"), icon: "routing-2" as const },
    { key: "shelters", label: t("label.tabShelters"), icon: "home-2" as const },
    { key: "settings", label: t("title.settings"), icon: "settings" as const },
  ];

  /* eslint-disable i18next/no-literal-string */
  const activeKey = pathname.includes("/settings")
    ? "settings"
    : pathname.includes("/map")
      ? "map"
      : pathname.includes("/plan") || pathname.includes("/lab")
        ? "plan"
        : pathname.includes("/shelters")
          ? "shelters"
          : "index";
  /* eslint-enable i18next/no-literal-string */

  return (
    <RoleGate allowedRole="COORDINATOR">
      <View style={styles.container}>
        <TopAppBar
          title={
            pathname.includes("/settings")
              ? t("title.settings")
              : pathname.includes("/lab")
                ? t("title.lab")
                : t("title.app")
          }
          role="COORDINATOR"
          onBack={
            pathname.includes("/settings")
              ? () => router.replace("/coordinator")
              : pathname.includes("/lab")
                ? () => router.back()
                : undefined
          }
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
              items={coordinatorTabs}
              activeKey={activeKey}
              onSelect={(key) => {
                if (key === "index") router.replace("/coordinator");
                else if (key === "map") router.replace("/coordinator/map");
                else if (key === "plan") router.replace("/coordinator/plan");
                else if (key === "shelters") router.replace("/coordinator/shelters");
                else router.replace("/coordinator/settings");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="map" />
          <Tabs.Screen name="plan" />
          <Tabs.Screen name="shelters" />
          <Tabs.Screen name="lab" />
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
