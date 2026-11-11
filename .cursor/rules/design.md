---
name: Nexus CRM
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464554'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#777586'
  outline-variant: '#c7c4d7'
  surface-tint: '#5148d7'
  primary: '#2a14b4'
  on-primary: '#ffffff'
  primary-container: '#4338ca'
  on-primary-container: '#c1beff'
  inverse-primary: '#c3c0ff'
  secondary: '#515f74'
  on-secondary: '#ffffff'
  secondary-container: '#d5e3fc'
  on-secondary-container: '#57657a'
  tertiary: '#00442d'
  on-tertiary: '#ffffff'
  tertiary-container: '#005e40'
  on-tertiary-container: '#66daa8'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e3dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#100069'
  on-primary-fixed-variant: '#372abf'
  secondary-fixed: '#d5e3fc'
  secondary-fixed-dim: '#b9c7df'
  on-secondary-fixed: '#0d1c2e'
  on-secondary-fixed-variant: '#3a485b'
  tertiary-fixed: '#85f8c4'
  tertiary-fixed-dim: '#68dba9'
  on-tertiary-fixed: '#002114'
  on-tertiary-fixed-variant: '#005137'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  headline-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0em
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
  mono-data:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: -0.01em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 0.75rem
  margin: 1rem
  space-2xs: 0.125rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

The design system establishes a high-density, authoritative, and frictionless operating canvas for high-volume enterprise sales and relationship workflows. The design language avoids gratuitous ornamentation, prioritizing absolute visual clarity, swift data digestion, and seamless workflow execution across complex multi-entity pipelines.

Targeted at revenue operations leaders, enterprise account executives, and operational analysts, the visual style fuses **Corporate Modern** rigor with **Tactile Minimalism**. Interfaces remain light and architectural: content is framed by crisp, low-contrast structural dividers rather than heavy backgrounds. Visual energy is strictly reserved for actionable signals, pipeline velocity indicators, and key operational statuses.

## Colors

The palette balances a focused enterprise indigo with cool slate neutrals and a high-integrity emerald for positive commercial triggers.

- **Primary (`#4338CA`)**: A deep, saturated indigo designated for primary workflow accelerators, active navigational markers, and system focal points.
- **Secondary (`#475569`)**: A balanced slate used for supporting architecture, column headers, meta-labels, and muted interactive states.
- **Tertiary (`#059669`)**: A crisp emerald dedicated to pipeline health, revenue realization indicators, converted lead statuses, and positive delta values.
- **Neutral (`#0F172A`)**: A deep obsidian slate anchoring primary typography, high-priority counts, and structural contrast.

### Functional Roles & Accents

- **Canvas Base**: `#F8FAFC` (Slate 50) for core workspace background, separating work surfaces from primary card nodes.
- **Surface Elevation**: `#FFFFFF` (Pure White) strictly for actionable modules, data tables, and modal dialogs.
- **Subtle Surface**: `#F1F5F9` (Slate 100) for structural splitters, table headers, and inactive badge states.
- **Semantic Badging**:
  - _Pipeline / Blue_: Surface `#EEF2FF`, Border `#C7D2FE`, Text `#3730A3`
  - _Success / Emerald_: Surface `#ECFDF5`, Border `#A7F3D0`, Text `#065F46`
  - _Warning / Amber_: Surface `#FFFBEB`, Border `#FDE68A`, Text `#92400E`
  - _Critical / Crimson_: Surface `#FEF2F2`, Border `#FECACA`, Text `#991B1B`

## Typography

The type scale leverages **Inter** for pure utilitarian legibility across high-density desktop matrices, paired selectively with **JetBrains Mono** for strictly structured operational data (deal IDs, currency figures, timestamps, conversion percentages).

Scale discipline relies on optical weights (Regular 400, Medium 500, Semi-Bold 600) rather than oversized jumps in font dimensions. Numeric tabular values (`tnum` OpenType feature) must be enabled universally across grids and metrics boards to prevent layout shifting during real-time data streaming.

## Layout & Spacing

The layout model implements a structured, fluid workspace optimized for high-density multi-pane execution.

