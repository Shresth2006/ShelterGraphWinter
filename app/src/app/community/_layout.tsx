import { useMotion } from "@/theme/useMotion";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { RoleGate } from "../../auth/RoleGate";
import { BottomSheet } from "../../components/ui/BottomSheet";
import { Icon } from "../../components/ui/Icon";
import { TabBar, TopAppBar } from "../../components/ui/NavigationChrome";
import { NoticeBanner } from "../../components/ui/NoticeBanner";
import { PaperBackground } from "../../components/ui/PaperBackground";
import { Text } from "../../components/ui/Text";
import { useOnlineFocusWiring } from "../../state/useOnlineFocus";
import { TEST_IDS } from "../../testing/ids";
import { radius, space } from "../../theme/tokens";

export { RouteErrorBoundary as ErrorBoundary } from "../../components/RouteErrorBoundary";

export default function CommunityLayout() {
  const { t } = useTranslation();
  const { reduceMotion } = useMotion();
  const router = useRouter();
  const pathname = usePathname();
  const { isOnline } = useOnlineFocusWiring();
  const [infoOpen, setInfoOpen] = useState(false);

  const communityTabs = [
    { key: "index", label: t("label.tabShelters"), icon: "home-2" as const },
    { key: "request", label: t("label.tabRequest"), icon: "hand-heart" as const },
    { key: "my-status", label: t("label.tabStatus"), icon: "checklist-minimalistic" as const },
  ];

  const activeKey = pathname.includes("my-status")
    ? "my-status"
    : pathname.includes("request") || pathname.includes("location")
      ? "request"
      : "index";

  return (
    <RoleGate allowedRole="COMMUNITY">
      <PaperBackground>
        <TopAppBar
          title={t("title.app")}
          onBack={pathname !== "/community" ? () => router.back() : undefined}
        />
        <View style={styles.slimBar} testID={TEST_IDS.disclaimerBanner}>
          <View style={styles.slimLeft}>
            <Icon name="info-circle" size={16} colorToken="atmosphericInk" />
            <Text variant="captionItalic" tone="atmospheric" style={styles.slimText}>
              {t("msg.disclaimerSlim")}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("title.prototypeInfo")}
            onPress={() => setInfoOpen(true)}
            style={styles.infoHit}
          >
            <Icon name="info-circle" size={16} colorToken="atmosphericInk" />
          </Pressable>
        </View>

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
                else router.replace("/community/my-status");
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="location" />
          <Tabs.Screen name="request" />
          <Tabs.Screen name="my-status" />
          <Tabs.Screen name="shelter/[id]" />
        </Tabs>

        <BottomSheet
          visible={infoOpen}
          title={t("title.prototypeInfo")}
          onClose={() => setInfoOpen(false)}
        >
          <Text variant="bodyMd">{t("legal.disclaimerFull")}</Text>
        </BottomSheet>
      </PaperBackground>
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  slimBar: {
    minHeight: 40,
    backgroundColor: "transparent",
    marginHorizontal: space.gutter,
    marginBottom: space.xs,
    borderRadius: radius.md,
    paddingLeft: space.md,
    paddingRight: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  slimLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  slimText: {
    flex: 1,
  },
  infoHit: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
