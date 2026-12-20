---
version: 3
name: "WinterLink Warm Paper Mobile"
description: >
  A tender, journal-like look for a cold-wave assistance app: cream paper surfaces, ink-warm
  Fraunces serif for anything human, quiet Inter for tracked-out micro-labels, terracotta as the only
  hot color, lavender for calm atmosphere, and watercolor washes instead of photos. Surfaces are flat
  and slightly luminous, separated by tonal shifts and faint warm shadows, never hard borders.
  This file restyles WinterLink only: all screens, copy, buttons and flows stay exactly as they are.
colors:
  primary: "#B64E29"              # terracotta: FAB, active tint, selected pins, glints (non-text use)
  primary-strong: "#963B1E"       # terracotta for TEXT and filled buttons with labels (passes AA contrast)
  on-primary: "#FFFFFF"
  surface: "#FFF8F4"              # paper: page background
  surface-alt: "#FFFFFF"          # warm cream: cards, raised surfaces, sheets
  surface-alt-2: "#FCE5D4"        # paper-2: inset, pressed, disabled
  on-surface: "#211C19"           # ink: headlines, primary content
  on-surface-variant: "#70645D"   # ink-soft: body, secondary text
  on-surface-muted: "#70645D"     # ink-mute (darkened for AA): captions, metadata
  ink-faint: "#9A8E82"            # decorative only (dots, dashed rules). Never for text
  border: "#EDE2DA"             # 15% ink: hairlines, dashed separators
  accent-soft: "#E6B8A2"          # terracotta-soft: glints, quote marks
  atmospheric: "#B4A7CC"          # lavender: calm markers, focus ring, "now" halo (never an action)
  atmospheric-soft: "#D9CFE6"
  semantic-positive: "#9BAE8A"    # sage swatch
  semantic-heavy: "#6E7E8E"       # storm swatch
  semantic-warm: "#A77363"        # clay swatch
  alert: "#B5523B"                # errors / critical (deep clay-red; text + icon only)
  # Readable ink variants for TEXT that sits on tinted pills (swatches above are for dots, icons, washes)
  positive-ink: "#237A50"
  heavy-ink: "#4F5E6D"
  warm-ink: "#8A5546"
  atmospheric-ink: "#66598A"
  # Low-alpha tints (hex8) for pill and banner backgrounds
  tint-primary: "#B64E291A"       # 10%
  tint-neutral: "#70645D14"       # 8%
  tint-atmospheric: "#B4A7CC33"   # 20%
  tint-positive: "#9BAE8A33"      # 20%
  tint-heavy: "#6E7E8E26"         # 15%
  tint-warm: "#A7736326"          # 15%
  tint-alert: "#B5523B1F"         # 12%
  input-fill: "#B4A7CC1A"         # 10% lavender
  nav-fill: "#FFF8F4B8"           # 72% paper (floating tab bar)
  scrim: "#211C1966"              # 40% ink (behind sheets)
  # Illustration palette (inside watercolor imagery ONLY, never UI fills)
  illus-terracotta: "#B64E29"
  illus-sage: "#9BAE8A"
  illus-lavender: "#B4A7CC"
  illus-storm: "#6E7E8E"
  illus-clay: "#A77363"
  illus-paper: "#FFF8F4"
  # Street-map palette (applied to the map style, see "Map" section)
  map-land: "#FFF8F4"
  map-water: "#C9D3DC"
  map-park: "#DCE5D0"
  map-building: "#EBE2D2"
  map-road: "#FFFFFF"
  map-road-casing: "#E3D8C6"
  map-label: "#70645D"
  map-label-halo: "#FFF8F4"
typography:
  display-xl:                     # NEW: hero numeral (beds open, group size)
    fontFamily: Inter
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0em"      # italic in English, regular in Hindi
  display-lg:
    fontFamily: Inter
    fontSize: 34px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0em"
  display-md:
    fontFamily: Inter
    fontSize: 26px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "0em"
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.25
    letterSpacing: "0em"
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  body-numeric:                   # hero-adjacent figures in Fraunces
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "0em"
  data-sm:                        # NEW: distance, ETA, beds, IDs, timestamps (Inter, tabular figures)
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  caption-italic:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"          # italic in English, regular in Hindi
  label-eyebrow:                  # decorative kicker only (never the only carrier of meaning)
    fontFamily: Inter
    fontSize: 10px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  label-meta:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  label-chip:
    fontFamily: Inter
    fontSize: 11px               # was 10px; 11px minimum for anything interactive
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  button:                         # NEW: all button labels
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0em"
  fonts-hi:                       # Devanagari companions (Fraunces and Inter have no Devanagari glyphs)
    serif: "Noto Serif Devanagari"   # takes the Fraunces role
    sans: "Noto Sans Devanagari"     # takes the Inter role
    lineHeightMultiplier: 1.55
    letterSpacing: "0em"
    italic: false
