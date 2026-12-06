
import { useEffect, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';

import { getApiError } from './utils/apiErrors';

function money(value) {
  return Number(value).toFixed(2);
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function OrderHistory({
  open,
  onClose,
  onSessionExpired,
}) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    async function loadOrders() {
      setLoading(true);
      setError('');
      setOrders([]);

      try {
        const response = await fetch('/api/orders/my', {
          credentials: 'same-origin',
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        });

        // Handle expired authentication session
        if (
          response.status === 401 &&
          !controller.signal.aborted &&
          onSessionExpired
        ) {
          onSessionExpired();
          return;
        }

        if (!response.ok) {
          throw new Error(
            await getApiError(
              response,
              'Could not load your orders.'
            )
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid order history response.');
        }

        if (!controller.signal.aborted) {
          setOrders(data);
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          if (loadError instanceof TypeError) {
            setError(
              'Could not connect to the server. Check that the backend is running.'
            );
          } else if (loadError instanceof SyntaxError) {
            setError('Invalid response from the server.');
          } else {
            setError(
              loadError.message ||
                'Could not load your orders.'
            );
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrders();

    return () => controller.abort();
  }, [open, onSessionExpired]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      aria-labelledby="order-history-title"
    >
      <DialogTitle id="order-history-title">
        My Orders
      </DialogTitle>

      <DialogContent dividers>
        {loading && (
          <Stack
            alignItems="center"
            spacing={2}
            sx={{ py: 4 }}
          >
            <CircularProgress size={30} />

            <Typography>
              Loading your orders...
            </Typography>
          </Stack>
        )}

        {!loading && error && (
          <Alert severity="error">
            {error}
          </Alert>
        )}

        {!loading && !error && orders.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="h6" gutterBottom>
              Your story is just beginning.
            </Typography>

            <Typography color="text.secondary">
              You haven't placed any orders yet.
            </Typography>
          </Box>
        )}

        {!loading && !error && orders.length > 0 && (
          <Stack spacing={2}>
            {orders.map((order) => (
              <Card
                key={order.id}
                variant="outlined"
                sx={{ borderRadius: 3 }}
              >
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{
                      xs: 'flex-start',
                      sm: 'center',
                    }}
                    spacing={1}
                  >
                    <Box>
                      <Typography variant="h6">
                        Order #{order.id}
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                      >
                        {formatDate(order.orderDate)}
                      </Typography>
                    </Box>

                    <Chip
                      label={order.status}
                      color={
                        order.status === 'PLACED'
                          ? 'success'
                          : 'default'
                      }
                      size="small"
                    />
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Stack spacing={2}>
                    {order.items.map((item) => (
                      <Stack
                        key={item.bookId}
                        direction={{
                          xs: 'column',
                          sm: 'row',
                        }}
                        justifyContent="space-between"
                        spacing={1}
                      >
                        <Box>
                          <Typography fontWeight={600}>
                            {item.bookTitle}
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                          >
                            by {item.bookAuthor}
                          </Typography>

                          <Typography variant="body2">
                            Quantity: {item.quantity}
                          </Typography>

                          <Typography variant="body2">
                            Unit price: {money(item.unitPrice)}
                          </Typography>
                        </Box>

                        <Typography fontWeight={600}>
                          {money(item.subtotal)}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Stack
                    direction="row"
                    justifyContent="space-between"
                  >
                    <Typography fontWeight={600}>
                      Order Total
                    </Typography>

                    <Typography
                      fontWeight={700}
                      color="primary"
                    >
                      {money(order.total)}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
