import type { ComponentType, ReactElement } from "react";
import { Defs, Line, Pattern, Rect, Svg } from "react-native-svg";
import {
  ArrowCounterClockwiseIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowsClockwiseIcon,
  ArrowsDownUpIcon,
  BedIcon,
  BusIcon,
  CaretDoubleUpIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CrosshairIcon,
  EyeIcon,
  FirstAidIcon,
  FlagIcon,
  FlaskIcon,
  GearIcon,
  FunnelIcon,
  GenderFemaleIcon,
  GitBranchIcon,
  HandHeartIcon,
  HourglassIcon,
  HouseLineIcon,
  InfoIcon,
  ListChecksIcon,
  ListIcon,
  LockKeyIcon,
  MapPinIcon,
  MapTrifoldIcon,
  MinusIcon,
  PathIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ShieldCheckIcon,
  SkipForwardIcon,
  StackIcon,
  TranslateIcon,
  UserIcon,
  UsersThreeIcon,
  WarningCircleIcon,
  WarningIcon,
  WheelchairIcon,
  WifiSlashIcon,
  XCircleIcon,
} from "phosphor-react-native";
import i18n from "@/i18n";
import { useThemeColors, type ThemeColors } from "@/theme/appearance";
import { color, type ColorToken } from "@/theme/tokens";

type PhosphorComponent = ComponentType<{
  size?: number | string;
  color?: string;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
}>;

export const PHOSPHOR_ICON_REGISTRY = {
  // Canonical design.md v3 Phosphor icon vocabulary
  "house-line": HouseLineIcon,
  bed: BedIcon,
  "users-three": UsersThreeIcon,
  wheelchair: WheelchairIcon,
  "map-pin": MapPinIcon,
  crosshair: CrosshairIcon,
  "hand-heart": HandHeartIcon,
  eye: EyeIcon,
  "list-checks": ListChecksIcon,
  path: PathIcon,
  bus: BusIcon,
  "lock-key": LockKeyIcon,
  "arrows-clockwise": ArrowsClockwiseIcon,
  "wifi-slash": WifiSlashIcon,
  flask: FlaskIcon,
  warning: WarningIcon,
  "warning-circle": WarningCircleIcon,
  hourglass: HourglassIcon,
  "check-circle": CheckCircleIcon,
  "shield-check": ShieldCheckIcon,
  "x-circle": XCircleIcon,
  info: InfoIcon,
  translate: TranslateIcon,
  funnel: FunnelIcon,
  "map-trifold": MapTrifoldIcon,
  "caret-left": CaretLeftIcon,
  "arrow-right": ArrowRightIcon,
  // Additional UI & controls
  "caret-right": CaretRightIcon,
  "caret-up": CaretUpIcon,
  "caret-down": CaretDownIcon,
  "caret-double-up": CaretDoubleUpIcon,
  "arrow-down": ArrowDownIcon,
  "arrow-up": ArrowUpIcon,
  flag: FlagIcon,
  plus: PlusIcon,
  minus: MinusIcon,
  check: CheckIcon,
  clock: ClockIcon,
  "git-branch": GitBranchIcon,
  play: PlayIcon,
  pause: PauseIcon,
  "skip-forward": SkipForwardIcon,
  "arrow-counter-clockwise": ArrowCounterClockwiseIcon,
  stack: StackIcon,
  list: ListIcon,
  "arrows-down-up": ArrowsDownUpIcon,
  "first-aid": FirstAidIcon,
  settings: GearIcon,
  user: UserIcon,
  "gender-female": GenderFemaleIcon,
  // Compatibility aliases preserving existing screen call sites
  "home-2": HouseLineIcon,
  "map-point": MapPinIcon,
  gps: CrosshairIcon,
  "checklist-minimalistic": ListChecksIcon,
  "routing-2": PathIcon,
  "lock-keyhole": LockKeyIcon,
  refresh: ArrowsClockwiseIcon,
  "wi-fi-router-minimalistic": WifiSlashIcon,
  "test-tube": FlaskIcon,
  "danger-triangle": WarningIcon,
  "danger-circle": WarningCircleIcon,
  "shield-warning": InfoIcon,
  "info-circle": InfoIcon,
  "close-circle": XCircleIcon,
  "tuning-2": FunnelIcon,
  filter: FunnelIcon,
  map: MapTrifoldIcon,
  "alt-arrow-left": CaretLeftIcon,
  "alt-arrow-right": ArrowRightIcon,
  "alt-arrow-up": CaretUpIcon,
  "alt-arrow-down": CaretDownIcon,
  "double-alt-arrow-up": CaretDoubleUpIcon,
  "users-group-rounded": UsersThreeIcon,
  accessibility: WheelchairIcon,
  add: PlusIcon,
  "clock-circle": ClockIcon,
  restart: ArrowCounterClockwiseIcon,
  "skip-next": SkipForwardIcon,
  layers: StackIcon,
  "sort-vertical": ArrowsDownUpIcon,
  "medical-kit": FirstAidIcon,
  women: GenderFemaleIcon,
} as const satisfies Record<string, PhosphorComponent>;

