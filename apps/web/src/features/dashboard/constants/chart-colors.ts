/**
 * Categorical slots 1 and 2 of the dataviz reference palette: one series takes
 * slot 1; two series take 1 and 2. Checked with the dataviz validator on the
 * light surface.
 */
export const CHART_SERIES_COLORS = ['#2a78d6', '#eb6834'] as const;

/**
 * Steps 150, 300, 450, 550 and 650 of the reference palette's blue ramp, for
 * magnitude (one hue, light to dark). Level 1 is the fewest.
 */
export const HEATMAP_COLORS = [
  '#b7d3f6',
  '#6da7ec',
  '#2a78d6',
  '#1c5cab',
  '#104281',
] as const;
