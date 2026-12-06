
import { useEffect, useMemo, useRef, useState } from 'react';
import AuthDialog from './AuthDialog';
import AdminDashboard from './AdminDashboard';
import OrderHistory from './OrderHistory';
import BookQuestions from './BookQuestions';
import { getApiError } from './utils/apiErrors';
import {
  Alert,
  AppBar,
  Badge,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  Snackbar,
  Stack,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';

function getCartKey(username) {
  return username
    ? `booknest-cart-user-${encodeURIComponent(username)}`
    : 'booknest-cart-guest';
}

const coverColors = [
  ['#d9e5d6', '#8ca78b'],
  ['#f1d9c4', '#c78159'],
  ['#d6dce9', '#717f9c'],
  ['#ead8e3', '#a87994'],
];

function readCart(username = null) {
  try {
    const data = JSON.parse(
      localStorage.getItem(getCartKey(username)) || '{}'
    );

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(data).filter(
        ([id, quantity]) =>
          /^\d+$/.test(id) &&
          Number.isSafeInteger(quantity) &&
          quantity > 0
      )
    );
  } catch {
    return {};
  }
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : '—';
}

function BookCover({ book, large = false }) {
  const colors =
    coverColors[
      (Number(book.id) - 1 + coverColors.length) %
        coverColors.length
    ];

  return (
    <Box
      className={
        large ? 'book-cover book-cover-large' : 'book-cover'
      }
      sx={{
        background: `linear-gradient(145deg, ${colors[0]}, ${colors[1]})`,
      }}
      aria-label={`Cover placeholder for ${book.title}`}
      role="img"
    >
      {book.imageUrl ? (
        <img src={book.imageUrl} alt="" />
      ) : (
        <>
          <span className="cover-mark">B.</span>
          <span className="cover-title">{book.title}</span>
          <span className="cover-author">{book.author}</span>
        </>
      )}
    </Box>
  );
}

export default function App({ mode = 'light', onToggleTheme }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All books');
  const [selectedBook, setSelectedBook] = useState(null);
  const bookTriggerRef = useRef(null);

  function openBookDetails(event, book) {
    bookTriggerRef.current = event.currentTarget;
    // Release focus before MUI hides the background from assistive technology.
    event.currentTarget.blur();
    setSelectedBook(book);
  }

  function restoreBookFocus() {
    const trigger = bookTriggerRef.current;
    bookTriggerRef.current = null;
    if (trigger?.isConnected && !trigger.closest('[aria-hidden="true"]')) {
      trigger.focus({ preventScroll: true });
    }
  }


  const [cart, setCart] = useState({});
  const [cartOwner, setCartOwner] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const [notification, setNotification] = useState({ message: '', id: 0 });

  function setNotice(message) {
    setNotification(previous => ({ message, id: previous.id + 1 }));
  }

  // Admin dashboard state
  const [adminOpen, setAdminOpen] = useState(false);

  // Order history state
  const [ordersOpen, setOrdersOpen] = useState(false);
  // Check user role
  const isAdmin = currentUser?.role === 'ADMIN';
  const isCustomer = currentUser?.role === 'CUSTOMER';
  const canShop = !authLoading && (!currentUser || isCustomer);
  
  const cartReady =
  canShop &&
  !logoutLoading &&
  cartOwner === getCartKey(currentUser?.username);
 
  const loadBooks = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/books');

      if (!response.ok) {
        throw new Error(
          await getApiError(response, 'Could not load the book catalog.')
        );
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error(
          'The book service response was not a list.'
        );
      }

      setBooks(data);
    } catch (loadError) {
      setError(
        loadError instanceof TypeError
          ? 'Could not connect to the server. Check that the backend is running.'
          : loadError.message || 'Could not load the catalog.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooks();
  }, []);

  // Restore authenticated user after page refresh
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const response = await fetch('/api/auth/check', {
          credentials: 'same-origin',
          headers: {
            Accept: 'application/json',
          },
        });

        if (!response.ok) return;

        const contentType =
          response.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
          return;
        }

        const data = await response.json();

        if (
          active &&
          data.username &&
          ['ADMIN', 'CUSTOMER'].includes(data.role)
        ) {
          setCurrentUser({
            username: data.username,
            role: data.role,
          });
        }
      } catch {
        // No active session or backend unavailable.
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Return to guest mode when a protected request reports an expired session.
  function handleSessionExpired() {
    setCurrentUser(null);
    setAdminOpen(false);
    setOrdersOpen(false);
    setCartOpen(false);
    setSelectedBook(null);
    setCheckoutError('');
    setAuthOpen(true);
    setNotice('Your session has expired. Please sign in again.');
  }

  // Logout
  async function handleLogout() {
    if (checkoutLoading) return;
    setLogoutLoading(true);

    try {
      const csrfResponse = await fetch('/api/auth/csrf', {
        credentials: 'same-origin',
      });

      if (!csrfResponse.ok) {
        throw new Error(await getApiError(csrfResponse, 'Could not prepare logout.'));
      }

      const csrf = await csrfResponse.json();

      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          [csrf.headerName]: csrf.token,
        },
      });

      if (response.status === 401) {
        handleSessionExpired();
        return;
      }

      if (!response.ok) {
        throw new Error(await getApiError(response, 'Could not sign out. Please try again.'));
      }

      setCurrentUser(null);

      // Close admin dashboard after logout
      setAdminOpen(false);
      setOrdersOpen(false);
      setNotice('You have signed out successfully.');
    } catch (logoutError) {
      setNotice(logoutError instanceof TypeError
        ? 'Could not connect to the server. Please try again.'
        : logoutError.message || 'Could not sign out. Please try again.');
    } finally {
      setLogoutLoading(false);
    }
  }

  // Open admin dashboard
  function openAdminDashboard() {
    if (!isAdmin) return;

    setCartOpen(false);
    setSelectedBook(null);
    setNotice('');
    setAdminOpen(true);

    window.scrollTo(0, 0);
  }

  // Return to the bookstore
  function closeAdminDashboard() {
    setAdminOpen(false);
    loadBooks();

    window.scrollTo(0, 0);
  }

