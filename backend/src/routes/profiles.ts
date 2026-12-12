import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { and, asc, count, desc, eq, getTableColumns, gte, inArray, isNull, ne, or } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { get_database } from '../db/client.js';
import {
  activity_types, badgeList, badges, friends, partner_types, profileSports, profiles, sessionInfo,
  sessionPlayers, sessionPoints, skill_levels, sports,
} from '../db/schema.js';
import { auth_sub, existing_user_id, require_sign_in, require_user, user_id } from './current-user.js';
import { bad_request } from './errors.js';
import {
  body_of, nullable_text, one_of, optional_text, path_param, query_one_of, query_text, required_text,
} from './validate.js';

export const profile_routes = Router();

// every column except auth_sub
const { auth_sub: _auth_sub, ...public_columns } = getTableColumns(profiles);
export const public_profile_columns = public_columns;

async function find_profile(id: string) {
  const [profile] = await get_database().select(public_profile_columns).from(profiles)
    .where(eq(profiles.id, id)).limit(1);
  return profile;
}

function sports_of(ids: string[]) {
  return get_database()
    .select({
      userId: profileSports.userId,
      sportId: profileSports.sportId,
      sportName: sports.sportName,
      skillLevel: profileSports.skillLevel,
      activityType: profileSports.activityType,
      partnerType: profileSports.partnerType,
    })
    .from(profileSports)
    .innerJoin(sports, eq(sports.sportId, profileSports.sportId))
    .where(inArray(profileSports.userId, ids));
}

// a profile is returned with the sports it plays
async function full_profile(id: string) {
  const profile = await find_profile(id);
  if (!profile) {
    return undefined;
  }
  const played = await sports_of([id]);
  return { ...profile, sports: played.map(({ userId: _user, ...sport }) => sport) };
}

// sports is optional, and when sent it replaces the whole list
function parse_sports(value: unknown) {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || value.length > 20) {
    throw new bad_request('sports must be a list of at most 20 sports');
  }
  const parsed = value.map((item: unknown) => {
    if (typeof item !== 'object' || item === null) {
      throw new bad_request('each sport must be an object');
    }
    const sport = item as Record<string, unknown>;
    return {
      sportId: required_text(sport, 'sportId', 36),
      skillLevel: one_of(sport, 'skillLevel', skill_levels),
      activityType: one_of(sport, 'activityType', activity_types),
      partnerType: sport['partnerType'] === undefined ? 'either' : one_of(sport, 'partnerType', partner_types),
    };
  });
  if (new Set(parsed.map((sport) => sport.sportId)).size !== parsed.length) {
    throw new bad_request('each sport can only be listed once');
  }
  return parsed;
}

profile_routes.get('/me', require_user, async (_request, response) => {
  const profile = await full_profile(user_id(response));
  if (!profile) {
    response.status(404).json({ error: 'profile not found' });
    return;
  }
  response.json(profile);
});

// the first save creates the profile
profile_routes.put('/me', require_sign_in, async (request, response) => {
  const body = body_of(request);
  const country_code = nullable_text(body, 'country_code', 2);
  if (country_code !== null && !/^[A-Z]{2}$/.test(country_code)) {
    throw new bad_request('country_code must be two capital letters');
  }
  const fields = {
    display_name: required_text(body, 'display_name', 80),
    bio: optional_text(body, 'bio', 500, ''),
    city: nullable_text(body, 'city', 100),
    region: nullable_text(body, 'region', 100),
    country_code,
  };
  const played = parse_sports(body['sports']);

  const id = existing_user_id(response) ?? randomUUID();
  await get_database().transaction(async (tx) => {
    await tx
      .insert(profiles)
      .values({ id, ...fields, auth_sub: auth_sub(response) ?? null })
      .onDuplicateKeyUpdate({ set: { ...fields, updated_at: new Date() } });

    if (played) {
      await tx.delete(profileSports).where(eq(profileSports.userId, id));
      if (played.length > 0) {
        await tx.insert(profileSports).values(played.map((sport) => ({ userId: id, ...sport })));
      }
    }
  });

  response.json(await full_profile(id));
});

profile_routes.get('/users', require_user, async (_request, response) => {
  const players = await get_database().select(public_profile_columns).from(profiles)
    .where(ne(profiles.id, user_id(response)))
    .orderBy(asc(profiles.display_name), asc(profiles.id));
  response.json(players);
});

profile_routes.get('/users/:id', async (request, response) => {
  const profile = await full_profile(path_param(request, 'id'));
  if (!profile) {
    response.status(404).json({ error: 'user not found' });
    return;
  }
  response.json(profile);
});

