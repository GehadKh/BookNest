import { useEffect, useState } from 'react';

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Stack,
  TextField,
  Typography
} from '@mui/material';

import { getApiError } from './utils/apiErrors';

export default function BookQuestions({ bookId, currentUser, onSessionExpired }) {

  const [questions, setQuestions] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');

  const isCustomer = currentUser?.role === 'CUSTOMER';
  const isAdmin = currentUser?.role === 'ADMIN';

  // Load questions for the selected book
  useEffect(() => {
    const controller = new AbortController();

    async function loadQuestions() {
      setLoading(true);
      setError('');
      setQuestions([]);
      setQuestion('');
      setSuccess('');
      setSubmitError('');

      try {
        const response = await fetch(
          `/api/books/${bookId}/questions`,
          {
            signal: controller.signal,
            credentials: 'same-origin',
            headers: {
              Accept: 'application/json'
            }
          }
        );

        if (!response.ok) {
          throw new Error(
            await getApiError(
              response,
              'Could not load questions.'
            )
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid questions response.');
        }

        if (!controller.signal.aborted) {
          setQuestions(data);
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          if (err instanceof TypeError) {
            setError(
              'Could not connect to the server. Check that the backend is running.'
            );
          } else if (err instanceof SyntaxError) {
            setError('Invalid response from the server.');
          } else {
            setError(
              err.message || 'Could not load questions.'
            );
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadQuestions();

    return () => controller.abort();

  }, [bookId]);

  // Submit a new question
  async function handleSubmit(event) {
    event.preventDefault();

    if (!isCustomer || submitting || loading || error) {
      return;
    }

    setSubmitError('');
    setSuccess('');

    if (!question.trim()) {
      setSubmitError('Please enter a question.');
      return;
    }

    if (question.length > 1000) {
      setSubmitError(
        'Question must not exceed 1000 characters.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const csrfResponse = await fetch('/api/auth/csrf', {
        credentials: 'same-origin'
      });

      if (!csrfResponse.ok) {
        throw new Error(
          await getApiError(
            csrfResponse,
            'Could not prepare your request.'
          )
        );
      }

      const csrf = await csrfResponse.json();

      if (!csrf?.headerName || !csrf?.token) {
        throw new Error('Invalid security token response.');
      }

      const response = await fetch(
        `/api/books/${bookId}/questions`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            [csrf.headerName]: csrf.token
          },
          body: JSON.stringify({
            question: question.trim()
          })
        }
      );

      if (response.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }

      if (!response.ok) {
        throw new Error(
          await getApiError(
            response,
            'Could not submit your question.'
          )
        );
      }

      const newQuestion = await response.json();

      if (
        !newQuestion ||
        typeof newQuestion !== 'object' ||
        newQuestion.id == null ||
        typeof newQuestion.question !== 'string'
      ) {
        throw new Error(
          'Invalid question response. Reopen the book details to check whether your question was saved.'
        );
      }

      setQuestions(previous => [
        newQuestion,
        ...previous
      ]);

      setQuestion('');

      setSuccess(
        'Your question has been submitted successfully!'
      );

    } catch (err) {
      if (err instanceof TypeError) {
        setSubmitError(
          'Could not connect to the server. Check that the backend is running.'
        );
      } else if (err instanceof SyntaxError) {
        setSubmitError(
          'Invalid response from the server. Reopen the book details to check whether your question was saved.'
        );
      } else {
        setSubmitError(
          err.message || 'Could not submit your question.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box sx={{ mt: 4 }}>

      <Divider sx={{ mb: 3 }} />

      <Typography
        variant="h6"
        component="h2"
        fontWeight={700}
        gutterBottom
      >
        Questions & Answers
      </Typography>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mb: 3 }}
      >
        Have a question about this book?
        Explore answers from the BookNest team.
      </Typography>

      {/* Loading state */}
      {loading && (
        <Stack
          alignItems="center"
          spacing={1}
          sx={{ py: 3 }}
        >
          <CircularProgress size={28} />

          <Typography variant="body2">
            Loading questions...
          </Typography>
        </Stack>
      )}

      {/* Error state */}
      {!loading && error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Empty state */}
      {!loading && !error && questions.length === 0 && (
        <Box
          sx={{
            py: 3,
            px: 2,
            textAlign: 'center',
            bgcolor: 'action.hover',
            borderRadius: 2
          }}
        >
          <Typography fontWeight={600}>
            No questions yet
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            {isAdmin ? 'Customer questions will appear here.' : 'Be the first to ask a question about this book.'}
          </Typography>
        </Box>
      )}

      {/* Questions and answers */}
      {!loading && !error && (
        <Stack spacing={2}>

          {questions.map(item => (
            <Card
              key={item.id}
              variant="outlined"
              sx={{ borderRadius: 3 }}
            >
              <CardContent>

                <Typography
                  fontWeight={600}
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  {item.question}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  Asked by {item.username} ·{' '}
                  {new Date(
                    item.createdAt
                  ).toLocaleDateString()}
                </Typography>

                <Divider sx={{ my: 2 }} />

                {item.answer ? (
                  <Box
                    sx={{
                      bgcolor: 'action.hover',
                      borderRadius: 2,
                      p: 2
                    }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      color="primary"
                      gutterBottom
                    >
                      BookNest Team
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{ overflowWrap: 'anywhere' }}
                    >
                      {item.answer}
                    </Typography>
                  </Box>
                ) : (
                  <Chip
                    label="Awaiting answer"
                    size="small"
                    color="warning"
                    variant="outlined"
                  />
                )}

              </CardContent>
            </Card>
          ))}

        </Stack>
      )}

      {/* Question submission form */}
      <Box sx={{ mt: 3 }}>

        {isCustomer ? (
          <Box component="form" onSubmit={handleSubmit}>

            <Stack spacing={2}>

              <Typography fontWeight={600}>
                Ask a Question
              </Typography>

              {submitError && (
                <Alert severity="error">
                  {submitError}
                </Alert>
              )}

              {success && (
                <Alert severity="success">
                  {success}
                </Alert>
              )}

              <TextField
                label="Your question"
                placeholder="What would you like to know?"
                multiline
                minRows={3}
                fullWidth
                required
                value={question}
                disabled={submitting}
                onChange={event => {
                  setQuestion(event.target.value);
                  setSubmitError('');
                  setSuccess('');
                }}
                slotProps={{
                  htmlInput: { maxLength: 1000 }
                }}
                helperText={`${question.length}/1000 characters`}
              />

              <Button
                type="submit"
                variant="contained"
                disabled={
                  submitting ||
                  loading ||
                  Boolean(error) ||
                  !question.trim()
                }
                sx={{
                  alignSelf: {
                    xs: 'stretch',
                    sm: 'flex-end'
                  },
                  textTransform: 'none',
                  borderRadius: 2
                }}
              >
                {submitting
                  ? 'Submitting...'
                  : 'Submit Question'}
              </Button>

            </Stack>
          </Box>
        ) : !currentUser ? (
          <Alert severity="info">
            Please sign in to ask a question.
          </Alert>
        ) : null}

      </Box>

    </Box>
  );
}