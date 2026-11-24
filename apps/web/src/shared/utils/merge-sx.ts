import type { SxProps, Theme } from '@mui/material/styles';

type Sx = SxProps<Theme> | undefined | null | false;

/** Combines several `sx` values into one array; later entries win. */
export const mergeSx = (...args: Sx[]): SxProps<Theme> =>
  args.flatMap((sx) => {
    if (!sx) return [];
    return Array.isArray(sx) ? sx : [sx];
  });