// partners share a sport and must agree on the city only when both have set one
// the same skill level and activity rank first, then players with more points
// optional filters: sportId and skillLevel
profile_routes.get('/matches', require_user, async (request, response) => {
  const me = await find_profile(user_id(response));
  if (!me) {
    response.status(404).json({ error: 'profile not found' });
    return;
  }

  const sport_filter = query_text(request, 'sportId');
  const skill_filter = query_one_of(request, 'skillLevel', skill_levels);
  const mine = (await sports_of([me.id])).filter((sport) => !sport_filter || sport.sportId === sport_filter);
  if (mine.length === 0) {
    response.json([]);
    return;
  }

  const filters = [
    inArray(profileSports.sportId, mine.map((sport) => sport.sportId)),
    ne(profileSports.userId, me.id),
    me.city ? or(eq(profiles.city, me.city), isNull(profiles.city)) : undefined,
    skill_filter ? eq(profileSports.skillLevel, skill_filter) : undefined,
  ];

  const candidates = await get_database()
    .select({
      profile: public_profile_columns,
      sportId: profileSports.sportId,
      sportName: sports.sportName,
      skillLevel: profileSports.skillLevel,
      activityType: profileSports.activityType,
      partnerType: profileSports.partnerType,
    })
    .from(profileSports)
    .innerJoin(profiles, eq(profiles.id, profileSports.userId))
    .innerJoin(sports, eq(sports.sportId, profileSports.sportId))
    .where(and(...filters))
    .limit(200);

  const score = (candidate: (typeof candidates)[number]) => {
    const own = mine.find((sport) => sport.sportId === candidate.sportId);
    return (own?.skillLevel === candidate.skillLevel ? 2 : 0) + (own?.activityType === candidate.activityType ? 1 : 0);
  };
  const ranked = candidates
    .map((candidate) => ({ ...candidate, score: score(candidate) }))
    .sort((a, b) => b.score - a.score || b.profile.points - a.profile.points)
    .slice(0, 50);

  response.json(ranked);
});

// what the home page needs in one request
profile_routes.get('/home', require_user, async (_request, response) => {
  const id = user_id(response);
  const me = await find_profile(id);
  if (!me) {
    response.status(404).json({ error: 'profile not found' });
    return;
  }

  const db = get_database();
  const [upcomingEvents, invitations, [requests], [earned]] = await Promise.all([
    db.select({
      sessionId: sessionInfo.sessionId,
      sessionName: sessionInfo.sessionName,
      activityType: sessionInfo.activityType,
      startsAt: sessionInfo.startsAt,
      sportName: sports.sportName,
    })
      .from(sessionPlayers)
      .innerJoin(sessionInfo, eq(sessionInfo.sessionId, sessionPlayers.sessionId))
      .innerJoin(sports, eq(sports.sportId, sessionInfo.sportId))
      .where(and(
        eq(sessionPlayers.playerId, id),
        inArray(sessionPlayers.status, ['accepted', 'attended']),
        gte(sessionInfo.startsAt, new Date()),
      ))
      .orderBy(asc(sessionInfo.startsAt))
      .limit(5),
    db.select({
      invitationId: sessionPlayers.sessionPlayersId,
      sessionId: sessionInfo.sessionId,
      sessionName: sessionInfo.sessionName,
      startsAt: sessionInfo.startsAt,
    })
      .from(sessionPlayers)
      .innerJoin(sessionInfo, eq(sessionInfo.sessionId, sessionPlayers.sessionId))
      .where(and(eq(sessionPlayers.playerId, id), eq(sessionPlayers.status, 'pending')))
      .orderBy(asc(sessionInfo.startsAt)),
    db.select({ total: count() }).from(friends)
      .where(and(eq(friends.friendId, id), eq(friends.status, 'pending'))),
    db.select({ total: count() }).from(badgeList).where(eq(badgeList.userId, id)),
  ]);

  response.json({
    profile: me,
    upcomingEvents,
    invitations,
    pendingFriendRequests: requests?.total ?? 0,
    badgeCount: earned?.total ?? 0,
  });
});

profile_routes.get('/me/points', require_user, async (_request, response) => {
  const me = await find_profile(user_id(response));
  if (!me) {
    response.status(404).json({ error: 'profile not found' });
    return;
  }

  const giver = alias(profiles, 'giver');
  const history = await get_database()
    .select({
      sessionId: sessionPoints.sessionId,
      sessionName: sessionInfo.sessionName,
      giverId: sessionPoints.giverId,
      giverName: giver.display_name,
      created_at: sessionPoints.created_at,
    })
    .from(sessionPoints)
    .innerJoin(sessionInfo, eq(sessionInfo.sessionId, sessionPoints.sessionId))
    .innerJoin(giver, eq(giver.id, sessionPoints.giverId))
    .where(eq(sessionPoints.receiverId, me.id))
    .orderBy(desc(sessionPoints.created_at));

  response.json({ points: me.points, history });
});

profile_routes.get('/me/badges', require_user, async (_request, response) => {
  const earned = await get_database()
    .select({
      badgeId: badges.badgeId,
      badgeName: badges.badgeName,
      badgeDescription: badges.badgeDescription,
      pointsRequired: badges.pointsRequired,
    })
    .from(badgeList)
    .innerJoin(badges, eq(badges.badgeId, badgeList.badgeId))
    .where(eq(badgeList.userId, user_id(response)))
    .orderBy(asc(badges.pointsRequired));
  response.json(earned);
});

// every badge and how many points it needs
profile_routes.get('/badges', async (_request, response) => {
  response.json(await get_database().select().from(badges).orderBy(asc(badges.pointsRequired)));
});
