import axios from 'axios';

// Import expo-constants with try-catch for build-time safety
let Constants: any = null;
try {
  Constants = require('expo-constants');
} catch (error) {
  console.warn('expo-constants not available, using fallback configuration');
}

// Get API base URL from app.config.ts extra or use fallbacks
const getApiBaseUrl = () => {
  // Try to get from expo config
  const configUrl = Constants?.expoConfig?.extra?.API_BASE_URL;
  if (configUrl) return configUrl;
  
  // Fallback logic for development vs production
  const isDevelopment = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';
  
  if (isDevelopment) {
    return 'http://10.0.2.2:5000'; // Android emulator
  }
  
  return 'https://nutri-plus-myairobot1966.replit.app'; // Production fallback
};

const API_BASE_URL = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface AnalyzedFood {
  name: string;
  confidence: number;
  portion?: string;
  notes?: string;
  nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    source: string;
    confidence: number;
  };
}

export interface FoodAnalysisResponse {
  analysisId: string;
  foods: AnalyzedFood[];
  totalConfidence: number;
  analysisNotes: string;
}

export interface FoodEntry {
  id: string;
  userId: string;
  name: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
  imageUrl?: string;
  mealType?: string;
  confidence?: number;
  source?: string;
  loggedAt: string;
}

export interface DailyStats {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  entryCount: number;
}

export interface WeeklyStats {
  avgCalories: number;
  totalEntries: number;
}

// API functions
export const analyzeFood = async (imageBase64: string, userId: string): Promise<FoodAnalysisResponse> => {
  const response = await api.post('/api/analyze', {
    imageBase64,
    userId,
  });
  return response.data;
};

export const addFoodEntry = async (entry: {
  userId: string;
  name: string;
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
  confidence?: number;
  source?: string;
  mealType?: string;
}): Promise<FoodEntry> => {
  const response = await api.post('/api/food-entries', entry);
  return response.data;
};

export const getFoodEntries = async (userId: string, limit?: number): Promise<FoodEntry[]> => {
  const response = await api.get(`/api/food-entries/${userId}`, {
    params: { limit },
  });
  return response.data;
};

export const getDailyStats = async (userId: string, date: string): Promise<DailyStats> => {
  const response = await api.get(`/api/stats/${userId}/daily/${date}`);
  return response.data;
};

export const getWeeklyStats = async (userId: string): Promise<WeeklyStats> => {
  const response = await api.get(`/api/stats/${userId}/weekly`);
  return response.data;
};

// Utility function to get current meal type
export const getCurrentMealType = (): string => {
  const hour = new Date().getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 19) return 'dinner';
  return 'snack';
};
