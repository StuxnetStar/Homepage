# Belief Engines Design System

**Version:** 1.0.0
**Last Updated:** 2026-01-20

## Overview

The Belief Engines design system implements an 8-bit pixel art aesthetic using:
- **Shadcn/ui** - Base component library with Radix primitives
- **8bitcn/ui** - Pixel-art themed component layer
- **Press Start 2P** - Retro pixel font from Google Fonts
- **Tailwind CSS v4** - Utility-first styling

---

## Color Palette

All colors are defined as CSS variables in `src/app/globals.css`.

### Primary Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--pixel-bg-dark` | `#1a1a2e` | Body background |
| `--pixel-bg-header` | `#16213e` | Header/card backgrounds |
| `--pixel-bg-highlight` | `#0f3460` | Highlighted sections |
| `--pixel-text` | `#eee` | Primary text |
| `--pixel-text-muted` | `#888` | Secondary/muted text |
| `--pixel-text-dim` | `#666` | Tertiary/dim text |

### Brand Colors

| Token | Hex | Usage |
|-------|-----|-------|
| `--pixel-orange` | `#ff8c00` | Primary accent (logo, highlights, CTA) |
| `--pixel-orange-shadow` | `#994700` | Text shadow for orange |
| `--pixel-orange-dark` | `#cc7000` | Darker orange for borders |

### Border System

| Token | Hex | Usage |
|-------|-----|-------|
| `--pixel-border-dark` | `#3d2814` | Primary borders |
| `--pixel-border-light` | `#6b4a22` | Secondary/lighter borders |
| `--pixel-border-accent` | `#5a3d1a` | Accent borders |
| `--pixel-border-shadow` | `#222` | Border drop shadows |

### Semantic Colors

| Token | Hex | Usage |
|-------|-----|-------|
| `--pixel-success` | `#00ff00` | Success states |
| `--pixel-error` | `#ff0000` | Error states |
| `--pixel-warning` | `#ffff00` | Warning states |

### Tailwind Usage

```tsx
// Using Tailwind classes with pixel colors
<div className="bg-pixel-bg-dark text-pixel-text border-pixel-border-dark">
  <span className="text-pixel-orange">Highlighted</span>
</div>
```

---

## Typography

### Font Stack

```css
--font-pixel: var(--font-press-start), "Press Start 2P", monospace;
--font-mono: var(--font-geist-mono), monospace;
```

### Font Sizes (from mockups)

| Size | Pixels | Usage |
|------|--------|-------|
| xs | 8px | Timestamps, labels |
| sm | 10px | Body text, navigation |
| base | 12px | Default body |
| lg | 14px | Section titles |
| xl | 16px | Logo, headings |
| 2xl | 20px | Stats |
| 3xl | 24px | Hero titles |

### Typography Classes

```tsx
// Primary pixel font (default)
<p className="font-pixel">8-bit styled text</p>

// Monospace for code
<code className="font-mono">code example</code>

// Text shadows for emphasis
<h1 className="pixel-text-shadow">Orange shadowed</h1>
<h1 className="pixel-text-shadow-dark">Dark shadowed</h1>
```

---

## Component Inventory

### 8bitcn Components (installed)

| Component | Import Path | Description |
|-----------|-------------|-------------|
| Button | `@/components/ui/8bit/button` | Pixel-bordered button |
| Card | `@/components/ui/8bit/card` | Container with pixel border |
| Input | `@/components/ui/8bit/input` | Pixel-styled text input |
| Badge | `@/components/ui/8bit/badge` | Status badge |
| Progress | `@/components/ui/8bit/progress` | Progress bar |

### Base Shadcn Components

| Component | Import Path | Description |
|-----------|-------------|-------------|
| Button | `@/components/ui/button` | Base button (use 8bit version) |
| Card | `@/components/ui/card` | Base card (use 8bit version) |
| Input | `@/components/ui/input` | Base input (use 8bit version) |
| Badge | `@/components/ui/badge` | Base badge (use 8bit version) |

### Usage Example

```tsx
import { Button } from "@/components/ui/8bit/button";
import { Card } from "@/components/ui/8bit/card";
import { Input } from "@/components/ui/8bit/input";

export function SearchBox() {
  return (
    <Card className="p-4">
      <div className="flex gap-2">
        <Input placeholder="Search beliefs..." />
        <Button>SEARCH</Button>
      </div>
    </Card>
  );
}
```

---

## Border Styles

### Global Rule
All elements have `border-radius: 0` enforced globally. No rounded corners.

### Pixel Border Classes

