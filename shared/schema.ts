import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  calorieGoal: integer("calorie_goal").default(2000),
  proteinGoal: integer("protein_goal").default(120),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const foodEntries = pgTable("food_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  calories: integer("calories").notNull(),
  protein: decimal("protein", { precision: 5, scale: 2 }).default("0"),
  carbs: decimal("carbs", { precision: 5, scale: 2 }).default("0"),
  fat: decimal("fat", { precision: 5, scale: 2 }).default("0"),
  imageUrl: text("image_url"),
  mealType: text("meal_type"), // breakfast, lunch, dinner, snack
  confidence: integer("confidence"), // 0-100
  source: text("source"), // USDA, OpenFoodFacts, Manual
  aiAnalysis: jsonb("ai_analysis"), // Raw AI response data
  loggedAt: timestamp("logged_at").default(sql`now()`),
});

export const analysisResults = pgTable("analysis_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  imageUrl: text("image_url").notNull(),
  results: jsonb("results").notNull(), // Array of identified foods
  rawResponse: jsonb("raw_response"), // Full OpenAI response
  processed: boolean("processed").default(false),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertFoodEntrySchema = createInsertSchema(foodEntries).omit({
  id: true,
  loggedAt: true,
});

export const insertAnalysisResultSchema = createInsertSchema(analysisResults).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type FoodEntry = typeof foodEntries.$inferSelect;
export type InsertFoodEntry = z.infer<typeof insertFoodEntrySchema>;
export type AnalysisResult = typeof analysisResults.$inferSelect;
export type InsertAnalysisResult = z.infer<typeof insertAnalysisResultSchema>;