export type WinterIconName = keyof typeof PHOSPHOR_ICON_REGISTRY;
export type SolarIconName = WinterIconName;
export const ICON_NAMES = Object.keys(PHOSPHOR_ICON_REGISTRY) as readonly WinterIconName[];

export type IconSize = 12 | 14 | 15 | 16 | 18 | 20 | 22 | 24 | 28 | 32 | 34 | 36;
export type IconVariant = "duotone" | "regular" | "linear" | "bold";
export type IconTone =
  | "default"
  | "muted"
  | "inverse"
  | "primary"
  | "primaryStrong"
  | "navy"
  | "danger"
  | "success"
  | "warm"
  | "heavy"
  | "atmospheric";

export interface IconProps {
  name: WinterIconName | (string & {});
  variant?: IconVariant;
  size?: IconSize;
  tone?: IconTone;
  colorToken?: ColorToken;
  accessibilityLabel?: string;
}

const toneColorMap = (color: ThemeColors): Record<IconTone, string> => ({
  default: color.onSurface,
  muted: color.onSurfaceVariant,
  inverse: color.onPrimary,
  primary: color.primary,
  primaryStrong: color.primaryStrong,
  navy: color.primaryStrong,
  danger: color.alert,
  success: color.positiveInk,
  warm: color.warmInk,
  heavy: color.heavyInk,
  atmospheric: color.atmosphericInk,
});

export function isKnownIconName(name: string): name is WinterIconName {
  return name in PHOSPHOR_ICON_REGISTRY;
}

export function resolveIconColor(
  tone: IconTone = "default",
  colorToken?: ColorToken,
  palette: ThemeColors = color,
): string {
  if (colorToken) return palette[colorToken];
  return toneColorMap(palette)[tone];
}

function MissingIconFallback({ size, stroke }: { size: number; stroke: string }): ReactElement {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={i18n.t("label.iconMissing")}
    >
      <Defs>
        <Pattern
          id="missing-hatch"
          width={6}
          height={6}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <Line x1={0} y1={0} x2={0} y2={6} stroke={stroke} strokeWidth={1} />
        </Pattern>
      </Defs>
      <Rect
        x={1}
        y={1}
        width={22}
        height={22}
        stroke={stroke}
        strokeWidth={1}
        fill="url(#missing-hatch)"
      />
    </Svg>
  );
}

export function Icon({
  name,
  variant = "duotone",
  size = 22,
  tone = "default",
  colorToken,
}: IconProps): ReactElement | null {
  const resolvedColor = resolveIconColor(tone, colorToken, useThemeColors());
  if (!isKnownIconName(name)) {
    const isDev = typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
    return isDev ? <MissingIconFallback size={size} stroke={resolvedColor} /> : null;
  }
  const Component = PHOSPHOR_ICON_REGISTRY[name];
  // Design system v3 uses Phosphor duotone uniformly; active state changes color rather than weight.
  const weight = variant === "regular" ? "regular" : "duotone";
  return <Component size={size} color={resolvedColor} weight={weight} />;
}