rounded:
  sm: 12px
  md: 16px
  lg: 20px
  xl: 28px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  screen-inset: 20px              # cards sit a half-step inside the gutter
  card-padding: 16px
  card-padding-compact: 16px      # coordinator density
  section-gap: 24px
  touch-min: 48px                 # minimum tap target (hitSlop allowed)
shadows:                          # CSS-like strings; generator emits RN boxShadow object arrays
  card: "0 8px 24px -12px rgba(60,40,30,0.10), 0 2px 6px -2px rgba(60,40,30,0.05)"
  card-soft: "0 10px 30px -14px rgba(90,70,50,0.10)"
  cta: "0 4px 12px -4px rgba(60,40,30,0.18)"
  nav: "0 1px 0 0 rgba(255,255,255,0.6) inset, 0 18px 40px -18px rgba(60,40,30,0.25)"
  icon-button: "0 4px 14px -6px rgba(90,70,50,0.15)"
  ring: "0 0 0 1px rgba(180,167,204,0.35), 0 0 0 6px rgba(180,167,204,0.12), 0 20px 40px -18px rgba(120,100,150,0.35)"
  pin: "0 6px 14px -6px rgba(60,40,30,0.40)"
  sheet: "0 -12px 40px -18px rgba(60,40,30,0.25)"
gradients:
  card-soft: ["#FFFFFF", "#F7F0E2"]          # top to bottom
  atmosphere-terracotta: { at: "top-left", color: "#B64E29", alpha: 0.05 }
  atmosphere-lavender: { at: "bottom-right", color: "#B4A7CC", alpha: 0.06 }
motion:
  fast: 150ms
  base: 220ms
  easing: "ease-out"
  reduce-motion: "replace slides with fades, no parallax or pulses"
icons:
  set: phosphor                  # phosphor-react-native (app), @phosphor-icons/core SVGs (web map markers)
  default_variant: duotone
  active_variant: duotone        # active = color change, not weight change
  default_size: 22px
components:
  card:
    backgroundColor: "{colors.surface-alt}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
    shadow: "{shadows.card}"
  card-soft:
    gradient: "{gradients.card-soft}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
    shadow: "{shadows.card-soft}"
  button-primary:
    backgroundColor: "{colors.primary-strong}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 48px
    paddingX: 24px
    iconSize: 18px
    shadow: "{shadows.cta}"
    pressedBackground: "#8E4426"
    disabledBackground: "{colors.surface-alt-2}"
    disabledText: "{colors.on-surface-muted}"
  button-secondary:
    backgroundColor: "{colors.tint-primary}"
    textColor: "{colors.primary-strong}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    height: 48px
    paddingX: 24px
    iconSize: 18px
    pressedBackground: "#B64E292E"
  button-text:
    backgroundColor: transparent
    textColor: "{colors.primary-strong}"
    typography: "{typography.label-md}"
    paddingX: 0px
    paddingY: 12px
    gap: 4px
    iconSize: 14px
  icon-button:
    backgroundColor: "{colors.surface-alt}"
    size: 44px
    hitSize: 48px
    rounded: "{rounded.full}"
    iconSize: 22px
    shadow: "{shadows.icon-button}"
  input-text:
    backgroundColor: "{colors.input-fill}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    paddingX: 20px
    paddingY: 16px
    focusRing: "{colors.atmospheric}"
  chip:
    backgroundColor: "{colors.tint-neutral}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label-chip}"
    rounded: "{rounded.full}"
    paddingX: 12px
    paddingY: 6px
  chip-active:
    backgroundColor: "{colors.tint-primary}"
    textColor: "{colors.primary-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    paddingX: 16px
    paddingY: 10px
    gap: 8px
  segmented-control:              # language toggle, map/list toggle, role chips, urgency selector
    backgroundColor: "{colors.tint-neutral}"
    rounded: "{rounded.full}"
    padding: 4px
    segment-height: 40px
    active-background: "{colors.surface-alt}"
    active-text: "{colors.primary-strong}"
    inactive-text: "{colors.on-surface-variant}"
    typography: "{typography.label-md}"
  status-pill:
    typography: "{typography.label-chip}"
    rounded: "{rounded.full}"
    paddingX: 10px
    paddingY: 5px
    gap: 6px
    iconSize: 14px                # ALWAYS icon + word
  notice-banner:
    backgroundColor: "{colors.tint-atmospheric}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: 14px
    gap: 10px
    iconSize: 20px
  shelter-card:
    backgroundColor: "{colors.surface-alt}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding-compact}"
    shadow: "{shadows.card}"
    wash-size: 52px
  avatar:
    size: 52px
    rounded: "{rounded.full}"
  avatar-hero:
    size: 168px
    rounded: "{rounded.full}"
    shadow: "{shadows.ring}"
  list-row:
    backgroundColor: transparent
    paddingY: 20px
    gap: 20px
  progress-bar:
    height: 8px
    rounded: "{rounded.full}"
    track: "{colors.tint-neutral}"
    fill: "{colors.primary}"
  stepper-dots:                   # status timeline (horizontal)
    dot-size: 12px
    dot-active-size: 16px
    line: "{colors.border}"
    done: "{colors.primary}"
    current-ring: "{shadows.ring}"
  bottom-sheet:
    backgroundColor: "{colors.surface-alt}"
    rounded-top: "{rounded.xl}"
    shadow: "{shadows.sheet}"
    grabber: { width: 40px, height: 4px, color: "{colors.ink-faint}" }
    scrim: "{colors.scrim}"
  top-app-bar:
    backgroundColor: transparent
    height: 56px
    paddingX: "{spacing.gutter}"
  tab-bar:
    backgroundColor: "{colors.nav-fill}"
    rounded: "{rounded.xl}"
    height: 64px
    paddingX: 12px
    paddingY: 10px
    blur: 18
    shadow: "{shadows.nav}"
    fallbackBackground: "#FFF8F4F2"   # 95% paper where blur is unavailable
  tab-item-active:
    backgroundColor: "{colors.tint-primary}"
    textColor: "{colors.primary-strong}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    paddingX: 16px
    paddingY: 10px
    gap: 8px
  tab-item-inactive:
    backgroundColor: transparent
    textColor: "{colors.on-surface-variant}"
    rounded: "{rounded.full}"
    paddingX: 12px
    paddingY: 10px
    iconSize: 22px
  fab:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: 48px
    rounded: "{rounded.full}"
    iconSize: 20px
    shadow: "{shadows.cta}"
  map-pin:
    size: 40px
    size-selected: 52px
    backgroundColor: "{colors.surface-alt}"
    iconColor: "{colors.primary-strong}"
    rounded: "{rounded.full}"
    shadow: "{shadows.pin}"
  map-control:
    backgroundColor: "{colors.surface-alt}"
    size: 44px
    rounded: "{rounded.full}"
    shadow: "{shadows.icon-button}"
  empty-state:
    wash-size: 120px
    titleTypography: "{typography.headline-md}"
    bodyTypography: "{typography.body-md}"
