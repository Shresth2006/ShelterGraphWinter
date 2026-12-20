import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { radius, type ColorToken } from "@/theme/tokens";
import { Icon, type IconVariant, type WinterIconName } from "./Icon";
import { Text, type TextTone } from "./Text";
import {
  STATUS_META,
  URGENCY_META,
  normalizeStatusKey,
  numericUrgencyToLevel,
  type PillSemanticTone,
  type UrgencyLevel,
} from "./statusMeta";

export interface BadgeProps {
  label: string;
  icon?: WinterIconName;
  iconVariant?: IconVariant;
  pillTone?: PillSemanticTone;
  inverted?: boolean;
  muted?: boolean;
  dashed?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

const pillBackground = (color: ThemeColors): Record<PillSemanticTone, string> => ({
  atmospheric: color.tintAtmospheric,
  heavy: color.tintHeavy,
  positive: color.tintPositive,
  warm: color.tintWarm,
  amber: color.tintWarm,
  ice: color.tintAtmospheric,
  success: color.tintPositive,
  muted: color.tintNeutral,
  danger: color.tintAlert,
  navy: color.primaryStrong,
  default: color.tintNeutral,
});

const PILL_FG: Record<PillSemanticTone, { text: TextTone; icon: ColorToken }> = {
  atmospheric: { text: "atmospheric", icon: "atmosphericInk" },
  heavy: { text: "heavy", icon: "heavyInk" },
  positive: { text: "success", icon: "positiveInk" },
  warm: { text: "warm", icon: "warmInk" },
  amber: { text: "warm", icon: "warmInk" },
  ice: { text: "atmospheric", icon: "atmosphericInk" },
  success: { text: "success", icon: "positiveInk" },
  muted: { text: "muted", icon: "onSurfaceVariant" },
  danger: { text: "muted", icon: "alert" },
  navy: { text: "inverse", icon: "onPrimary" },
  default: { text: "muted", icon: "onSurfaceVariant" },
};

export function Badge({
  label,
  icon,
  iconVariant = "duotone",
  pillTone = "default",
  inverted = false,
  muted = false,
  dashed = false,
  accessibilityLabel,
  testID,
  style,
}: BadgeProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const effectiveTone: PillSemanticTone = inverted
    ? "navy"
    : muted && pillTone === "default"
      ? "muted"
      : pillTone;
  const fg = PILL_FG[effectiveTone];

  return (
    <View
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.badge,
        { backgroundColor: pillBackground(color)[effectiveTone] },
        dashed ? styles.dashed : undefined,
        style,
      ]}
    >
      {icon ? <Icon name={icon} variant={iconVariant} size={14} colorToken={fg.icon} /> : null}
      <Text variant="labelChip" tone={fg.text} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function UrgencyBadge({
  urgency,
  testID,
}: {
  urgency: UrgencyLevel | number;
  testID?: string;
}): ReactElement {
  const { t } = useTranslation();
  const level = typeof urgency === "number" ? numericUrgencyToLevel(urgency) : urgency;
  const meta = URGENCY_META[level];
  const translatedLabel = t(meta.labelKey, { defaultValue: meta.label });
  return (
    <Badge
      testID={testID}
      label={translatedLabel}
      icon={meta.icon}
      iconVariant={meta.variant}
      pillTone={meta.pillTone}
      inverted={meta.inverted}
      accessibilityLabel={translatedLabel}
    />
  );
}

export function StatusBadge({
  status,
  activeOverride,
  dashed,
  testID,
}: {
  status: string;
  activeOverride?: boolean;
  dashed?: boolean;
  testID?: string;
}): ReactElement {
  const { t } = useTranslation();
  const key = normalizeStatusKey(status);
  const meta = STATUS_META[key];
  const inverted = activeOverride ?? Boolean(meta.inverted);
  const translatedLabel = t(meta.labelKey, { defaultValue: meta.label });
  return (
    <Badge
      testID={testID}
      label={translatedLabel}
      icon={meta.icon}
      iconVariant="duotone"
      pillTone={inverted ? "navy" : meta.pillTone}
      inverted={inverted}
      muted={!inverted && Boolean(meta.muted)}
      dashed={dashed ?? Boolean(meta.hatched)}
      accessibilityLabel={translatedLabel}
    />
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.full,
      minHeight: 26,
    },
    dashed: {
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: color.border,
    },
  });
