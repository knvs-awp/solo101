import type { NextFunction, Request, Response } from 'express';

// thrown by route handlers when the request itself is invalid
export class bad_request extends Error {}

// drizzle wraps mysql errors, so the mysql code can be on the error or on its cause
function mysql_error_code(error: unknown): string | undefined {
  for (let current = error; current && typeof current === 'object'; current = (current as { cause?: unknown }).cause) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string' && code.startsWith('ER_')) {
      return code;
    }
  }
  return undefined;
}

// bad input becomes a 4xx, and anything unexpected becomes a 500 without leaking details
export function handle_api_error(error: unknown, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof bad_request) {
    response.status(400).json({ error: error.message });
    return;
  }

  // express.json marks malformed bodies with a 400 status
  if ((error as { type?: unknown }).type === 'entity.parse.failed') {
    response.status(400).json({ error: 'request body must be valid json' });
    return;
  }

  switch (mysql_error_code(error)) {
    case 'ER_DUP_ENTRY':
      response.status(409).json({ error: 'already exists' });
      return;
    case 'ER_NO_REFERENCED_ROW_2':
      response.status(400).json({ error: 'a referenced record does not exist' });
      return;
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      response.status(400).json({ error: 'a value is not allowed' });
      return;
  }

  console.error(error);
  response.status(500).json({ error: 'internal server error' });
}
