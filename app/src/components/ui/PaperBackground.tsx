import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";
import { useMotion } from "@/theme/useMotion";
import { useThemeColors } from "@/theme/appearance";
export function PaperBackground({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}): ReactElement {
  const color = useThemeColors();
  const { reduceMotion } = useMotion();
  const previousColor = useRef(color.surface);
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (previousColor.current === color.surface) return;
    previousColor.current = color.surface;
    if (reduceMotion) return;
    opacity.setValue(0.9);
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [color.surface, opacity, reduceMotion]);
  return (
    <Animated.View
      testID={testID}
      style={[{ flex: 1, backgroundColor: color.surface, opacity }, style]}
    >
      {children}
    </Animated.View>
  );
}
