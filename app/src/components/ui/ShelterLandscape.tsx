/* eslint-disable i18next/no-literal-string -- Vector path geometry and illustration attributes are drawing instructions. */
import { Svg, Path, Circle, Rect, G } from "react-native-svg";
import { landscapeColors, useDarkMode } from "@/theme/appearance";

/** Compact, original landscape illustration for the shelter availability card. */
export function ShelterLandscape() {
  const dark = useDarkMode();
  const palette = landscapeColors[dark ? "dark" : "light"];
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 180 140"
      preserveAspectRatio="xMidYMid slice"
      accessibilityElementsHidden
    >
      <Circle cx={132} cy={25} r={16} fill={palette.sun} />
      <Path d="M0 97 51 23 80 60 106 20 180 102Z" fill={palette.far} />
      <Path
        d="M43 34 51 23 66 42 55 37 49 43Z M96 33 106 20 122 38 109 33 103 40Z"
        fill={palette.snow}
      />
      <Path d="M0 112 41 61 75 91 116 51 180 106V140H0Z" fill={palette.near} />
      <Path d="M0 116Q90 89 180 115V140H0Z" fill={palette.ground} />
      {[18, 38, 156, 170].map((x, i) => (
        <G key={x} x={x} y={i % 2 ? 11 : 0}>
          <Path d="M0 64 -12 88 -7 88 -16 103 16 103 7 88 12 88Z" fill={palette.tree} />
          <Rect x={-2} y={101} width={4} height={12} fill={palette.tree} />
        </G>
      ))}
      <Path d="M67 86 106 53 147 86Z" fill={palette.roof} />
      <Rect x={74} y={85} width={66} height={40} rx={2} fill={palette.wall} />
      <Rect x={100} y={99} width={15} height={26} rx={2} fill={palette.door} />
      <Rect x={81} y={94} width={12} height={14} rx={2} fill={palette.window} />
      <Rect x={121} y={94} width={12} height={14} rx={2} fill={palette.window} />
      <Path d="M96 140 101 125H115L130 140Z" fill={palette.path} />
    </Svg>
  );
}
