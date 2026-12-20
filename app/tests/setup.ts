import React from "react";
import { vi } from "vitest";

(globalThis as unknown as { __DEV__: boolean }).__DEV__ = true;

vi.mock("react-native", () => {
  const createComponent = (name: string) =>
    function MockComponent({ children, ...props }: Record<string, unknown>) {
      const renderedChildren =
        typeof children === "function" ? children({ pressed: false }) : children;
      const cleanProps: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(props)) {
        if (k === "style" || typeof v === "function" || k.startsWith("android_")) continue;
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
          cleanProps[k.toLowerCase()] = v;
        }
      }
      return React.createElement(
        `rn-${name.toLowerCase()}`,
        cleanProps,
        renderedChildren as React.ReactNode,
      );
    };
  return {
    View: createComponent("View"),
    Text: createComponent("Text"),
    Pressable: createComponent("Pressable"),
    ScrollView: createComponent("ScrollView"),
    TextInput: createComponent("TextInput"),
    RefreshControl: createComponent("RefreshControl"),
    Modal: createComponent("Modal"),
    Image: createComponent("Image"),
    Animated: {
      View: createComponent("AnimatedView"),
      Text: createComponent("AnimatedText"),
      Value: class {
        constructor(public v: number) {}
        setValue(value: number) {
          this.v = value;
        }
      },
      spring: () => ({ start: vi.fn(), stop: vi.fn() }),
      timing: () => ({ start: vi.fn(), stop: vi.fn() }),
    },
    StyleSheet: {
      create: <T extends Record<string, unknown>>(styles: T) => styles,
      absoluteFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
      absoluteFillObject: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
      flatten: (s: unknown) => s,
    },
    PixelRatio: { getFontScale: () => 1 },
    useColorScheme: () => "light",
    useWindowDimensions: () => ({ width: 360, height: 800, scale: 2, fontScale: 1 }),
    AccessibilityInfo: {
      announceForAccessibility: vi.fn(),
      setAccessibilityFocus: vi.fn(),
    },
    BackHandler: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
    },
    AppState: {
      addEventListener: vi.fn(() => ({ remove: vi.fn() })),
      currentState: "active",
    },
    findNodeHandle: vi.fn(() => 1),
    Linking: {
      openURL: vi.fn(async () => true),
      openSettings: vi.fn(async () => undefined),
    },
    Platform: {
      OS: "android",
      select: (obj: Record<string, unknown>) => obj.android ?? obj.default,
    },
  };
});

vi.mock("react-native-svg", () => {
  const svgTag = (name: string) =>
    function MockSvg({ children, ...props }: Record<string, unknown>) {
      const cleanProps: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(props)) {
        if (typeof v === "string" || typeof v === "number") {
          cleanProps[k.toLowerCase()] = v;
        }
      }
      return React.createElement(
        `svg-${name.toLowerCase()}`,
        cleanProps,
        children as React.ReactNode,
      );
    };
  return {
    __esModule: true,
    default: svgTag("Svg"),
    Svg: svgTag("Svg"),
    G: svgTag("G"),
    Path: svgTag("Path"),
    Circle: svgTag("Circle"),
    Rect: svgTag("Rect"),
    Line: svgTag("Line"),
    Polyline: svgTag("Polyline"),
    Polygon: svgTag("Polygon"),
    Ellipse: svgTag("Ellipse"),
    Defs: svgTag("Defs"),
    Pattern: svgTag("Pattern"),
  };
});

vi.mock("react-native-maps", () => {
  const mapTag = (name: string) =>
    function MockMap({ children }: Record<string, unknown>) {
      return React.createElement(`map-${name.toLowerCase()}`, null, children as React.ReactNode);
    };
  return {
    __esModule: true,
    default: mapTag("MapView"),
    Marker: mapTag("Marker"),
    Polyline: mapTag("Polyline"),
    Polygon: mapTag("Polygon"),
    Circle: mapTag("Circle"),
    PROVIDER_GOOGLE: "google",
  };
});

vi.mock("@shopify/flash-list", () => ({
  FlashList: function MockFlashList({
    data,
    renderItem,
    ListHeaderComponent,
    ListEmptyComponent,
  }: {
    data: unknown[];
    renderItem: (info: { item: unknown; index: number }) => React.ReactNode;
    ListHeaderComponent?: React.ReactNode;
    ListEmptyComponent?: React.ReactNode;
  }) {
    return React.createElement(
      "rn-flashlist",
      null,
      ListHeaderComponent,
      data.length > 0
        ? data.map((item, index) =>
            React.createElement(React.Fragment, { key: index }, renderItem({ item, index })),
          )
        : ListEmptyComponent,
    );
  },
}));

vi.mock("expo-router", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useLocalSearchParams: () => ({ id: "sh-kashmere-gate" }),
  usePathname: () => "/community",
  useFocusEffect: vi.fn(),
  Redirect: ({ href }: { href: string }) => React.createElement("expo-redirect", { href }),
  Link: ({ children }: { children: React.ReactNode }) => children,
  Stack: Object.assign(({ children }: { children: React.ReactNode }) => children, {
    Screen: () => null,
    Protected: ({ children }: { children: React.ReactNode }) => children,
  }),
  Tabs: Object.assign(({ children }: { children: React.ReactNode }) => children, {
    Screen: () => null,
  }),
}));

vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 20, left: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock("expo-linear-gradient", () => ({
  LinearGradient: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("rn-lineargradient", null, children),
}));

vi.mock("expo-blur", () => ({
  BlurView: ({ children }: { children?: React.ReactNode }) =>
    React.createElement("rn-blurview", null, children),
}));

vi.mock("expo-crypto", () => {
  let seq = 0;
  return {
    randomUUID: () => {
      seq += 1;
      return `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`;
    },
  };
});

vi.mock("expo-screen-capture", () => ({
  usePreventScreenCapture: vi.fn(),
}));

vi.mock("expo-auth-session", () => ({
  useAuthRequest: () => [null, null, vi.fn(async () => ({ type: "dismiss" }))],
  ResponseType: { Code: "code" },
}));

vi.mock("expo-web-browser", () => ({
  maybeCompleteAuthSession: vi.fn(),
  openAuthSessionAsync: vi.fn(async () => ({ type: "dismiss" })),
}));

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined),
}));

vi.mock("expo-location", () => ({
  Accuracy: { Balanced: 1 },
  getForegroundPermissionsAsync: vi.fn(async () => ({ granted: false })),
  requestForegroundPermissionsAsync: vi.fn(async () => ({ granted: false })),
  hasServicesEnabledAsync: vi.fn(async () => false),
  getCurrentPositionAsync: vi.fn(async () => null),
}));

vi.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "en", languageTag: "en-US" }],
}));

vi.mock("@react-native-community/netinfo", () => ({
  default: {
    addEventListener: vi.fn(() => vi.fn()),
  },
}));

vi.mock("@react-native-async-storage/async-storage", () => {
  const store = new Map<string, string>();
  return {
    default: {
      getItem: vi.fn(async (k: string) => store.get(k) ?? null),
      setItem: vi.fn(async (k: string, v: string) => {
        store.set(k, v);
      }),
      removeItem: vi.fn(async (k: string) => {
        store.delete(k);
      }),
    },
  };
});
