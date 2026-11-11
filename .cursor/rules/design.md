---
description: Practio design system from Stitch. Use when changing UI, theme, or layout.
globs: apps/web/**/*.{ts,tsx,scss,css}
alwaysApply: false
---

# Practio Modern Enterprise

Source: Stitch project "Practio Desktop Login Page". The Material UI theme in `apps/web/src/shared/ui/theme.ts` implements this system.

The brand balances enterprise reliability with modern, high-velocity clarity. Built for institutional users, administrators, and workflow managers, the UI communicates precision, stability, and intellectual efficiency. It avoids playful whimsy or heavy ornamentation in favor of direct utility, low cognitive friction, and rigorous visual rhythm.

The design movement is **Corporate / Modern**, synthesized with Material UI:

- Crisp structural divisions with subtle hairline boundaries.
- Saturated indigo accents for immediate task focus.
- Elevated whitespace and structured forms for data-dense productivity tools.
- Predictable focus states, interactive affordances, and transactional flows.

## Colors

Use these UI colors. The generated Material 3 seed (`primary: #2a14b4`) is not the interactive color.

- **Canvas:** `#F8FAFC` for the page background.
- **Surface:** `#FFFFFF` for cards, tables, and dialogs.
- **Primary:** `#4338CA` for actions, selected indicators, active markers, and focused outlines. Hover `#3730A3`. Active `#312E81`.
- **Focus ring:** `rgba(67, 56, 202, 0.15)` with a `#4338CA` border.
- **Text:** `#0F172A` for primary text. `#64748B` for helper text, labels, and timestamps.
- **Border:** `#E2E8F0` for hairline outlines. Hover border `#CBD5E1`.
- **Error:** `#DC2626`.
- **Success:** `#047857` text on `#ECFDF5`, border `#A7F3D0`.
- **Critical chip:** `#B91C1C` text on `#FEF2F2`, border `#FECACA`.
- **Default chip:** `#475569` text on `#F1F5F9`, border `#E2E8F0`.

## Typography

Inter for display, interface, and body. Weights in use are 400, 500, 600, and 700. Tabular figures (`font-feature-settings: 'tnum'`) for money, IDs, and dates.

Stitch specifies sizes in rem on a 16px root. This app sets `html { font-size: 62.5% }` in `apps/web/src/app/layouts/root/index.module.scss`, so `1rem` is 10px. The theme sets `typography.htmlFontSize: 10` and stores each size as `px / 10` rem. Do not paste Stitch rem values straight into the theme.

| Role | MUI variant | Size | Weight | Line height | Tracking |
| --- | --- | --- | --- | --- | --- |
| display | h1 | 48px | 700 | 56px | -0.025em |
| headline-lg | h2 | 36px | 600 | 44px | -0.02em |
| headline-md | h3 | 24px | 600 | 32px | -0.015em |
| headline-sm | h4 | 20px | 600 | 28px | -0.01em |
| title-md | h5, subtitle1 | 16px | 600 | 24px | 0 |
| label-md | h6, subtitle2, button | 14px | 500 | 20px | 0.01em |
| body-md | body1 | 14px | 400 | 20px | 0 |
| body-sm | body2 | 12px | 400 | 16px | 0.01em |
| label-sm | overline | 12px | 500 | 16px | 0.02em |
| caption | caption | 11px | 500 | 14px | 0.04em |

Buttons are sentence case. `headline-lg` scales to 28px below 768px.

## Layout and spacing

Material UI spacing stays at 8px per unit (`spacing(1) === 8px`).

- Desktop (1024px+): 12 columns, 24px gutters, content shell max 1440px.
- Tablet (640–1023px): 8 columns, 16px gutters, 24px outer margin.
- Mobile (under 640px): 4 columns, 16px gutters, 16px outer margin.
- Component interiors use 4px and 8px. Sections use 16–32px.

## Elevation

Borders carry the structure. Shadows stay small.

- Canvas `#F8FAFC`: no shadow.
- Cards, sidebars, top bars: white, `1px solid #E2E8F0`, shadow `0 1px 2px rgba(15, 23, 42, 0.05)`.
- Hover rows and floating cards: `0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)`.
- Popovers: `1px solid #E2E8F0`, shadow `0 10px 15px -3px rgba(15, 23, 42, 0.1), 0 4px 6px -4px rgba(15, 23, 42, 0.05)`.
- Modals: backdrop `rgba(15, 23, 42, 0.4)`, shadow `0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.04)`.

## Shape

- Buttons, inputs, badges, chips: 4px.
- Cards and dialogs: 8px.
- Full pills only for notification badges, avatars, and status dots.

## Components

### Buttons

- **Contained:** `#4338CA` background, white text, 4px radius, no shadow. Hover `#3730A3`. Active `#312E81`.
- **Outlined:** transparent background, `1px solid #E2E8F0`, text `#0F172A`, 4px radius. Hover background `#F8FAFC`, border `#CBD5E1`.
- **Text:** text `#4338CA`. Hover `rgba(67, 56, 202, 0.06)`.

### Fields

Outlined fields use a 1px `#E2E8F0` border, 4px radius, and white fill. The resting label is `#64748B`. Focus is a 2px `#4338CA` border plus a 3px halo `rgba(67, 56, 202, 0.15)`. Error border and caption are `#DC2626`.

### Cards

White, `1px solid #E2E8F0`, 8px radius. Padding 24px on desktop and 16px on mobile. Header and footer rules are `1px solid #E2E8F0`.

### Chips

4px radius, `label-sm`. Default, success, and critical colors are listed under Colors.

### Tables

Header background `#F8FAFC`, `label-sm` in `#64748B`, uppercase. Rows are 48px, or 36px in dense mode, with a `1px solid #E2E8F0` bottom border. Hover `#F8FAFC`. Selected `#EEF2FF`.
