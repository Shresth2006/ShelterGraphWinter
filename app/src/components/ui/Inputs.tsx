import { useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { getElevationStyle, radius, space } from "@/theme/tokens";
import { getTypographyStyle } from "@/theme/typography";
import { sanitizeIndianPhoneInput } from "@/lib/phone";
import { ChipStrip } from "./ChipStrip";
import { Icon } from "./Icon";
import { NoticeBanner } from "./NoticeBanner";
import { Text } from "./Text";

const PHONE_AUTOCOMPLETE = "tel";

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string;
  testID?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({
  label,
  error,
  placeholder,
  testID,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.fieldWrap, containerStyle]}>
      <Text variant="labelMd">{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={color.onSurfaceMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          getTypographyStyle("bodyMd"),
          focused ? styles.inputFocused : undefined,
          error ? styles.inputError : undefined,
        ]}
        {...rest}
      />
      {error ? <NoticeBanner variant="error" message={error} /> : null}
    </View>
  );
}

export interface IndianPhoneFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  testID?: string;
}

export function IndianPhoneField({
  label,
  value,
  onChangeText,
  placeholder,
  testID,
}: IndianPhoneFieldProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.fieldWrap}>
      <Text variant="labelMd">{label}</Text>
      <View style={[styles.indianPhoneInput, focused ? styles.inputFocused : undefined]}>
        <Text variant="bodyMd" tone="primary">
          +91
        </Text>
        <View style={styles.phoneDivider} />
        <TextInput
          testID={testID}
          accessibilityLabel={label}
          value={value}
          onChangeText={(next) => onChangeText(sanitizeIndianPhoneInput(next))}
          placeholder={placeholder}
          placeholderTextColor={color.onSurfaceMuted}
          keyboardType="number-pad"
          maxLength={10}
          autoComplete={PHONE_AUTOCOMPLETE}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.indianPhoneText, getTypographyStyle("bodyMd")]}
        />
      </View>
    </View>
  );
}

export interface StepperProps {
  label?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  testID?: string;
  minusTestID?: string;
  plusTestID?: string;
}

export function Stepper({
  label,
  value,
  min = 1,
  max = 20,
  onChange,
  testID,
  minusTestID,
  plusTestID,
}: StepperProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const canDec = value > min;
  const canInc = value < max;

  return (
    <View style={styles.fieldWrap} testID={testID}>
      {label ? <Text variant="labelMd">{label}</Text> : null}
      <View style={[styles.stepperStrip, getElevationStyle("cardSoft")]}>
        <Pressable
          testID={minusTestID}
          accessibilityRole="button"
          accessibilityLabel={label ? `${t("btn.back")}: ${label}` : t("btn.back")}
          accessibilityState={{ disabled: !canDec }}
          disabled={!canDec}
          onPress={() => {
            if (canDec) onChange(value - 1);
          }}
          style={({ pressed }) => [
            styles.stepperBtn,
            !canDec
              ? styles.stepperDisabled
              : pressed
                ? styles.stepperPressed
                : styles.stepperActive,
          ]}
        >
          <Icon name="minus" size={20} colorToken={!canDec ? "onSurfaceMuted" : "primaryStrong"} />
        </Pressable>

        <View
          style={styles.stepperValueCell}
          accessible
          accessibilityLabel={`${label ?? t("label.groupSize")}: ${value}`}
        >
          <Text variant="displayMd" tone="primary" style={styles.stepperValueText}>
            {String(value).padStart(2, "0")}
          </Text>
        </View>

        <Pressable
          testID={plusTestID}
          accessibilityRole="button"
          accessibilityLabel={label ? `${t("btn.next")}: ${label}` : t("btn.next")}
          accessibilityState={{ disabled: !canInc }}
          disabled={!canInc}
          onPress={() => {
            if (canInc) onChange(value + 1);
          }}
          style={({ pressed }) => [
            styles.stepperBtn,
            !canInc
              ? styles.stepperDisabled
              : pressed
                ? styles.stepperPressed
                : styles.stepperActive,
          ]}
        >
          <Icon name="add" size={20} colorToken={!canInc ? "onSurfaceMuted" : "primaryStrong"} />
        </Pressable>
      </View>
    </View>
  );
}

export interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled = false,
  testID,
  style,
}: CheckboxProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => [
        styles.checkboxRow,
        getElevationStyle("cardSoft"),
        pressed && !disabled ? styles.checkboxRowPressed : undefined,
        style,
      ]}
    >
      <View
        style={[
          styles.checkboxBox,
          checked ? styles.checkboxBoxChecked : styles.checkboxBoxUnchecked,
        ]}
      >
        {checked ? <Icon name="check" size={16} colorToken="onPrimary" /> : null}
      </View>
      <Text variant="labelMd" style={styles.checkboxLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface ToggleStripProps {
  label?: string;
  value: boolean;
  onChange: (next: boolean) => void;
  onLabel?: string;
  offLabel?: string;
  disabled?: boolean;
  testID?: string;
}

export function ToggleStrip({
  label,
  value,
  onChange,
  onLabel,
  offLabel,
  disabled = false,
  testID,
}: ToggleStripProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const { t } = useTranslation();
  const resolvedOn = onLabel ?? t("label.on");
  const resolvedOff = offLabel ?? t("label.off");

  return (
    <View style={styles.fieldWrap}>
      {label ? <Text variant="labelMd">{label}</Text> : null}
      <ChipStrip
        mode="single"
        testID={testID}
        value={value ? "on" : "off"}
        onChange={(next) => onChange(next === "on")}
        options={[
          { value: "on", label: resolvedOn, disabled },
          { value: "off", label: resolvedOff, disabled },
        ]}
      />
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    fieldWrap: {
      gap: space.sm,
    },
    input: {
      minHeight: 52,
      backgroundColor: color.inputFill,
      color: color.onSurface,
      borderWidth: 1,
      borderColor: color.inputFill,
      borderRadius: radius.md,
      paddingHorizontal: space.lg,
    },
    inputFocused: {
      borderColor: color.atmospheric,
      borderWidth: 2,
    },
    inputError: {
      borderColor: color.alert,
      borderWidth: 2,
    },
    indianPhoneInput: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      gap: space.md,
      backgroundColor: color.inputFill,
      borderWidth: 1,
      borderColor: color.inputFill,
      borderRadius: radius.md,
      paddingHorizontal: space.lg,
    },
    phoneDivider: {
      width: 1,
      height: 24,
      backgroundColor: color.border,
    },
    indianPhoneText: {
      flex: 1,
      minHeight: 50,
      color: color.onSurface,
      padding: 0,
      textAlignVertical: "center",
    },
    stepperStrip: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: radius.full,
      backgroundColor: color.surfaceAlt,
      padding: space.xs,
      minHeight: 56,
    },
    stepperBtn: {
      width: 48,
      height: 48,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
    },
    stepperActive: {
      backgroundColor: color.tintPrimary,
    },
    stepperPressed: {
      backgroundColor: color.accentSoft,
      transform: [{ scale: 0.96 }],
    },
    stepperDisabled: {
      backgroundColor: color.tintNeutral,
    },
    stepperValueCell: {
      flex: 1,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: space.lg,
    },
    stepperValueText: {
      textAlign: "center",
    },
    checkboxRow: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      gap: space.md,
      paddingVertical: space.sm,
      paddingHorizontal: space.md,
      backgroundColor: color.surfaceAlt,
      borderRadius: radius.lg,
    },
    checkboxRowPressed: {
      backgroundColor: color.tintPrimary,
    },
    checkboxBox: {
      width: 24,
      height: 24,
      borderRadius: radius.sm,
      borderWidth: 1.5,
      borderColor: color.inkFaint,
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxBoxUnchecked: {
      backgroundColor: color.surfaceAlt,
    },
    checkboxBoxChecked: {
      backgroundColor: color.primaryStrong,
      borderColor: color.primaryStrong,
    },
    checkboxLabel: {
      flex: 1,
    },
  });
