import express, { type ErrorRequestHandler } from 'express';
import { create_database, type database } from './db/client.js';
import { profiles_router } from './routes/profiles.js';

// each backend process shares one pool, created the first time a route needs the database
let shared_pool: ReturnType<typeof create_database> | undefined;
function shared_database(): database {
  shared_pool ??= create_database();
  return shared_pool.db;
}

// tests pass their own database, while the server uses the one from DATABASE_URL
export function create_app(options: { get_database?: () => database } = {}) {
  const app = express();

  // the deploy health check calls this directly on the server
  app.get('/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  // cloudfront forwards /api/* to the backend, so public routes are mounted here
  const api = express.Router();

  api.get('/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  api.use('/profiles', profiles_router(options.get_database ?? shared_database));

  // unknown api paths return json instead of express's html error page
  api.use((_request, response) => {
    response.status(404).json({ error: 'not found' });
  });

  app.use('/api', api);

  // errors return json, and database details stay out of responses
  const handle_error: ErrorRequestHandler = (error, _request, response, _next) => {
    const status = typeof error?.status === 'number' ? error.status : 500;
    if (status === 413) {
      response.status(413).json({ error: 'request body too large' });
    } else if (status >= 400 && status < 500) {
      response.status(400).json({ error: 'invalid request body' });
    } else {
      console.error('request failed', error);
      response.status(500).json({ error: 'internal server error' });
    }
  };
  app.use(handle_error);

  return app;
}

export const app = create_app();
