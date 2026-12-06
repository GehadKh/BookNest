import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CssBaseline,
  ThemeProvider,
  createTheme,
} from '@mui/material';

import App from './App.jsx';
import './styles.css';

function Root() {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem('booknest-theme') === 'dark'
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);

    try {
      localStorage.setItem('booknest-theme', mode);
    } catch {
      console.warn('Could not save theme preference.');
    }
  }, [mode]);

  function toggleTheme() {
    setMode((current) =>
      current === 'light' ? 'dark' : 'light'
    );
  }

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,

          ...(mode === 'light'
            ? {
                primary: {
                  main: '#24594e',
                  dark: '#194238',
                  contrastText: '#fffdf8',
                },
                secondary: {
                  main: '#d98c5f',
                },
                background: {
                  default: '#f7f5ef',
                  paper: '#fffdf8',
                },
                text: {
                  primary: '#1d302d',
                  secondary: '#6e7872',
                },
              }
            : {
                primary: {
                  main: '#a5cfb5',
                  dark: '#80ad94',
                  contrastText: '#14241e',
                },
                secondary: {
                  main: '#e5a47d',
                },
                background: {
                  default: '#121c18',
                  paper: '#1d2b25',
                },
                text: {
                  primary: '#edf3ee',
                  secondary: '#b2c0b6',
                },
                divider: '#384a40',
              }),
        },

        shape: {
          borderRadius: 16,
        },

        typography: {
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',

          h1: {
            fontWeight: 750,
            letterSpacing: '-0.045em',
          },

          h2: {
            fontWeight: 720,
            letterSpacing: '-0.035em',
          },

          h3: {
            fontWeight: 700,
            letterSpacing: '-0.025em',
          },

          button: {
            textTransform: 'none',
            fontWeight: 650,
          },
        },
      }),
    [mode]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <App
        mode={mode}
        onToggleTheme={toggleTheme}
      />
    </ThemeProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);