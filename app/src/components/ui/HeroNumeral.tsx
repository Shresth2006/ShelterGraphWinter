import { useEffect, useState, useMemo as useThemeMemo } from "react";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import type { ReactElement } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { radius, space } from "@/theme/tokens";
import { useMotion } from "@/theme/useMotion";
import { getTypographyStyle } from "@/theme/typography";
import { Text } from "./Text";
import { ShelterLandscape } from "./ShelterLandscape";
import { WatercolorRibbon, type WatercolorRibbonVariant } from "./WatercolorWash";

export interface HeroNumeralProps {
  value: string | number;
  kicker: string;
  caption?: string;
  accessibilityLabel: string;
  showHairlines?: boolean;
  shelterLandscape?: boolean;
  ribbonVariant?: WatercolorRibbonVariant;
  showRibbon?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function computeHeroFontSize(displayText: string): number {
  const digitsOrChars = displayText.replace(/[^0-9A-Za-z]/g, "").length;
  if (digitsOrChars <= 3) return 88;
  if (digitsOrChars === 4) return 76;
  return 64;
}

export function HeroNumeral({
  value,
  kicker,
  caption,
  accessibilityLabel,
  ribbonVariant = "sunrise",
  showRibbon = true,
  shelterLandscape = false,
  testID,
  style,
}: HeroNumeralProps): ReactElement {
  const color = useThemeColors();
  const styles = useThemeMemo(() => createStyles(color), [color]);
  const text = String(value);
  const [opacity] = useState(() => new Animated.Value(1));
  const { reduceMotion } = useMotion();
  useEffect(() => {
    if (reduceMotion) return;
    opacity.setValue(0.7);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [text, opacity, reduceMotion]);
  const baseStyle = getTypographyStyle("displayXl", true);
  const fontSize = shelterLandscape ? 52 : computeHeroFontSize(text);
  const lineHeight = Math.round(fontSize * 1.02);
  const letterSpacing = 0;

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={caption ? `${accessibilityLabel}, ${caption}` : accessibilityLabel}
      style={[styles.container, style]}
    >
      {shelterLandscape ? (
        <View pointerEvents="none" style={styles.landscape}>
          <ShelterLandscape />
        </View>
      ) : showRibbon ? (
        <View style={styles.ribbonWrap} pointerEvents="none">
          <WatercolorRibbon variant={ribbonVariant} height={112} opacity={0.35} />
        </View>
      ) : null}
      <Text
        variant="labelEyebrow"
        tone="muted"
        style={shelterLandscape ? styles.capacityText : undefined}
      >
        {kicker}
      </Text>
      <Animated.View style={{ opacity }}>
        <Text
          variant="displayXl"
          tone="primary"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={[
            baseStyle,
            { fontSize, lineHeight, letterSpacing },
            shelterLandscape ? styles.capacityText : undefined,
          ]}
        >
          {text}
        </Text>
      </Animated.View>
      {caption ? (
        <Text
          variant="captionItalic"
          tone="muted"
          style={shelterLandscape ? styles.capacityText : undefined}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (color: ThemeColors) =>
  StyleSheet.create({
    container: {
      position: "relative",
      overflow: "hidden",
      backgroundColor: color.surfaceAlt2,
      borderRadius: radius.lg,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      gap: space.xs,
    },
    capacityText: { maxWidth: "55%" },
    landscape: { position: "absolute", right: 0, top: 0, bottom: 0, width: "45%" },
    ribbonWrap: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
    },
  });
