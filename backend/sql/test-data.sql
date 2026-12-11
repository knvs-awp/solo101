-- dev only: sample rows for trying the api locally, run after npm run db:migrate
-- requests pick the signed in profile with an x-user-id header such as test1 until auth0 is added
INSERT INTO profiles (id, display_name, bio, city, country_code)
VALUES ('test1', 'testuser', 'test user bio', 'Waterloo', 'CA'),
('test2', 'totally realuser', 'this is 100% a real user', 'Waterloo', 'CA'),
('test3', 'kitchener player', 'looking for a sparring partner', 'Kitchener', 'CA');

INSERT INTO countrys (countryCode, countryName)
VALUES ('CA', 'Canada'),
('US', 'United States of America');

INSERT INTO sports (sportId, sportName, sportDescription)
VALUES ('HCKY', 'Hockey', 'A stick sport where 2 teams try and put a puck into the opposing net.'),
('TNYS', 'Tennis', 'A racket sport that is played either individually against a single opponent or between a pair of teams containing two players.'),
('BOXG', 'Boxing', 'A combat sport where two people throw punches at each other.');

INSERT INTO profileSports (userId, sportId, skillLevel, activityType, partnerType)
VALUES ('test1', 'TNYS', 'beginner', 'friendly game', 'partner'),
('test2', 'TNYS', 'beginner', 'training', 'either'),
('test2', 'HCKY', 'advanced', 'friendly game', 'group'),
('test3', 'BOXG', 'intermediate', 'sparring', 'partner');

INSERT INTO friends (friendListId, userId, friendId, status)
VALUES ('test1-test2', 'test1', 'test2', 'accepted'),
('test3-test1', 'test3', 'test1', 'pending');

INSERT INTO badges (badgeId, badgeName, badgeDescription, pointsRequired)
VALUES ('1', 'tutorial badge', 'You get this for completing the tutorial.', 0),
('2', 'good game badge', 'Get your first point from another player.', 1),
('3', 'regular badge', 'Get 10 points from other players.', 10);

INSERT INTO badgeList (userId, badgeId)
VALUES ('test1', '1');

INSERT INTO citys (cityId, cityName, countryCode)
VALUES ('WLOO', 'Waterloo', 'CA'),
('KITCH', 'Kitchener', 'CA');

INSERT INTO location (locationId, locationName, address, cityId, description, locationType, latitude, longitude, phone, website)
VALUES ('12345', 'Conestoga College', '108 University Ave E, N2J 2W2', 'WLOO', 'Conestoga College.', 'Gym', 43.479400, -80.518200, NULL, 'https://www.conestogac.on.ca'),
('23456', 'Victoria Park Courts', '80 Schneider Ave, N2G 1K9', 'KITCH', 'Outdoor tennis courts.', 'Park', 43.446000, -80.497300, NULL, NULL);

-- one past event with attendance confirmed, and one upcoming event
INSERT INTO sessionInfo (sessionId, organizerId, locationId, sportId, sessionName, sessionBio, activityType, skillLevel, startsAt)
VALUES ('1', 'test1', '12345', 'TNYS', 'Street Tennis', 'A pick up game of street tennis.', 'friendly game', 'beginner', utc_timestamp(3) - INTERVAL 2 DAY),
('2', 'test1', '12345', 'TNYS', 'Street Tennis 2', 'I brought the net this time.', 'friendly game', NULL, utc_timestamp(3) + INTERVAL 3 DAY);

INSERT INTO sessionPlayers (sessionPlayersId, sessionId, playerId, status)
VALUES ('1-test1', '1', 'test1', 'attended'),
('1-test2', '1', 'test2', 'attended'),
('2-test1', '2', 'test1', 'accepted'),
('2-test2', '2', 'test2', 'pending');
