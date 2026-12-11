ALTER TABLE `profiles` ADD `auth_sub` varchar(128);--> statement-breakpoint
ALTER TABLE `profiles` ADD CONSTRAINT `profiles_auth_sub_idx` UNIQUE(`auth_sub`);