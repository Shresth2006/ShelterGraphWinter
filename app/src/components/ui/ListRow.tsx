import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement, ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { guardPressHandler } from "./Button";
import { Icon, type WinterIconName } from "./Icon";
import { Text } from "./Text";

export interface ListRowProps {
  leadingIcon?: WinterIconName;
  title: string;
  subtitle?: string;
  meta?: string;
  trailingSlot?: ReactNode;
  selected?: boolean;
  dashed?: boolean;
  timelineThread?: boolean;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
}

export function ListRow({
  leadingIcon,
  title,
  subtitle,
  meta,
  trailingSlot,
  selected = false,
  dashed = false,
  timelineThread = false,
  onPress,
  testID,
  accessibilityLabel,
}: ListRowProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const rowContent = (
    <View
      testID={onPress ? undefined : testID}
      style={[
        styles.row,
        selected ? styles.rowSelected : styles.rowDefault,
        dashed ? styles.dashed : undefined,
      ]}
    >
      {leadingIcon ? (
        <View style={styles.threadCol}>
          <View style={[styles.iconTile, selected ? styles.iconTileSelected : undefined]}>
            <Icon
              name={leadingIcon}
              variant="duotone"
              size={20}
              colorToken={selected ? "onPrimary" : "primaryStrong"}
            />
          </View>
          {timelineThread ? <View style={styles.threadLine} /> : null}
        </View>
      ) : null}
      <View style={styles.body}>
        <Text variant="headlineMd" tone={selected ? "inverse" : "default"} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="bodyMd" tone={selected ? "inverse" : "muted"} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text variant="dataSm" tone={selected ? "inverse" : "captionMuted"} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailingSlot ? <View style={styles.trailing}>{trailingSlot}</View> : null}
    </View>
  );

  if (!onPress) return rowContent;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${title}${meta ? `, ${meta}` : ""}`}
      accessibilityState={{ selected }}
      onPress={guardPressHandler(onPress, "list-row")}
      style={({ pressed }) => [
        styles.pressWrap,
        pressed && !selected ? styles.rowPressed : undefined,
      ]}
    >
      {rowContent}
    </Pressable>
  );
}

export function Card({
  children,
  soft = false,
  dashed = false,
  compact = false,
  testID,
  style,
}: {
  children: ReactNode;
  soft?: boolean;
  dashed?: boolean;
  compact?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const cardPadding = compact ? space.cardPaddingCompact : space.cardPadding;
  return (
    <View
      testID={testID}
      style={[
        styles.card,
        soft ? styles.cardSoft : undefined,
        { padding: cardPadding },
        dashed ? styles.dashed : undefined,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StatCell({
  label,
  value,
  mono = false,
  inverted = false,
  testID,
  style,
}: {
  label: string;
  value: string;
  mono?: boolean;
  inverted?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <View
      testID={testID}
      style={[styles.statCell, inverted ? styles.statCellInverted : undefined, style]}
    >
      <Text variant="labelEyebrow" tone={inverted ? "inverse" : "captionMuted"} numberOfLines={1}>
        {label}
      </Text>
      <Text variant={mono ? "dataSm" : "headlineMd"} tone={inverted ? "inverse" : "default"}>
        {value}
      </Text>
    </View>
  );
}

export function GroupHeader({
  label,
  right,
  testID,
}: {
  label: string;
  right?: ReactNode;
  testID?: string;
}): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <View testID={testID} style={styles.groupHeader}>
      <Text variant="labelEyebrow" tone="muted">
        {label}
      </Text>
      {right}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    pressWrap: {
      borderRadius: radius.lg,
    },
    row: {
      minHeight: 56,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      flexDirection: "row",
      alignItems: "center",
      gap: space.md,
      borderRadius: radius.lg,
      marginBottom: space.xs,
      ...getElevationStyle("card"),
    },
    rowDefault: {
      backgroundColor: color.surfaceAlt,
    },
    rowPressed: {
      backgroundColor: color.surfaceAlt2,
      transform: [{ scale: 0.99 }],
    },
    rowSelected: {
      backgroundColor: color.primaryStrong,
    },
    dashed: {
      borderWidth: 1,
      borderColor: color.border,
      borderStyle: "dashed",
    },
    threadCol: {
      alignItems: "center",
      alignSelf: "stretch",
    },
    threadLine: {
      flex: 1,
      width: 1,
      backgroundColor: color.border,
      marginTop: space.xs,
    },
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      backgroundColor: color.tintPrimary,
      alignItems: "center",
      justifyContent: "center",
    },
    iconTileSelected: {
      backgroundColor: color.primary,
    },
    body: {
      flex: 1,
      gap: space.xs,
    },
    trailing: {
      alignItems: "flex-end",
      justifyContent: "center",
    },
    card: {
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
      padding: space.cardPadding,
      gap: space.sm,
      ...getElevationStyle("card"),
    },
    cardSoft: {
      ...getElevationStyle("cardSoft"),
    },
    statCell: {
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.md,
      padding: space.md,
      gap: space.xs,
    },
    statCellInverted: {
      backgroundColor: color.primaryStrong,
    },
    groupHeader: {
      minHeight: 28,
      paddingHorizontal: space.xs,
      paddingVertical: space.xs,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
  });
