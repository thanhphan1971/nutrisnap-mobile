import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  SafeAreaView,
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
          <Text style={styles.greeting}>Good morning!</Text>
          <Text style={styles.subtitle}>Ready to log your meal?</Text>
          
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
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 20,
  },
  progressCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
  },
  progressInfo: {
    marginBottom: 16,
  },
  progressLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  calorieCount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  progressBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: 'white',
    borderRadius: 4,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
    minWidth: 40,
    textAlign: 'right',
  },
  cameraSection: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  analysisSection: {
    margin: 20,
    marginTop: 0,
  },
});