---

# WinterLink: Warm Paper Watercolor Mobile

## 0. How this file works with the rest of the project

This is **design.md v3**. It replaces v1 (Editorial Grid Mono) and the v2 color/shape proposals in `TASKS_V2.md`.

| Rule | Detail |
|---|---|
| **Restyle only** | Every screen, string, button, route and flow stays the same. Only the look changes. If a screen has a button called "Open community workspace", it keeps that label and function |
| **Source of truth** | The YAML front matter above. `npm run tokens:check` and the token generator (task `UI-1` in `TASKS_FIXES.md`) read it. Never hard-code a hex, radius, shadow or font in a component |
| **Safety rules still win** | Truthful status wording, icon + word for every status (color never carries meaning alone), visible prototype disclaimer, explicit location consent, ≥ 48 dp touch targets (see §10) |
| **Task link** | `TASKS_FIXES.md` Track UI implements this file. Section numbers below are referenced there |

### What changed from v1 / v2

| Area | Before | Now |
|---|---|---|
| Fonts | Instrument Sans + JetBrains Mono | **Fraunces** (serif) + **Inter** (labels, data). Hindi: Noto Serif/Sans Devanagari |
| Accent | red `#E30613` (+ navy/ice theme proposal) | terracotta `#B64E29` (`#963B1E` for text and labeled buttons) |
| Surfaces | white cards, black or soft borders | cream cards on paper, tonal shift + warm soft shadow, no hard borders |
| Shape | square (v1) / rounded proposal (v2) | 20 px cards, 28 px nav and sheets, **fully pill-rounded** interactive items |
| Icons | Solar | Phosphor **duotone** |
| Imagery | none / constructivist | **watercolor washes** (abstract, no photos) |
| Map | Google Maps look | warm paper **street map** (see §8) |

---

## 1. Overview

**Tender, calm, reassuring.** WinterLink is used by people who are cold, stressed and often on a cheap phone. The paper-and-ink look lowers the temperature of the screen: generous whitespace, soft serif voice, one warm accent that says "tap here", and watercolor instead of alarming imagery.

It must never feel cute or flimsy. Serious moments (consent, closures, errors) use the same calm voice with clear icons and plain words.

Mood: *a warm blanket and a kept notebook*, not *a dashboard*. Coordinator screens use the same language at higher density.