useEffect(() => {
  if (!canShop || !cartOwner) {
    return;
  }

  if (cartOwner !== getCartKey(currentUser?.username)) {
    return;
  }

  try {
    localStorage.setItem(
      cartOwner,
      JSON.stringify(cart)
    );
  } catch {
    console.warn('Could not save the shopping cart.');
  }
}, [cart, cartOwner, currentUser, canShop]);
// Load the cart for the current account
useEffect(() => {
  if (authLoading) {
    return;
  }

  if (!canShop) {
    setCart({});
    setCartOwner(null);
    setCartOpen(false);
    setOrdersOpen(false);
    return;
  }

  const username = currentUser?.username || null;
  const ownerKey = getCartKey(username);

  if (cartOwner === ownerKey) {
    return;
  }

  setCart(readCart(username));
  setCartOwner(ownerKey);
  setCheckoutError('');

}, [currentUser, authLoading, cartOwner, canShop]);
  const categories = useMemo(
    () => [
      'All books',
      ...new Set(
        books
          .map((book) => book.category)
          .filter(Boolean)
          .sort()
      ),
    ],
    [books]
  );

  const visibleBooks = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return books.filter((book) => {
      const matchesCategory =
        category === 'All books' ||
        book.category === category;

      const text = [
        book.title,
        book.author,
        book.description,
        book.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase();

      return (
        matchesCategory &&
        (!query || text.includes(query))
      );
    });
  }, [books, category, search]);

const cartLines = useMemo(
  () =>
    Object.entries(cartReady ? cart : {})
        .map(([id, quantity]) => {
          const book = books.find(
            (item) => String(item.id) === id
          );

          return book
            ? { book, quantity }
            : null;
        })
        .filter(Boolean),
       [books, cart, cartReady]  );

  const cartCount = cartLines.reduce(
    (total, line) => total + line.quantity,
    0
  );

  const cartTotal = cartLines.reduce(
    (total, line) =>
      total +
      Number(line.book.price || 0) * line.quantity,
    0
  );

function addToCart(book) {
  if (!cartReady || checkoutLoading) return;
    const quantity = cart[book.id] || 0;

    if (
      quantity >= Number(book.stockQuantity || 0)
    ) {
      setNotice(
        'The available stock for this book is already in your bag.'
      );
      return;
    }

    setCart((current) => ({
      ...current,
      [book.id]: (current[book.id] || 0) + 1,
    }));

    setNotice(`${book.title} added to your bag.`);
  }

function changeQuantity(book, delta) {
  if (!cartReady || checkoutLoading) return;
    setCart((current) => {
      const nextQuantity =
        (current[book.id] || 0) + delta;

      if (nextQuantity <= 0) {
        const next = { ...current };
        delete next[book.id];
        return next;
      }

      if (
        delta > 0 &&
        nextQuantity >
        Number(book.stockQuantity || 0)
      ) {
        return current;
      }

      return {
        ...current,
        [book.id]: nextQuantity,
      };
    });
  }
