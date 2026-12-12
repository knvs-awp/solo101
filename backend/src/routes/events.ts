import { createHash, randomUUID } from 'node:crypto';
import { Router } from 'express';
import { and, asc, eq, gte, inArray, lte, notInArray, sql, type SQL } from 'drizzle-orm';
import { get_database } from '../db/client.js';
import {
  activity_types, badgeList, badges, location, profiles, sessionInfo, sessionPlayers, sessionPoints, skill_levels, sports,
} from '../db/schema.js';
import { existing_user_id, optional_sign_in, require_sign_in, require_user, user_id } from './current-user.js';
import { bad_request } from './errors.js';
import {
  body_of, nullable_one_of, one_of, optional_text, path_param, query_date, query_one_of, query_text, required_boolean,
  required_date, required_text,
} from './validate.js';

export const event_routes = Router();

// players who joined or attended can invite others and give points
const joined_statuses = ['accepted', 'attended'];

const player_row_id = (session_id: string, player_id: string) => `${session_id}-${player_id}`;

const event_columns = {
  sessionId: sessionInfo.sessionId,
  sessionName: sessionInfo.sessionName,
  sessionBio: sessionInfo.sessionBio,
  activityType: sessionInfo.activityType,
  skillLevel: sessionInfo.skillLevel,
  startsAt: sessionInfo.startsAt,
  organizerId: sessionInfo.organizerId,
  sportId: sports.sportId,
  sportName: sports.sportName,
  locationId: location.locationId,
  locationName: location.locationName,
  address: location.address,
  cityId: location.cityId,
  organizerName: profiles.display_name,
  participantCount: sql<number>`(select count(*) from ${sessionPlayers}
    where ${sessionPlayers.sessionId} = ${sessionInfo.sessionId} and ${inArray(sessionPlayers.status, joined_statuses)})`
    .mapWith(Number),
};

// joined says whether the signed in player is in the event
function events_query(me: string | undefined) {
  const joined = me
    ? sql`exists (select 1 from ${sessionPlayers} where ${sessionPlayers.sessionId} = ${sessionInfo.sessionId}
      and ${sessionPlayers.playerId} = ${me} and ${inArray(sessionPlayers.status, joined_statuses)})`
    : sql`false`;
  return get_database()
    .select({ ...event_columns, joined: joined.mapWith((value) => Number(value) === 1) })
    .from(sessionInfo)
    .innerJoin(sports, eq(sports.sportId, sessionInfo.sportId))
    .innerJoin(location, eq(location.locationId, sessionInfo.locationId))
    .innerJoin(profiles, eq(profiles.id, sessionInfo.organizerId));
}

async function find_player(session_id: string, player_id: string) {
  const [player] = await get_database()
    .select()
    .from(sessionPlayers)
    .where(and(eq(sessionPlayers.sessionId, session_id), eq(sessionPlayers.playerId, player_id)))
    .limit(1);
  return player;
}

async function find_event(session_id: string) {
  const [event] = await get_database()
    .select()
    .from(sessionInfo)
    .where(eq(sessionInfo.sessionId, session_id))
    .limit(1);
  return event;
}

event_routes.get('/sports', async (_request, response) => {
  response.json(await get_database().select().from(sports).orderBy(sports.sportName));
});

event_routes.post('/sports', require_sign_in, async (request, response) => {
  const sportName = required_text(body_of(request), 'sportName', 100).normalize('NFC').replace(/\s+/g, ' ');
  if (sportName.length > 100 || /\p{Cc}/u.test(sportName)) {
    throw new bad_request('sportName must be at most 100 printable characters');
  }
  const normalized_name = sportName.toLowerCase();
  const db = get_database();
  const [existing] = await db.select().from(sports)
    .where(sql`lower(${sports.sportName}) = ${normalized_name}`)
    .orderBy(sports.sportId)
    .limit(1);
  if (existing) {
    response.json(existing);
    return;
  }

  // A name-derived ID keeps simultaneous requests for the same sport on one row.
  const sportId = `sport-${createHash('sha256').update(normalized_name).digest('hex').slice(0, 30)}`;
  await db.insert(sports).values({ sportId, sportName })
    .onDuplicateKeyUpdate({ set: { sportId } });
  const [saved] = await db.select().from(sports).where(eq(sports.sportId, sportId));
  response.json(saved);
});

