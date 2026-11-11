import { buttonClasses } from '@mui/material/Button';
import { chipClasses } from '@mui/material/Chip';
import { outlinedInputClasses } from '@mui/material/OutlinedInput';
import {
  createTheme,
  type CSSProperties,
  type Shadows,
} from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface PaletteColor {
    surface: string;
    border: string;
    onSurface: string;
  }

  interface SimplePaletteColorOptions {
    surface?: string;
    border?: string;
    onSurface?: string;
  }

  interface Palette {
    tertiary: Palette['primary'];
  }

  interface PaletteOptions {
    tertiary?: PaletteOptions['primary'];
  }

  interface Shape {
    borderRadiusSm: number;
    borderRadiusMd: number;
    borderRadiusLg: number;
    borderRadiusXl: number;
    borderRadiusFull: number;
  }

  interface ShapeOptions {
    borderRadiusSm?: number;
    borderRadiusMd?: number;
    borderRadiusLg?: number;
    borderRadiusXl?: number;
    borderRadiusFull?: number;
  }

  interface TypographyVariants {
    displayLg: CSSProperties;
    headlineXl: CSSProperties;
    headlineLg: CSSProperties;
    headlineMd: CSSProperties;
    headlineSm: CSSProperties;
    bodyLg: CSSProperties;
    bodyMd: CSSProperties;
    bodySm: CSSProperties;
    labelMd: CSSProperties;
    labelSm: CSSProperties;
    monoData: CSSProperties;
  }

  interface TypographyVariantsOptions {
    displayLg?: CSSProperties;
    headlineXl?: CSSProperties;
    headlineLg?: CSSProperties;
    headlineMd?: CSSProperties;
    headlineSm?: CSSProperties;
    bodyLg?: CSSProperties;
    bodyMd?: CSSProperties;
    bodySm?: CSSProperties;
    labelMd?: CSSProperties;
    labelSm?: CSSProperties;
    monoData?: CSSProperties;
  }

  interface Theme {
    space: {
      '2xs': string;
      xs: string;
      sm: string;
      md: string;
      lg: string;
      xl: string;
      gutter: string;
      margin: string;
    };
    layout: {
      sidebarCollapsed: number;
      sidebarExpanded: number;
      drawerNarrow: number;
      drawerWide: number;
      dialogMaxWidth: number;
      minCanvas: number;
    };
  }

  interface ThemeOptions {
    space?: Theme['space'];
    layout?: Theme['layout'];
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    displayLg: true;
    headlineXl: true;
    headlineLg: true;
    headlineMd: true;
    headlineSm: true;
    bodyLg: true;
    bodyMd: true;
    bodySm: true;
    labelMd: true;
    labelSm: true;
    monoData: true;
  }
}

declare module '@mui/material/Button' {
  interface ButtonPropsColorOverrides {
    tertiary: true;
  }
}

declare module '@mui/material/IconButton' {
  interface IconButtonPropsColorOverrides {
    tertiary: true;
  }
}

declare module '@mui/material/Chip' {
  interface ChipPropsColorOverrides {
    tertiary: true;
  }
}

declare module '@mui/material/InputBase' {
  interface InputBasePropsSizeOverrides {
    filter: true;
  }
}

declare module '@mui/material/TextField' {
  interface TextFieldPropsSizeOverrides {
    filter: true;
  }
}

declare module '@mui/material/FormControl' {
  interface FormControlPropsSizeOverrides {
    filter: true;
  }
}

declare module '@mui/material/Autocomplete' {
  interface AutocompletePropsSizeOverrides {
    filter: true;
  }
}

const inter = '"Inter", "Helvetica Neue", Arial, sans-serif';
const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