---

## 2. Colors

### 2.1 Roles (keep boundaries strict)
- **Paper chrome:** `surface` (page), `surface-alt` (raised cards, sheets, floating nav), `surface-alt-2` (inset, pressed, disabled).
- **Ink:** `on-surface` (headlines), `on-surface-variant` (body), `on-surface-muted` (captions, metadata). `ink-faint` is for dots and dashed lines only, never text.
- **Brand:** `primary` terracotta is the only hot color. Use `primary-strong` whenever it is **text** or a **button with a label**.
- **Atmospheric:** `atmospheric` lavender marks calm/"now" things (focus ring, current-location halo, the info banner). It is never an action color.
- **Swatches (sage, storm, clay):** categorical moods. They tint pills and dots. For text on a tint use the matching `*-ink` color.
- **Illustration palette (`illus-*`):** only inside watercolor images.
- **Alert:** `alert` for error and critical states, as **icon + text**, with `tint-alert` behind. Never a filled red button.

Page background carries two faint radial glows (terracotta 5% top-left, lavender 6% bottom-right) through the `PaperBackground` component. Atmosphere, not branding.

### 2.2 Accessibility adjustments to the original palette
The original design values fail AA contrast for small text. We keep the brand colors and add readable variants (ratios are approximate, verified by the contrast script in `UI-9`):

| Use | Token | On | Ratio |
|---|---|---|---|
| Button label (white on filled) | `on-primary` on `primary-strong` | | ≈ 5.3 : 1 |
| Terracotta text/links | `primary-strong` | `surface-alt` | ≈ 4.9 : 1 |
| White on raw `primary` | | | ≈ 3.6 : 1, so only for icon-only FAB (graphics need 3 : 1) |
| Caption text | `on-surface-muted` `#70645D` | `surface` | ≈ 4.7 : 1 |
| Old muted ink `#9A8E82` | now `ink-faint` | | ≈ 2.8 : 1, **decorative only** |
| Pill text | `positive-ink`, `heavy-ink`, `warm-ink`, `atmospheric-ink` | their tints over cream | ≈ 4.4 – 5.4 : 1 |

### 2.3 WinterLink status mapping (icon + word always)
Same statuses and wording as before; only the styling is new.

| State | Icon (Phosphor) | Tint | Text color |
|---|---|---|---|
| Waiting to be checked (PENDING_VERIFICATION) | `hourglass` | `tint-atmospheric` | `atmospheric-ink` |
| Verified | `check-circle` | `tint-heavy` | `heavy-ink` |
| Reserved | `house-line` | `tint-positive` | `positive-ink` |
| Picked up | `bus` | `tint-heavy` | `heavy-ink` |
| Admitted / safe | `shield-check` | `tint-positive` | `positive-ink` |
| Cancelled | `x-circle` | `tint-neutral` | `on-surface-variant` |
| Needs review | `warning` | `tint-warm` | `warm-ink` |
| Shelter open | `house-line` | `tint-positive` | `positive-ink` |
| Shelter closed | `lock-key` | `tint-warm` + dashed border | `warm-ink` |
| Error / critical | `warning-circle` | `tint-alert` | `alert` |
| Urgency LOW / MEDIUM / HIGH / CRITICAL | `arrow-down`, `minus`, `arrow-up`, `warning-circle` | neutral / atmospheric / warm / alert | matching ink |

---

## 3. Typography

Two families, strictly separated. Weights stay 300 to 500 for Fraunces (never 600+) and 500 to 600 for Inter.

- **Fraunces** carries everything human: titles, body, hero numerals, asides. **Italic is reserved for emotional moments** (hero numeral, the greeting aside, empty-state line). Default is Roman.
- **Inter** carries micro-typography: eyebrows, tab labels, chips, button labels, measurements. **Never Inter at ≥ 16 px.**
- **Data (distance, ETA, beds, IDs, timestamps)** uses `data-sm` (Inter 500) with tabular figures (`fontVariant: ['tabular-nums']`) so numbers line up.

| Token | Role in WinterLink |
|---|---|
| `display-xl` | Hero numeral: beds open nearby, group size on a responder task |
| `display-lg` | One-word emotional moments (status title on My Status) |
| `display-md` | Screen title |
| `headline-md` | Section titles, shelter name in a sheet |
| `body-lg` / `body-md` | Sentences, notices, explanations |
| `caption-italic` | Gentle asides, "updated 2 min ago" |
| `label-eyebrow` | Decorative kicker above a title (never the only text conveying something) |
| `label-md` / `label-chip` / `button` | Tabs, chips, pills, buttons |

