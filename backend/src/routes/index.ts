import { Router } from 'express';
import { event_routes } from './events.js';
import { friend_routes } from './friends.js';
import { gym_routes } from './gyms.js';
import { profile_routes } from './profiles.js';

export const api_routes = Router();

api_routes.use(profile_routes, friend_routes, event_routes, gym_routes);