const color = {
  primary: '#4338CA',
  primaryHover: '#3730A3',
  primaryActive: '#312E81',
  onPrimary: '#FFFFFF',
  secondary: '#475569',
  secondaryDark: '#334155',
  tertiary: '#059669',
  tertiaryDark: '#065F46',
  text: '#0F172A',
  canvas: '#F8FAFC',
  surface: '#FFFFFF',
  subtle: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  borderHover: '#94A3B8',
  focusTint: '#C7D2FE',
  focusRing: '0 0 0 2px rgba(67, 56, 202, 0.15)',
  errorRing: '0 0 0 2px rgba(186, 26, 26, 0.15)',
  interactive: '0px 0px 0px 1px #4338CA',
  error: '#BA1A1A',
  errorDark: '#991B1B',
  warning: '#B45309',
  warningDark: '#92400E',
  backdrop: 'rgba(15, 23, 42, 0.45)',
  pipeline: { surface: '#EEF2FF', border: '#C7D2FE', text: '#3730A3' },
  success: { surface: '#ECFDF5', border: '#A7F3D0', text: '#065F46' },
  warningBadge: { surface: '#FFFBEB', border: '#FDE68A', text: '#92400E' },
  critical: { surface: '#FEF2F2', border: '#FECACA', text: '#991B1B' },
};

const shadow = {
  level1: '0px 1px 2px rgba(15, 23, 42, 0.04)',
  level2:
    '0px 4px 6px -1px rgba(15, 23, 42, 0.08), 0px 2px 4px -2px rgba(15, 23, 42, 0.04)',
  level3:
    '0px 16px 24px -4px rgba(15, 23, 42, 0.12), 0px 6px 12px -3px rgba(15, 23, 42, 0.06)',
};

const radius = {
  sm: 2,
  base: 4,
  md: 6,
  lg: 8,
  xl: 12,
  full: 9999,
};

const space = {
  '2xs': '0.125rem',
  xs: '0.25rem',
  sm: '0.5rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.5rem',
  gutter: '0.75rem',
  margin: '1rem',
} as const;

const text = (style: CSSProperties): CSSProperties => ({
  fontFamily: inter,
  fontFeatureSettings: '"tnum"',
  ...style,
});

const typeScale = {
  displayLg: text({
    fontSize: '2rem',
    fontWeight: 600,
    lineHeight: 1.25,
    letterSpacing: '-0.02em',
  }),
  headlineXl: text({
    fontSize: '1.5rem',
    fontWeight: 600,
    lineHeight: 1.333,
    letterSpacing: '-0.015em',
  }),
  headlineLg: text({
    fontSize: '1.25rem',
    fontWeight: 600,
    lineHeight: 1.4,
    letterSpacing: '-0.01em',
  }),
  headlineMd: text({
    fontSize: '1rem',
    fontWeight: 600,
    lineHeight: 1.5,
    letterSpacing: '-0.005em',
  }),
  headlineSm: text({
    fontSize: '0.875rem',
    fontWeight: 600,
    lineHeight: 1.429,
    letterSpacing: '0em',
  }),
  bodyLg: text({
    fontSize: '0.9375rem',
    fontWeight: 400,
    lineHeight: 1.467,
    letterSpacing: '-0.005em',
  }),
  bodyMd: text({
    fontSize: '0.8125rem',
    fontWeight: 400,
    lineHeight: 1.385,
    letterSpacing: '0em',
  }),
  bodySm: text({
    fontSize: '0.75rem',
    fontWeight: 400,
    lineHeight: 1.333,
    letterSpacing: '0em',
  }),
  labelMd: text({
    fontSize: '0.8125rem',
    fontWeight: 500,
    lineHeight: 1.231,
    letterSpacing: '0em',
  }),
  labelSm: text({
    fontSize: '0.6875rem',
    fontWeight: 600,
    lineHeight: 1.273,
    letterSpacing: '0.03em',
  }),
  monoData: {
    fontFamily: mono,
    fontFeatureSettings: '"tnum"',
    fontSize: '0.75rem',
    fontWeight: 500,
    lineHeight: 1.333,
    letterSpacing: '-0.01em',
  },
} satisfies Record<string, CSSProperties>;

