export class ApiError extends Error {
  constructor(status, code, message, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  let failure = error;
  if (error.type === 'entity.parse.failed') {
    failure = new ApiError(400, 'VALIDATION_ERROR', 'The request body must be valid JSON.');
  } else if (error.status === 413) {
    failure = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The request body exceeds the size limit.');
  } else if (!(error instanceof ApiError)) {
    console.error('Unhandled API error:', error);
    failure = new ApiError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
  }

  response.status(failure.status).json({
    error: {
      code: failure.code,
      message: failure.message,
      details: failure.details,
      serverNow: new Date().toISOString(),
    },
  });
}
