INSERT INTO profiles (id, display_name, bio, city)
VALUES ('test1','testuser','test user bio','Waterloo'),
('test2','totally realuser','this is 100% a real user','Waterloo');

INSERT INTO countrys
VALUES ('CA','Canada'),
('US','United States of America');

INSERT INTO sports
VALUES ('HCKY','Hockey','A sitck sport where 2 teams try and put a puck into the opposing net.'),
('TNYS','Tennis','A racket sport that is played either individually against a single opponent or between a pair of teams containing two players.');

INSERT INTO friends (friendListId, userId, friendId)
VALUES ('test1test2', 'test1', 'test2');

INSERT INTO badges
VALUES ('1','tutorial badge','You get this for completing the tutorial.'),
('2','good game badge','Play a game with someone.');

INSERT INTO badgeList
VALUES ('test1-1','test1','1');

INSERT INTO citys
VALUES ('WLOO','Waterloo','CA'),
('KITCH', 'Kitchener','CA');

INSERT INTO location
VALUES ('12345', 'Conestoga College', '108 University Ave E, N2J 2W2', 'WLOO', 'Conestoga College.', 'Gym');

INSERT INTO sessionInfo
VALUES ('1','12345','Street Tennis','A pick up game of street tennis.','TNYS'),
('2','12345','Street Tennis 2','I brought the net this time.','TNYS');

INSERT INTO sessionPlayers
VALUES ('1-test1','1','test1'),
('1-test2','1','test2'),
('2-test1','2','test1');
