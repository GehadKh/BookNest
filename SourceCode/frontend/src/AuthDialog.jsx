import { useState } from 'react';
import { getApiError } from './utils/apiErrors';

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

export default function AuthDialog({ open, onClose, onLogin }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  function switchMode() {
    setMode((current) =>
      current === 'login' ? 'register' : 'login'
    );
    setError('');
    setSuccess('');
    setPassword('');
  }

  // Retrieve CSRF token
  async function getCsrfToken() {
    const response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
    });

    if (!response.ok) {
      throw new Error(
        await getApiError(
          response,
          'Could not get CSRF token.'
        )
      );
    }

    const data = await response.json();

    return {
      headerName: data.headerName,
      token: data.token,
    };
  }

  // Get authenticated user and role
  async function getCurrentUser() {
    const response = await fetch('/api/auth/check', {
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(
        await getApiError(
          response,
          'Could not get user details.'
        )
      );
    }

    const user = await response.json();

    if (
      !user.username ||
      !['ADMIN', 'CUSTOMER'].includes(user.role)
    ) {
      throw new Error('Invalid user details.');
    }

    return user;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) {
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const csrf = await getCsrfToken();

      // Register a new account
      if (mode === 'register') {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            [csrf.headerName]: csrf.token,
          },
          body: JSON.stringify({
            username: username.trim(),
            email: email.trim(),
            password,
          }),
        });

        if (!response.ok) {
          setError(
            await getApiError(
              response,
              'Could not create account. Please try again.'
            )
          );
          return;
        }

        setMode('login');
        setPassword('');
        setSuccess(
          'Account created successfully! You can now sign in.'
        );
        return;
      }

      // Sign in
      const formData = new URLSearchParams();

      formData.append('username', username.trim());
      formData.append('password', password);

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          [csrf.headerName]: csrf.token,
        },
        body: formData.toString(),
      });

      if (!response.ok) {
        setError(
          await getApiError(
            response,
            'Login failed. Please try again.'
          )
        );
        return;
      }

      // Refresh CSRF token after authentication
      await getCsrfToken();

      // Retrieve username and role from the backend
      const user = await getCurrentUser();

      setPassword('');
      setSuccess('Login successful!');

      if (onLogin) {
        onLogin(user);
      }

      onClose();

    } catch (err) {
      if (err instanceof TypeError) {
        setError(
          'Could not connect to the server. Please try again.'
        );
      } else if (err instanceof SyntaxError) {
        setError(
          'Invalid server response. Please try again.'
        );
      } else {
        setError(
          err.message ||
          'Could not complete authentication. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
    >
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {mode === 'login' ? 'Welcome back' : 'Join BookNest'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography color="text.secondary">
              {mode === 'login'
                ? 'Sign in to continue your reading journey.'
                : 'Create an account to start your reading journey.'}
            </Typography>

            {error && (
              <Alert severity="error">{error}</Alert>
            )}

            {success && (
              <Alert severity="success">{success}</Alert>
            )}

            <TextField
              label="Username"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              required
              fullWidth
              disabled={loading}
              slotProps={{
                htmlInput: {
                  minLength: 3,
                  maxLength: 60,
                },
              }}
            />

            {mode === 'register' && (
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
                fullWidth
                disabled={loading}
              />
            )}

            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              required
              fullWidth
              disabled={loading}
              slotProps={{
                htmlInput: {
                  minLength: mode === 'register' ? 8 : undefined,
                },
              }}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </Button>

            <Button
              onClick={switchMode}
              disabled={loading}
            >
              {mode === 'login'
                ? "Don't have an account? Sign up"
                : 'Already have an account? Sign in'}
            </Button>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}