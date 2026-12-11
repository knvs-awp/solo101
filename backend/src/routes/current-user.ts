import type { NextFunction, Request, Response } from 'express';

// auth0 is not wired in yet, so local development names the signed in profile with an x-user-id header
// production refuses the header, and auth0 token checks will replace this function
export function require_user(request: Request, response: Response, next: NextFunction) {
  const header = request.get('x-user-id');
  if (process.env['NODE_ENV'] === 'production' || !header) {
    response.status(401).json({ error: 'sign in required' });
    return;
  }
  response.locals['user_id'] = header;
  next();
}

export function user_id(response: Response): string {
  return response.locals['user_id'] as string;
}