async function handleCheckout() {
  if (!cartReady || checkoutLoading || loading || error) return;

  setCheckoutError('');

  if (!currentUser) {
    setCartOpen(false);
    setAuthOpen(true);
    setNotice('Please sign in to complete your order.');
    return;
  }

  if (!isCustomer) return;

  if (cartLines.length === 0) {
    setCheckoutError('Your bag is empty.');
    return;
  }

  const invalidStock = cartLines.some(
    ({ book, quantity }) =>
      quantity > Number(book.stockQuantity || 0)
  );

  if (invalidStock) {
    setCheckoutError(
      'Please reduce quantities to match available stock.'
    );
    return;
  }

  setCheckoutLoading(true);

  try {
    const csrfResponse = await fetch('/api/auth/csrf', {
      credentials: 'same-origin',
    });

    if (!csrfResponse.ok) {
      throw new Error(await getApiError(csrfResponse, 'Could not prepare checkout.'));
    }

    const csrf = await csrfResponse.json();

    const response = await fetch('/api/orders/checkout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({
        items: cartLines.map(({ book, quantity }) => ({
          bookId: book.id,
          quantity: quantity,
        })),
      }),
    });

    if (response.status === 401) {
      handleSessionExpired();
      return;
    }

    if (!response.ok) {
      const message = await getApiError(response, 'Could not complete your order.');
      if (response.status === 409 || response.status === 404) {
        await loadBooks();
      }
      throw new Error(message);
    }

    const order = await response.json();

    setCart({});
    setCartOpen(false);
    setSelectedBook(null);

    setNotice(
      `Order #${order.id} placed successfully! Total: ${money(order.total)}`
    );

    await loadBooks();

  } catch (checkoutException) {
    setCheckoutError(
      checkoutException instanceof TypeError
        ? 'Could not connect to the server. Please try again.'
        : checkoutException.message || 'Checkout failed.'
    );
  } finally {
    setCheckoutLoading(false);
  }
}
  return (
    <Box className="app-shell">

      {/* Website header */}
      <AppBar
        position="sticky"
        elevation={0}
        color="transparent"
        className="site-header"
      >
        <Toolbar className="header-inner">

          <a
            className="brand"
            href="#top"
            aria-label="BookNest home"
            onClick={() => {
              if (adminOpen) {
                closeAdminDashboard();
              }
            }}
          >
            <span className="brand-icon">b</span>
            <span>booknest</span>
          </a>

          {!adminOpen && (
            <Box className="header-links">

              <a
                className="active-link"
                href="#catalog"
              >
                Discover
              </a>

              <a href="#about">
                Our little library
              </a>

            </Box>
          )}

          {/* Admin dashboard button */}
          {isAdmin && !adminOpen && (
            <Button
              className="admin-dashboard-button"
              variant="outlined"
              onClick={openAdminDashboard}
              sx={{
                color: 'primary.main',
                borderColor: 'primary.main',
                fontWeight: 600,
                mr: 1,
              }}
            >
              Admin Dashboard
            </Button>
          )}

          <IconButton
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
            color="primary"
            sx={{ flexShrink: 0 }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              {mode === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z" />
              )}
            </svg>
          </IconButton>

          {/* Account controls */}
          {currentUser ? (
            <Stack
              className="account-controls"
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ mr: 1 }}
            >
              <Typography
                sx={{
                  color: 'primary.main',
                  fontWeight: 600,
                }}
              >
                Hi, {currentUser.username}
              </Typography>

              {isAdmin && (
                <Chip
                  label="Admin"
                  size="small"
                  sx={{
                    backgroundColor: mode === 'dark' ? '#30483b' : '#d9e5d6',
                    color: 'primary.main',
                    fontWeight: 600,
                  }}
                />
              )}

{isCustomer && (
<Button
  variant="text"
  onClick={() => setOrdersOpen(true)}
  disabled={checkoutLoading || logoutLoading}
  sx={{ color: 'primary.main', fontWeight: 600 }}
>
  My Orders
</Button>
)}

<Button
  variant="text"
  onClick={handleLogout}
  disabled={logoutLoading}
  sx={{ color: 'primary.main' }}
>
  {logoutLoading
    ? 'Signing out...'
    : 'Logout'}
</Button>

            </Stack>
          ) : (
              <Button
              className="sign-in-button"
              variant="text"
              onClick={() => setAuthOpen(true)}
              disabled={authLoading}
              sx={{
                color: 'primary.main',
                fontWeight: 600,
                mr: 1,
              }}
            >
              Sign in
            </Button>
          )}

          {canShop && !adminOpen && (
            <Button
              className="bag-button"
              variant="outlined"
              onClick={() => setCartOpen(true)}
              disabled={!cartReady}
              startIcon={
                <Badge
                  badgeContent={cartCount}
                  color="secondary"
                  max={99}
                >
                  <span className="bag-icon">▱</span>
                </Badge>
              }
            >
              Your bag
            </Button>
          )}

        </Toolbar>
      </AppBar>

      {/* Admin dashboard or bookstore */}
      {adminOpen && isAdmin ? (
        <main id="top">
          <Container
            maxWidth="lg"
            className="page-container"
          >
            <AdminDashboard
              onBack={closeAdminDashboard}
              onBooksChanged={loadBooks}
              onSessionExpired={handleSessionExpired}
            />
          </Container>
        </main>
      ) : (

        <main id="top">
          <Container
            maxWidth="lg"
            className="page-container"
          >

            {/* Hero section */}
            <Box className="hero-section">
              <Box className="hero-copy">

                <Chip
                  className="eyebrow-chip"
                  label="A quieter corner of the internet"
                />

                <Typography
                  variant="h1"
                  className="hero-title"
                >
                  Find a book.
                  <br />
                  <span>Find your next</span>
                  <br />
                  favorite feeling.
                </Typography>

                <Typography className="hero-description">
                  Thoughtful reads for curious minds,
                  late nights, and every little pause
                  in between.
                </Typography>

                <Button
                  variant="contained"
                  size="large"
                  href="#catalog"
                  className="hero-button"
                >
                  Explore the shelves{' '}
                  <span aria-hidden="true">↓</span>
                </Button>

              </Box>

              <Box
                className="hero-art"
                aria-hidden="true"
              >
                <div className="sun-disc" />

                <div className="hero-book hero-book-one">
                  <span>
                    Read
                    <br />
                    slowly.
                  </span>
                </div>

                <div className="hero-book hero-book-two">
                  <span>
                    Make room
                    <br />
                    for wonder.
                  </span>
                </div>

                <div className="hero-spark">✳</div>

                <div className="hero-note">
                  good stories
                  <br />
                  stay with us
                </div>
              </Box>
            </Box>

            {/* Catalog */}
            <Box
              component="section"
              id="catalog"
              className="catalog-section"
            >
              <Box className="section-heading">
                <Box>

                  <Typography className="section-kicker">
                    THE BOOKSHELF
                  </Typography>

                  <Typography
                    variant="h2"
                    className="section-title"
                  >
                    A good place to begin
                  </Typography>

                </Box>

                <Typography className="book-count">
                  {books.length}{' '}
                  {books.length === 1
                    ? 'book'
                    : 'books'}{' '}
                  in the nest
                </Typography>

              </Box>

              <Box className="catalog-tools">

                <TextField
                  className="search-field"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search by title, author, or topic"
                  size="small"
                  slotProps={{
                    htmlInput: {
                      'aria-label': 'Search books',
                    },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <span className="search-glyph">
                            ⌕
                          </span>
                        </InputAdornment>
                      ),
                    },
                  }}
                />

                <Stack
                  direction="row"
                  spacing={1}
                  className="category-list"
                >
                  {categories.map((item) => (
                    <Chip
                      key={item}
                      label={item}
                      clickable
                      onClick={() =>
                        setCategory(item)
                      }
                      className={
                        category === item
                          ? 'category-chip selected'
                          : 'category-chip'
                      }
                    />
                  ))}
                </Stack>

              </Box>

              {loading && (
                <Box className="loading-state">
                  <CircularProgress size={30} />

                  <Typography>
                    Opening the shelves…
                  </Typography>
                </Box>
              )}

              {error && !loading && (
                <Alert
                  severity="error"
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      onClick={loadBooks}
                    >
                      Try again
                    </Button>
                  }
                >
                  {error}
                </Alert>
              )}

              {!loading &&
                !error &&
                visibleBooks.length === 0 && (
                  <Box className="empty-state">

                    <Typography variant="h3">
                      No books found
                    </Typography>

                    <Typography>
                      Try another search or choose a
                      different shelf.
                    </Typography>

                    <Button
                      onClick={() => {
                        setSearch('');
                        setCategory('All books');
                      }}
                    >
                      Clear filters
                    </Button>

                  </Box>
                )}

              {!loading &&
                !error &&
                visibleBooks.length > 0 && (
                  <Box className="book-grid">

                    {visibleBooks.map(
                      (book, index) => (
                        <Card
                          className="book-card"
                          key={book.id}
                          elevation={0}
                        >
                          <CardActionArea
                            onClick={(event) => openBookDetails(event, book)}
                            className="book-card-action"
                          >
                            <Box className="book-art-wrap">
                              <BookCover book={book} />

                              <span className="book-number">
                                0{index + 1}
                              </span>
                            </Box>

                            <CardContent className="book-card-content">

                              <Typography className="book-category">
                                {book.category || 'BOOK'}
                              </Typography>

                              <Typography
                                variant="h3"
                                className="book-title"
                              >
                                {book.title}
                              </Typography>

                              <Typography className="book-author">
                                by {book.author}
                              </Typography>

                            </CardContent>
                          </CardActionArea>

                          <Box className="book-card-footer">

                            <Typography className="book-price">
                              {money(book.price)}
                            </Typography>

                            {canShop && (
                            <Button
                              size="small"
                              onClick={() =>
                                addToCart(book)
                              }
                              disabled={
                                !book.stockQuantity || !cartReady || checkoutLoading
                              }
                            >
                              {book.stockQuantity
                                ? 'Add to bag +'
                                : 'Out of stock'}
                            </Button>
                            )}

                          </Box>
                        </Card>
                      )
                    )}

                  </Box>
                )}

            </Box>

            {/* About */}
            <Box
              component="section"
              id="about"
              className="about-strip"
            >
              <div className="about-mark">“</div>

              <Box>
                <Typography variant="h3">
                  There is always room for one
                  more story.
                </Typography>

                <Typography>
                  Take your time. Your next
                  favorite is waiting on the shelf.
                </Typography>
              </Box>

              <span
                className="about-leaf"
                aria-hidden="true"
              >
                ✳
              </span>

            </Box>

            {/* Footer */}
            <Box
              component="footer"
              className="site-footer"
            >
              <span>booknest © 2026</span>

              <span>
                Made for readers, one page at a time.
              </span>
            </Box>

          </Container>
        </main>
      )}

      {/* Book details dialog */}
      <Dialog
        open={Boolean(selectedBook) && !adminOpen}
        onClose={() => setSelectedBook(null)}
        aria-labelledby="book-details-title"
        slotProps={{ transition: { onExited: restoreBookFocus } }}
        maxWidth="sm"
        fullWidth
      >
        {selectedBook && (
          <>
            <DialogTitle id="book-details-title" className="detail-title">
              A closer look
            </DialogTitle>

            <DialogContent>
              <Box className="detail-layout">

                <BookCover
                  book={selectedBook}
                  large
                />

                <Box>

                  <Typography className="book-category">
                    {selectedBook.category || 'BOOK'}
                  </Typography>

                  <Typography
                    variant="h2"
                    className="detail-book-title"
                  >
                    {selectedBook.title}
                  </Typography>

                  <Typography className="book-author">
                    by {selectedBook.author}
                  </Typography>

                  <Typography className="detail-description">
                    {selectedBook.description ||
                      'A new story is waiting to be discovered.'}
                  </Typography>

                  <Typography className="stock-note">
                    {selectedBook.stockQuantity}{' '}
                    in stock
                  </Typography>

                  <Typography className="detail-price">
                    {money(selectedBook.price)}
                  </Typography>

          </Box>
        </Box>

        <BookQuestions
          key={selectedBook.id}
          bookId={selectedBook.id}
          currentUser={currentUser}
          onSessionExpired={handleSessionExpired}
        />

      </DialogContent>

            <DialogActions className="detail-actions">

              <Button
                onClick={() =>
                  setSelectedBook(null)
                }
              >
                Keep browsing
              </Button>

              {canShop && (
              <Button
                variant="contained"
                disabled={
                  !selectedBook.stockQuantity || !cartReady || checkoutLoading
                }
                onClick={() =>
                  addToCart(selectedBook)
                }
              >
                Add to bag
              </Button>
              )}

            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Shopping cart */}
      <Drawer
        anchor="right"
        open={cartOpen && canShop && !adminOpen}
        onClose={() => setCartOpen(false)}
        slotProps={{
          paper: {
            className: 'cart-drawer',
          },
        }}
      >
        <Box className="cart-heading">
          <Box>

            <Typography className="section-kicker">
              YOUR BOOKS
            </Typography>

            <Typography variant="h2">
              Your bag
            </Typography>

          </Box>

          <IconButton
            aria-label="Close bag"
            onClick={() =>
              setCartOpen(false)
            }
          >
            ×
          </IconButton>

        </Box>

        <Divider />

        {cartLines.length === 0 ? (
          <Box className="empty-cart">

            <Typography variant="h3">
              A little space for a story.
            </Typography>

            <Typography>
              Your bag is empty for now.
            </Typography>

          </Box>
        ) : (
          <>
            <Box className="cart-lines">

              {cartLines.map(
                ({ book, quantity }) => (
                  <Box
                    className="cart-line"
                    key={book.id}
                  >
                    <BookCover book={book} />

                    <Box className="cart-line-copy">

                      <Typography variant="h3">
                        {book.title}
                      </Typography>

                      <Typography>
                        {money(book.price)}
                      </Typography>

                      <Box className="quantity-control">

                        <IconButton
                          size="small"
                          aria-label={`Remove one ${book.title}`}
                          onClick={() =>
                            changeQuantity(book, -1)
                          }
                        >
                          −
                        </IconButton>

                        <span>{quantity}</span>

                        <IconButton
                          size="small"
                          aria-label={`Add one ${book.title}`}
                          onClick={() =>
                            changeQuantity(book, 1)
                          }
                        >
                          +
                        </IconButton>

                      </Box>

                      {quantity > Number(book.stockQuantity || 0) && (
                        <Typography
                          color="error"
                          variant="caption"
                        >
                          Please reduce the quantity.
                          Available stock: {book.stockQuantity}
                        </Typography>
                      )}

                    </Box>
                  </Box>
                )
              )}

            </Box>

            <Box className="cart-total">

              <Typography>
                Subtotal
              </Typography>

              <Typography>
                {money(cartTotal)}
              </Typography>

            </Box>

{checkoutError && (
  <Alert severity="error" className="cart-note">
    {checkoutError}
  </Alert>
)}

{!currentUser && (
  <Alert severity="info" className="cart-note">
    Please sign in to complete your order.
  </Alert>
)}

<Button
  className="checkout-button"
  variant="contained"
  onClick={handleCheckout}
  disabled={
    checkoutLoading ||
    authLoading ||
    loading ||
    Boolean(error) ||
    cartLines.length === 0
  }
>
  {checkoutLoading
    ? 'Processing your order...'
    : currentUser
      ? 'Checkout'
      : 'Sign in to checkout'}
</Button>
          </>
        )}
      </Drawer>

      {/* Notification */}
      <Snackbar
        key={notification.id}
        open={Boolean(notification.message)}
        autoHideDuration={4000}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        message={notification.message}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') setNotice('');
        }}
        action={
          <Button color="inherit" size="small" onClick={() => setNotice('')}>
            Dismiss
          </Button>
        }
      />

      {/* Order history dialog */}
{isCustomer && (
  <OrderHistory
    key={currentUser.username}
    open={ordersOpen}
    onClose={() => setOrdersOpen(false)}
    onSessionExpired={handleSessionExpired}
  />
      )}
            {/* Login / Register dialog */}
      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={(user) => {

  if (user.role === 'CUSTOMER') {
  const userCart = readCart(user.username);
  const guestCart = readCart();
  const mergedCart = { ...userCart };

  // Merge guest cart into the user's cart
  Object.entries(guestCart).forEach(([id, quantity]) => {
    mergedCart[id] = (mergedCart[id] || 0) + quantity;
  });

  try {
    localStorage.setItem(
      getCartKey(user.username),
      JSON.stringify(mergedCart)
    );

    localStorage.removeItem(getCartKey(null));
  } catch {
    console.warn('Could not transfer the guest cart.');
  }

  setCart(mergedCart);
  setCartOwner(getCartKey(user.username));
  } else {
    setCart({});
    setCartOwner(null);
    setCartOpen(false);
  }
  setOrdersOpen(false);
  setCheckoutError('');

  setCurrentUser({
    username: user.username,
    role: user.role,
  });

  setAdminOpen(false);

  setNotice(
    `Welcome back, ${user.username}!`
  );
}}
      />

    </Box>
  );
}