// lists upcoming events unless from is given
// optional filters: sportId, skillLevel, activityType, locationId, cityId, from and to
event_routes.get('/events', optional_sign_in, async (request, response) => {
  const sport_id = query_text(request, 'sportId');
  const skill_level = query_one_of(request, 'skillLevel', skill_levels);
  const activity_type = query_one_of(request, 'activityType', activity_types);
  const location_id = query_text(request, 'locationId');
  const city_id = query_text(request, 'cityId');
  const to = query_date(request, 'to');

  const filters: SQL[] = [gte(sessionInfo.startsAt, query_date(request, 'from') ?? new Date())];
  if (to) filters.push(lte(sessionInfo.startsAt, to));
  if (sport_id) filters.push(eq(sessionInfo.sportId, sport_id));
  // an event without a skill level welcomes every level
  if (skill_level) filters.push(sql`(${sessionInfo.skillLevel} is null or ${sessionInfo.skillLevel} = ${skill_level})`);
  if (activity_type) filters.push(eq(sessionInfo.activityType, activity_type));
  if (location_id) filters.push(eq(sessionInfo.locationId, location_id));
  if (city_id) filters.push(eq(location.cityId, city_id));

  response.json(await events_query(existing_user_id(response)).where(and(...filters)).orderBy(asc(sessionInfo.startsAt)).limit(100));
});

event_routes.get('/events/:id', optional_sign_in, async (request, response) => {
  const session_id = path_param(request, 'id');
  const [event] = await events_query(existing_user_id(response)).where(eq(sessionInfo.sessionId, session_id)).limit(1);
  if (!event) {
    response.status(404).json({ error: 'event not found' });
    return;
  }

  const participants = await get_database()
    .select({
      playerId: sessionPlayers.playerId,
      displayName: profiles.display_name,
      status: sessionPlayers.status,
    })
    .from(sessionPlayers)
    .innerJoin(profiles, eq(profiles.id, sessionPlayers.playerId))
    .where(eq(sessionPlayers.sessionId, session_id));

  response.json({ ...event, participants });
});

// the organizer is added as the first participant
event_routes.post('/events', require_user, async (request, response) => {
  const body = body_of(request);
  const organizer_id = user_id(response);
  const sessionId = randomUUID();
  const values = {
    sessionId,
    organizerId: organizer_id,
    locationId: required_text(body, 'locationId', 36),
    sportId: required_text(body, 'sportId', 36),
    sessionName: required_text(body, 'sessionName', 100),
    sessionBio: optional_text(body, 'sessionBio', 500, ''),
    activityType: body['activityType'] === undefined ? 'training' : one_of(body, 'activityType', activity_types),
    skillLevel: nullable_one_of(body, 'skillLevel', skill_levels),
    startsAt: required_date(body, 'startsAt'),
  };
  if (values.startsAt.getTime() < Date.now()) {
    throw new bad_request('startsAt must be in the future');
  }

  await get_database().transaction(async (tx) => {
    await tx.insert(sessionInfo).values(values);
    await tx.insert(sessionPlayers).values({
      sessionPlayersId: player_row_id(sessionId, organizer_id),
      sessionId,
      playerId: organizer_id,
      status: 'accepted',
    });
  });

  response.status(201).json(values);
});

// joining also accepts an earlier invitation
event_routes.post('/events/:id/participants', require_user, async (request, response) => {
  const session_id = path_param(request, 'id');
  const me = user_id(response);
  if (!(await find_event(session_id))) {
    response.status(404).json({ error: 'event not found' });
    return;
  }

  const existing = await find_player(session_id, me);
  if (existing && joined_statuses.includes(existing.status)) {
    response.status(409).json({ error: 'you already joined this event' });
    return;
  }

  const db = get_database();
  if (existing) {
    await db.update(sessionPlayers).set({ status: 'accepted' })
      .where(eq(sessionPlayers.sessionPlayersId, existing.sessionPlayersId));
  } else {
    await db.insert(sessionPlayers).values({
      sessionPlayersId: player_row_id(session_id, me),
      sessionId: session_id,
      playerId: me,
      status: 'accepted',
    });
  }
  response.status(201).json({ sessionId: session_id, playerId: me, status: 'accepted' });
});

// the organizer stays in their own event
event_routes.delete('/events/:id/participants/me', require_user, async (request, response) => {
  const session_id = path_param(request, 'id');
  const me = user_id(response);
  const event = await find_event(session_id);
  if (!event) {
    response.status(404).json({ error: 'event not found' });
    return;
  }
  if (event.organizerId === me) {
    response.status(403).json({ error: 'the organizer cannot leave their own event' });
    return;
  }

  const [result] = await get_database()
    .delete(sessionPlayers)
    .where(and(
      eq(sessionPlayers.sessionId, session_id),
      eq(sessionPlayers.playerId, me),
      eq(sessionPlayers.status, 'accepted'),
    ));
  if (result.affectedRows === 0) {
    response.status(404).json({ error: 'you have not joined this event' });
    return;
  }
  response.status(204).end();
});

