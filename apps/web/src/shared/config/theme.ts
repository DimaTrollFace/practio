import { createTheme } from '@mui/material/styles';

import { breakpoints } from './breakpoints';

const htmlFontSize = 10;

const pxToRem = (px: number) => `${px / htmlFontSize}rem`;

declare module '@mui/material/Button' {
  interface ButtonPropsVariantOverrides {
    /** Soft tint of `color` with `color` text; between `text` and `contained`. */
    tonal: true;
  }
}

const tonalColors = [
  'primary',
  'secondary',
  'error',
  'warning',
  'info',
  'success',
] as const;

export const theme = createTheme({
  cssVariables: true,
  breakpoints: {
    values: breakpoints,
  },
  palette: {
    primary: {
      main: '#4338CA',
      dark: '#3730A3',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#64748B',
    },
    error: {
      main: '#DC2626',
    },
    success: {
      main: '#047857',
    },
    text: {
      primary: '#0F172A',
      secondary: '#64748B',
    },
    background: {
      default: '#F8FAFC',
      paper: '#FFFFFF',
    },
    divider: '#E2E8F0',
  },
  shape: {
    borderRadius: 4,
  },
  typography: {
    htmlFontSize,
    fontFamily: 'Inter, sans-serif',
    fontSize: 14,
    h1: {
      fontSize: pxToRem(48),
      fontWeight: 700,
      lineHeight: 56 / 48,
      letterSpacing: '-0.025em',
    },
    h2: {
      fontSize: pxToRem(36),
      fontWeight: 600,
      lineHeight: 44 / 36,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontSize: pxToRem(24),
      fontWeight: 600,
      lineHeight: 32 / 24,
      letterSpacing: '-0.015em',
    },
    h4: {
      fontSize: pxToRem(20),
      fontWeight: 600,
      lineHeight: 28 / 20,
      letterSpacing: '-0.01em',
    },
    h5: {
      fontSize: pxToRem(16),
      fontWeight: 600,
      lineHeight: 24 / 16,
      letterSpacing: '0em',
    },
    h6: {
      fontSize: pxToRem(14),
      fontWeight: 500,
      lineHeight: 20 / 14,
      letterSpacing: '0.01em',
    },
    subtitle1: {
      fontSize: pxToRem(16),
      fontWeight: 600,
      lineHeight: 24 / 16,
      letterSpacing: '0em',
    },
    subtitle2: {
      fontSize: pxToRem(14),
      fontWeight: 500,
      lineHeight: 20 / 14,
      letterSpacing: '0.01em',
    },
    body1: {
      fontSize: pxToRem(14),
      fontWeight: 400,
      lineHeight: 20 / 14,
      letterSpacing: '0em',
    },
    body2: {
      fontSize: pxToRem(12),
      fontWeight: 400,
      lineHeight: 16 / 12,
      letterSpacing: '0.01em',
    },
    button: {
      fontSize: pxToRem(14),
      fontWeight: 500,
      lineHeight: 20 / 14,
      letterSpacing: '0.01em',
      textTransform: 'none',
    },
    caption: {
      fontSize: pxToRem(11),
      fontWeight: 500,
      lineHeight: 14 / 11,
      letterSpacing: '0.04em',
    },
    overline: {
      fontSize: pxToRem(12),
      fontWeight: 500,
      lineHeight: 16 / 12,
      letterSpacing: '0.02em',
      textTransform: 'uppercase',
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 4,
          variants: [
            {
              props: { variant: 'tonal' },
              style: {
                padding: '6px 16px',
                '&.MuiButton-sizeSmall': { padding: '4px 10px' },
                '&.MuiButton-sizeLarge': { padding: '8px 22px' },
                '&.Mui-disabled': {
                  color: 'var(--mui-palette-action-disabled)',
                  backgroundColor:
                    'var(--mui-palette-action-disabledBackground)',
                },
              },
            },
            ...tonalColors.map((color) => ({
              props: { variant: 'tonal' as const, color },
              style: {
                color: `var(--mui-palette-${color}-main)`,
                backgroundColor: `rgba(var(--mui-palette-${color}-mainChannel) / 0.1)`,
                '&:hover': {
                  backgroundColor: `rgba(var(--mui-palette-${color}-mainChannel) / 0.18)`,
                },
              },
            })),
          ],
        },
        contained: {
          '&.MuiButton-colorPrimary:active': {
            backgroundColor: '#312E81',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          border: `1px solid ${theme.palette.divider}`,
          backgroundImage: 'none',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
        }),
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          border: `1px solid ${theme.palette.divider}`,
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 4,
          // White on any surface: the grey page, tinted cards, highlighted forms.
          backgroundColor: theme.vars.palette.background.paper,
          '&.Mui-disabled': {
            backgroundColor: theme.vars.palette.action.disabledBackground,
          },
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.divider,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#CBD5E1',
          },
          '&.Mui-focused': {
            boxShadow: `0 0 0 3px rgba(${theme.vars.palette.primary.mainChannel} / 0.15)`,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.palette.primary.main,
            borderWidth: 2,
          },
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 4,
        },
      },
    },
  },
});
