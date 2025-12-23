import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const tripTable = pgTable("trips", {
	id: uuid("id").primaryKey().notNull().defaultRandom(),
	destination: text("destination").notNull(),
	startsAt: timestamp("starts_at").notNull(),
	endsAt: timestamp("ends_at").notNull(),
	isConfirmed: boolean("is_confirmed").default(false),
	createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const participantTable = pgTable("participants", {
	id: uuid("id").primaryKey().notNull().defaultRandom(),
	name: text("name"),
	email: text("email").notNull(),
	isConfirmed: boolean("is_confirmed").notNull().default(false),
	isOwner: boolean("is_owner").notNull().default(false),
	tripId: uuid("trip_id")
		.notNull()
		.references(() => tripTable.id),
});
