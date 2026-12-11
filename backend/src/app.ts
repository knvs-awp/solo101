import express from 'express';
import { handle_api_error } from './routes/errors.js';
import { api_routes } from './routes/index.js';

export const app = express();

// the deploy health check calls this directly on the server
app.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

// cloudfront forwards /api/* to the backend, so public routes are mounted here
export const api = express.Router();

api.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

api.use(express.json({ limit: '100kb' }));
api.use(api_routes);

// unknown api paths return json instead of express's html error page
api.use((_request, response) => {
  response.status(404).json({ error: 'not found' });
});

// errors thrown by api routes become json responses
api.use(handle_api_error);

app.use('/api', api);