### 3.1 Hindi rules (language toggle is a core feature)
Fraunces and Inter have **no Devanagari glyphs**. When the language is Hindi:
- Serif role → **Noto Serif Devanagari**, sans role → **Noto Sans Devanagari**.
- **No italics** (Devanagari has no true italic; slanted text looks broken). Italic roles become Regular with the same color and size.
- **No letter-spacing** and no uppercase: tracked-out eyebrows become plain small labels (still `on-surface-muted`).
- Line height multiplier **1.55** so vowel marks (matras) never clip.
- Numbers stay Latin digits in Inter tabular figures.
- Re-test every tab label and button at 360 dp and 320 dp width; Hindi strings can be longer.

### 3.2 Sizes that matter on cheap phones
- Anything a person must read or tap ≥ 12 px (chips 11 px minimum). 10 px eyebrows are decorative.
- Support system font scale up to 1.3: hero numerals use `maxFontSizeMultiplier = 1.0`, body 1.5, chrome 1.3.

---

## 4. Spacing & layout

Airy, unhurried. Density has two modes:

| Mode | Where | Card padding | Notes |
|---|---|---|---|
| **Comfortable** | Community, Responder, Role screen | 24 (`card-padding`) | Screen gutter 28, cards inset 20, 40 between sections |
| **Compact** | Coordinator, Lab | 16 (`card-padding-compact`) | Same look, tighter gaps (24 between sections) |

- Warm-air gaps replace dividers. When a divider is needed inside a card use a **dashed** line (8 on / 8 off, 1 px, `border` color), drawn with SVG (`borderStyle: 'dashed'` is unreliable per side on Android).
- Respect Android system bars: use safe-area insets; the floating tab bar sits at `insets.bottom + 12`.
- Lists inside scroll views must leave bottom padding for the floating tab bar (≈ 96).

---

## 5. Elevation & depth

Depth is warmth and softness, not contrast. **Never a hard 1 px border on a card** and never a cool/blue shadow.

| Surface | Treatment |
|---|---|
| Flat default | `surface-alt` on `surface`, no shadow |
| Raised card | `shadows.card` (inset highlight + two warm soft drops) |
| Hero card | `card-soft` gradient + `shadows.card-soft` |
| Floating nav | blurred 72% paper + `shadows.nav` |
| Primary button | `shadows.cta` (warm terracotta glow) |
| Bottom sheet | `shadows.sheet` + `scrim` behind |
| Focal element (selected shelter, current location) | `shadows.ring` triple halo (lavender) |