- **Workspace Scaffolding**: Utilizes a persistent collapsed-or-expanded 56px/240px utility sidebar, an inline persistent filter rail, and a fluid main workspace with a rigid `min-width: 1024px` target canvas.
- **Density Grid**: A standard 12-column variable flex-grid using ultra-tight gutters (`0.75rem` / 12px) to minimize spatial waste and keep primary analytical modules within standard viewport thresholds.
- **Section Margins**: Fixed canvas margin of `1rem` (16px) around the primary perimeter ensures maximal data visibility without viewport bleeding.
- **Spatial Metric**: Strict 4px spatial baseline. Internal component gaps lean heavily on `space-xs` (4px) and `space-sm` (8px) to sustain continuous data context without visual dissociation.

## Elevation & Depth

Visual order is structured through subtle surface tonal contrast combined with crisp, low-opacity boundary borders (`1px solid #E2E8F0`), rather than deep drop shadows.

- **Base Level (Canvas)**: `#F8FAFC` — zero shadow, non-interactive floor.
- **Level 1 (Panels & Cards)**: `#FFFFFF` — bounded by `1px solid #E2E8F0`. Shadow: `0px 1px 2px rgba(15, 23, 42, 0.04)`.
- **Level 2 (Popovers, Dropdowns, Flyouts)**: `#FFFFFF` — bounded by `1px solid #CBD5E1`. Shadow: `0px 4px 6px -1px rgba(15, 23, 42, 0.08), 0px 2px 4px -2px rgba(15, 23, 42, 0.04)`.
- **Level 3 (Modals & Overlays)**: `#FFFFFF` — backdrop: `rgba(15, 23, 42, 0.45)` with a 2px blur. Shadow: `0px 16px 24px -4px rgba(15, 23, 42, 0.12), 0px 6px 12px -3px rgba(15, 23, 42, 0.06)`.
- **Interactive Focus/Hover**: Interactive cards do not elevate along the Z-axis; they express state shifts via border tinting (`#C7D2FE`) and subtle primary-tinted glow (`0px 0px 0px 1px #4338CA`).

## Shapes

The design system enforces a precise, soft geometry (`roundedness: 1`). Radii are tightly contained to retain high utility and maximize rectangular content packing:

- **Base Components (Inputs, Buttons, Badges)**: `0.25rem` (4px) corner radius.
- **Structural Modules (Cards, Modals, Flyouts)**: `0.5rem` (8px) corner radius (`rounded-lg`).
- **Internal Micro-elements (Pills, Avatars, Key-Tags)**: Fully rounded where indicating status tags, but restricted to 4px for transactional entities and data cells.

## Components

### Buttons

- **Primary**: Solid `#4338CA`, text `#FFFFFF`, 0.25rem border-radius. Height: 32px (compact) or 36px (default). Internal padding: `0.5rem 0.875rem`. Hover: `#3730A3`. Active: `#312E81`.
- **Secondary**: Surface `#FFFFFF`, border `1px solid #CBD5E1`, text `#0F172A`. Hover: background `#F8FAFC`, border `#94A3B8`.
- **Ghost/Tertiary**: Surface transparent, text `#475569`. Hover: background `#F1F5F9`, text `#0F172A`.

### Input Fields & Controls

- **Text Inputs**: Height 32px. Single-line typography `body-md`. Border: `1px solid #CBD5E1`, surface `#FFFFFF`. Focus: border `#4338CA`, ring `0 0 0 2px rgba(67, 56, 202, 0.15)`.
- **Inline Filter Dropdowns**: Compact 28px height, subtle slate background `#F1F5F9`, border transparent until active.

### Data Tables

- **Header**: Height 32px, background `#F8FAFC`, text `label-sm` (`#64748B`), uppercase, tracking wide, border bottom `1px solid #E2E8F0`.
- **Row**: Height 40px (default dense), border-bottom `1px solid #F1F5F9`. Hover state `#F8FAFC`. Selected state: `#EEF2FF` with `#4338CA` 2px left border accent. Numeric columns align right using `mono-data`.

### Status Badges & Chips

- Compact height 20px, horizontal padding 6px. Radii: 4px. Font: `label-sm` (11px, weight 600).
- Combinations: Surface color (50 tier), text color (700/800 tier), border `1px solid` (200 tier).

### Modals & Drawers

- **Slide-over Deal Drawer**: Width 480px or 640px, pinned right, elevation Level 3. Fixed utility header (deal title, pipeline stage selector, quick actions), scrollable dual-tab timeline/properties body, pinned operational footer.
- **Dialog Modal**: Max width 520px. Centered, sharp 8px radii, header with integrated breadcrumb/metadata tags.
