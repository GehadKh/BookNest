import { useEffect, useState } from 'react';
import AdminQuestions from './AdminQuestions';
import { getApiError } from './utils/apiErrors';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';

function errorMessage(err, fallback) {
  if (err instanceof TypeError) {
    return 'Could not connect to the server. Check that the backend is running.';
  }
  if (err instanceof SyntaxError) {
    return 'Invalid response from the server.';
  }
  return err?.message || fallback;
}

const emptyBook = {
  title: '',
  author: '',
  category: '',
  description: '',
  price: '',
  stockQuantity: '',
  imageUrl: '',
};

export default function AdminDashboard({ onBack, onBooksChanged, onSessionExpired }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [success, setSuccess] = useState('');

  const [activeTab, setActiveTab] = useState(0);
  const [newBook, setNewBook] = useState(emptyBook);

  const [selectedBook, setSelectedBook] = useState(null);
  const [stock, setStock] = useState('');

  // Load books from the admin API
  async function loadBooks() {
    setLoading(true);
    setLoadError('');
    setError('');

    try {
      const response = await fetch('/api/admin/books', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        if (response.status === 401) onSessionExpired?.();
      throw new Error(await getApiError(response, 'Could not load books.'));
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Invalid book response.');
      }

      setBooks(data);
    } catch (err) {
      setLoadError(errorMessage(err, 'Could not load books.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  // Get CSRF token before modifying data
  async function getCsrfToken() {
    const response = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(await getApiError(response, 'Could not get CSRF token.'));
    }

    const csrf = await response.json();
    if (!csrf?.headerName || !csrf?.token) {
      throw new Error('Invalid security token response.');
    }
    return csrf;
  }

  // Send POST or PATCH requests
  async function saveRequest(url, method, data) {
    const csrf = await getCsrfToken();

    const response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      if (response.status === 401) onSessionExpired?.();
      throw new Error(await getApiError(response, 'Could not save changes.'));
    }

    // The caller only needs confirmation of a successful HTTP response.
    // Do not require a JSON body after a successful write.
  }

  function changeField(field, value) {
    setNewBook((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // Add a new book
  async function handleAddBook(event) {
    event.preventDefault();
    if (saving || loading || loadError) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await saveRequest('/api/admin/books', 'POST', {
        ...newBook,
        title: newBook.title.trim(),
        author: newBook.author.trim(),
        category: newBook.category.trim(),
        price: Number(newBook.price),
        stockQuantity: Number(newBook.stockQuantity),
        imageUrl: newBook.imageUrl.trim() || null,
      });

      setNewBook(emptyBook);
      setSuccess('Book added successfully.');

      await loadBooks();
      onBooksChanged?.();

    } catch (err) {
      setError(errorMessage(err, 'Could not add the book.'));
    } finally {
      setSaving(false);
    }
  }

  // Update book stock
  async function handleUpdateStock(event) {
    event.preventDefault();
    if (saving || loading || loadError || !selectedBook) return;
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await saveRequest(
        `/api/admin/books/${selectedBook.id}/stock`,
        'PATCH',
        {
          stockQuantity: Number(stock),
        }
      );

      setSelectedBook(null);
      setSuccess('Stock updated successfully.');

      await loadBooks();
      onBooksChanged?.();

    } catch (err) {
      setError(errorMessage(err, 'Could not update stock.'));
    } finally {
      setSaving(false);
    }
  }

  const totalStock = books.reduce(
    (total, book) => total + Number(book.stockQuantity || 0),
    0
  );

  return (
    <Box sx={{ py: 5, color: (theme) => theme.palette.mode === 'dark' ? theme.palette.text.primary : '#294c3c' }}>

      {/* Dashboard heading */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Admin Dashboard
          </Typography>

          <Typography color="text.secondary">
            Manage your bookstore and inventory.
          </Typography>
        </Box>

        <Button variant="outlined" onClick={onBack}>
          Back to bookstore
        </Button>
      </Stack>

      {/* Statistics */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
          },
          gap: 2,
          mb: 4,
        }}
      >
        <Card variant="outlined">
          <CardContent>
            <Typography color="text.secondary">
              Total Books
            </Typography>

            <Typography variant={loading || loadError ? "h6" : "h3"}>
              {loading ? 'Loading...' : loadError ? 'Unavailable' : books.length}
            </Typography>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Typography color="text.secondary">
              Total Stock
            </Typography>

            <Typography variant={loading || loadError ? "h6" : "h3"}>
              {loading ? 'Loading...' : loadError ? 'Unavailable' : totalStock}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {loadError && !loading && (
        <Alert severity="error" sx={{ mb: 2 }} action={
          <Button color="inherit" size="small" onClick={loadBooks}>Try again</Button>
        }>
          {loadError}
        </Alert>
      )}

      {error && activeTab !== 0 && !selectedBook && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {/* Required admin tabs */}
      <Tabs
        value={activeTab}
        onChange={(_, value) => {
          setActiveTab(value);
          setError('');
          setSuccess('');
        }}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        aria-label="Admin management sections"
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}
      >
        {['Add Products', 'Manage Stock', 'Questions & Answers'].map((label, index) => (
          <Tab key={label} label={label} id={`admin-tab-${index}`}
            aria-controls={`admin-panel-${index}`} disabled={saving} />
        ))}
      </Tabs>

      <Box role="tabpanel" id="admin-panel-0" aria-labelledby="admin-tab-0" hidden={activeTab !== 0}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h5" component="h2" fontWeight={600} gutterBottom>
              Add New Book
            </Typography>
            <Box component="form" onSubmit={handleAddBook}>
            <Stack spacing={2} sx={{ mt: 1 }}>

              {error && (
                <Alert severity="error">{error}</Alert>
              )}

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Title"
                required
                value={newBook.title}
                onChange={(e) =>
                  changeField('title', e.target.value)
                }
                slotProps={{
                  htmlInput: { maxLength: 200 },
                }}
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Author"
                required
                value={newBook.author}
                onChange={(e) =>
                  changeField('author', e.target.value)
                }
                slotProps={{
                  htmlInput: { maxLength: 150 },
                }}
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Category"
                required
                value={newBook.category}
                onChange={(e) =>
                  changeField('category', e.target.value)
                }
                slotProps={{
                  htmlInput: { maxLength: 100 },
                }}
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Description"
                multiline
                rows={3}
                value={newBook.description}
                onChange={(e) =>
                  changeField('description', e.target.value)
                }
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Price"
                type="number"
                required
                value={newBook.price}
                onChange={(e) =>
                  changeField('price', e.target.value)
                }
                slotProps={{
                  htmlInput: {
                    min: 0.01,
                    max: 99999999.99,
                    step: 0.01,
                  },
                }}
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Stock Quantity"
                type="number"
                required
                value={newBook.stockQuantity}
                onChange={(e) =>
                  changeField('stockQuantity', e.target.value)
                }
                slotProps={{
                  htmlInput: { min: 0, step: 1 },
                }}
              />

              <TextField
                disabled={saving || loading || Boolean(loadError)}
                label="Image URL (optional)"
                type="url"
                value={newBook.imageUrl}
                onChange={(e) =>
                  changeField('imageUrl', e.target.value)
                }
              />

            </Stack>
              <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mt: 3 }}>
                <Button disabled={saving} onClick={() => { setNewBook(emptyBook); setError(''); setSuccess(''); }}>Clear</Button>
                <Button type="submit" variant="contained" disabled={saving || loading || Boolean(loadError)}>
                  {saving ? 'Saving...' : 'Add Book'}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Box role="tabpanel" id="admin-panel-1" aria-labelledby="admin-tab-1" hidden={activeTab !== 1}>
        <Typography variant="h5" component="h2" fontWeight={600} sx={{ mb: 2 }}>Manage Stock</Typography>
      {loading ? (
        <CircularProgress />
      ) : loadError ? null : (
        <TableContainer
          component={Card}
          variant="outlined"
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Author</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Stock</TableCell>
                <TableCell>Action</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {books.map((book) => (
                <TableRow key={book.id}>
                  <TableCell>{book.title}</TableCell>
                  <TableCell>{book.author}</TableCell>
                  <TableCell>{book.category}</TableCell>

                  <TableCell>
                    {Number(book.price).toFixed(2)}
                  </TableCell>

                  <TableCell>
                    {book.stockQuantity}
                  </TableCell>

                  <TableCell>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={saving}
                      onClick={() => {
                        setError('');
                        setSelectedBook(book);
                        setStock(String(book.stockQuantity));
                      }}
                    >
                      Edit Stock
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      </Box>

      <Box role="tabpanel" id="admin-panel-2" aria-labelledby="admin-tab-2" hidden={activeTab !== 2}>
        <AdminQuestions onSessionExpired={onSessionExpired} />
      </Box>

      {/* Update stock dialog */}
      <Dialog
        open={Boolean(selectedBook)}
        onClose={() => {
          if (!saving) setSelectedBook(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <form onSubmit={handleUpdateStock}>
          <DialogTitle>Update Stock</DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>

              {error && (
                <Alert severity="error">{error}</Alert>
              )}

              <Typography>
                {selectedBook?.title}
              </Typography>

              <TextField
                label="Stock Quantity"
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                slotProps={{
                  htmlInput: { min: 0, step: 1 },
                }}
              />

            </Stack>
          </DialogContent>

          <DialogActions>
            <Button
              disabled={saving}
              onClick={() => setSelectedBook(null)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Update Stock'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

    </Box>
  );
}
