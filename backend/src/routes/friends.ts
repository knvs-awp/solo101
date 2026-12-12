import { Router } from 'express';
import { and, asc, eq, inArray, or } from 'drizzle-orm';
import { get_database } from '../db/client.js';
import { friends, profiles } from '../db/schema.js';
import { require_user, user_id } from './current-user.js';
import { public_profile_columns } from './profiles.js';
import { bad_request } from './errors.js';
import { body_of, one_of, path_param, required_text } from './validate.js';

export const friend_routes = Router();

friend_routes.get('/friends', require_user, async (_request, response) => {
  const me = user_id(response);
  const db = get_database();

  // a friendship is one accepted request, sent by either person
  const rows = await db
    .select({ userId: friends.userId, friendId: friends.friendId })
    .from(friends)
    .where(and(eq(friends.status, 'accepted'), or(eq(friends.userId, me), eq(friends.friendId, me))));
  const friend_ids = rows.map((row) => (row.userId === me ? row.friendId : row.userId));
  if (friend_ids.length === 0) {
    response.json([]);
    return;
  }

  response.json(await db.select(public_profile_columns).from(profiles).where(inArray(profiles.id, friend_ids)));
});

// pending requests, with the other person's profile
function pending_requests(column: 'userId' | 'friendId', me: string) {
  const other = column === 'friendId' ? friends.userId : friends.friendId;
  return get_database()
    .select({ friendListId: friends.friendListId, profile: public_profile_columns })
    .from(friends)
    .innerJoin(profiles, eq(profiles.id, other))
    .where(and(eq(friends[column], me), eq(friends.status, 'pending')));
}

// requests sent to the signed in user
friend_routes.get('/friend-requests', require_user, async (_request, response) => {
  response.json(await pending_requests('friendId', user_id(response)));
});

// requests the signed in user sent that are still waiting
friend_routes.get('/friend-requests/sent', require_user, async (_request, response) => {
  response.json(await pending_requests('userId', user_id(response)));
});

friend_routes.post('/friend-requests', require_user, async (request, response) => {
  const me = user_id(response);
  const friend_id = required_text(body_of(request), 'friendId', 36);
  if (friend_id === me) {
    throw new bad_request('you cannot send a friend request to yourself');
  }

  const result = await get_database().transaction(async (tx) => {
    // Lock both profiles in the same order so requests in opposite directions cannot race.
    const pair = await tx.select({ id: profiles.id }).from(profiles)
      .where(inArray(profiles.id, [me, friend_id])).orderBy(asc(profiles.id)).for('update');
    if (pair.length !== 2) return null;

    const [existing] = await tx.select({ friendListId: friends.friendListId })
      .from(friends)
      .where(or(
        and(eq(friends.userId, me), eq(friends.friendId, friend_id)),
        and(eq(friends.userId, friend_id), eq(friends.friendId, me)),
      ))
      .limit(1);
    if (existing) return { created: false, friendListId: existing.friendListId };

    const friendListId = `${me}-${friend_id}`;
    await tx.insert(friends).values({ friendListId, userId: me, friendId: friend_id, status: 'pending' });
    return { created: true, friendListId };
  });
  if (!result) {
    response.status(404).json({ error: 'player not found' });
    return;
  }
  if (!result.created) {
    response.status(409).json({ error: 'a friend request already exists', friendListId: result.friendListId });
    return;
  }
  response.status(201).json({ friendListId: result.friendListId, status: 'pending' });
});

// only the person who received the request can accept or decline it
friend_routes.put('/friend-requests/:id', require_user, async (request, response) => {
  const status = one_of(body_of(request), 'status', ['accepted', 'declined']);
  const [result] = await get_database()
    .update(friends)
    .set({ status })
    .where(and(
      eq(friends.friendListId, path_param(request, 'id')),
      eq(friends.friendId, user_id(response)),
      eq(friends.status, 'pending'),
    ));

  if (result.affectedRows === 0) {
    response.status(404).json({ error: 'pending friend request not found' });
    return;
  }
  response.json({ friendListId: path_param(request, 'id'), status });
});