**Implementation (React Native):** React Native 0.76+ with the New Architecture supports a `boxShadow` style (including `inset` and multiple shadows) on both platforms. The token generator converts the CSS-like strings in this file to the object-array form. Verify on your phone; if a device ignores it, fall back to a single `elevation: 2` with no color (Android only) via the `EXPO_PUBLIC_LOW_FX=true` flag. Gradients use `expo-linear-gradient`; blur uses `expo-blur` (on Android, if blur isn't supported or is slow, use `fallbackBackground`).

---

## 6. Shapes

Roundness is universal but moderate.

| Token | Value | Used for |
|---|---|---|
| `sm` | 12 | small inline accents |
| `md` | 18 | inputs, banners, inset wells |
| `lg` | 20 | **every card** |
| `xl` | 28 | floating tab bar, bottom sheets (top corners), containers of containers |
| `full` | pill | every button, chip, pill, avatar, pin, toggle |

Rule of thumb: **interactive = pill; content = 20; whole-UI wrapper = 28.**

---

## 7. Components (React Native recipes)

> The old HTML/Tailwind recipes in the source design map directly. Below are the RN equivalents. Tokens come from `@/theme/tokens`.

### 7.1 Card
```tsx
export function Card({ soft, children, style }: CardProps) {
  const content = <View style={[styles.card, style]}>{children}</View>;
  return soft ? (
    <LinearGradient colors={gradient.cardSoft} style={[styles.card, styles.soft, style]}>
      {children}
    </LinearGradient>
  ) : content;
}
const styles = StyleSheet.create({
  card: { backgroundColor: color.surfaceAlt, borderRadius: radius.lg, padding: space.cardPadding, boxShadow: shadow.card },
  soft: { backgroundColor: undefined, boxShadow: shadow.cardSoft },
});
```
Eyebrow → title → content, in that order, inside cards (`label-eyebrow` on top).

### 7.2 Buttons
- **Primary** (`button-primary`): pill, 48 high, `primary-strong` fill, white `button` label, optional 18 px duotone icon left, `shadows.cta`. **One per screen** (the hottest action). Pressed = `#8E4426`. Disabled = `surface-alt-2` fill + `on-surface-muted` text, no shadow.
- **Secondary** (`button-secondary`): pill, 48 high, `tint-primary` fill, `primary-strong` label. Used for "Report someone", "Dev panel", "Sign in" (disabled state is the same paper-2 style).
- **Text** (`button-text`): `primary-strong` label + small arrow, 48 dp hit area via padding.
- **Icon button** (`icon-button`): 44 visual, 48 hit, cream circle, `shadows.icon-button`.
- Pressed feedback: slight darken + scale 0.98 over 150 ms. No Android ripple rectangle.
- Every button wraps its handler in the `guard()` helper (see `TASKS_FIXES.md` C3) so an error shows a toast instead of closing the app.

### 7.3 Segmented control (language toggle, role chips, map/list, urgency)
Track = `tint-neutral` pill with 4 px padding; the active segment is a `surface-alt` pill with `primary-strong` text and `shadows.icon-button`; inactive text `on-surface-variant`. Minimum segment height 40 (hit area 48). The language toggle reads `EN | हिं` in both languages.

### 7.4 Status pill
`tint-*` background, 14 px duotone icon + word in `label-chip` using the matching `*-ink` color (see §2.3). Never color-only.

### 7.5 Notice banner
`tint-atmospheric` (info, and the prototype disclaimer), `tint-warm` (stale/needs review), `tint-alert` (error). Icon + text, `md` radius, no border. The prototype disclaimer keeps its text and stays visible.

### 7.6 Shelter card
Row: 52 px watercolor wash (circle) · name (`headline-md` or `body-lg` Fraunces) with status pill · metadata line in `data-sm` (distance · beds · updated). Raised card, `lg` radius. Tap target is the whole card.
The wash color is picked deterministically from the shelter id (decoration only; status is shown by the pill).

### 7.7 Inputs
`input-fill` lavender 10% fill, `md` radius, Fraunces body text. Placeholders are italic in English only. Focus = 2 px lavender ring (`atmospheric`). Errors = `alert` helper text with icon below.

### 7.8 Status timeline
Horizontal **dot stepper**: 5 dots joined by a dashed line; done = filled `primary`, current = larger dot with `shadows.ring`, upcoming = outlined `ink-faint`. Only the current step shows its label (all steps are in the accessibility label). For the coordinator's longer histories use the **timeline-thread list row** (avatar column with a 1 px `border` line running through it).

### 7.9 Bottom sheet
`surface-alt`, top corners `xl`, 40×4 grabber pill, `shadows.sheet`, `scrim` behind. Slides up 220 ms ease-out (fade only with reduce-motion). Confirmation sheets have exactly one primary and one text-cancel.

### 7.10 Tab bar (floating, blurred)
Floating pill container (`xl`), 12 px above the bottom inset. Active tab = icon + label in a `tint-primary` pill with `primary-strong`; inactive = icon only (`on-surface-variant`) but **every tab keeps an accessibility label**. If the app has 4 tabs (coordinator) show icon + label only on the active one; labels may shorten in Hindi. A FAB is optional and only if the screen already has one.

### 7.11 Top app bar
Transparent, 56 high, gutter 28. Left: eyebrow date/kicker + `display-md` title (same text as today). Right: icon button(s) and the language segmented control.

### 7.12 Empty / error / loading
- Empty: 120 px watercolor wash + `headline-md` line + one `button-secondary` (same text as today).
- Loading: paper-2 blocks with a slow 1.6 s opacity pulse (no shimmer sweep); reduce-motion = static.
- Error: banner or card with `warning-circle` and the existing message + retry.

---

## 8. Map (street map restyle)

The map becomes a **warm paper street map** so it belongs to the same page. The base is an OpenStreetMap-based street style, repainted with `map-*` colors at runtime (see `TASKS_FIXES.md` Track MAP).

### 8.1 Basemap
| Feature | Color token |
|---|---|
| Land / background | `map-land` |
| Water | `map-water` |
| Parks / green | `map-park` |
| Buildings | `map-building` |
| Roads | `map-road` with `map-road-casing` outline |
| Labels | `map-label` with `map-label-halo` (paper) |

Keep POI clutter off; keep street names readable. Saturation stays low so pins and routes lead.

### 8.2 Pins and layers
| Item | Look |
|---|---|
| Shelter pin | 40 px cream circle (`map-pin`), terracotta duotone `house-line` icon, `shadows.pin` |
| Selected shelter | 52 px, `primary` fill, white icon, lavender `shadows.ring` halo |
| Closed shelter | cream circle, `warm-ink` `lock-key` icon, dashed outline |
| Team | cream circle, `heavy-ink` `bus` icon |
| Request (coordinator, coarse only) | small `tint-warm` circle with count/people icon |
| Pickup / destination | pickup = terracotta, destination = cream with `house-line` |
| Cluster | cream circle, Fraunces count, 44 px |
| Current location | lavender dot (`atmospheric`) + soft lavender accuracy circle (`tint-atmospheric`) |
| Route (real geometry) | solid 3 px `primary-strong`, round caps |
| Estimate | dashed 2.5 px `on-surface-variant` (dash 2/2) |
| Demand grid (heat) | `primary` at 10 / 22 / 38 / 55% opacity, rounded-corner-free cells, labelled "synthetic" |

### 8.3 Map chrome
- **Floating controls** (top right): zoom in/out, locate me, recenter, as stacked `map-control` circles.
- **Top overlay** (same elements as today): list/map segmented control and filter chips, floating on a faint paper gradient.
- **Selection card:** a floating cream card at the bottom (above the tab bar) with the shelter's name, status pill, distance and beds, and the same buttons as today. It replaces any heavy full-screen sheet on the map.
- **Attribution:** small `caption` text bottom-left (required by the map data licenses). Never hidden.
- **States:** loading = paper tone; error = notice banner + automatic list fallback; offline = notice banner.

---

## 9. Iconography

**Phosphor duotone** everywhere (`phosphor-react-native` in the app; `@phosphor-icons/core` SVG files for web map markers). Active state = color change (`primary-strong` or `atmospheric-ink`), not a different weight. Sizes: 22 px chrome, 18–20 px inside buttons, 14 px inside pills, 12 px beside text.

| Meaning | Phosphor name (RN component) |
|---|---|
| Shelter | `house-line` (`HouseLine`) |
| Beds | `bed` (`Bed`) |
| Family | `users-three` (`UsersThree`) |
| Accessibility | `wheelchair` (`Wheelchair`) |
| Pin / location | `map-pin` (`MapPin`) |
| My location | `crosshair` (`Crosshair`) |
| Request assistance | `hand-heart` (`HandHeart`) |
| Report someone | `eye` (`Eye`) |
| Verification queue | `list-checks` (`ListChecks`) |
| Plan / optimize | `path` (`Path`) |
| Team / vehicle | `bus` (`Bus`) |
| Closure | `lock-key` (`LockKey`) |
| Refresh / stale | `arrows-clockwise` (`ArrowsClockwise`) |
| Offline | `wifi-slash` (`WifiSlash`) |
| Simulation / dev | `flask` (`Flask`) |
| Warning / error | `warning` / `warning-circle` |
| Waiting | `hourglass` |
| Verified | `check-circle` |
| Safe | `shield-check` |
| Cancel | `x-circle` |
| Info | `info` |
| Language | `translate` |
| Filter | `funnel` |
| Map toggle | `map-trifold` |
| Back / forward | `caret-left` / `arrow-right` |

Phosphor "regular" has no suffix in Iconify names (`ph:house-line`), duotone ends in `-duotone` (`ph:house-line-duotone`).

---

## 10. Imagery: watercolor washes

Imagery is **abstract watercolor on cream paper**: no photos, no characters, no 3D.

### 10.1 Where it appears in WinterLink
| Place | Asset |
|---|---|
| Shelter card leading circle (52 px) | one of 6 circular washes, picked by shelter id |
| Hero card behind the beds number | soft wide ribbon wash at 90% opacity, edge-faded |
| Empty states | 120 px circular wash |
| Role screen header | small circular wash behind the brand glyph |
| My Status top | circular wash (hero avatar with `shadows.ring`) |

### 10.2 Asset list (WebP, ≤ 40 KB each)
`wash-terracotta`, `wash-sage`, `wash-lavender`, `wash-storm`, `wash-clay`, `wash-paper-blend` (512×512), `ribbon-sunrise`, `ribbon-dusk` (1200×320). Stored in `assets/watercolor/`.

### 10.3 Style recipe (for generating or painting)
> A traditional watercolor painting of [calm / shelter / warmth / evening] on warm cream paper with visible paper grain. Single-pigment wash or 2 to 3 muted pigments blending softly, natural watercolor edges with subtle darker edge-blooms, internal pigment mottling, no outlines, no digital gradients. Pigments: terracotta, sage, dusty lavender, slate blue, clay. Subject fills 65 to 75% of the canvas, centered, with generous cream margin. NOT photographic, NOT 3D, NOT vector, NOT cartoon, NOT bright.

### 10.4 Rules
Circular crop with `borderRadius: full`, no border, no inner padding. Ribbons are masked to fade at the left and right edges. Washes carry no meaning on their own and have empty accessibility labels (decorative).

---

## 11. Screen recipes (content and buttons unchanged)

> These describe how to **dress** the screens that already exist. Do not add or remove elements.

### 11.1 Role / sign-in screen
Top bar: brand glyph in a cream icon-button circle, wordmark title, language segmented control on the right. Disclaimer = `notice-banner` (lavender tint). Kicker line (if kept) = `label-eyebrow`. Title = `display-md`. The "Mode" and "Active role" cells = two inset cards (`surface-alt-2`, `md` radius) with an eyebrow label over a Fraunces value. Role chips = segmented control (active = `chip-active` look). "Open … workspace" = `button-primary` with a duotone icon. The Cognito block = eyebrow heading, info `notice-banner`, disabled `button-secondary`. "Dev panel & design gallery" = `button-secondary` with the `flask` icon.

### 11.2 Community
- **Home:** top bar (kicker + title), disclaimer banner, **hero `card-soft`** with the `display-xl` numeral (italic) and caption, the two existing actions side by side (`button-primary` and `button-secondary`), filter chips, list/map segmented control, then shelter cards. Floating tab bar.
- **Shelter map:** full-bleed map (§8) with floating controls and the selection card.
- **Shelter detail:** hero wash + name (`display-md`), data in a `card` using `data-sm` rows separated by dashed lines, the same buttons.
- **Location confirm:** map (rounded `lg` card, not full-bleed) with a terracotta draggable pin, accuracy as `data-sm`, the consent block in a `card` (left-aligned body), the checkbox as a rounded square (`sm`) that fills `primary` with a white check, primary button disabled (paper-2) until checked.
- **Request / report form:** steps and fields exactly as today, with `input-text`, rounded steppers (pill `−`/`+` icon buttons with Fraunces numeral), requirement chips (`chip` → `chip-active`).
- **My Status:** hero avatar-style wash with `shadows.ring`, status title `display-lg` (italic in English) + one sentence, dot stepper, details in `card`, refresh as `button-text`.

### 11.3 Coordinator (compact density)
Same four tabs; list rows use the **timeline-thread** pattern in the queue; urgency selector = segmented control; plan assignments = cards with dashed borders while `PROPOSED` and solid cream when committed; stale-plan banner = `tint-warm` notice; closure confirmation sheet with one primary and a text cancel; shelter capacity = `progress-bar` plus text.

### 11.4 Responder
Next-job card = `card-soft` with `display-xl` group size; details rows in `data-sm`; one `button-primary` for the next action; confirmation sheet; location-sharing row = segmented ON/OFF with a lavender "sharing" dot.

### 11.5 Resilience Lab / dev screens
A persistent "Simulation" strip (`tint-atmospheric` pill under the app bar). Controls = segmented control with icons. Comparison table = a `card` with dashed row separators; the better value gets a `tint-positive` pill (icon + value).

---

## 12. Motion
Short and soft: 150 ms for presses, 220 ms for sheets and fades, `ease-out`. No bouncing, no parallax. With "reduce motion" on: fades only, no pulses. Playback progress in the Lab may animate position.

---

## 13. Accessibility checklist
- [ ] Contrast script (task `UI-9`) passes for all text/background pairs in §2.2 and the tinted pills.
- [ ] Every status/urgency/capacity shows icon + word.
- [ ] Touch targets ≥ 48 dp (hitSlop on 44 px icon buttons and 40 px segments).
- [ ] Text ≥ 12 px (chips 11 px) except decorative eyebrows.
- [ ] TalkBack labels on all controls; sheets move focus to their title (`focusForScreenReader`).
- [ ] Hindi: Devanagari fonts, no italics, no tracking, line height 1.55; no clipped matras at font scale 1.3.
- [ ] Reduce-motion respected.
- [ ] Map has a list alternative.

## 14. Do's and Don'ts

### Do
- Use Fraunces for human text, Inter for micro-labels and data; italic only for the emotional moment (English only).
- Keep **one** `button-primary` per screen; use `primary-strong` for text and labeled buttons.
- Use warm shadows and the inset highlight; use tonal shifts instead of borders.
- Pair color with an icon and a word every time.
- Use dashed separators inside cards; leave generous space.
- Use watercolor washes for decoration; keep the pigments out of UI fills.

### Don't
- Don't use hard 1 px borders on cards, or cool/blue shadows.
- Don't use lavender as an action color, or terracotta as body text color (`primary-strong` only).
- Don't use `ink-faint` for text.
- Don't use Fraunces at 600+ or Inter at 16 px and above.
- Don't render photos, characters, 3D or vector flat art.
- Don't add hex/rgba literals, raw radii or raw shadows in components (lint blocks it).
- Don't change labels, flows or screens while restyling.

## 15. Per-PR conformance checklist
- [ ] Only tokens used (colors, radius, spacing, shadows, fonts).
- [ ] Looks right in English **and** Hindi (screenshots attached).
- [ ] One primary button, correct pills, no color-only meaning.
- [ ] Safe areas and the floating tab bar don't overlap content.
- [ ] Works with `EXPO_PUBLIC_LOW_FX=true` (no blur/gradient/shadow dependency).
- [ ] Buttons use the guarded handler; no new crash surface.