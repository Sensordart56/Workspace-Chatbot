export class AppError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = this.constructor.name;
  }
}
export class UnauthorizedError extends AppError {
  constructor() { super('Please sign in again to continue.', 401); }
}
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have access to this workspace.') { super(message, 403); }
}
export class NotFoundError extends AppError {
  constructor() { super('Resource not found.', 404); }
}
export class ValidationError extends AppError {
  constructor(message = 'Invalid input.') { super(message, 400); }
}
export class UnavailableError extends AppError {
  constructor(message = 'A required service is temporarily unavailable. Please try again.') { super(message, 503); }
}
export class LimitError extends AppError {
  constructor(message = 'The usage limit has been reached. Please try again later.') { super(message, 429); }
}
export function errorResponse(error: unknown): Response {
  if (error instanceof AppError) return Response.json({ error: error.message }, { status: error.statusCode });
  console.error('request_failed', { type: error instanceof Error ? error.name : 'unknown' });
  return Response.json({ error: 'The request could not be completed. Please try again.' }, { status: 500 });
}
