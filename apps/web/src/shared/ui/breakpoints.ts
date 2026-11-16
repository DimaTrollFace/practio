/**
 * The only place breakpoint values are defined.
 * Used by the MUI theme (`theme.breakpoints`) and injected into every SCSS
 * file as the `media` module by `vite.config.ts`.
 * Keep this file free of imports so the Vite config can load it.
 */
export const breakpoints = {
  xs: 0,
  sm: 600,
  md: 900,
  lg: 1200,
  xl: 1536,
} as const;

export type Breakpoint = keyof typeof breakpoints;

/** Sass map literal, e.g. `(xs: 0px, sm: 600px, ...)`. */
export const breakpointsToSassMap = (): string =>
  `(${Object.entries(breakpoints)
    .map(([name, px]) => `${name}: ${px}px`)
    .join(', ')})`;