const softTone = (tone: { surface: string; border: string; text: string }) => ({
  backgroundColor: tone.surface,
  borderColor: tone.border,
  color: tone.text,
});

const paletteColor = (input: {
  main: string;
  light: string;
  dark: string;
  contrastText: string;
  surface: string;
  border: string;
  onSurface: string;
}) => input;

const shadows: Shadows = [
  'none',
  shadow.level1,
  shadow.level1,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level2,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
  shadow.level3,
];

const neutralOutlined = {
  '--variant-outlinedColor': color.text,
  '--variant-outlinedBorder': color.borderStrong,
  '--variant-outlinedBg': color.surface,
  backgroundColor: color.surface,
  '@media (hover: hover)': {
    '&:hover': {
      '--variant-outlinedColor': color.text,
      '--variant-outlinedBorder': color.borderHover,
      '--variant-outlinedBg': color.canvas,
      backgroundColor: color.canvas,
    },
  },
};

const ghost = {
  '--variant-textColor': color.secondary,
  '@media (hover: hover)': {
    '&:hover': {
      '--variant-textColor': color.text,
      '--variant-textBg': color.subtle,
    },
  },
};

export const theme = createTheme({
  cssVariables: true,
  focusVisible: true,
  palette: {
    contrastThreshold: 4.5,
    primary: paletteColor({
      main: color.primary,
      light: '#818CF8',
      dark: color.primaryHover,
      contrastText: color.onPrimary,
      surface: color.pipeline.surface,
      border: color.pipeline.border,
      onSurface: color.pipeline.text,
    }),
    secondary: paletteColor({
      main: color.secondary,
      light: '#64748B',
      dark: color.secondaryDark,
      contrastText: color.onPrimary,
      surface: color.subtle,
      border: color.border,
      onSurface: color.text,
    }),
    tertiary: paletteColor({
      main: color.tertiary,
      light: '#34D399',
      dark: color.tertiaryDark,
      contrastText: color.onPrimary,
      surface: color.success.surface,
      border: color.success.border,
      onSurface: color.success.text,
    }),
    success: paletteColor({
      main: color.tertiary,
      light: '#34D399',
      dark: color.tertiaryDark,
      contrastText: color.onPrimary,
      surface: color.success.surface,
      border: color.success.border,
      onSurface: color.success.text,
    }),
    info: paletteColor({
      main: color.pipeline.text,
      light: '#818CF8',
      dark: color.primaryActive,
      contrastText: color.onPrimary,
      surface: color.pipeline.surface,
      border: color.pipeline.border,
      onSurface: color.pipeline.text,
    }),
    warning: paletteColor({
      main: color.warning,
      light: '#FBBF24',
      dark: color.warningDark,
      contrastText: color.onPrimary,
      surface: color.warningBadge.surface,
      border: color.warningBadge.border,
      onSurface: color.warningBadge.text,
    }),
    error: paletteColor({
      main: color.error,
      light: '#F87171',
      dark: color.errorDark,
      contrastText: color.onPrimary,
      surface: color.critical.surface,
      border: color.critical.border,
      onSurface: color.critical.text,
    }),
    grey: {
      50: '#F8FAFC',
      100: '#F1F5F9',
      200: '#E2E8F0',
      300: '#CBD5E1',
      400: '#94A3B8',
      500: '#64748B',
      600: '#475569',
      700: '#334155',
      800: '#1E293B',
      900: '#0F172A',
      A100: '#F1F5F9',
      A200: '#E2E8F0',
      A400: '#94A3B8',
      A700: '#334155',
    },
    text: {
      primary: color.text,
      secondary: color.secondary,
      disabled: color.borderHover,
    },
    background: {
      default: color.canvas,
      paper: color.surface,
    },
    divider: color.border,
    action: {
      active: color.text,
      hover: 'rgba(15, 23, 42, 0.04)',
      selected: color.pipeline.surface,
      disabled: color.borderHover,
      disabledBackground: color.subtle,
      focus: 'rgba(67, 56, 202, 0.15)',
    },
  },
  typography: {
    fontFamily: inter,
    fontSize: 13,
    fontWeightLight: 400,
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    allVariants: {
      fontFeatureSettings: '"tnum"',
    },
    h1: typeScale.displayLg,
    h2: typeScale.headlineXl,
    h3: typeScale.headlineLg,
    h4: typeScale.headlineMd,
    h5: typeScale.headlineSm,
    h6: typeScale.labelMd,
    subtitle1: typeScale.bodyLg,
    subtitle2: typeScale.labelMd,
    body1: typeScale.bodyLg,
    body2: typeScale.bodyMd,
    button: {
      ...typeScale.labelMd,
      textTransform: 'none',
    },
    caption: typeScale.bodySm,
    overline: {
      ...typeScale.labelSm,
      textTransform: 'uppercase',
    },
    ...typeScale,
  },
  shape: {
    borderRadius: radius.base,
    borderRadiusSm: radius.sm,
    borderRadiusMd: radius.md,
    borderRadiusLg: radius.lg,
    borderRadiusXl: radius.xl,
    borderRadiusFull: radius.full,
  },
  shadows,
  space,
  layout: {
    sidebarCollapsed: 56,
    sidebarExpanded: 240,
    drawerNarrow: 480,
    drawerWide: 640,
    dialogMaxWidth: 520,
    minCanvas: 1024,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontFeatureSettings: '"tnum"',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
      },
    },
    MuiButtonBase: {
      defaultProps: {
        disableRipple: true,
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          minHeight: 36,
          padding: '8px 14px',
          borderRadius: radius.base,
          textTransform: 'none',
          fontWeight: 500,
          letterSpacing: 0,
          boxShadow: 'none',
          '&:hover, &:active': {
            boxShadow: 'none',
          },
          [`&&.${buttonClasses.sizeSmall}`]: {
            minHeight: 32,
            padding: '4px 14px',
          },
          [`&&.${buttonClasses.sizeLarge}`]: {
            minHeight: 40,
            padding: '8px 16px',
          },
          [`&.${buttonClasses.contained}.${buttonClasses.colorPrimary}:active`]:
            {
              '--variant-containedBg': color.primaryActive,
            },
          [`&.${buttonClasses.outlined}.${buttonClasses.colorPrimary}, &.${buttonClasses.outlined}.${buttonClasses.colorSecondary}, &.${buttonClasses.outlined}.${buttonClasses.colorInherit}`]:
            neutralOutlined,
          [`&.${buttonClasses.text}.${buttonClasses.colorPrimary}, &.${buttonClasses.text}.${buttonClasses.colorSecondary}, &.${buttonClasses.text}.${buttonClasses.colorInherit}`]:
            ghost,
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.base,
          '&:hover': {
            backgroundColor: color.subtle,
          },
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          ...typeScale.labelMd,
          textTransform: 'none',
          borderRadius: radius.base,
          borderColor: color.borderStrong,
          color: color.secondary,
          padding: '4px 10px',
          '&.Mui-selected': {
            backgroundColor: color.pipeline.surface,
            color: color.pipeline.text,
            borderColor: color.focusTint,
            '&:hover': {
              backgroundColor: color.pipeline.surface,
            },
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiAutocomplete: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: color.surface,
          borderRadius: radius.base,
          ...typeScale.bodyMd,
          [`&:hover .${outlinedInputClasses.notchedOutline}`]: {
            borderColor: color.borderHover,
          },
          [`&&.${outlinedInputClasses.focused} .${outlinedInputClasses.notchedOutline}`]:
            {
              borderWidth: 1,
              borderColor: color.primary,
            },
          [`&.${outlinedInputClasses.focused}`]: {
            boxShadow: color.focusRing,
            outline: 'none',
          },
          [`&.${outlinedInputClasses.error} .${outlinedInputClasses.notchedOutline}`]:
            {
              borderColor: color.error,
            },
          [`&&.${outlinedInputClasses.focused}.${outlinedInputClasses.error} .${outlinedInputClasses.notchedOutline}`]:
            {
              borderWidth: 1,
              borderColor: color.error,
            },
          [`&.${outlinedInputClasses.focused}.${outlinedInputClasses.error}`]: {
            boxShadow: color.errorRing,
          },
          [`&.${outlinedInputClasses.disabled}`]: {
            backgroundColor: color.canvas,
          },
          [`&&.${outlinedInputClasses.sizeSmall}:not(.${outlinedInputClasses.multiline})`]:
            {
              height: 32,
            },
          [`&&.${outlinedInputClasses.sizeSmall}:not(.${outlinedInputClasses.multiline}) .${outlinedInputClasses.input}`]:
            {
              padding: '7px 12px',
              height: 'auto',
            },
        },
        notchedOutline: {
          borderColor: color.borderStrong,
        },
        input: {
          '&::placeholder': {
            color: color.borderHover,
            opacity: 1,
          },
        },
      },
      variants: [
        {
          props: { size: 'filter' },
          style: {
            height: 28,
            backgroundColor: color.subtle,
            ...typeScale.bodyMd,
            [`& .${outlinedInputClasses.notchedOutline}`]: {
              borderColor: 'transparent',
            },
            [`&:hover .${outlinedInputClasses.notchedOutline}`]: {
              borderColor: color.borderStrong,
            },
            [`&.${outlinedInputClasses.focused}`]: {
              backgroundColor: color.surface,
              boxShadow: color.focusRing,
            },
            [`& .${outlinedInputClasses.input}`]: {
              padding: '4px 8px',
              height: 'auto',
            },
          },
        },
      ],
    },
    MuiFormLabel: {
      styleOverrides: {
        root: {
          ...typeScale.labelMd,
          color: color.secondary,
          '&.Mui-focused': {
            color: color.secondary,
          },
        },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: typeScale.bodySm,
      },
    },
    MuiChip: {
      defaultProps: {
        size: 'small',
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          ...typeScale.labelSm,
          height: 20,
          borderRadius: radius.base,
          border: '1px solid',
          ...softTone({
            surface: color.subtle,
            border: color.border,
            text: color.secondary,
          }),
          [`&&.${chipClasses.sizeSmall}, &&.${chipClasses.sizeMedium}`]: {
            height: 20,
          },
        },
        label: {
          paddingLeft: 6,
          paddingRight: 6,
        },
      },
      variants: [
        { props: { color: 'primary' }, style: softTone(color.pipeline) },
        { props: { color: 'info' }, style: softTone(color.pipeline) },
        { props: { color: 'success' }, style: softTone(color.success) },
        { props: { color: 'tertiary' }, style: softTone(color.success) },
        { props: { color: 'warning' }, style: softTone(color.warningBadge) },
        { props: { color: 'error' }, style: softTone(color.critical) },
      ],
    },
    MuiTable: {
      defaultProps: {
        size: 'small',
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          ...typeScale.bodyMd,
          height: 40,
          padding: `0 ${space.gutter}`,
          borderBottom: `1px solid ${color.subtle}`,
          fontVariantNumeric: 'tabular-nums',
        },
        head: {
          ...typeScale.labelSm,
          height: 32,
          backgroundColor: color.canvas,
          color: '#64748B',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${color.border}`,
        },
        alignRight: typeScale.monoData,
      },
    },
    MuiTableRow: {
      defaultProps: {
        hover: true,
      },
      styleOverrides: {
        root: {
          '&.MuiTableRow-hover:hover': {
            backgroundColor: color.canvas,
          },
          '&.Mui-selected': {
            backgroundColor: color.pipeline.surface,
            boxShadow: `inset 2px 0 0 ${color.primary}`,
          },
          '&.Mui-selected:hover': {
            backgroundColor: color.pipeline.surface,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          borderRadius: radius.lg,
        },
      },
      variants: [
        {
          props: { elevation: 1 },
          style: {
            border: `1px solid ${color.border}`,
            boxShadow: shadow.level1,
          },
        },
        {
          props: { elevation: 8 },
          style: {
            border: `1px solid ${color.borderStrong}`,
            boxShadow: shadow.level2,
          },
        },
        {
          props: { elevation: 16 },
          style: {
            boxShadow: shadow.level3,
          },
        },
        {
          props: { elevation: 24 },
          style: {
            border: `1px solid ${color.border}`,
            boxShadow: shadow.level3,
          },
        },
      ],
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: radius.lg,
          border: `1px solid ${color.border}`,
          boxShadow: shadow.level1,
          backgroundImage: 'none',
          '&:has(.MuiCardActionArea-root):hover': {
            borderColor: color.focusTint,
            boxShadow: color.interactive,
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radius.lg,
          border: `1px solid ${color.border}`,
          boxShadow: shadow.level3,
          backgroundImage: 'none',
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: typeScale.headlineMd,
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          boxShadow: shadow.level3,
          borderColor: color.border,
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: color.backdrop,
          backdropFilter: 'blur(2px)',
          '&.MuiBackdrop-invisible': {
            backgroundColor: 'transparent',
            backdropFilter: 'none',
          },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          ...typeScale.bodyMd,
          minHeight: 32,
          paddingTop: 4,
          paddingBottom: 4,
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.base,
          minHeight: 32,
          '&:hover': {
            backgroundColor: color.subtle,
          },
          '&.Mui-selected': {
            backgroundColor: color.pipeline.surface,
            color: color.primary,
            '&:hover': {
              backgroundColor: color.pipeline.surface,
            },
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          ...typeScale.bodyMd,
          borderRadius: radius.lg,
          border: '1px solid',
          alignItems: 'center',
          '& .MuiAlert-icon': {
            color: 'inherit',
          },
        },
      },
      variants: [
        { props: { severity: 'info' }, style: softTone(color.pipeline) },
        { props: { severity: 'success' }, style: softTone(color.success) },
        { props: { severity: 'warning' }, style: softTone(color.warningBadge) },
        { props: { severity: 'error' }, style: softTone(color.critical) },
      ],
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: color.border,
        },
      },
    },
    MuiAppBar: {
      defaultProps: {
        color: 'inherit',
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundColor: color.surface,
          color: color.text,
          borderBottom: `1px solid ${color.border}`,
          boxShadow: 'none',
        },
      },
    },
    MuiLink: {
      defaultProps: {
        underline: 'hover',
      },
      styleOverrides: {
        root: {
          fontWeight: 500,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          ...typeScale.bodySm,
          backgroundColor: color.text,
          color: color.surface,
          borderRadius: radius.base,
          padding: '4px 8px',
        },
      },
    },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          ...typeScale.bodyMd,
          backgroundColor: color.surface,
          color: color.text,
          border: `1px solid ${color.borderStrong}`,
          borderRadius: radius.lg,
          boxShadow: shadow.level2,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          ...typeScale.labelMd,
          textTransform: 'none',
          minHeight: 36,
          padding: '8px 12px',
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          height: 2,
        },
      },
    },
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          h1: 'h1',
          h2: 'h2',
          h3: 'h3',
          h4: 'h4',
          h5: 'h5',
          h6: 'h6',
          subtitle1: 'h6',
          subtitle2: 'h6',
          body1: 'p',
          body2: 'p',
          inherit: 'p',
          displayLg: 'h1',
          headlineXl: 'h2',
          headlineLg: 'h3',
          headlineMd: 'h4',
          headlineSm: 'h5',
          bodyLg: 'p',
          bodyMd: 'p',
          bodySm: 'p',
          labelMd: 'span',
          labelSm: 'span',
          monoData: 'span',
        },
      },
    },
  },
});
