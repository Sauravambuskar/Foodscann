import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const diningTablesTable = pgTable("dining_tables", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull().default(4),
  status: text("status").notNull().default("available"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDiningTableSchema = createInsertSchema(diningTablesTable).omit({ id: true, createdAt: true });
export type InsertDiningTable = z.infer<typeof insertDiningTableSchema>;
export type DiningTable = typeof diningTablesTable.$inferSelect;
