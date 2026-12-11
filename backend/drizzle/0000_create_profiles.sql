CREATE TABLE `profiles` (
	`id` char(36) NOT NULL,
	`display_name` varchar(80) NOT NULL,
	`bio` varchar(500) NOT NULL DEFAULT '',
	`city` varchar(180),
	`created_at` datetime(3) NOT NULL DEFAULT (utc_timestamp(3)),
	`updated_at` datetime(3) NOT NULL DEFAULT (utc_timestamp(3)),
	`points` int NOT NULL DEFAULT 0,
	CONSTRAINT `profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `profiles_display_name_not_blank` CHECK(char_length(trim(`profiles`.`display_name`)) > 0),
	CONSTRAINT `profiles_city_not_blank` CHECK(`profiles`.`city` is null or char_length(trim(`profiles`.`city`)) > 0)
);

CREATE TABLE `countrys` (
	`countryCode` varchar(2) NOT NULL, 
    `countryName` varchar(60) NOT NULL,
    CONSTRAINT `country_code` PRIMARY KEY(`countryCode`),
    CONSTRAINT `profiles_country_code_format` CHECK(`citys`.`countryCode` is null or regexp_like(`citys`.`countryCode`, '^[A-Z]{2}$', 'c'))
);

CREATE TABLE `sports` (
	`sportId` char(36) NOT NULL,
    `sportName` varchar(100) NOT NULL,
    `sportDescription` varchar (500) NOT NULL DEFAULT '',
    CONSTRAINT `sport_id` PRIMARY KEY(`sportId`)
);

CREATE TABLE `friends` (
	`friendListId` char(72) NOT NULL,
    `userId` char(36) NOT NULL,
    `friendId` char(36) NOT NULL,
    `status` char(10) NOT NULL DEFAULT 'pending',
    CONSTRAINT `friend_list_id` PRIMARY KEY(`friendListId`),
    CONSTRAINT `user_id` FOREIGN KEY (`userId`) REFERENCES profiles(`id`),
    CONSTRAINT `friend_id` FOREIGN KEY (`userId`) REFERENCES profiles(`id`)
);

CREATE TABLE `badges` (
	`badgeId` char(36) NOT NULL,
    `badgeName` varchar(100) NOT NULL,
    `badgeDescription` varchar(500) NOT NULL DEFAULT '',
    CONSTRAINT `badge_id` PRIMARY KEY(`badgeId`)
);

CREATE TABLE `badgeList` (
	`badgeListId` char(72) NOT NULL,
    `userId` char(36) NOT NULL,
    `badgeId` char(36) NOT NULL,
    CONSTRAINT `badge_list_id` PRIMARY KEY(`badgeListId`),
    CONSTRAINT `user_id_badge` FOREIGN KEY (`userId`) REFERENCES profiles(`id`),
    CONSTRAINT `badge_id` FOREIGN KEY (`badgeId`) REFERENCES badges(`badgeId`)
);

CREATE TABLE `citys` (
	`cityId` char(36) NOT NULL,
    `cityName` varchar(180) NOT NULL,
    `countryCode` varchar(2) NOT NULL, 
    CONSTRAINT `city_id` PRIMARY KEY(`cityId`),
    CONSTRAINT `profiles_country_code_format_city` CHECK(`citys`.`countryCode` is null or regexp_like(`citys`.`countryCode`, '^[A-Z]{2}$', 'c')),
    CONSTRAINT `country_code_city` FOREIGN KEY (`countryCode`) REFERENCES countrys(`countryCode`)
);

CREATE TABLE `location` (
	`locationId` char(36) NOT NULL,
	`locationName` varchar(100) NOT NULL,
    `address` varchar(100) NOT NULL,
    `cityId` char(36) NOT NULL,
	`description` varchar(500) DEFAULT '',
    `locationType` varchar(100) NOT NULL,
    CONSTRAINT `location_id` PRIMARY KEY (`locationId`),
    CONSTRAINT `city_id` FOREIGN KEY (`cityId`) REFERENCES citys(`cityId`)
);

CREATE TABLE `sessionInfo` (
	`sessionId` char(80) NOT NULL,
    `locationId` char(36) NOT NULL,
    `sessionName` varchar(100) NOT NULL,
    `sessionBio` varchar(500) NOT NULL DEFAULT '',
    `SportId` char(36) NOT NULL,
    CONSTRAINT `session_id` PRIMARY KEY (`sessionId`),
    CONSTRAINT `location_id` FOREIGN KEY (`locationId`) REFERENCES location(`locationId`),
    CONSTRAINT `sport_id` FOREIGN KEY (`SportId`) REFERENCES sports(`sportId`)
);

CREATE TABLE `sessionPlayers` (
	`sessionPlayersId` char(160) NOT NULL,
    `sessionId` char(80) NOT NULL,
    `playerId` char(80) NOT NULL,
    `status` char(80) NOT NULL
    CONSTRAINT `session_p_id` PRIMARY KEY (`sessionPlayersId`),
    CONSTRAINT `session_id` FOREIGN KEY (`sessionId`) REFERENCES sessionInfo(`sessionId`),
    CONSTRAINT `player_id` FOREIGN KEY (`playerId`) REFERENCES profiles(`id`)
);