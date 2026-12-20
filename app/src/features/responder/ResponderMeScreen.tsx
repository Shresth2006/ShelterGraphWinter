import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { appTransport } from "@/api/transport";
import { useAuth } from "@/auth/AuthProvider";
import { useEffectiveSession } from "@/auth/RoleGate";
import { DataGrid } from "@/components/domain/DataGrid";
import { RoleChip } from "@/components/domain/MapLegend";
import { queryKeys } from "@/state/queryClient";
import { StatusBadge } from "@/components/ui/Badges";
import { ButtonSecondary, ScreenRedGuardProvider } from "@/components/ui/Button";
import { NoticeBanner } from "@/components/ui/NoticeBanner";
import { PaperBackground } from "@/components/ui/PaperBackground";
import { Text } from "@/components/ui/Text";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export function ResponderMeScreen(): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const router = useRouter();
  const auth = useAuth();
  const { membership, role, isMockMode } = useEffectiveSession();
  const assignments = useQuery({
    queryKey: queryKeys.assignments.mine(),
    queryFn: () => appTransport.getMyAssignments(null),
    staleTime: 5_000,
  });

  return (
    <ScreenRedGuardProvider>
      <PaperBackground>
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          <View style={[styles.headerCard, getElevationStyle("card")]}>
            <Text variant="displayMd">{t("title.responderProfile")}</Text>
            <RoleChip role={role} />
          </View>

          <DataGrid
            items={[
              { label: t("label.userId"), value: membership?.id.toUpperCase() ?? "--", mono: true },
              {
                label: t("label.workspace"),
                value: membership?.workspaceId.toUpperCase() ?? "--",
                mono: true,
              },
              { label: t("label.availability"), value: t("label.open") },
              {
                label: t("label.build"),
                value: isMockMode ? t("label.demoData") : t("label.liveApi"),
                mono: true,
              },
              {
                label: t("label.activeJobs"),
                value: assignments.data
                  ? String(assignments.data.length)
                  : t("label.statusUnknown"),
                mono: true,
              },
            ]}
          />

          <View style={styles.statusWrap}>
            <StatusBadge status="AVAILABLE" />
            <NoticeBanner variant="info" message={t("msg.availabilityMvp")} />
          </View>

          <ButtonSecondary
            label={t("btn.devPanel")}
            icon="test-tube"
            onPress={() => router.push("/dev/panel")}
          />

          {auth.status === "signed-in" ? (
            <ButtonSecondary label={t("btn.signOut")} onPress={() => void auth.logout()} />
          ) : null}
        </ScrollView>
      </PaperBackground>
    </ScreenRedGuardProvider>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: "transparent",
    },
    content: {
      padding: space.gutter,
      gap: space.md,
    },
    headerCard: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    statusWrap: {
      gap: space.sm,
    },
  });
