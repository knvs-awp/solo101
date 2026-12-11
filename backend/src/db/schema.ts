import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import {
  char, check, datetime, decimal, foreignKey, index, int, mysqlTable, primaryKey, uniqueIndex, varchar,
} from 'drizzle-orm/mysql-core';

// shared value lists for profiles and events
export const skill_levels = ['beginner', 'intermediate', 'advanced'] as const;
export const activity_types = ['training', 'friendly game', 'sparring'] as const;
export const partner_types = ['partner', 'group', 'either'] as const;
const sql_list = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(', '));

// drizzle generates uuid strings on insert, while raw sql inserts require an id
export const profiles = mysqlTable('profiles', {
  id: char('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  display_name: varchar('display_name', { length: 80 }).notNull(),
  bio: varchar('bio', { length: 500 }).notNull().default(''),
  city: varchar('city', { length: 100 }),
  region: varchar('region', { length: 100 }),
  country_code: varchar('country_code', { length: 2 }),
  created_at: datetime('created_at', { mode: 'date', fsp: 3 }).notNull().default(sql`(utc_timestamp(3))`),
  updated_at: datetime('updated_at', { mode: 'date', fsp: 3 }).notNull().default(sql`(utc_timestamp(3))`),
  // participants give each other points after confirmed attendance
  points: int('points').notNull().default(0),
  // auth0 user id, never returned by the api
  auth_sub: varchar('auth_sub', { length: 128 }),
}, (table) => [
  uniqueIndex('profiles_auth_sub_idx').on(table.auth_sub),
  check('profiles_points_not_negative', sql`${table.points} >= 0`),
  check('profiles_display_name_not_blank', sql`char_length(trim(${table.display_name})) > 0`),
  check('profiles_city_not_blank', sql`${table.city} is null or char_length(trim(${table.city})) > 0`),
  check('profiles_region_not_blank', sql`${table.region} is null or char_length(trim(${table.region})) > 0`),
  check('profiles_country_code_format', sql`${table.country_code} is null or regexp_like(${table.country_code}, '^[A-Z]{2}$', 'c')`),
]);

// these types are derived from the database definitions rather than copied by hand
// public request and response types are exported separately by @solo101/contracts
export type profile_record = typeof profiles.$inferSelect;
export type new_profile = typeof profiles.$inferInsert;

// lookup tables use short readable ids such as 'CA' or 'TNYS', so ids are varchar
export const countrys = mysqlTable('countrys', {
  countryCode: varchar('countryCode', { length: 2 }).primaryKey(),
  countryName: varchar('countryName', { length: 60 }).notNull(),
}, (table) => [
  check('countrys_country_code_format', sql`regexp_like(${table.countryCode}, '^[A-Z]{2}$', 'c')`),
]);

export const citys = mysqlTable('citys', {
  cityId: varchar('cityId', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  cityName: varchar('cityName', { length: 180 }).notNull(),
  countryCode: varchar('countryCode', { length: 2 }).notNull(),
}, (table) => [
  foreignKey({ name: 'citys_country_code_fk', columns: [table.countryCode], foreignColumns: [countrys.countryCode] }),
]);

export const sports = mysqlTable('sports', {
  sportId: varchar('sportId', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  sportName: varchar('sportName', { length: 100 }).notNull(),
  sportDescription: varchar('sportDescription', { length: 500 }).notNull().default(''),
});

// one row per request, the sender is userId and the receiver is friendId
export const friends = mysqlTable('friends', {
  friendListId: varchar('friendListId', { length: 80 }).primaryKey(),
  userId: char('userId', { length: 36 }).notNull(),
  friendId: char('friendId', { length: 36 }).notNull(),
  status: varchar('status', { length: 10 }).notNull().default('pending'),
}, (table) => [
  foreignKey({ name: 'friends_user_id_fk', columns: [table.userId], foreignColumns: [profiles.id] }),
  foreignKey({ name: 'friends_friend_id_fk', columns: [table.friendId], foreignColumns: [profiles.id] }),
  index('friends_friend_id_idx').on(table.friendId),
  check('friends_status_value', sql`${table.status} in ('pending', 'accepted', 'declined')`),
  check('friends_not_self', sql`${table.userId} <> ${table.friendId}`),
]);

export const badges = mysqlTable('badges', {
  badgeId: varchar('badgeId', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  badgeName: varchar('badgeName', { length: 100 }).notNull(),
  badgeDescription: varchar('badgeDescription', { length: 500 }).notNull().default(''),
  // badges are earned automatically once a profile reaches this many points
  pointsRequired: int('pointsRequired').notNull().default(0),
}, (table) => [
  check('badges_points_required_not_negative', sql`${table.pointsRequired} >= 0`),
]);

// badges each user has earned
export const badgeList = mysqlTable('badgeList', {
  userId: char('userId', { length: 36 }).notNull(),
  badgeId: varchar('badgeId', { length: 36 }).notNull(),
}, (table) => [
  primaryKey({ name: 'badgeList_pk', columns: [table.userId, table.badgeId] }),
  foreignKey({ name: 'badgeList_user_id_fk', columns: [table.userId], foreignColumns: [profiles.id] }),
  foreignKey({ name: 'badgeList_badge_id_fk', columns: [table.badgeId], foreignColumns: [badges.badgeId] }),
]);

// gyms, parks and other places to train
export const location = mysqlTable('location', {
  locationId: varchar('locationId', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  locationName: varchar('locationName', { length: 100 }).notNull(),
  address: varchar('address', { length: 100 }).notNull(),
  cityId: varchar('cityId', { length: 36 }).notNull(),
  description: varchar('description', { length: 500 }).notNull().default(''),
  locationType: varchar('locationType', { length: 100 }).notNull(),
  // coordinates place the location on the map
  latitude: decimal('latitude', { precision: 9, scale: 6, mode: 'number' }),
  longitude: decimal('longitude', { precision: 9, scale: 6, mode: 'number' }),
  phone: varchar('phone', { length: 30 }),
  website: varchar('website', { length: 200 }),
}, (table) => [
  check('location_latitude_range', sql`${table.latitude} is null or ${table.latitude} between -90 and 90`),
  check('location_longitude_range', sql`${table.longitude} is null or ${table.longitude} between -180 and 180`),
  foreignKey({ name: 'location_city_id_fk', columns: [table.cityId], foreignColumns: [citys.cityId] }),
  index('location_type_idx').on(table.locationType),
]);

// events cover training sessions, friendly games and sparring
export const sessionInfo = mysqlTable('sessionInfo', {
  sessionId: varchar('sessionId', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
  organizerId: char('organizerId', { length: 36 }).notNull(),
  locationId: varchar('locationId', { length: 36 }).notNull(),
  sportId: varchar('sportId', { length: 36 }).notNull(),
  sessionName: varchar('sessionName', { length: 100 }).notNull(),
  sessionBio: varchar('sessionBio', { length: 500 }).notNull().default(''),
  activityType: varchar('activityType', { length: 20 }).notNull().default('training'),
  // null means players of any skill level are welcome
  skillLevel: varchar('skillLevel', { length: 20 }),
  startsAt: datetime('startsAt', { mode: 'date', fsp: 3 }).notNull(),
}, (table) => [
  index('sessionInfo_starts_at_idx').on(table.startsAt),
  check('sessionInfo_activity_type_value', sql`${table.activityType} in (${sql_list(activity_types)})`),
  check('sessionInfo_skill_level_value', sql`${table.skillLevel} is null or ${table.skillLevel} in (${sql_list(skill_levels)})`),
  foreignKey({ name: 'sessionInfo_organizer_id_fk', columns: [table.organizerId], foreignColumns: [profiles.id] }),
  foreignKey({ name: 'sessionInfo_location_id_fk', columns: [table.locationId], foreignColumns: [location.locationId] }),
  foreignKey({ name: 'sessionInfo_sport_id_fk', columns: [table.sportId], foreignColumns: [sports.sportId] }),
  check('sessionInfo_name_not_blank', sql`char_length(trim(${table.sessionName})) > 0`),
]);

// invited players start as pending, joined players are accepted, and the organizer marks attendance
export const sessionPlayers = mysqlTable('sessionPlayers', {
  sessionPlayersId: varchar('sessionPlayersId', { length: 80 }).primaryKey(),
  sessionId: varchar('sessionId', { length: 36 }).notNull(),
  playerId: char('playerId', { length: 36 }).notNull(),
  status: varchar('status', { length: 10 }).notNull(),
}, (table) => [
  foreignKey({ name: 'sessionPlayers_session_id_fk', columns: [table.sessionId], foreignColumns: [sessionInfo.sessionId] }),
  foreignKey({ name: 'sessionPlayers_player_id_fk', columns: [table.playerId], foreignColumns: [profiles.id] }),
  uniqueIndex('sessionPlayers_session_player_idx').on(table.sessionId, table.playerId),
  index('sessionPlayers_player_id_idx').on(table.playerId),
  check('sessionPlayers_status_value', sql`${table.status} in ('pending', 'accepted', 'declined', 'attended')`),
]);

// one point per giver, receiver and event, so the same point cannot be given twice
export const sessionPoints = mysqlTable('sessionPoints', {
  sessionId: varchar('sessionId', { length: 36 }).notNull(),
  giverId: char('giverId', { length: 36 }).notNull(),
  receiverId: char('receiverId', { length: 36 }).notNull(),
  created_at: datetime('created_at', { mode: 'date', fsp: 3 }).notNull().default(sql`(utc_timestamp(3))`),
}, (table) => [
  primaryKey({ name: 'sessionPoints_pk', columns: [table.sessionId, table.giverId, table.receiverId] }),
  foreignKey({ name: 'sessionPoints_session_id_fk', columns: [table.sessionId], foreignColumns: [sessionInfo.sessionId] }),
  foreignKey({ name: 'sessionPoints_giver_id_fk', columns: [table.giverId], foreignColumns: [profiles.id] }),
  foreignKey({ name: 'sessionPoints_receiver_id_fk', columns: [table.receiverId], foreignColumns: [profiles.id] }),
  index('sessionPoints_receiver_id_idx').on(table.receiverId),
  check('sessionPoints_not_self', sql`${table.giverId} <> ${table.receiverId}`),
]);

// the sports each profile plays, used to find compatible partners
export const profileSports = mysqlTable('profileSports', {
  userId: char('userId', { length: 36 }).notNull(),
  sportId: varchar('sportId', { length: 36 }).notNull(),
  skillLevel: varchar('skillLevel', { length: 20 }).notNull(),
  activityType: varchar('activityType', { length: 20 }).notNull(),
  partnerType: varchar('partnerType', { length: 20 }).notNull().default('either'),
}, (table) => [
  primaryKey({ name: 'profileSports_pk', columns: [table.userId, table.sportId] }),
  foreignKey({ name: 'profileSports_user_id_fk', columns: [table.userId], foreignColumns: [profiles.id] }),
  foreignKey({ name: 'profileSports_sport_id_fk', columns: [table.sportId], foreignColumns: [sports.sportId] }),
  index('profileSports_sport_id_idx').on(table.sportId),
  check('profileSports_skill_level_value', sql`${table.skillLevel} in (${sql_list(skill_levels)})`),
  check('profileSports_activity_type_value', sql`${table.activityType} in (${sql_list(activity_types)})`),
  check('profileSports_partner_type_value', sql`${table.partnerType} in (${sql_list(partner_types)})`),
]);
