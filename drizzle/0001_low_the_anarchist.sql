CREATE TABLE `billing` (
	`person` text PRIMARY KEY NOT NULL,
	`session` text NOT NULL,
	`plan` text NOT NULL,
	`amount` integer NOT NULL,
	`customer` text NOT NULL,
	`subscription` text NOT NULL,
	`intent` text NOT NULL,
	`state` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `billing_session_unique` ON `billing` (`session`);--> statement-breakpoint
CREATE TABLE `guides` (
	`venue` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `tickets` ADD `channel` text DEFAULT 'Customer' NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `venue` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `subject` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `status` text DEFAULT 'Open' NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `history` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `tickets` ADD `updated` integer DEFAULT 0 NOT NULL;