import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import {
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { guardPressHandler } from "./Button";
import { Icon, type WinterIconName } from "./Icon";
import { Text } from "./Text";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: WinterIconName;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export interface ChipStripBaseProps<T extends string> {
  options: readonly ChipOption<T>[];
  scrollable?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export type ChipStripProps<T extends string> =
  | (ChipStripBaseProps<T> & {
      mode?: "single";
      value: T;
      onChange: (next: T) => void;
    })
  | (ChipStripBaseProps<T> & {
      mode: "multi";
      value: readonly T[];
      onChange: (next: T[]) => void;
    });

export function ChipStrip<T extends string>(props: ChipStripProps<T>): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { options, scrollable = false, testID, style } = props;
  const wrapForScale = PixelRatio.getFontScale() > 1.3;
  const isSegmented = props.mode !== "multi" && !scrollable && !wrapForScale;

  function isSelected(val: T): boolean {
    if (props.mode === "multi") {
      return props.value.includes(val);
    }
    return props.value === val;
  }

  function handleSelect(val: T) {
    if (props.mode === "multi") {
      const exists = props.value.includes(val);
      const next = exists ? props.value.filter((item) => item !== val) : [...props.value, val];
      props.onChange(next);
    } else {
      props.onChange(val);
    }
  }

  const content = (
    <View
      testID={testID}
      style={[
        styles.strip,
        isSegmented ? styles.segmentedTrack : undefined,
        wrapForScale && !scrollable ? styles.wrap : undefined,
        !scrollable ? styles.fullWidth : undefined,
        style,
      ]}
    >
      {options.map((opt) => {
        const active = isSelected(opt.value);
        const disabled = Boolean(opt.disabled);
        return (
          <Pressable
            key={opt.value}
            testID={testID ? `${testID}-${opt.value}` : undefined}
            accessibilityRole={props.mode === "multi" ? "checkbox" : "radio"}
            accessibilityLabel={opt.accessibilityLabel ?? opt.label}
            accessibilityState={{
              checked: props.mode === "multi" ? active : undefined,
              selected: props.mode !== "multi" ? active : undefined,
              disabled,
            }}
            disabled={disabled}
            onPress={guardPressHandler(() => handleSelect(opt.value), "chip")}
            style={({ pressed }) => [
              styles.chip,
              !scrollable && !wrapForScale ? styles.chipFlex : undefined,
              disabled
                ? styles.chipDisabled
                : active
                  ? isSegmented
                    ? styles.segmentActive
                    : styles.chipActive
                  : pressed
                    ? styles.chipPressed
                    : isSegmented
                      ? styles.segmentInactive
                      : styles.chipInactive,
            ]}
          >
            {opt.icon ? (
              <Icon
                name={opt.icon}
                variant="duotone"
                size={16}
                colorToken={
                  disabled ? "onSurfaceMuted" : active ? "primaryStrong" : "onSurfaceVariant"
                }
              />
            ) : null}
            <Text
              variant={active ? "labelMd" : "labelChip"}
              numberOfLines={1}
              style={{
                color: disabled
                  ? color.onSurfaceMuted
                  : active
                    ? color.primaryStrong
                    : color.onSurfaceVariant,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (!scrollable) return content;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {content}
    </ScrollView>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: space.xs,
    },
    strip: {
      flexDirection: "row",
      alignItems: "center",
      gap: space.sm,
      minHeight: 48,
    },
    segmentedTrack: {
      backgroundColor: color.tintNeutral,
      borderRadius: radius.full,
      padding: space.xs,
      gap: space.xs,
      minHeight: 48,
    },
    fullWidth: {
      width: "100%",
    },
    wrap: {
      flexWrap: "wrap",
    },
    chip: {
      minHeight: 40,
      minWidth: 48,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      borderRadius: radius.full,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: space.xs,
    },
    chipFlex: {
      flex: 1,
    },
    chipActive: {
      backgroundColor: color.tintPrimary,
    },
    chipInactive: {
      backgroundColor: color.tintNeutral,
    },
    segmentActive: {
      backgroundColor: color.surfaceAlt,
      ...getElevationStyle("iconButton"),
    },
    segmentInactive: {
      backgroundColor: "transparent",
    },
    chipPressed: {
      backgroundColor: color.surfaceAlt2,
    },
    chipDisabled: {
      backgroundColor: color.surfaceAlt2,
    },
  });
