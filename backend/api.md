# api routes

every route is served under `/api`, so `GET /me` is `GET /api/me`. bodies and responses are json, and errors come back as `{ "error": "..." }`.

## signed in user

auth0 is not wired in yet. until it is, local requests name the signed in profile with an `x-user-id` header, and routes marked with a lock return 401 without it. production refuses the header, so locked routes only work locally for now. the auth0 change only needs to replace `require_user` in `src/routes/current-user.ts`.

## local test data

after `npm run db:migrate`, load `sql/test-data.sql` into the local database and send `x-user-id: test1` (or test2, test3).

## routes

| method | path | purpose |
| --- | --- | --- |
| GET 🔒 | /me | your profile with the sports you play |
| PUT 🔒 | /me | create or update your profile, `sports` replaces your sports list |
| GET | /users/:id | another person's profile |
| GET 🔒 | /matches | partners who play your sports in your city, optional `sportId` and `skillLevel` |
| GET 🔒 | /home | your upcoming events, invitations, pending friend requests and badge count |
| GET 🔒 | /friends | your accepted friends |
| GET 🔒 | /friend-requests | requests waiting for your answer |
| POST 🔒 | /friend-requests | send a request, body `{ friendId }` |
| PUT 🔒 | /friend-requests/:id | answer a request, body `{ status: accepted or declined }` |
| GET | /sports | every sport |
| GET | /events | upcoming events, optional `sportId`, `skillLevel`, `activityType`, `locationId`, `cityId`, `from`, `to` |
| GET | /events/:id | an event and its participants |
| POST 🔒 | /events | organize an event, body `{ locationId, sportId, sessionName, sessionBio?, activityType?, skillLevel?, startsAt }` |
| POST 🔒 | /events/:id/participants | join an event, also accepts an invitation |
| POST 🔒 | /events/:id/invitations | invite someone, body `{ userId }` |
| PUT 🔒 | /events-invitations/:id | answer an invitation, body `{ status: accepted or declined }` |
| PUT 🔒 | /events/:id/participants/:userId/attendance | organizer confirms attendance, body `{ attended }` |
| POST 🔒 | /events/:id/points | give a point after both players attended, body `{ userId }` |
| GET 🔒 | /me/points | your points and who gave them |
| GET 🔒 | /me/badges | badges you earned |
| GET | /badges | every badge and the points it needs |
| GET | /gyms | gyms, optional `cityId`, or `lat`, `lng` and `radiusKm` to sort by distance for the map |
| GET | /gyms/:id | a gym's address, contact details and coordinates |

skill levels are `beginner`, `intermediate` and `advanced`. activities are `training`, `friendly game` and `sparring`. partner types are `partner`, `group` and `either`. badges are awarded automatically when a profile reaches their `pointsRequired`.
