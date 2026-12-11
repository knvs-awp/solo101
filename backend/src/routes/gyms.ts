import { Router } from 'express';
import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import { get_database } from '../db/client.js';
import { citys, location } from '../db/schema.js';
import { bad_request } from './errors.js';
import { path_param, query_number, query_text } from './validate.js';

export const gym_routes = Router();

const gym_columns = {
  locationId: location.locationId,
  locationName: location.locationName,
  address: location.address,
  description: location.description,
  phone: location.phone,
  website: location.website,
  latitude: location.latitude,
  longitude: location.longitude,
  cityId: citys.cityId,
  cityName: citys.cityName,
  countryCode: citys.countryCode,
};

function gyms_query(...filters: SQL[]) {
  return get_database()
    .select(gym_columns)
    .from(location)
    .innerJoin(citys, eq(citys.cityId, location.cityId))
    .where(and(eq(location.locationType, 'Gym'), ...filters));
}

// cityId and sport narrow the list, and lat with lng sorts gyms by distance for the map
// radiusKm (default 25) limits how far away gyms can be when lat and lng are given
gym_routes.get('/gyms', async (request, response) => {
  const city_id = query_text(request, 'cityId');
  const sport = query_text(request, 'sport');
  const lat = query_number(request, 'lat', -90, 90);
  const lng = query_number(request, 'lng', -180, 180);
  const radius_km = query_number(request, 'radiusKm', 1, 500) ?? 25;
  const filters: SQL[] = [];
  if (city_id) {
    filters.push(eq(location.cityId, city_id));
  }
  // sports are listed in the description, such as 'Sports: fitness, swimming.'
  if (sport) {
    filters.push(sql`locate(lower(${sport}), lower(${location.description})) > 0`);
  }

  if (lat === undefined && lng === undefined) {
    response.json(await gyms_query(...filters).orderBy(asc(location.locationName)));
    return;
  }
  if (lat === undefined || lng === undefined) {
    throw new bad_request('lat and lng must be sent together');
  }

  // mysql measures the distance in metres on a sphere, with points written as longitude then latitude
  const distance_m = sql<number>`st_distance_sphere(point(${location.longitude}, ${location.latitude}), point(${lng}, ${lat}))`;
  const nearby = await get_database()
    .select({ ...gym_columns, distanceKm: sql<number>`round(${distance_m} / 1000, 2)` })
    .from(location)
    .innerJoin(citys, eq(citys.cityId, location.cityId))
    .where(and(
      eq(location.locationType, 'Gym'),
      sql`${location.latitude} is not null and ${location.longitude} is not null`,
      sql`${distance_m} <= ${radius_km * 1000}`,
      ...filters,
    ))
    .orderBy(asc(distance_m))
    .limit(100);
  response.json(nearby);
});

gym_routes.get('/gyms/:id', async (request, response) => {
  const [gym] = await gyms_query(eq(location.locationId, path_param(request, 'id'))).limit(1);
  if (!gym) {
    response.status(404).json({ error: 'gym not found' });
    return;
  }
  response.json(gym);
});
