// Linear interpolation between two points. Arguments are named, because all
// five are numbers and easy to swap by position.

export interface InterpolateParams {
  /** Where to read the line. */
  x: number;
  /** The first point. */
  x0: number;
  y0: number;
  /** The second point; `x1` must differ from `x0`. */
  x1: number;
  y1: number;
}

/**
 * The value at `x` on the straight line through (x0, y0) and (x1, y1), e.g.
 * 15 at x = 5 between (0, 10) and (10, 20). `x` outside x0–x1 extrapolates
 * along the same line. Throws a `RangeError` when x0 equals x1.
 */
export const interpolate = ({
  x,
  x0,
  y0,
  x1,
  y1,
}: InterpolateParams): number => {
  if (x0 === x1) {
    throw new RangeError(`Cannot interpolate between equal x0 and x1 (${x0})`);
  }

  return y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
};
