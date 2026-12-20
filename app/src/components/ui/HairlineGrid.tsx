import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { Children, type ReactElement, type ReactNode } from "react";
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
  useWindowDimensions,
} from "react-native";
import Svg, { Line } from "react-native-svg";
import { color, getElevationStyle, radius, space } from "@/theme/tokens";
import { Text } from "./Text";

export type CellBackground = "surface" | "surfaceAlt" | "muted" | "inverse";

const CELL_BG_MAP: Record<CellBackground, string> = {
  surface: color.surface,
  surfaceAlt: color.surfaceAlt,
  muted: color.surfaceAlt2,
  inverse: color.onSurface,
};

export interface CellProps {
  background?: CellBackground;
  padding?: number;
  flex?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  testID?: string;
}

export function Cell({
  background = "surfaceAlt",
  padding = space.md,
  flex,
  style,
  children,
  testID,
}: CellProps): ReactElement {
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: CELL_BG_MAP[background],
          padding,
          borderRadius: radius.md,
        },
        flex !== undefined ? { flex } : undefined,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface HairlineGridProps {
  columns?: number;
  bordered?: boolean;
  collapseAtSmallWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  testID?: string;
}

export function resolveGridColumns(requested: number, width: number, collapse = true): number {
  if (collapse && width > 0 && width <= 340 && requested >= 3) {
    return 2;
  }
  return Math.max(1, requested);
}

export function HairlineGrid({
  columns = 2,
  bordered = false,
  collapseAtSmallWidth = true,
  style,
  children,
  testID,
}: HairlineGridProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { width } = useWindowDimensions();
  const effectiveCols = resolveGridColumns(columns, width, collapseAtSmallWidth);
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += effectiveCols) {
    rows.push(items.slice(i, i + effectiveCols));
  }

  return (
    <View
      testID={testID}
      style={[styles.gridContainer, bordered ? getElevationStyle("card") : undefined, style]}
    >
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((child, colIndex) => (
            <View key={colIndex} style={styles.slot}>
              {child}
            </View>
          ))}
          {row.length < effectiveCols &&
            Array.from({ length: effectiveCols - row.length }).map((_, fillerIdx) => (
              <View key={`filler-${fillerIdx}`} style={[styles.slot, styles.filler]} />
            ))}
        </View>
      ))}
    </View>
  );
}

/**
 * SVG dashed separator (8 on / 8 off, 1px border color) per design.md §4.
 */
export function DashedDivider({ style }: { style?: StyleProp<ViewStyle> }): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <View style={[styles.dashedSvgWrap, style]}>
      <Svg width="100%" height={2}>
        <Line
          x1="0"
          y1="1"
          x2="100%"
          y2="1"
          stroke={color.border}
          strokeWidth={1}
          strokeDasharray="8, 8"
        />
      </Svg>
    </View>
  );
}

export function Divider({
  vertical = false,
  dashed = false,
  style,
}: {
  vertical?: boolean;
  dashed?: boolean;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  if (!vertical && dashed) {
    return <DashedDivider style={style} />;
  }
  return <View style={[vertical ? styles.dividerVertical : styles.dividerHorizontal, style]} />;
}

export function Strip({
  label,
  mono = false,
  right,
  testID,
  style,
}: {
  label: string;
  mono?: boolean;
  right?: ReactNode;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <View testID={testID} style={[styles.strip, style]}>
      <Text
        variant={mono ? "dataSm" : "labelEyebrow"}
        tone="primary"
        numberOfLines={2}
        style={styles.stripLabel}
      >
        {label}
      </Text>
      {right}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    gridContainer: {
      gap: space.sm,
    },
    row: {
      flexDirection: "row",
      gap: space.sm,
    },
    slot: {
      flex: 1,
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.md,
      overflow: "hidden",
    },
    filler: {
      backgroundColor: "transparent",
    },
    dashedSvgWrap: {
      width: "100%",
      height: 2,
      justifyContent: "center",
    },
    dividerHorizontal: {
      height: 1,
      width: "100%",
      backgroundColor: color.border,
    },
    dividerVertical: {
      width: 1,
      height: "100%",
      backgroundColor: color.border,
    },
    strip: {
      minHeight: 34,
      backgroundColor: color.tintAtmospheric,
      borderRadius: radius.full,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: space.sm,
    },
    stripLabel: {
      flex: 1,
    },
  });
