---
name: Espresso Workspace
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c4c9ac'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#8e9379'
  outline-variant: '#444933'
  surface-tint: '#abd600'
  primary: '#ffffff'
  on-primary: '#283500'
  primary-container: '#c3f400'
  on-primary-container: '#556d00'
  inverse-primary: '#506600'
  secondary: '#c8c6c5'
  on-secondary: '#313030'
  secondary-container: '#474746'
  on-secondary-container: '#b7b5b4'
  tertiary: '#ffffff'
  on-tertiary: '#303030'
  tertiary-container: '#e4e2e1'
  on-tertiary-container: '#656464'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c3f400'
  primary-fixed-dim: '#abd600'
  on-primary-fixed: '#161e00'
  on-primary-fixed-variant: '#3c4d00'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#e4e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1b1c1c'
  on-tertiary-fixed-variant: '#474746'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  unit: 8px
  sidebar-width: 280px
  floating-margin: 24px
  container-padding: 32px
  gutter: 24px
  stack-gap: 12px
---

## Brand & Style

This design system is built for a high-performance productivity environment that balances technical precision with a welcoming, "friendly" interface. The brand personality is energetic, modern, and focused, utilizing a **Neo-Minimalist** style. It leans into high-contrast aesthetics and deep spatial depth.

The UI evokes an emotional response of clarity and optimism. By pairing a deep, charcoal-black background with a high-visibility neon primary color, the design system creates a focused "dark room" effect where content feels illuminated and prioritized. The use of extreme rounding softens the digital workspace, making the tool feel approachable and organic rather than rigid or institutional.

## Colors

The color palette is anchored by a dark-mode-first philosophy. The primary "Neon Lime" (#ccff00) serves as the sole source of energy and action within the UI, used sparingly for critical feedback and active states to maintain visual harmony.

- **Background (Neutral):** A deep, saturated charcoal (#0a0a0a) serves as the base layer.
- **Surface (Secondary/Tertiary):** Elevated containers use subtle gradients or solid fills of #1a1a1a and #262626 to create depth without relying on traditional borders.
- **Foreground:** Pure white (#ffffff) is reserved for primary body text, while mid-gray (#a1a1a1) is used for secondary metadata to reduce eye strain.
- **Active State:** The primary color (#ccff00) is always paired with dark text (#0a0a0a) for maximum legibility and "vibrancy."

## Typography

The typography system utilizes **Plus Jakarta Sans** for its friendly, open counters and modern geometric structure. It provides a "soft" feel that complements the heavily rounded UI components.

Hierarchies are established through significant scale differences rather than heavy weights alone. Body text is kept airy with a generous 1.5x line-height ratio to ensure readability against the dark background. Display and Headline styles use tighter letter spacing to create a more "editorial" and sophisticated look for document titles and section headers.

## Layout & Spacing

This design system uses a **Floating Fluid Grid**. The core layout philosophy relies on "disconnected" containers that hover over the base background layer.

- **Floating Sidebar:** Positioned with a fixed 24px margin from the top, bottom, and left edges of the viewport. It does not touch the browser or window chrome.
- **Main Content Area:** A fluid container that expands to fill the remaining space, also maintaining a 24px margin from all sides and the sidebar.
- **Rhythm:** An 8px base unit governs all padding and margins. Larger components (like the main editor area) use a 32px inner padding to create a luxurious, "airy" feel.
- **Stacking:** Elements within the sidebar use a tight 4px or 8px vertical gap to maintain a list-like density, while main content blocks use 16px to 24px gaps to encourage focus.

## Elevation & Depth

Depth is achieved through **Tonal Elevation** and **Soft Shadows**, rather than lines or borders.

- **Level 0 (Base):** The dark charcoal background (#0a0a0a).
- **Level 1 (Floating Panels):** The sidebar and main content cards use a slightly lighter fill (#1a1a1a) and a very large, soft ambient shadow (60px blur, 15% opacity black).
- **Level 2 (Modals/Popovers):** These use the lightest surface (#262626) and a 1px subtle inner-glow at the top edge to simulate light hitting the rounded corners.
- **Interactions:** Hover states on buttons or list items utilize a subtle increase in brightness or a low-opacity tint of the primary color, rather than a shadow change.

## Shapes

The shape language is defined by **Extreme Rounding**. All primary containers (Sidebar, Main Editor Card) utilize a 24px (1.5rem) or 32px (2rem) corner radius to emphasize the "friendly" aesthetic.

Smaller elements like buttons, input fields, and tags follow suit, utilizing pill-shapes or high-radius values. This consistent curvature creates a cohesive visual rhythm that offsets the "aggressive" nature of the neon-on-black color scheme.

## Components

### Sidebar

The sidebar is a floating entity. The header must contain:

- **Window Controls:** Red, yellow, and green dots integrated directly into the sidebar’s top-left internal padding.
- **Utility Row:** A search icon button and a 32px circular profile picture aligned horizontally with the window controls.
- **Navigation Items:** List items with 12px rounding. The active state uses a solid #ccff00 background with #0a0a0a text.

### Buttons

- **Primary:** Pill-shaped, #ccff00 background, #0a0a0a bold text. No border.
- **Secondary:** Pill-shaped, transparent background with a 1.5px border of #262626. White text.
- **Ghost:** Minimal padding, white text, appearing only on hover with a subtle gray highlight.

### Cards & Editor

The main document area is a large, floating card. Headers within the editor should be oversized (Display-lg) with generous top margins (64px) to create an "infinite paper" feel.

### Inputs

Search bars and text inputs use a "darker-than-surface" fill (#0a0a0a) with a 2px focus ring of #ccff00. They are always pill-shaped to match the broader system geometry.

### Chips & Tags

Small, high-contrast labels. Use the primary color at 15% opacity for the background and 100% opacity for the text to create a glowing effect without being overwhelming.