```tsx
// Heavy border with inset shadow
<div className="pixel-border">Heavy pixel border</div>

// Light border with drop shadow
<div className="pixel-border-light">Light pixel border</div>

// Accent border
<div className="pixel-border-accent">Accent border</div>

// Orange/brand border
<div className="pixel-border-orange">Brand border</div>
```

### CSS Definition

```css
.pixel-border {
  border: 4px solid var(--pixel-border-dark);
  box-shadow:
    4px 4px 0 var(--pixel-border-dark),
    inset -4px -4px 0 rgba(255, 255, 255, 0.1);
}
```

---

## Animations

All animations use CSS `steps()` timing function for the classic 8-bit feel. **No smooth easing.**

### Transition Classes

```tsx
// Standard stepped transition
<button className="pixel-transition">Standard</button>

// Fast transition (2 steps)
<button className="pixel-transition-fast">Fast</button>

// Slow transition (6 steps)
<button className="pixel-transition-slow">Slow</button>
```

### Hover Effects

```tsx
// Lift on hover, press on active
<button className="pixel-hover">Hover me</button>

// Press effect (translate + remove shadow)
<button className="pixel-press">Press me</button>
```

### Animation Classes

```tsx
// Classic blinking cursor effect
<span className="pixel-blink">_</span>

// Pulsing attention effect
<div className="pixel-pulse">Alert!</div>

// Stepped color/opacity fade
<div className="pixel-fade hover:bg-pixel-orange">Fade</div>
```

### Animation Timing

| Class | Duration | Steps | Effect |
|-------|----------|-------|--------|
| `pixel-transition` | 0.2s | 4 | General transitions |
| `pixel-transition-fast` | 0.1s | 2 | Quick feedback |
| `pixel-transition-slow` | 0.3s | 6 | Deliberate motion |
| `pixel-blink` | 1s | 1 | On/off blink |
| `pixel-pulse` | 0.6s | 2 | Scale pulse |

---

## Responsive Design

### Breakpoints

| Breakpoint | Width | Usage |
|------------|-------|-------|
| Mobile | 320px+ | Minimum supported |
| Tablet | 768px+ | Two-column layouts |
| Desktop | 1024px+ | Full layouts |

### Mobile-First Approach

```tsx
<div className="flex flex-col md:flex-row">
  <div className="w-full md:w-1/2">Column 1</div>
  <div className="w-full md:w-1/2">Column 2</div>
</div>
```

---

## NFR Compliance

| NFR | Target | Implementation |
|-----|--------|----------------|
| NFR4 | FCP < 2s | `next/font` for optimized loading |
| NFR5 | TTI < 3s | Server components default |
| NFR11 | Mobile responsive | Mobile-first Tailwind |
| NFR12 | Browser support | Standard CSS only |
| NFR13 | Min 320px viewport | Tested at 320px |

---

## File Structure

```
be-web/
├── src/
│   ├── app/
│   │   ├── globals.css      # CSS variables, pixel utilities
│   │   ├── layout.tsx       # Root layout with font provider
│   │   └── page.tsx         # Landing page
│   ├── components/
│   │   └── ui/
│   │       ├── 8bit/        # 8bitcn pixel components
│   │       │   ├── button.tsx
│   │       │   ├── card.tsx
│   │       │   ├── input.tsx
│   │       │   ├── badge.tsx
│   │       │   ├── progress.tsx
│   │       │   └── styles/
│   │       │       └── retro.css
│   │       ├── button.tsx   # Base Shadcn
│   │       ├── card.tsx
│   │       └── input.tsx
│   └── lib/
│       └── utils.ts         # cn() utility
├── docs/
│   └── design-system.md     # This file
└── components.json          # Shadcn config with 8bitcn registry
```

---

## Adding New Components

1. **Prefer 8bitcn variants** when available:
   ```bash
   npx shadcn@latest add @8bitcn/[component]
   ```

2. **For components without 8bitcn variant**, add base Shadcn then customize:
   ```bash
   npx shadcn@latest add [component]
   ```
   Then add pixel styling manually using the utility classes.

3. **Apply pixel styles** to any element:
   ```tsx
   <div className="pixel-border pixel-transition pixel-hover">
     Custom component
   </div>
   ```

---

## References

- [8bitcn/ui Documentation](https://8bitcn.com/)
- [Shadcn/ui Documentation](https://ui.shadcn.com/)
- [Press Start 2P Font](https://fonts.google.com/specimen/Press+Start+2P)
- [Tailwind CSS v4](https://tailwindcss.com/)
