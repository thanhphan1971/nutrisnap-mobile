import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AnalyzedFood {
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

interface FoodAnalysisProps {
  foods: AnalyzedFood[];
  analysisNotes: string;
  onAddToLog: (food: AnalyzedFood) => void;
}

export function FoodAnalysis({ foods, analysisNotes, onAddToLog }: FoodAnalysisProps) {
  const handleAddToLog = (food: AnalyzedFood) => {
    Alert.alert(
      'Add to Log',
      `Add ${food.name} to your food log?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add', onPress: () => onAddToLog(food) },
      ]
    );
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return '#10B981'; // Green
    if (confidence >= 60) return '#F59E0B'; // Yellow
    return '#EF4444'; // Red
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 80) return 'High';
    if (confidence >= 60) return 'Medium';
    return 'Low';
  };

  if (foods.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="search" size={50} color="#ccc" />
        <Text style={styles.emptyText}>No food items detected</Text>
        <Text style={styles.emptySubtext}>Try taking another photo with better lighting</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Analysis Results</Text>
        <Text style={styles.subtitle}>
          Found {foods.length} food item{foods.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {analysisNotes && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesTitle}>Analysis Notes</Text>
          <Text style={styles.notesText}>{analysisNotes}</Text>
        </View>
      )}

      <View style={styles.foodList}>
        {foods.map((food, index) => (
          <View key={index} style={styles.foodCard}>
            <View style={styles.foodHeader}>
              <View style={styles.foodInfo}>
                <Text style={styles.foodName}>{food.name}</Text>
                {food.portion && (
                  <Text style={styles.foodPortion}>{food.portion}</Text>
                )}
              </View>
              
              <View style={styles.confidenceContainer}>
                <View
                  style={[
                    styles.confidenceBadge,
                    { backgroundColor: getConfidenceColor(food.confidence) },
                  ]}
                >
                  <Text style={styles.confidenceText}>
                    {getConfidenceText(food.confidence)} ({food.confidence}%)
                  </Text>
                </View>
              </View>
            </View>

            {food.nutrition && (
              <View style={styles.nutritionContainer}>
                <Text style={styles.nutritionTitle}>Nutrition Info</Text>
                <View style={styles.nutritionGrid}>
                  <View style={styles.nutritionItem}>
                    <Text style={styles.nutritionLabel}>Calories</Text>
                    <Text style={styles.nutritionValue}>
                      {Math.round(food.nutrition.calories)}
                    </Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={styles.nutritionLabel}>Protein</Text>
                    <Text style={styles.nutritionValue}>
                      {Number(food.nutrition.protein).toFixed(1)}g
                    </Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={styles.nutritionLabel}>Carbs</Text>
                    <Text style={styles.nutritionValue}>
                      {Number(food.nutrition.carbs).toFixed(1)}g
                    </Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={styles.nutritionLabel}>Fat</Text>
                    <Text style={styles.nutritionValue}>
                      {Number(food.nutrition.fat).toFixed(1)}g
                    </Text>
                  </View>
                </View>
                <Text style={styles.nutritionSource}>
                  Source: {food.nutrition.source}
                </Text>
              </View>
            )}

            {food.notes && (
              <View style={styles.notesSection}>
                <Text style={styles.notesSectionTitle}>Notes</Text>
                <Text style={styles.notesSectionText}>{food.notes}</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => handleAddToLog(food)}
            >
              <Ionicons name="add-circle" size={20} color="white" />
              <Text style={styles.addButtonText}>Add to Log</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  notesContainer: {
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  notesText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  foodList: {
    gap: 16,
  },
  foodCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#6366f1',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  foodInfo: {
    flex: 1,
    marginRight: 12,
  },
  foodName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  foodPortion: {
    fontSize: 14,
    color: '#6B7280',
  },
  confidenceContainer: {
    alignItems: 'flex-end',
  },
  confidenceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  nutritionContainer: {
    marginBottom: 12,
  },
  nutritionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },
  nutritionItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0f2fe',
  },
  nutritionLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  nutritionValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  nutritionSource: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  notesSection: {
    marginBottom: 12,
  },
  notesSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  notesSectionText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#6366f1',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});