const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const i18nextPlugin = require("eslint-plugin-i18next");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/**",
      ".expo/**",
      "web-build/**",
      "public/**",
      "src/api/types.ts",
      "assets/icons/solar/**",
    ],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/theme/**",
      "src/features/map/mapStyles.ts",
      "src/features/map/winterMapStyle.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
          message: "Use design tokens from @/theme/tokens instead of raw hex color literals.",
        },
        {
          selector:
            "Property[key.name=/^(borderRadius|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius)$/][value.type='Literal'][value.value!=0]",
          message: "Use radius.* tokens from @/theme/tokens instead of raw borderRadius numbers.",
        },
        {
          selector:
            "Property[key.name=/^(shadowColor|shadowOffset|shadowOpacity|shadowRadius|elevation|textShadowColor|textShadowOffset|textShadowRadius)$/]",
          message: "Shadows and elevations are prohibited by design.md.",
        },
        {
          selector: "Property[key.name=/^(fontWeight|fontFamily)$/]",
          message: "Use @/theme/typography variants instead of raw fontWeight/fontFamily literals.",
        },
        {
          selector: "JSXAttribute[name.name='android_ripple']",
          message: "android_ripple is banned by design.md; use pressed-state inversion.",
        },
        {
          selector: "Property[key.name='android_ripple']",
          message: "android_ripple is banned by design.md; use pressed-state inversion.",
        },
        {
          selector: "CallExpression[callee.object.name='console'][callee.property.name='log']",
          message:
            "console.log is forbidden in src/ to prevent leaking sensitive coordinates or payloads.",
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.native.{ts,tsx}", "src/**/*.web.{ts,tsx}", "src/lib/a11y.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@maplibre/maplibre-react-native",
              allowTypeImports: true,
              message:
                "@maplibre/maplibre-react-native is native-only. Import it only in *.native.tsx files (see tasks.md).",
            },
            {
              name: "expo-screen-capture",
              allowTypeImports: true,
              message:
                "expo-screen-capture is native-only. Import it only in *.native.ts(x) files.",
            },
            {
              name: "maplibre-gl",
              allowTypeImports: true,
              message: "maplibre-gl is web-only. Import it only in *.web.ts(x) files.",
            },
            {
              name: "react-native",
              importNames: ["findNodeHandle"],
              message: 'Use focusForScreenReader from "@/lib/a11y" (web-safe).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.web.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@maplibre/maplibre-react-native",
              allowTypeImports: true,
              message:
                "@maplibre/maplibre-react-native is native-only. Import it only in *.native.tsx files (see tasks.md).",
            },
            {
              name: "expo-screen-capture",
              allowTypeImports: true,
              message:
                "expo-screen-capture is native-only. Import it only in *.native.ts(x) files.",
            },
            {
              name: "react-native",
              importNames: ["findNodeHandle"],
              message: 'Use focusForScreenReader from "@/lib/a11y" (web-safe).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.native.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "maplibre-gl",
              allowTypeImports: true,
              message: "maplibre-gl is web-only. Import it only in *.web.ts(x) files.",
            },
            {
              name: "react-native",
              importNames: ["findNodeHandle"],
              message: 'Use focusForScreenReader from "@/lib/a11y" (web-safe).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/lib/a11y.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@maplibre/maplibre-react-native",
              allowTypeImports: true,
              message:
                "@maplibre/maplibre-react-native is native-only. Import it only in *.native.tsx files (see tasks.md).",
            },
            {
              name: "expo-screen-capture",
              allowTypeImports: true,
              message:
                "expo-screen-capture is native-only. Import it only in *.native.ts(x) files.",
            },
            {
              name: "maplibre-gl",
              allowTypeImports: true,
              message: "maplibre-gl is web-only. Import it only in *.web.ts(x) files.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}"],
    ignores: [
      "src/features/lab/**",
      "src/features/responder/useSimulatedVehicle.ts",
      "src/components/ui/Button.tsx",
      "src/components/ui/NavigationChrome.tsx",
      "src/components/ui/HeroNumeral.tsx",
      "src/components/ui/PaperBackground.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native",
              importNames: ["Animated", "LayoutAnimation"],
              message: "Use shared, reduced-motion-aware controls for native animations.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/features/lab/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/coordinator/mutations*", "**/features/coordinator/mutations*"],
              message: "Resilience Lab must never import operational coordinator mutations (H1).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/i18n/**",
      "src/mocks/**",
      "src/testing/**",
      "src/theme/**",
      "src/config/**",
      "src/api/client.ts",
      "src/api/idempotency.ts",
      "src/auth/roleRouting.ts",
      "src/auth/session.ts",
      "src/state/**",
      "src/lib/**",
      "src/query/**",
      "src/location/**",
      "src/features/community/shelterFilters.ts",
      "src/features/community/validation.ts",
      "src/features/coordinator/mutations.ts",
      "src/features/lab/playbackReducer.ts",
      "src/features/offline/**",
      "src/features/responder/useScreenCaptureGuard*",
      "src/features/responder/useSimulatedVehicle.ts",
      "src/features/map/geo.ts",
      "src/features/map/mapStyles.ts",
      "src/features/map/winterMapStyle.ts",
      "src/features/map/mapConfig.ts",
      "src/features/map/webDomMarkers.ts",
      "src/features/map/useClusteredPoints.ts",
    ],
    plugins: {
      i18next: i18nextPlugin,
    },
    rules: {
      "i18next/no-literal-string": [
        "error",
        {
          mode: "all",
          "jsx-attributes": {
            exclude: [
              "testID",
              "name",
              "icon",
              "iconVariant",
              "variant",
              "tone",
              "colorToken",
              "pillTone",
              "snap",
              "mode",
              "kind",
              "align",
              "accessibilityRole",
              "accessibilityLiveRegion",
              "keyboardType",
              "animationType",
              "importantForAccessibility",
              "resizeMode",
              "tint",
              "status",
              "urgency",
              "role",
              "routeSource",
              "id",
              "href",
              "rel",
              "as",
              "patternUnits",
              "patternTransform",
              "fill",
              "fillColor",
              "leadingIcon",
              "updatedAt",
              "requestId",
              "severity",
              "refId",
            ],
          },
          "object-properties": {
            exclude: [
              "id",
              "key",
              "value",
              "icon",
              "variant",
              "kind",
              "status",
              "bannerVariant",
              "animation",
              "style",
              "grant_type",
              "prompt",
              "fontFamily",
              "leadingIcon",
              "requestId",
              "severity",
            ],
          },
          callees: {
            exclude: [
              "t",
              "i18n.t",
              "useQuery",
              "useState",
              "queryKeys.*",
              "TEST_IDS.*",
              "router.*",
              "console.*",
              "StyleSheet.create",
              "formatLocalTime",
              "formatRelative",
              "formatDistance",
              "formatEta",
              "describeAppError",
              "mapErrorToAppError",
              "Linking.openURL",
              "maplibregl.setWorkerUrl",
              "getTypographyStyle",
              "getElevationStyle",
              "guardPressHandler",
              "pickWashVariant",
              "BackHandler.addEventListener",
              "Linking.addEventListener",
              "includes",
              "replace",
              "setStatus",
              "setGpsState",
              "setPinSource",
              "applyScenarioPreset",
              "shelterToPublic",
              "useAuthRequest",
              "setOnboardingStep",
              "skipStep",
              "reset",
            ],
          },
          words: {
            exclude: [
              "^[0-9,./:\\s·→\\-+×()%]+$",
              "^/",
              "^https?://",
              "^[A-Z0-9_-]+$",
              "^--.*",
              "^(en|hi|on|off|dark|light|transparent|regular|duotone|navy|muted|loading|ready|error|synthetic|route|estimate|cpsat|greedy|available|locating|manual|denied|unknown|invalid|unauthenticated|forbidden|conflict|rateLimited|unavailable|network|signed-in|signed-out|unconfigured|default|string|bodyMd|displayXl|normal|none|index|map|plan|shelters|request|my-status|me|url|WINTERLINK|WinterLink|EN|हिं|हिन्दी|English|Switch to Hindi|winterlink\\.refresh|/oauth2/authorize|/oauth2/token|/logout\\?|openid|winterlink/api|v[0-9]+(\\.[0-9]+)*|msg\\.faq(Help|Location|Waiting|Reserved))$",
              "^(home-2|hand-heart|checklist-minimalistic|routing-2|shield-check|user|users-group-rounded|eye|bus|map-point|test-tube|ring|pin|card|cardSoft|sheet|nav|iconButton|terracotta|sage|lavender|storm|clay|paper-blend|sunrise|dusk)$",
            ],
          },
        },
      ],
    },
  },
]);
