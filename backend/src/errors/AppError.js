class AppError extends Error {
  constructor(statusCode, code, message, fields = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

const Errors = {
  validation: (message = "Validation failed.", fields = undefined) =>
    new AppError(400, "VALIDATION_ERROR", message, fields),
  unauthorized: (message = "Authentication required.") =>
    new AppError(401, "UNAUTHENTICATED", message),
  forbidden: (message = "You do not have permission to perform this action.") =>
    new AppError(403, "FORBIDDEN", message),
  notFound: (message = "Requested resource was not found.") =>
    new AppError(404, "NOT_FOUND", message),
  conflict: (message = "Resource already exists or conflicts with current state.") =>
    new AppError(409, "CONFLICT", message),
  unprocessable: (message = "Request cannot be processed.") =>
    new AppError(422, "UNPROCESSABLE_ENTITY", message),
  rateLimited: (message = "Too many requests. Please try again later.") =>
    new AppError(429, "RATE_LIMITED", message),
  unavailable: (message = "Service temporarily unavailable.") =>
    new AppError(503, "SERVICE_UNAVAILABLE", message),
};

module.exports = { AppError, Errors };
