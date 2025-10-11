import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { analyzeFoodImage, generateFoodSuggestions } from "./services/openai";
import { lookupNutrition } from "./services/nutrition";
import { insertFoodEntrySchema, insertAnalysisResultSchema, insertUserSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // User routes
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error) {
      console.error("Create user error:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to create user" 
      });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to update user" 
      });
    }
  });

  // Food analysis routes
  app.post("/api/analyze", async (req, res) => {
    try {
      const { imageBase64, userId } = req.body;
      
      if (!imageBase64 || !userId) {
        return res.status(400).json({ 
          message: "Missing required fields: imageBase64 and userId" 
        });
      }

      // Ensure user exists (create if not)
      let user = await storage.getUser(userId);
      if (!user) {
        user = await storage.createUser({
          id: userId,
          email: `${userId}@nutrisnap.app`,
          name: "NutriSnap User",
          calorieGoal: 2000,
          proteinGoal: 100
        });
      }

      // Analyze image with OpenAI
      const analysis = await analyzeFoodImage(imageBase64);
      
      // Store analysis result
      const analysisResult = await storage.createAnalysisResult({
        userId,
        imageUrl: `data:image/jpeg;base64,${imageBase64.substring(0, 100)}...`, // Store truncated for reference
        results: analysis.foods,
        rawResponse: analysis,
        processed: false
      });

      // Enrich with nutrition data
      const enrichedFoods = await Promise.all(
        analysis.foods.map(async (food) => {
          const nutrition = await lookupNutrition(food.name, food.portion);
          return {
            ...food,
            nutrition
          };
        })
      );

      res.json({
        analysisId: analysisResult.id,
        foods: enrichedFoods,
        totalConfidence: analysis.totalConfidence,
        analysisNotes: analysis.analysisNotes
      });

    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to analyze image" 
      });
    }
  });

  // Food entry routes
  app.post("/api/food-entries", async (req, res) => {
    try {
      const entryData = insertFoodEntrySchema.parse(req.body);
      const entry = await storage.createFoodEntry(entryData);
      res.json(entry);
    } catch (error) {
      console.error("Create food entry error:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to create food entry" 
      });
    }
  });

  app.get("/api/food-entries/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const { date, limit } = req.query;
      
      let entries;
      if (date) {
        entries = await storage.getFoodEntriesByDate(userId, date as string);
      } else {
        const limitNum = limit ? parseInt(limit as string) : 50;
        entries = await storage.getFoodEntries(userId, limitNum);
      }
      
      res.json(entries);
    } catch (error) {
      console.error("Get food entries error:", error);
      res.status(500).json({ message: "Failed to fetch food entries" });
    }
  });

  app.patch("/api/food-entries/:id", async (req, res) => {
    try {
      const updates = insertFoodEntrySchema.partial().parse(req.body);
      const entry = await storage.updateFoodEntry(req.params.id, updates);
      if (!entry) {
        return res.status(404).json({ message: "Food entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Update food entry error:", error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : "Failed to update food entry" 
      });
    }
  });

  app.delete("/api/food-entries/:id", async (req, res) => {
    try {
      const success = await storage.deleteFoodEntry(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Food entry not found" });
      }
      res.json({ message: "Food entry deleted successfully" });
    } catch (error) {
      console.error("Delete food entry error:", error);
      res.status(500).json({ message: "Failed to delete food entry" });
    }
  });

  // Stats routes
  app.get("/api/stats/:userId/daily/:date", async (req, res) => {
    try {
      const { userId, date } = req.params;
      const calories = await storage.getDailyCalories(userId, date);
      const entries = await storage.getFoodEntriesByDate(userId, date);
      
      const totalProtein = entries.reduce((sum, entry) => sum + (parseFloat(entry.protein || "0")), 0);
      const totalCarbs = entries.reduce((sum, entry) => sum + (parseFloat(entry.carbs || "0")), 0);
      const totalFat = entries.reduce((sum, entry) => sum + (parseFloat(entry.fat || "0")), 0);
      
      res.json({
        date,
        calories,
        protein: Math.round(totalProtein * 10) / 10,
        carbs: Math.round(totalCarbs * 10) / 10,
        fat: Math.round(totalFat * 10) / 10,
        entryCount: entries.length
      });
    } catch (error) {
      console.error("Get daily stats error:", error);
      res.status(500).json({ message: "Failed to fetch daily stats" });
    }
  });

  app.get("/api/stats/:userId/weekly", async (req, res) => {
    try {
      const stats = await storage.getWeeklyStats(req.params.userId);
      res.json(stats);
    } catch (error) {
      console.error("Get weekly stats error:", error);
      res.status(500).json({ message: "Failed to fetch weekly stats" });
    }
  });

  // Nutrition lookup route
  app.post("/api/nutrition/lookup", async (req, res) => {
    try {
      const { foodName, portion } = req.body;
      
      if (!foodName) {
        return res.status(400).json({ message: "foodName is required" });
      }
      
      const nutrition = await lookupNutrition(foodName, portion);
      res.json(nutrition);
    } catch (error) {
      console.error("Nutrition lookup error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to lookup nutrition" 
      });
    }
  });

  // Food suggestions route
  app.post("/api/suggestions", async (req, res) => {
    try {
      const { query } = req.body;
      
      if (!query) {
        return res.status(400).json({ message: "query is required" });
      }
      
      const suggestions = await generateFoodSuggestions(query);
      res.json({ suggestions });
    } catch (error) {
      console.error("Food suggestions error:", error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : "Failed to generate suggestions" 
      });
    }
  });

  // Recent analysis results
  app.get("/api/analysis/:userId/recent", async (req, res) => {
    try {
      const { userId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
      
      const results = await storage.getRecentAnalysisResults(userId, limit);
      res.json(results);
    } catch (error) {
      console.error("Get recent analysis error:", error);
      res.status(500).json({ message: "Failed to fetch recent analysis results" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
