import { useMotion } from "@/theme/useMotion";
import { useTranslation } from "react-i18next";
import { Tabs, usePathname, useRouter } from "expo-router";
import { RoleGate } from "../../auth/RoleGate";
import { TabBar, TopAppBar } from "../../components/ui/NavigationChrome";
import { NoticeBanner } from "../../components/ui/NoticeBanner";
import { PaperBackground } from "../../components/ui/PaperBackground";
import { useOnlineFocusWiring } from "../../state/useOnlineFocus";
import { TEST_IDS } from "../../testing/ids";

export { RouteErrorBoundary as ErrorBoundary } from "../../components/RouteErrorBoundary";

export default function CommunityLayout() {
  const { t } = useTranslation();
  const { reduceMotion } = useMotion();
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();

  const communityTabs = [
    { key: "index", label: t("label.tabShelters"), icon: "home-2" as const },
    { key: "request", label: t("label.tabRequest"), icon: "hand-heart" as const },
    { key: "my-status", label: t("label.tabStatus"), icon: "checklist-minimalistic" as const },
    { key: "settings", label: t("title.settings"), icon: "settings" as const },
  ];

  /* eslint-disable i18next/no-literal-string */
  const activeKey = pathname.includes("/settings")
    ? "settings"
    : pathname.includes("my-status")
      ? "my-status"
      : pathname.includes("request") || pathname.includes("location")
        ? "request"
        : "index";
  /* eslint-enable i18next/no-literal-string */

  return (
    <RoleGate allowedRole="COMMUNITY">
      <PaperBackground>
        <TopAppBar
          title={t(pathname.includes("/settings") ? "title.settings" : "title.app")}
          onBack={
            pathname.includes("/settings")
              ? () => router.replace("/community")
              : pathname !== "/community"
                ? () => router.back()
                : undefined
          }
        />

        {!isOnline ? (
          <NoticeBanner
            testID={TEST_IDS.offlineBanner}
            variant="offline"
            message={t("msg.offlineShelters")}
          />
        ) : null}

        <Tabs
          screenOptions={{ headerShown: false, animation: reduceMotion ? "none" : "fade" }}
          tabBar={() => (
            <TabBar
              items={communityTabs}
              activeKey={activeKey}
              onSelect={(key) => {
                if (key === "index") router.replace("/community");
                else if (key === "request") router.replace("/community/request");
                else if (key === "my-status") router.replace("/community/my-status");
                else router.replace("/community/settings");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="location" />
          <Tabs.Screen name="request" />
          <Tabs.Screen name="my-status" />
          <Tabs.Screen name="settings" />
          <Tabs.Screen name="shelter/[id]" />
        </Tabs>
      </PaperBackground>
    </RoleGate>
  );
}
