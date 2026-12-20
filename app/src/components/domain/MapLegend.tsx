import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { Badge } from "@/components/ui/Badges";
import type { RoleLabel } from "@/components/ui/NavigationChrome";
import { Text } from "@/components/ui/Text";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export function MapLegend({
  collapsed = false,
  onToggle,
  testID,
}: {
  collapsed?: boolean;
  onToggle?: () => void;
  testID?: string;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const inner = (
    <View testID={testID} style={[styles.legend, getElevationStyle("cardSoft")]}>
      <View style={styles.row}>
        <View style={styles.solidSample} />
        <Text variant="captionItalic" tone="primary">
          {t("label.route")}
        </Text>
      </View>
      <View style={styles.row}>
        <View style={styles.dashedSample} />
        <Text variant="captionItalic" tone="muted">
          {t("label.estimate")}
        </Text>
      </View>
      <View style={styles.row}>
        <View style={styles.closedSample} />
        <Text variant="captionItalic" tone="muted">
          {t("label.closed")}
        </Text>
      </View>
      {!collapsed ? (
        <Text variant="captionItalic" tone="muted">
          {t("label.approximate")}
        </Text>
      ) : null}
    </View>
  );

  if (!onToggle) return inner;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t("btn.details")} onPress={onToggle}>
      {inner}
    </Pressable>
  );
}

export function RoleChip({ role, testID }: { role: RoleLabel; testID?: string }): ReactElement {
  return <Badge label={role} testID={testID} accessibilityLabel={role} />;
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    legend: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: space.md,
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.md,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.xs,
    },
    solidSample: {
      width: 18,
      height: 3,
      borderRadius: radius.full,
      backgroundColor: color.primaryStrong,
    },
    dashedSample: {
      width: 18,
      height: 2,
      borderTopWidth: 2,
      borderColor: color.onSurfaceVariant,
      borderStyle: "dashed",
    },
    closedSample: {
      width: 14,
      height: 10,
      backgroundColor: color.tintNeutral,
      borderWidth: 1,
      borderColor: color.inkFaint,
      borderStyle: "dashed",
      borderRadius: radius.sm,
    },
  });
