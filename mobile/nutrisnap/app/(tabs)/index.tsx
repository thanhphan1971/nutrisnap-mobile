import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { CameraInterface } from '@/components/CameraInterface';
import { FoodAnalysis } from '@/components/FoodAnalysis';
import {
  analyzeFood,
  addFoodEntry,
  getDailyStats,
  getCurrentMealType,
  type AnalyzedFood,
  type DailyStats,
} from '@/lib/api';

// Mock user ID for demo - in production this would come from auth
const MOCK_USER_ID = "user-123";

export default function CameraScreen() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<AnalyzedFood[]>([]);
  const [analysisNotes, setAnalysisNotes] = useState<string>("");
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDailyStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const stats = await getDailyStats(MOCK_USER_ID, today);
      setDailyStats(stats);
    } catch (error) {
      console.error('Failed to fetch daily stats:', error);
    }
  };

  const handlePhotoCapture = async (base64Image: string) => {
    setIsAnalyzing(true);
    setAnalysisResults([]);
    setAnalysisNotes("");
    
    try {
      const response = await analyzeFood(base64Image, MOCK_USER_ID);
      setAnalysisResults(response.foods || []);
      setAnalysisNotes(response.analysisNotes || "");
      
      Alert.alert(
        "Analysis Complete!",
        `Found ${response.foods?.length || 0} food items`,
        [{ text: "OK" }]
      );
    } catch (error: any) {
      Alert.alert(
        "Analysis Failed",
        error.message || "Failed to analyze image",
        [{ text: "OK" }]
      );
      console.error('Food analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddToLog = async (food: AnalyzedFood) => {
    try {
      await addFoodEntry({
        userId: MOCK_USER_ID,
        name: food.name,
        calories: food.nutrition?.calories || 0,
        protein: food.nutrition?.protein?.toString() || "0",
        carbs: food.nutrition?.carbs?.toString() || "0",
        fat: food.nutrition?.fat?.toString() || "0",
        confidence: food.confidence,
        source: food.nutrition?.source || "Estimated",
        mealType: getCurrentMealType(),
      });
      
      // Refresh daily stats
      await fetchDailyStats();
      
      Alert.alert(
        "Added to Log!",
        "Food item has been logged successfully",
        [{ text: "OK" }]
      );
    } catch (error: any) {
      Alert.alert(
        "Failed to Add",
        error.message || "Failed to add food to log",
        [{ text: "OK" }]
      );
      console.error('Add food entry error:', error);
    }
  };

  // Fetch initial data
  useEffect(() => {
    fetchDailyStats();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchDailyStats();
    setIsRefreshing(false);
  };

  const calorieGoal = 2000;
  const dailyCalories = dailyStats?.calories || 0;
  const progressPercentage = Math.min((dailyCalories / calorieGoal) * 100, 100);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Good morning! ☀️</Text>
          <Text style={styles.subtitle}>Ready to track your nutrition?</Text>
          
          {/* Daily Progress */}
          <View style={styles.progressCard}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressLabel}>Today's Progress</Text>
              <Text style={styles.calorieCount}>
                {dailyCalories} / {calorieGoal} kcal
              </Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${Math.min(progressPercentage, 100)}%` }
                  ]} 
                />
              </View>
              <Text style={styles.progressPercentage}>
                {Math.round(progressPercentage)}%
              </Text>
            </View>
          </View>
        </View>

        {/* Camera Interface */}
        <View style={styles.cameraSection}>
          <CameraInterface 
            onPhotoCapture={handlePhotoCapture}
            isAnalyzing={isAnalyzing}
          />
        </View>

        {/* Analysis Results */}
        {analysisResults.length > 0 && (
          <View style={styles.analysisSection}>
            <FoodAnalysis
              foods={analysisResults}
              analysisNotes={analysisNotes}
              onAddToLog={handleAddToLog}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '800',
    color: 'white',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 17,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 24,
    fontWeight: '500',
  },
  progressCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressInfo: {
    marginBottom: 18,
  },
  progressLabel: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 10,
    fontWeight: '500',
  },
  calorieCount: {
    fontSize: 28,
    fontWeight: '800',
    color: 'white',
    letterSpacing: -0.5,
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  progressBar: {
    flex: 1,
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 6,
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    minWidth: 45,
    textAlign: 'right',
  },
  cameraSection: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#6366f1',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  analysisSection: {
    margin: 20,
    marginTop: 0,
  },
});
