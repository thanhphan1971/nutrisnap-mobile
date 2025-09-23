import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { users, foodEntries, analysisResults, type User, type InsertUser, type FoodEntry, type InsertFoodEntry, type AnalysisResult, type InsertAnalysisResult } from "@shared/schema";

const db = drizzle(neon(process.env.DATABASE_URL!));

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Food Entries
  getFoodEntries(userId: string, limit?: number): Promise<FoodEntry[]>;
  getFoodEntriesByDate(userId: string, date: string): Promise<FoodEntry[]>;
  createFoodEntry(entry: InsertFoodEntry): Promise<FoodEntry>;
  updateFoodEntry(id: string, updates: Partial<InsertFoodEntry>): Promise<FoodEntry | undefined>;
  deleteFoodEntry(id: string): Promise<boolean>;
  getDailyCalories(userId: string, date: string): Promise<number>;
  getWeeklyStats(userId: string): Promise<{ avgCalories: number; totalEntries: number }>;

  // Analysis Results
  createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult>;
  getAnalysisResult(id: string): Promise<AnalysisResult | undefined>;
  getRecentAnalysisResults(userId: string, limit?: number): Promise<AnalysisResult[]>;
  markAnalysisProcessed(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  }

  async getFoodEntries(userId: string, limit = 50): Promise<FoodEntry[]> {
    return db.select()
      .from(foodEntries)
      .where(eq(foodEntries.userId, userId))
      .orderBy(desc(foodEntries.loggedAt))
      .limit(limit);
  }

  async getFoodEntriesByDate(userId: string, date: string): Promise<FoodEntry[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return db.select()
      .from(foodEntries)
      .where(
        and(
          eq(foodEntries.userId, userId),
          gte(foodEntries.loggedAt, startOfDay),
          sql`${foodEntries.loggedAt} <= ${endOfDay}`
        )
      )
      .orderBy(desc(foodEntries.loggedAt));
  }

  async createFoodEntry(entry: InsertFoodEntry): Promise<FoodEntry> {
    const result = await db.insert(foodEntries).values(entry).returning();
    return result[0];
  }

  async updateFoodEntry(id: string, updates: Partial<InsertFoodEntry>): Promise<FoodEntry | undefined> {
    const result = await db.update(foodEntries).set(updates).where(eq(foodEntries.id, id)).returning();
    return result[0];
  }

  async deleteFoodEntry(id: string): Promise<boolean> {
    const result = await db.delete(foodEntries).where(eq(foodEntries.id, id));
    return result.rowCount > 0;
  }

  async getDailyCalories(userId: string, date: string): Promise<number> {
    const entries = await this.getFoodEntriesByDate(userId, date);
    return entries.reduce((total, entry) => total + (entry.calories || 0), 0);
  }

  async getWeeklyStats(userId: string): Promise<{ avgCalories: number; totalEntries: number }> {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const entries = await db.select()
      .from(foodEntries)
      .where(
        and(
          eq(foodEntries.userId, userId),
          gte(foodEntries.loggedAt, weekAgo)
        )
      );

    const totalCalories = entries.reduce((sum, entry) => sum + (entry.calories || 0), 0);
    const avgCalories = entries.length > 0 ? Math.round(totalCalories / 7) : 0;

    return { avgCalories, totalEntries: entries.length };
  }

  async createAnalysisResult(result: InsertAnalysisResult): Promise<AnalysisResult> {
    const created = await db.insert(analysisResults).values(result).returning();
    return created[0];
  }

  async getAnalysisResult(id: string): Promise<AnalysisResult | undefined> {
    const result = await db.select().from(analysisResults).where(eq(analysisResults.id, id)).limit(1);
    return result[0];
  }

  async getRecentAnalysisResults(userId: string, limit = 10): Promise<AnalysisResult[]> {
    return db.select()
      .from(analysisResults)
      .where(eq(analysisResults.userId, userId))
      .orderBy(desc(analysisResults.createdAt))
      .limit(limit);
  }

  async markAnalysisProcessed(id: string): Promise<boolean> {
    const result = await db.update(analysisResults)
      .set({ processed: true })
      .where(eq(analysisResults.id, id));
    return result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
