import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";
import { radius, space } from "@/theme/tokens";
import { Text } from "./Text";

export interface ProgressBarProps {
  value: number;
  max: number;
  valueLabel: string;
  hatched?: boolean;
  tone?: "navy" | "capacity";
  label?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function ProgressBar({
  value,
  max,
  valueLabel,
  hatched = false,
  tone = "capacity",
  label,
  testID,
  style,
}: ProgressBarProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const pct = `${Math.round(ratio * 100)}%` as const;

  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: safeMax, now: Math.max(0, Math.min(safeMax, value)) }}
      accessibilityLabel={label ? `${label}: ${valueLabel}` : valueLabel}
      style={[styles.wrap, style]}
    >
      <View style={styles.headerRow}>
        {label ? (
          <Text variant="caption" tone="muted">
            {label}
          </Text>
        ) : (
          <View />
        )}
        <Text variant="dataSm">{valueLabel}</Text>
      </View>

      <View style={styles.track}>
        {hatched ? (
          <Svg width="100%" height={8}>
            <Defs>
              <Pattern
                id="progress-hatch"
                width={6}
                height={6}
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <Line x1={0} y1={0} x2={0} y2={6} stroke={color.onSurfaceMuted} strokeWidth={1} />
              </Pattern>
            </Defs>
            <Rect x={0} y={0} width="100%" height={8} fill="url(#progress-hatch)" />
          </Svg>
        ) : (
          <View
            style={[
              styles.fill,
              tone === "capacity" ? styles.fillCapacity : styles.fillNavy,
              { width: pct },
            ]}
          />
        )}
      </View>
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      gap: space.xs,
    },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    track: {
      height: 8,
      width: "100%",
      backgroundColor: color.tintNeutral,
      borderRadius: radius.full,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
      borderRadius: radius.full,
    },
    fillNavy: {
      backgroundColor: color.primaryStrong,
    },
    fillCapacity: {
      backgroundColor: color.primary,
    },
  });
