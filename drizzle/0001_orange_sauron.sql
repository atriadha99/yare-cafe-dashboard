CREATE TABLE `ingredients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`unit` varchar(50) NOT NULL,
	`currentStock` decimal(12,2) NOT NULL DEFAULT '0',
	`reorderThreshold` decimal(12,2) NOT NULL,
	`criticalThreshold` decimal(12,2) NOT NULL,
	`vendor` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ingredients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`type` enum('low-stock','critical-stock','opname-discrepancy','order-completed') NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text,
	`reference` varchar(255),
	`isRead` boolean DEFAULT false,
	`sentToOwner` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `opnameLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`opnameNumber` varchar(50) NOT NULL,
	`ingredientId` int NOT NULL,
	`systemStock` decimal(12,3) NOT NULL,
	`physicalStock` decimal(12,3) NOT NULL,
	`discrepancy` decimal(12,3) NOT NULL,
	`discrepancyPercentage` decimal(5,2) NOT NULL,
	`notes` text,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `opnameLogs_id` PRIMARY KEY(`id`),
	CONSTRAINT `opnameLogs_opnameNumber_unique` UNIQUE(`opnameNumber`)
);
--> statement-breakpoint
CREATE TABLE `orderItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`productId` int NOT NULL,
	`quantity` int NOT NULL,
	`unitPrice` decimal(10,2) NOT NULL,
	`subtotal` decimal(10,2) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `orderItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderNumber` varchar(50) NOT NULL,
	`totalAmount` decimal(10,2) NOT NULL,
	`discountAmount` decimal(10,2) DEFAULT '0',
	`finalAmount` decimal(10,2) NOT NULL,
	`status` enum('pending','in-progress','completed','cancelled') NOT NULL DEFAULT 'pending',
	`notes` text,
	`createdBy` int NOT NULL,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_orderNumber_unique` UNIQUE(`orderNumber`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`price` decimal(10,2) NOT NULL,
	`category` varchar(100) NOT NULL,
	`imageUrl` text,
	`isAvailable` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recipes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`productId` int NOT NULL,
	`ingredientId` int NOT NULL,
	`quantity` decimal(12,3) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recipes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stockHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ingredientId` int NOT NULL,
	`movementType` enum('inbound','outbound','adjustment','opname','damage') NOT NULL,
	`quantity` decimal(12,3) NOT NULL,
	`reference` varchar(255),
	`notes` text,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `stockHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `notification_type_idx` ON `notifications` (`type`);--> statement-breakpoint
CREATE INDEX `notification_createdAt_idx` ON `notifications` (`createdAt`);--> statement-breakpoint
CREATE INDEX `opname_ingredient_idx` ON `opnameLogs` (`ingredientId`);--> statement-breakpoint
CREATE INDEX `opname_number_idx` ON `opnameLogs` (`opnameNumber`);--> statement-breakpoint
CREATE INDEX `opname_createdAt_idx` ON `opnameLogs` (`createdAt`);--> statement-breakpoint
CREATE INDEX `orderItem_order_idx` ON `orderItems` (`orderId`);--> statement-breakpoint
CREATE INDEX `orderItem_product_idx` ON `orderItems` (`productId`);--> statement-breakpoint
CREATE INDEX `order_status_idx` ON `orders` (`status`);--> statement-breakpoint
CREATE INDEX `order_createdBy_idx` ON `orders` (`createdBy`);--> statement-breakpoint
CREATE INDEX `order_createdAt_idx` ON `orders` (`createdAt`);--> statement-breakpoint
CREATE INDEX `category_idx` ON `products` (`category`);--> statement-breakpoint
CREATE INDEX `recipe_product_idx` ON `recipes` (`productId`);--> statement-breakpoint
CREATE INDEX `recipe_ingredient_idx` ON `recipes` (`ingredientId`);--> statement-breakpoint
CREATE INDEX `stockHistory_ingredient_idx` ON `stockHistory` (`ingredientId`);--> statement-breakpoint
CREATE INDEX `stockHistory_movement_idx` ON `stockHistory` (`movementType`);--> statement-breakpoint
CREATE INDEX `stockHistory_createdAt_idx` ON `stockHistory` (`createdAt`);