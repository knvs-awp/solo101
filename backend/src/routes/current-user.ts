import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { eq } from 'drizzle-orm';
import { auth } from 'express-oauth2-jwt-bearer';
import { get_database } from '../db/client.js';
import { profiles } from '../db/schema.js';

let token_check: RequestHandler | undefined;


function auth0_token_check(): RequestHandler | undefined {
  const issuer = process.env['AUTH0_ISSUER_BASE_URL'];
  const audience = process.env['AUTH0_AUDIENCE'];
  if (!issuer || !audience) {
    return undefined;
  }
  token_check ??= auth({ issuerBaseURL: issuer, audience, tokenSigningAlg: 'RS256' });
  return token_check;
}

function reject(response: Response) {
  response.status(401).json({ error: 'sign in required' });
}

function is_token_error(error: unknown): boolean {
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' && status >= 400 && status < 500;
}

// sets locals.auth_sub from the auth0 token, and locals.user_id if a profile exists
// outside production, x-user-id picks a profile directly
export function require_sign_in(request: Request, response: Response, next: NextFunction) {
  const dev_user = request.get('x-user-id');
  if (dev_user && process.env['NODE_ENV'] !== 'production') {
    response.locals['user_id'] = dev_user;
    next();
    return;
  }

  const check = auth0_token_check();
  if (!check) {
    reject(response);
    return;
  }

  check(request, response, (error?: unknown) => {
    if (error) {
      if (is_token_error(error)) {
        reject(response);
      } else {
        next(error);
      }
      return;
    }

    const sub = request.auth?.payload.sub;
    if (!sub) {
      reject(response);
      return;
    }
    response.locals['auth_sub'] = sub;

    get_database()
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.auth_sub, sub))
      .limit(1)
      .then(([profile]) => {
        if (profile) {
          response.locals['user_id'] = profile.id;
        }
        next();
      }, next);
  });
}

// signs in when the request carries credentials, and lets anonymous requests through
export function optional_sign_in(request: Request, response: Response, next: NextFunction) {
  if (!request.get('authorization') && !request.get('x-user-id')) {
    next();
    return;
  }
  require_sign_in(request, response, next);
}

// also requires a profile, created with PUT /me
export function require_user(request: Request, response: Response, next: NextFunction) {
  require_sign_in(request, response, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }
    if (!response.locals['user_id']) {
      response.status(404).json({ error: 'create your profile first' });
      return;
    }
    next();
  });
}

export function user_id(response: Response): string {
  return response.locals['user_id'] as string;
}

export function existing_user_id(response: Response): string | undefined {
  return response.locals['user_id'] as string | undefined;
}

export function auth_sub(response: Response): string | undefined {
  return response.locals['auth_sub'] as string | undefined;
}
