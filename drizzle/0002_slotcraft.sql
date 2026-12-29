CREATE TABLE `booking_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`instant` integer NOT NULL,
	`cutoff` integer NOT NULL,
	`rota` text NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `extra_kinds` (
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`venue` text NOT NULL,
	`score` integer NOT NULL
);
