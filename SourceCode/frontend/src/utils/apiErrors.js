export async function getApiError(
  response,
  fallbackMessage = 'Something went wrong. Please try again.'
) {
  try {
    const data = await response.json();

    // Hide internal server error details
    if (response.status >= 500) {
      return 'A server error occurred. Please try again later.';
    }

    // Handle field validation errors
    if (data.fieldErrors && typeof data.fieldErrors === 'object') {
      const messages = Object.values(data.fieldErrors)
        .filter(message => typeof message === 'string' && message.trim());

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    // Use the backend error message
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Handle responses that are not valid JSON
  }

  // Default messages based on HTTP status
  switch (response.status) {
    case 400:
      return 'Invalid request. Please check your input.';
    case 401:
      return 'Please sign in to continue.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 405:
      return 'This operation is not allowed.';
    case 409:
      return 'The request conflicts with the current data.';
    case 415:
      return 'Unsupported request format.';
    default:
      return response.status >= 500
        ? 'A server error occurred. Please try again later.'
        : fallbackMessage;
  }
}