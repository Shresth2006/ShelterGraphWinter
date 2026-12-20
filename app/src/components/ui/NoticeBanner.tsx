import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { radius, space, type ColorToken } from "@/theme/tokens";
import { ButtonText } from "./Button";
import { Icon, type WinterIconName } from "./Icon";
import { Text, type TextTone } from "./Text";

export type NoticeVariant = "info" | "stale" | "offline" | "error" | "disclaimer";

const VARIANT_ICON: Record<NoticeVariant, WinterIconName> = {
  info: "info",
  stale: "arrows-clockwise",
  offline: "wifi-slash",
  error: "warning-circle",
  disclaimer: "info",
};

// Palette identifiers are design tokens.
/* eslint-disable i18next/no-literal-string */
const variantStyles = (
  color: ThemeColors,
): Record<NoticeVariant, { bg: string; iconColor: ColorToken; textTone: TextTone }> => ({
  info: {
    bg: color.tintAtmospheric,
    iconColor: "atmosphericInk",
    textTone: "muted",
  },
  disclaimer: {
    bg: color.tintAtmospheric,
    iconColor: "atmosphericInk",
    textTone: "muted",
  },
  stale: {
    bg: color.tintWarm,
    iconColor: "warmInk",
    textTone: "warm",
  },
  offline: {
    bg: color.tintNeutral,
    iconColor: "onSurfaceVariant",
    textTone: "muted",
  },
  error: {
    bg: color.tintAlert,
    iconColor: "alert",
    textTone: "muted",
  },
});

/* eslint-enable i18next/no-literal-string */
export interface NoticeBannerProps {
  variant?: NoticeVariant;
  message: string;
  refId?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function NoticeBanner({
  variant = "info",
  message,
  refId,
  actionLabel,
  onAction,
  actionDisabled = false,
  testID,
  style,
}: NoticeBannerProps): ReactElement {
  const palette = variantStyles(useThemeColors())[variant];

  return (
    <View
      testID={testID}
      accessibilityRole={variant === "error" ? "alert" : "summary"}
      accessibilityLiveRegion={variant === "error" ? "assertive" : "polite"}
      style={[styles.container, { backgroundColor: palette.bg }, style]}
    >
      <View style={styles.leftRow}>
        <Icon
          name={VARIANT_ICON[variant]}
          variant="duotone"
          size={20}
          colorToken={palette.iconColor}
        />
        <View style={styles.textWrap}>
          <Text variant="bodyMd" tone={palette.textTone} style={styles.messageText}>
            {message}
          </Text>
          {refId ? (
            <Text variant="dataSm" tone="captionMuted">
              {`Ref ${refId}`}
            </Text>
          ) : null}
        </View>
      </View>
      {actionLabel && onAction ? (
        <ButtonText label={actionLabel} disabled={actionDisabled} onPress={onAction} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    minHeight: 48,
  },
  leftRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  textWrap: {
    flex: 1,
    gap: space.xs,
  },
  messageText: {
    flexShrink: 1,
  },
});
