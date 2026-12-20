import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { ButtonSecondary } from "@/components/ui/Button";
import { Icon, type WinterIconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { WatercolorWash } from "@/components/ui/WatercolorWash";
import { getElevationStyle, radius, space } from "@/theme/tokens";

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  icon = "home-2",
  testID,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: WinterIconName;
  testID?: string;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <View testID={testID} style={[styles.container, getElevationStyle("card")]}>
      <WatercolorWash variant="lavender" size={120}>
        <Icon name={icon} size={36} colorToken="surface" />
      </WatercolorWash>
      <Text variant="headlineMd" align="center">
        {title}
      </Text>
      <Text variant="bodyMd" tone="muted" align="center">
        {body}
      </Text>
      {actionLabel && onAction ? <ButtonSecondary label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function ErrorState({
  title,
  body,
  requestId,
  retryLabel,
  onRetry,
  testID,
}: {
  title?: string;
  body: string;
  requestId?: string;
  retryLabel?: string;
  onRetry?: () => void;
  testID?: string;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const displayTitle = title ?? t("title.unableToLoad");
  const displayRetry = retryLabel ?? t("btn.retry");

  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[styles.container, getElevationStyle("card")]}
    >
      <View style={styles.errorCircle}>
        <Icon name="warning-circle" size={32} colorToken="alert" />
      </View>
      <Text variant="headlineMd" align="center">
        {displayTitle}
      </Text>
      <Text variant="bodyMd" tone="muted" align="center">
        {body}
      </Text>
      {requestId ? (
        <Text variant="dataSm" tone="muted">
          {`REF: ${requestId}`}
        </Text>
      ) : null}
      {onRetry ? <ButtonSecondary label={displayRetry} icon="refresh" onPress={onRetry} /> : null}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.xl,
      gap: space.md,
      alignItems: "center",
    },
    errorCircle: {
      width: 64,
      height: 64,
      borderRadius: radius.full,
      backgroundColor: color.tintAlert,
      alignItems: "center",
      justifyContent: "center",
    },
  });
