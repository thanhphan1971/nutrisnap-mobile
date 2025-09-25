import axios from 'axios';

// In development, use your local IP address or localhost for simulator
// In production, this should point to your deployed backend URL
const API_BASE_URL = __DEV__ 
  ? 'http://10.0.2.2:5000' // Android emulator, use your LAN IP for physical device
  : 'https://nutrisnap.replit.app'; // Your published Replit app URL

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