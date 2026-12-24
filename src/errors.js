export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const validationError = (message) => new ApiError(400, 'VALIDATION_ERROR', message);
export const unauthorized = () => new ApiError(401, 'UNAUTHORIZED', 'Please log in again.');
export const notFound = (message) => new ApiError(404, 'NOT_FOUND', message);
