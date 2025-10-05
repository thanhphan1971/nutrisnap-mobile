import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  SafeAreaView,
} from 'react-native';
import { Text, View } from '@/components/Themed';
import { Ionicons } from '@expo/vector-icons';
import {
  getFoodEntries,
  getWeeklyStats,
  type FoodEntry,
  type WeeklyStats,
} from '@/lib/api';

// Mock user ID for demo - in production this would come from auth
const MOCK_USER_ID = "user-123";

export default function HistoryScreen() {
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [entries, stats] = await Promise.all([
        getFoodEntries(MOCK_USER_ID, 50),
        getWeeklyStats(MOCK_USER_ID),
      ]);
      setFoodEntries(entries);
      setWeeklyStats(stats);
    } catch (error) {
      console.error('Failed to fetch history data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
      });
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const groupEntriesByDate = (entries: FoodEntry[]) => {
    const grouped: Record<string, FoodEntry[]> = {};
    entries.forEach(entry => {
      const date = entry.loggedAt?.split('T')[0] || new Date().toISOString().split('T')[0];
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(entry);
    });
    return grouped;
  };

  const groupedEntries = groupEntriesByDate(foodEntries);
  const sortedDates = Object.keys(groupedEntries).sort((a, b) => b.localeCompare(a));

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          <Text style={styles.title}>Food History</Text>
          
          {/* Weekly Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>This Week's Summary</Text>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {weeklyStats?.avgCalories || 0}
                </Text>
                <Text style={styles.summaryLabel}>Avg kcal/day</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryValue}>
                  {weeklyStats?.totalEntries || 0}
                </Text>
                <Text style={styles.summaryLabel}>Total entries</Text>
              </View>
            </View>
          </View>
        </View>

        {/* History List */}
        <View style={styles.historyContainer}>
          {sortedDates.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="time" size={50} color="#ccc" />
              <Text style={styles.emptyTitle}>No History Yet</Text>
              <Text style={styles.emptySubtitle}>
                Start logging meals to see your food history here.
              </Text>
            </View>
          ) : (
            sortedDates.map((date) => (
              <View key={date} style={styles.dateSection}>
                <Text style={styles.dateHeader}>{formatDate(date)}</Text>
                <View style={styles.entriesContainer}>
                  {groupedEntries[date].map((entry) => (
                    <View key={entry.id} style={styles.entryCard}>
                      <View style={styles.entryHeader}>
                        <Text style={styles.entryTime}>
                          {formatTime(entry.loggedAt)}
                        </Text>
                        {entry.mealType && (
                          <View style={styles.mealTypeBadge}>
                            <Text style={styles.mealTypeText}>
                              {entry.mealType}
                            </Text>
                          </View>
                        )}
                      </View>
                      
                      <Text style={styles.entryName}>{entry.name}</Text>
                      
                      <View style={styles.nutritionRow}>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {entry.calories}
                          </Text>
                          <Text style={styles.nutritionLabel}>kcal</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {parseFloat(entry.protein || "0").toFixed(0)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>protein</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {parseFloat(entry.carbs || "0").toFixed(0)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>carbs</Text>
                        </View>
                        <View style={styles.nutritionItem}>
                          <Text style={styles.nutritionValue}>
                            {parseFloat(entry.fat || "0").toFixed(0)}g
                          </Text>
                          <Text style={styles.nutritionLabel}>fat</Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
  },
  summaryTitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  historyContainer: {
    padding: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  dateSection: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  entriesContainer: {
    gap: 12,
  },
  entryCard: {
    backgroundColor: 'white',
    borderRadius: 12,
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
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  entryTime: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  mealTypeBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  mealTypeText: {
    fontSize: 10,
    color: '#374151',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  entryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3b82f6',
    marginBottom: 2,
  },
  nutritionLabel: {
    fontSize: 10,
    color: '#6b7280',
  },
});