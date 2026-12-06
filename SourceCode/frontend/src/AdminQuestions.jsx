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

function errorMessage(err, fallback) {
  if (err instanceof TypeError) {
    return 'Could not connect to the server. Check that the backend is running.';
  }
  if (err instanceof SyntaxError) {
    return 'Invalid response from the server. Reopen the dashboard to check the current data.';
  }
  return err?.message || fallback;
}

export default function AdminQuestions({ onSessionExpired }) {

  const [questions, setQuestions] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [success, setSuccess] = useState('');

  // Load all questions
  useEffect(() => {
    const controller = new AbortController();

    async function loadQuestions() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/admin/questions', {
          signal: controller.signal,
          credentials: 'same-origin',
          headers: { Accept: 'application/json' }
        });

        if (response.status === 401 && !controller.signal.aborted && onSessionExpired) {
          onSessionExpired();
          return;
        }

        if (!response.ok) {
          throw new Error(await getApiError(response, 'Could not load questions.'));
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid questions response.');
        }

        if (!controller.signal.aborted) {
          setQuestions(data);

          const initialAnswers = {};

          data.forEach(item => {
            initialAnswers[item.id] = item.answer || '';
          });

          setAnswers(initialAnswers);
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(errorMessage(err, 'Could not load questions.'));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadQuestions();

    return () => controller.abort();

  }, [retryCount]);

  // Filter questions
  const unansweredCount = questions.filter(
    item => !item.answer
  ).length;

  const answeredCount = questions.length - unansweredCount;

  const visibleQuestions = questions.filter(item => {
    if (filter === 'unanswered') return !item.answer;
    if (filter === 'answered') return Boolean(item.answer);

    return true;
  });

  // Save or update an answer
  async function handleSave(questionId) {

    if (savingId !== null || loading || error) return;

    const answer = (answers[questionId] || '').trim();

    setSaveError('');
    setSuccess('');

    if (!answer) {
      setSaveError('Please enter an answer.');
      return;
    }

    if (answer.length > 2000) {
      setSaveError('Answer must not exceed 2000 characters.');
      return;
    }

    setSavingId(questionId);

    try {
      const csrfResponse = await fetch('/api/auth/csrf', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      });

      if (csrfResponse.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }

      if (!csrfResponse.ok) {
        throw new Error(await getApiError(csrfResponse, 'Could not prepare your request.'));
      }

      const csrf = await csrfResponse.json();

      if (!csrf?.headerName || !csrf?.token) {
        throw new Error('Invalid security token response.');
      }

      const response = await fetch(
        `/api/admin/questions/${questionId}/answer`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            [csrf.headerName]: csrf.token
          },
          body: JSON.stringify({ answer })
        }
      );

      if (response.status === 401 && onSessionExpired) {
        onSessionExpired();
        return;
      }

      if (!response.ok) {
        throw new Error(await getApiError(response, 'Could not save the answer.'));
      }

      const updatedQuestion = await response.json();

      if (!updatedQuestion || updatedQuestion.id !== questionId ||
          typeof updatedQuestion.answer !== 'string') {
        throw new Error('Invalid answer response. Reopen the dashboard to check whether the answer was saved.');
      }

      setQuestions(previous =>
        previous.map(item =>
          item.id === questionId
            ? updatedQuestion
            : item
        )
      );

      setAnswers(previous => ({
        ...previous,
        [questionId]: updatedQuestion.answer
      }));

      setSuccess('Answer saved successfully!');

    } catch (err) {
      setSaveError(errorMessage(err, 'Could not save the answer.'));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <Box sx={{ mt: 4 }}>

      <Divider sx={{ mb: 3 }} />

      <Typography
        variant="h5"
        component="h2"
        fontWeight={700}
        gutterBottom
      >
        Questions Management
      </Typography>

      <Typography
        color="text.secondary"
        variant="body2"
        sx={{ mb: 3 }}
      >
        Review customer questions and provide helpful answers.
      </Typography>

      {/* Question statistics */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(3, 1fr)'
          },
          gap: 2,
          mb: 3
        }}
      >
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Typography color="text.secondary" variant="body2">
              Total Questions
            </Typography>

            <Typography variant={loading || error ? "h6" : "h4"} fontWeight={700}>
              {loading ? 'Loading...' : error ? 'Unavailable' : questions.length}
            </Typography>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Typography color="text.secondary" variant="body2">
              Awaiting Answer
            </Typography>

            <Typography
              variant={loading || error ? "h6" : "h4"}
              fontWeight={700}
              color="warning.main"
            >
              {loading ? 'Loading...' : error ? 'Unavailable' : unansweredCount}
            </Typography>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Typography color="text.secondary" variant="body2">
              Answered
            </Typography>

            <Typography
              variant={loading || error ? "h6" : "h4"}
              fontWeight={700}
              color="success.main"
            >
              {loading ? 'Loading...' : error ? 'Unavailable' : answeredCount}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* Question filters */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ mb: 3 }}
      >
        <Button
          variant={filter === 'all' ? 'contained' : 'outlined'}
          disabled={loading || Boolean(error)}
          onClick={() => setFilter('all')}
        >
          All Questions
        </Button>

        <Button
          variant={
            filter === 'unanswered' ? 'contained' : 'outlined'
          }
          disabled={loading || Boolean(error)}
          onClick={() => setFilter('unanswered')}
        >
          Unanswered
        </Button>

        <Button
          variant={
            filter === 'answered' ? 'contained' : 'outlined'
          }
          disabled={loading || Boolean(error)}
          onClick={() => setFilter('answered')}
        >
          Answered
        </Button>
      </Stack>

      {/* Feedback messages */}
      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess('')}
          sx={{ mb: 2 }}
        >
          {success}
        </Alert>
      )}

      {saveError && (
        <Alert
          severity="error"
          onClose={() => setSaveError('')}
          sx={{ mb: 2 }}
        >
          {saveError}
        </Alert>
      )}

      {/* Loading state */}
      {loading && (
        <Stack alignItems="center" spacing={2} sx={{ py: 4 }}>
          <CircularProgress size={30} />

          <Typography>
            Loading questions...
          </Typography>
        </Stack>
      )}

      {/* Error state */}
      {!loading && error && (
        <Alert severity="error" action={
          <Button color="inherit" size="small" onClick={() => setRetryCount(value => value + 1)}>
            Try again
          </Button>
        }>
          {error}
        </Alert>
      )}

      {/* Empty state */}
      {!loading && !error && visibleQuestions.length === 0 && (
        <Box
          sx={{
            py: 4,
            px: 2,
            textAlign: 'center',
            bgcolor: 'action.hover',
            borderRadius: 3
          }}
        >
          <Typography fontWeight={600}>
            No questions found
          </Typography>

          <Typography variant="body2" color="text.secondary">
            There are no questions matching this filter.
          </Typography>
        </Box>
      )}

      {/* Questions list */}
      {!loading && !error && (
        <Stack spacing={2}>

          {visibleQuestions.map(item => (
            <Card
              key={item.id}
              variant="outlined"
              sx={{ borderRadius: 3 }}
            >
              <CardContent>

                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                >
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {item.bookTitle}
                  </Typography>

                  <Chip
                    label={
                      item.answer ? 'Answered' : 'Awaiting answer'
                    }
                    color={item.answer ? 'success' : 'warning'}
                    size="small"
                    variant="outlined"
                  />
                </Stack>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ overflowWrap: 'anywhere' }}
                >
                  Question #{item.id} · Asked by {item.username}
                  {' · '}
                  {new Date(item.createdAt).toLocaleString()}
                </Typography>

                <Box
                  sx={{
                    bgcolor: 'action.hover',
                    p: 2,
                    borderRadius: 2,
                    my: 2
                  }}
                >
                  <Typography
                    fontWeight={600}
                    sx={{
                      overflowWrap: 'anywhere',
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {item.question}
                  </Typography>
                </Box>

                <Divider sx={{ mb: 2 }} />

                <Stack spacing={2}>

                  <TextField
                    label="Your answer"
                    placeholder="Write a helpful answer..."
                    multiline
                    minRows={3}
                    fullWidth
                    value={answers[item.id] || ''}
                    disabled={savingId !== null}
                    onChange={event => {
                      setAnswers(previous => ({
                        ...previous,
                        [item.id]: event.target.value
                      }));

                      setSuccess('');
                      setSaveError('');
                    }}
                    slotProps={{
                      htmlInput: { maxLength: 2000 }
                    }}
                    helperText={
                      `${(answers[item.id] || '').length}/2000 characters`
                    }
                  />

                  {item.answeredAt && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Last answered:{' '}
                      {new Date(item.answeredAt).toLocaleString()}
                    </Typography>
                  )}

                  <Button
                    variant="contained"
                    onClick={() => handleSave(item.id)}
                    disabled={
                      savingId !== null ||
                      !(answers[item.id] || '').trim() ||
                      (answers[item.id] || '').trim() ===
                        (item.answer || '')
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
                    {savingId === item.id
                      ? 'Saving...'
                      : item.answer
                        ? 'Update Answer'
                        : 'Submit Answer'}
                  </Button>

                </Stack>

              </CardContent>
            </Card>
          ))}

        </Stack>
      )}

    </Box>
  );
}