event_routes.post('/events/:id/invitations', require_user, async (request, response) => {
  const session_id = path_param(request, 'id');
  const invitee_id = required_text(body_of(request), 'userId', 36);
  const inviter = await find_player(session_id, user_id(response));
  if (!inviter || !joined_statuses.includes(inviter.status)) {
    response.status(403).json({ error: 'only players in this event can invite others' });
    return;
  }
  if (await find_player(session_id, invitee_id)) {
    response.status(409).json({ error: 'this player is already invited or joined' });
    return;
  }

  const invitationId = player_row_id(session_id, invitee_id);
  await get_database().insert(sessionPlayers).values({
    sessionPlayersId: invitationId,
    sessionId: session_id,
    playerId: invitee_id,
    status: 'pending',
  });
  response.status(201).json({ invitationId, status: 'pending' });
});

// only the invited player can accept or decline
event_routes.put('/events-invitations/:id', require_user, async (request, response) => {
  const status = one_of(body_of(request), 'status', ['accepted', 'declined']);
  const [result] = await get_database()
    .update(sessionPlayers)
    .set({ status })
    .where(and(
      eq(sessionPlayers.sessionPlayersId, path_param(request, 'id')),
      eq(sessionPlayers.playerId, user_id(response)),
      eq(sessionPlayers.status, 'pending'),
    ));

  if (result.affectedRows === 0) {
    response.status(404).json({ error: 'pending invitation not found' });
    return;
  }
  response.json({ invitationId: path_param(request, 'id'), status });
});

// only the organizer confirms who showed up
event_routes.put('/events/:id/participants/:userId/attendance', require_user, async (request, response) => {
  const session_id = path_param(request, 'id');
  const player_id = path_param(request, 'userId');
  const attended = required_boolean(body_of(request), 'attended');

  const event = await find_event(session_id);
  if (!event) {
    response.status(404).json({ error: 'event not found' });
    return;
  }
  if (event.organizerId !== user_id(response)) {
    response.status(403).json({ error: 'only the organizer can confirm attendance' });
    return;
  }

  const status = attended ? 'attended' : 'accepted';
  const [result] = await get_database()
    .update(sessionPlayers)
    .set({ status })
    .where(and(
      eq(sessionPlayers.sessionId, session_id),
      eq(sessionPlayers.playerId, player_id),
      inArray(sessionPlayers.status, joined_statuses),
    ));

  if (result.affectedRows === 0) {
    response.status(404).json({ error: 'player has not joined this event' });
    return;
  }
  response.json({ sessionId: session_id, playerId: player_id, status });
});

// both players must have confirmed attendance, and each pair gets one point per event
event_routes.post('/events/:id/points', require_user, async (request, response) => {
  const session_id = path_param(request, 'id');
  const giver_id = user_id(response);
  const receiver_id = required_text(body_of(request), 'userId', 36);
  if (receiver_id === giver_id) {
    throw new bad_request('you cannot give yourself a point');
  }

  const [giver, receiver] = await Promise.all([
    find_player(session_id, giver_id),
    find_player(session_id, receiver_id),
  ]);
  if (giver?.status !== 'attended' || receiver?.status !== 'attended') {
    response.status(403).json({ error: 'both players need confirmed attendance at this event' });
    return;
  }

  // the point and any badges it unlocks are saved together
  const result = await get_database().transaction(async (tx) => {
    await tx.insert(sessionPoints).values({ sessionId: session_id, giverId: giver_id, receiverId: receiver_id });
    await tx.update(profiles).set({ points: sql`${profiles.points} + 1` }).where(eq(profiles.id, receiver_id));

    const [updated] = await tx.select({ points: profiles.points }).from(profiles)
      .where(eq(profiles.id, receiver_id)).limit(1);
    const points = updated?.points ?? 0;

    const owned = tx.select({ badgeId: badgeList.badgeId }).from(badgeList).where(eq(badgeList.userId, receiver_id));
    const unlocked = await tx.select({ badgeId: badges.badgeId, badgeName: badges.badgeName }).from(badges)
      .where(and(lte(badges.pointsRequired, points), notInArray(badges.badgeId, owned)));
    if (unlocked.length > 0) {
      await tx.insert(badgeList).values(unlocked.map((badge) => ({ userId: receiver_id, badgeId: badge.badgeId })));
    }
    return { points, newBadges: unlocked };
  });

  response.status(201).json({ userId: receiver_id, ...result });
});
