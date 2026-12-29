import {
  alpha,
  createTheme,
  CssBaseline,
  ThemeProvider as MuiThemeProvider,
  useMediaQuery,
} from '@mui/material';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { adminPalette } from '../theme/tokens';
import { readPreference, savePreference } from './preferences';

type Mode = 'light' | 'dark' | 'system';

const ThemeContext = createContext<{
  mode: Mode;
  setMode: (mode: Mode) => void;
}>({ mode: 'system', setMode: () => {} });

export const useThemeMode = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, updateMode] = useState<Mode>(() => {
    const saved = readPreference('kanban-admin-theme');
    return saved === 'dark' || saved === 'light' ? saved : 'system';
  });
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const dark = mode === 'dark' || (mode === 'system' && prefersDark);
  const theme = useMemo(() => {
    const palette = dark ? adminPalette.dark : adminPalette.light;
    const accent = palette.primary.main;
    return createTheme({
      palette: {
        mode: dark ? 'dark' : 'light',
        ...palette,
        action: { hover: alpha(accent, 0.055), selected: alpha(accent, dark ? 0.16 : 0.1) },
      },
      typography: {
        fontFamily: '"Inter Variable",system-ui,sans-serif',
        h4: {
          fontSize: 'clamp(1.5rem, 2vw, 1.875rem)',
          lineHeight: 1.22,
          fontWeight: 700,
          letterSpacing: '-0.04em',
        },
        h5: { fontSize: '1.2rem', fontWeight: 660, letterSpacing: '-0.025em' },
        h6: { fontSize: '1rem', lineHeight: 1.45, fontWeight: 640, letterSpacing: '-0.015em' },
        body1: { fontSize: '0.9rem', lineHeight: 1.55 },
        body2: { fontSize: '0.83125rem', lineHeight: 1.55 },
        overline: {
          fontSize: '0.67rem',
          letterSpacing: '0.095em',
          fontWeight: 680,
          lineHeight: 1.6,
        },
        button: { textTransform: 'none', fontSize: '0.842rem', fontWeight: 600 },
      },
      shape: { borderRadius: 10 },
      components: {
        MuiCssBaseline: {
          styleOverrides: {
            ':root': { colorScheme: dark ? 'dark' : 'light', scrollPaddingTop: 76 },
            body: { fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased' },
            '*': {
              scrollbarWidth: 'thin',
              scrollbarColor: (dark ? '#4e5d70' : '#b5c0cf') + ' transparent',
            },
            ':focus-visible, .MuiButtonBase-root.Mui-focusVisible': {
              outline: '2px solid ' + accent,
              outlineOffset: -2,
            },
            '@media (prefers-reduced-motion: reduce)': {
              '*, *::before, *::after': {
                animationDuration: '0.01ms !important',
                transitionDuration: '0.01ms !important',
                scrollBehavior: 'auto !important',
              },
            },
          },
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: { borderRadius: 8, minHeight: 36, paddingInline: 14 },
            text: { paddingInline: 10 },
            outlined: { borderColor: palette.divider },
          },
        },
        MuiPaper: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: { backgroundImage: 'none' },
            outlined: { boxShadow: dark ? 'none' : '0 1px 3px #16203605' },
          },
        },
        MuiMenu: {
          styleOverrides: {
            paper: { border: '1px solid ' + palette.divider, boxShadow: '0 8px 32px #061c3c20' },
          },
        },
        MuiIconButton: { styleOverrides: { root: { borderRadius: 8 } } },
        MuiOutlinedInput: {
          styleOverrides: {
            root: { borderRadius: 8, fontSize: '0.86rem' },
            notchedOutline: { borderColor: alpha(palette.text.secondary, 0.45) },
          },
        },
        MuiDialog: {
          styleOverrides: {
            paper: {
              borderRadius: 14,
              '@media(max-width:599px)': {
                margin: 12,
                maxWidth: 'calc(100% - 24px)',
                maxHeight: 'calc(100% - 24px)',
              },
            },
          },
        },
        MuiDialogActions: {
          styleOverrides: {
            root: {
              borderTop: '1px solid ' + palette.divider,
              padding: '14px 20px',
              gap: 8,
              flexWrap: 'wrap',
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            root: { padding: '12px 16px', fontSize: '0.835rem' },
            head: {
              fontWeight: 620,
              color: palette.text.secondary,
              fontSize: 12,
              paddingBlock: 9,
              backgroundColor: dark ? '#222a36' : '#f8fafd',
            },
          },
        },
        MuiTableRow: { styleOverrides: { root: { '&:last-of-type td': { borderBottom: 0 } } } },
        MuiTextField: { defaultProps: { size: 'small' } },
        MuiToggleButton: {
          styleOverrides: { root: { padding: '7px 12px', '&.Mui-selected': { color: accent } } },
        },
        MuiTab: { styleOverrides: { root: { padding: '10px 14px', minHeight: 42, minWidth: 0 } } },
        MuiTabs: {
          styleOverrides: { root: { minHeight: 42, borderBottom: '1px solid ' + palette.divider } },
        },
        MuiChip: {
          styleOverrides: { root: { borderRadius: 6, fontSize: '0.765rem', fontWeight: 560 } },
        },
        MuiAlert: { styleOverrides: { message: { overflowWrap: 'anywhere' } } },
      },
    });
  }, [dark]);
  const setMode = (value: Mode) => {
    savePreference('kanban-admin-theme', value);
    updateMode(value);
  };

  return (
    <ThemeContext.Provider value={{ mode, setMode }}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
}
