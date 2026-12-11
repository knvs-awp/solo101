CREATE TABLE `badgeList` (
	`userId` char(36) NOT NULL,
	`badgeId` varchar(36) NOT NULL,
	CONSTRAINT `badgeList_pk` PRIMARY KEY(`userId`,`badgeId`)
);
--> statement-breakpoint
CREATE TABLE `badges` (
	`badgeId` varchar(36) NOT NULL,
	`badgeName` varchar(100) NOT NULL,
	`badgeDescription` varchar(500) NOT NULL DEFAULT '',
	`pointsRequired` int NOT NULL DEFAULT 0,
	CONSTRAINT `badges_badgeId` PRIMARY KEY(`badgeId`),
	CONSTRAINT `badges_points_required_not_negative` CHECK(`badges`.`pointsRequired` >= 0)
);
--> statement-breakpoint
CREATE TABLE `citys` (
	`cityId` varchar(36) NOT NULL,
	`cityName` varchar(180) NOT NULL,
	`countryCode` varchar(2) NOT NULL,
	CONSTRAINT `citys_cityId` PRIMARY KEY(`cityId`)
);
--> statement-breakpoint
CREATE TABLE `countrys` (
	`countryCode` varchar(2) NOT NULL,
	`countryName` varchar(60) NOT NULL,
	CONSTRAINT `countrys_countryCode` PRIMARY KEY(`countryCode`),
	CONSTRAINT `countrys_country_code_format` CHECK(regexp_like(`countrys`.`countryCode`, '^[A-Z]{2}$', 'c'))
);
--> statement-breakpoint
CREATE TABLE `friends` (
	`friendListId` varchar(80) NOT NULL,
	`userId` char(36) NOT NULL,
	`friendId` char(36) NOT NULL,
	`status` varchar(10) NOT NULL DEFAULT 'pending',
	CONSTRAINT `friends_friendListId` PRIMARY KEY(`friendListId`),
	CONSTRAINT `friends_status_value` CHECK(`friends`.`status` in ('pending', 'accepted', 'declined')),
	CONSTRAINT `friends_not_self` CHECK(`friends`.`userId` <> `friends`.`friendId`)
);
--> statement-breakpoint
CREATE TABLE `location` (
	`locationId` varchar(36) NOT NULL,
	`locationName` varchar(100) NOT NULL,
	`address` varchar(100) NOT NULL,
	`cityId` varchar(36) NOT NULL,
	`description` varchar(500) NOT NULL DEFAULT '',
	`locationType` varchar(100) NOT NULL,
	`latitude` decimal(9,6),
	`longitude` decimal(9,6),
	`phone` varchar(30),
	`website` varchar(200),
	CONSTRAINT `location_locationId` PRIMARY KEY(`locationId`),
	CONSTRAINT `location_latitude_range` CHECK(`location`.`latitude` is null or `location`.`latitude` between -90 and 90),
	CONSTRAINT `location_longitude_range` CHECK(`location`.`longitude` is null or `location`.`longitude` between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE `profileSports` (
	`userId` char(36) NOT NULL,
	`sportId` varchar(36) NOT NULL,
	`skillLevel` varchar(20) NOT NULL,
	`activityType` varchar(20) NOT NULL,
	`partnerType` varchar(20) NOT NULL DEFAULT 'either',
	CONSTRAINT `profileSports_pk` PRIMARY KEY(`userId`,`sportId`),
	CONSTRAINT `profileSports_skill_level_value` CHECK(`profileSports`.`skillLevel` in ('beginner', 'intermediate', 'advanced')),
	CONSTRAINT `profileSports_activity_type_value` CHECK(`profileSports`.`activityType` in ('training', 'friendly game', 'sparring')),
	CONSTRAINT `profileSports_partner_type_value` CHECK(`profileSports`.`partnerType` in ('partner', 'group', 'either'))
);
--> statement-breakpoint
CREATE TABLE `sessionInfo` (
	`sessionId` varchar(36) NOT NULL,
	`organizerId` char(36) NOT NULL,
	`locationId` varchar(36) NOT NULL,
	`sportId` varchar(36) NOT NULL,
	`sessionName` varchar(100) NOT NULL,
	`sessionBio` varchar(500) NOT NULL DEFAULT '',
	`activityType` varchar(20) NOT NULL DEFAULT 'training',
	`skillLevel` varchar(20),
	`startsAt` datetime(3) NOT NULL,
	CONSTRAINT `sessionInfo_sessionId` PRIMARY KEY(`sessionId`),
	CONSTRAINT `sessionInfo_activity_type_value` CHECK(`sessionInfo`.`activityType` in ('training', 'friendly game', 'sparring')),
	CONSTRAINT `sessionInfo_skill_level_value` CHECK(`sessionInfo`.`skillLevel` is null or `sessionInfo`.`skillLevel` in ('beginner', 'intermediate', 'advanced')),
	CONSTRAINT `sessionInfo_name_not_blank` CHECK(char_length(trim(`sessionInfo`.`sessionName`)) > 0)
);
--> statement-breakpoint
CREATE TABLE `sessionPlayers` (
	`sessionPlayersId` varchar(80) NOT NULL,
	`sessionId` varchar(36) NOT NULL,
	`playerId` char(36) NOT NULL,
	`status` varchar(10) NOT NULL,
	CONSTRAINT `sessionPlayers_sessionPlayersId` PRIMARY KEY(`sessionPlayersId`),
	CONSTRAINT `sessionPlayers_session_player_idx` UNIQUE(`sessionId`,`playerId`),
	CONSTRAINT `sessionPlayers_status_value` CHECK(`sessionPlayers`.`status` in ('pending', 'accepted', 'declined', 'attended'))
);
--> statement-breakpoint
CREATE TABLE `sessionPoints` (
	`sessionId` varchar(36) NOT NULL,
	`giverId` char(36) NOT NULL,
	`receiverId` char(36) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT (utc_timestamp(3)),
	CONSTRAINT `sessionPoints_pk` PRIMARY KEY(`sessionId`,`giverId`,`receiverId`),
	CONSTRAINT `sessionPoints_not_self` CHECK(`sessionPoints`.`giverId` <> `sessionPoints`.`receiverId`)
);
--> statement-breakpoint
CREATE TABLE `sports` (
	`sportId` varchar(36) NOT NULL,
	`sportName` varchar(100) NOT NULL,
	`sportDescription` varchar(500) NOT NULL DEFAULT '',
	CONSTRAINT `sports_sportId` PRIMARY KEY(`sportId`)
);
--> statement-breakpoint
ALTER TABLE `profiles` ADD `points` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `badgeList` ADD CONSTRAINT `badgeList_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `badgeList` ADD CONSTRAINT `badgeList_badge_id_fk` FOREIGN KEY (`badgeId`) REFERENCES `badges`(`badgeId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `citys` ADD CONSTRAINT `citys_country_code_fk` FOREIGN KEY (`countryCode`) REFERENCES `countrys`(`countryCode`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `friends` ADD CONSTRAINT `friends_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `friends` ADD CONSTRAINT `friends_friend_id_fk` FOREIGN KEY (`friendId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `location` ADD CONSTRAINT `location_city_id_fk` FOREIGN KEY (`cityId`) REFERENCES `citys`(`cityId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profileSports` ADD CONSTRAINT `profileSports_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profileSports` ADD CONSTRAINT `profileSports_sport_id_fk` FOREIGN KEY (`sportId`) REFERENCES `sports`(`sportId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionInfo` ADD CONSTRAINT `sessionInfo_organizer_id_fk` FOREIGN KEY (`organizerId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionInfo` ADD CONSTRAINT `sessionInfo_location_id_fk` FOREIGN KEY (`locationId`) REFERENCES `location`(`locationId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionInfo` ADD CONSTRAINT `sessionInfo_sport_id_fk` FOREIGN KEY (`sportId`) REFERENCES `sports`(`sportId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionPlayers` ADD CONSTRAINT `sessionPlayers_session_id_fk` FOREIGN KEY (`sessionId`) REFERENCES `sessionInfo`(`sessionId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionPlayers` ADD CONSTRAINT `sessionPlayers_player_id_fk` FOREIGN KEY (`playerId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionPoints` ADD CONSTRAINT `sessionPoints_session_id_fk` FOREIGN KEY (`sessionId`) REFERENCES `sessionInfo`(`sessionId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionPoints` ADD CONSTRAINT `sessionPoints_giver_id_fk` FOREIGN KEY (`giverId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessionPoints` ADD CONSTRAINT `sessionPoints_receiver_id_fk` FOREIGN KEY (`receiverId`) REFERENCES `profiles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `friends_friend_id_idx` ON `friends` (`friendId`);--> statement-breakpoint
CREATE INDEX `location_type_idx` ON `location` (`locationType`);--> statement-breakpoint
CREATE INDEX `profileSports_sport_id_idx` ON `profileSports` (`sportId`);--> statement-breakpoint
CREATE INDEX `sessionInfo_starts_at_idx` ON `sessionInfo` (`startsAt`);--> statement-breakpoint
CREATE INDEX `sessionPlayers_player_id_idx` ON `sessionPlayers` (`playerId`);--> statement-breakpoint
CREATE INDEX `sessionPoints_receiver_id_idx` ON `sessionPoints` (`receiverId`);--> statement-breakpoint
ALTER TABLE `profiles` ADD CONSTRAINT `profiles_points_not_negative` CHECK (`profiles`.`points` >= 0);