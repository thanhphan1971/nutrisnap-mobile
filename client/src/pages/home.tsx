import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CameraInterface } from "@/components/camera-interface";
import { FoodAnalysis } from "@/components/food-analysis";
import { TabNavigation, type TabType } from "@/components/tab-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { User, Settings, Crown, HelpCircle, LogOut, Target, Flame, History } from "lucide-react";
import type { FoodEntry, User as UserType } from "@shared/schema";

// Mock user ID for demo - in production this would come from auth
const MOCK_USER_ID = "user-123";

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

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("camera");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<AnalyzedFood[]>([]);
  const [analysisNotes, setAnalysisNotes] = useState<string>("");
  const { toast } = useToast();

  const today = new Date().toISOString().split('T')[0];

  // Query daily stats
  const { data: dailyStats } = useQuery({
    queryKey: ['/api/stats', MOCK_USER_ID, 'daily', today],
  });

  // Query food entries for history
  const { data: foodEntries = [] } = useQuery<FoodEntry[]>({
    queryKey: ['/api/food-entries', MOCK_USER_ID],
  });

  // Query weekly stats
  const { data: weeklyStats } = useQuery({
    queryKey: ['/api/stats', MOCK_USER_ID, 'weekly'],
  });

  // Mutation for food analysis
  const analysisMutation = useMutation({
    mutationFn: async (imageBase64: string) => {
      const response = await apiRequest("POST", "/api/analyze", {
        imageBase64,
        userId: MOCK_USER_ID,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setAnalysisResults(data.foods || []);
      setAnalysisNotes(data.analysisNotes || "");
      toast({
        title: "Analysis Complete!",
        description: `Found ${data.foods?.length || 0} food items`,
      });
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsAnalyzing(false);
    },
  });

  // Mutation for adding food entry
  const addFoodMutation = useMutation({
    mutationFn: async (food: AnalyzedFood) => {
      const response = await apiRequest("POST", "/api/food-entries", {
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
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/food-entries'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Added to Log!",
        description: "Food item has been logged successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Add",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePhotoCapture = async (base64Image: string) => {
    setIsAnalyzing(true);
    setAnalysisResults([]);
    setAnalysisNotes("");
    analysisMutation.mutate(base64Image);
  };

  const handleAddToLog = (food: AnalyzedFood) => {
    addFoodMutation.mutate(food);
  };

  const getCurrentMealType = () => {
    const hour = new Date().getHours();
    if (hour < 11) return "breakfast";
    if (hour < 15) return "lunch";
    if (hour < 19) return "dinner";
    return "snack";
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
        day: 'numeric' 
      });
    }
  };

  const groupEntriesByDate = (entries: FoodEntry[]) => {
    const grouped: Record<string, FoodEntry[]> = {};
    entries.forEach(entry => {
      // Handle both string timestamps and Date objects
      const date = entry.loggedAt 
        ? (typeof entry.loggedAt === 'string' 
           ? entry.loggedAt.split('T')[0] 
           : entry.loggedAt.toISOString().split('T')[0])
        : today;
      if (!grouped[date]) grouped[date] = [];
      grouped[date].push(entry);
    });
    return grouped;
  };

  const calorieGoal = 2000;
  const dailyCalories = (dailyStats as any)?.calories || 0;
  const progressPercentage = Math.min((dailyCalories / calorieGoal) * 100, 100);

  return (
    <div className="max-w-md mx-auto bg-card shadow-2xl min-h-screen relative">
      {/* Status Bar */}
      <div className="bg-primary text-primary-foreground p-2 text-center text-sm font-medium">
        NutriSnap Smart Food Logging
      </div>

      {/* Tab Content */}
      <div className="pb-20">
        {/* Camera Tab */}
        {activeTab === "camera" && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold">Good morning!</h1>
                  <p className="text-primary-foreground/80">Ready to log your meal?</p>
                </div>
                <div className="bg-primary-foreground/20 rounded-full p-2">
                  <User className="h-6 w-6" />
                </div>
              </div>

              {/* Daily Progress */}
              <Card className="bg-primary-foreground/10 border-none">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm text-primary-foreground/80">Today's Progress</p>
                      <p className="text-2xl font-bold" data-testid="text-daily-calories">
                        {dailyCalories} kcal
                      </p>
                    </div>
                    <div className="relative w-16 h-16">
                      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 100 100">
                        <circle 
                          cx="50" cy="50" r="40" 
                          stroke="currentColor" 
                          strokeWidth="8" 
                          fill="none" 
                          className="text-primary-foreground/20"
                        />
                        <circle 
                          cx="50" cy="50" r="40" 
                          stroke="currentColor" 
                          strokeWidth="8" 
                          fill="none" 
                          strokeLinecap="round" 
                          className="text-primary-foreground"
                          strokeDasharray="251.2" 
                          strokeDashoffset={251.2 - (251.2 * progressPercentage / 100)}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-sm font-bold" data-testid="text-progress-percentage">
                          {Math.round(progressPercentage)}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <Progress value={progressPercentage} className="h-2" />
                </CardContent>
              </Card>
            </div>

            {/* Camera Interface */}
            <div className="p-6">
              <CameraInterface 
                onPhotoCapture={handlePhotoCapture}
                isAnalyzing={isAnalyzing}
              />

              {/* Analysis Results */}
              {analysisResults.length > 0 && (
                <div className="mt-6">
                  <FoodAnalysis
                    foods={analysisResults}
                    analysisNotes={analysisNotes}
                    onAddToLog={handleAddToLog}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-6">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold">Food History</h1>
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground border-none"
                  data-testid="button-filter-history"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </div>

              {/* Weekly Summary */}
              <Card className="bg-primary-foreground/10 border-none">
                <CardContent className="p-4">
                  <p className="text-sm text-primary-foreground/80 mb-2">This Week's Average</p>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xl font-bold" data-testid="text-weekly-average">
                        {(weeklyStats as any)?.avgCalories || 0} kcal/day
                      </p>
                      <p className="text-sm text-primary-foreground/80">On track</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-primary-foreground/80">Entries</p>
                      <p className="text-xl font-bold" data-testid="text-total-entries">
                        {(weeklyStats as any)?.totalEntries || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* History List */}
            <div className="p-6 space-y-6">
              {Object.entries(groupEntriesByDate(foodEntries))
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([date, entries]) => (
                  <div key={date}>
                    <h3 className="text-lg font-semibold mb-4" data-testid={`text-date-${date}`}>
                      {formatDate(date)}
                    </h3>
                    <div className="space-y-3">
                      {entries.map((entry) => (
                        <Card key={entry.id} className="hover:shadow-sm transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-sm font-medium text-muted-foreground">
                                {entry.loggedAt ? new Date(entry.loggedAt).toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                  hour12: true
                                }) : 'Unknown time'}
                              </span>
                              {entry.mealType && (
                                <Badge variant="secondary" data-testid={`badge-meal-type-${entry.id}`}>
                                  {entry.mealType}
                                </Badge>
                              )}
                            </div>
                            <div>
                              <h4 className="font-medium mb-2" data-testid={`text-entry-name-${entry.id}`}>
                                {entry.name}
                              </h4>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="font-medium text-primary" data-testid={`text-entry-calories-${entry.id}`}>
                                  {entry.calories} kcal
                                </span>
                                <span className="text-muted-foreground">
                                  P: {entry.protein}g
                                </span>
                                <span className="text-muted-foreground">
                                  C: {entry.carbs}g
                                </span>
                                <span className="text-muted-foreground">
                                  F: {entry.fat}g
                                </span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                ))}

              {foodEntries.length === 0 && (
                <Card>
                  <CardContent className="p-6 text-center">
                    <History className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2">No History Yet</h3>
                    <p className="text-muted-foreground">
                      Start logging meals to see your food history here.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div>
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-6">
              <div className="text-center mb-6">
                <div className="w-24 h-24 bg-primary-foreground/20 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <User className="h-12 w-12" />
                </div>
                <h1 className="text-2xl font-bold">Your Profile</h1>
                <p className="text-primary-foreground/80">Track your goals and preferences</p>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="bg-primary-foreground/10 border-none">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold" data-testid="text-stat-logs">
                      {foodEntries.length}
                    </p>
                    <p className="text-xs text-primary-foreground/80">Foods Logged</p>
                  </CardContent>
                </Card>
                <Card className="bg-primary-foreground/10 border-none">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold" data-testid="text-stat-streak">12</p>
                    <p className="text-xs text-primary-foreground/80">Day Streak</p>
                  </CardContent>
                </Card>
                <Card className="bg-primary-foreground/10 border-none">
                  <CardContent className="p-3 text-center">
                    <p className="text-2xl font-bold" data-testid="text-stat-avg">
                      {(weeklyStats as any)?.avgCalories || 0}
                    </p>
                    <p className="text-xs text-primary-foreground/80">Avg Daily</p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Settings */}
            <div className="p-6 space-y-6">
              {/* Goals Section */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Daily Goals</h3>
                <div className="space-y-3">
                  <Card>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Flame className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">Calorie Goal</p>
                          <p className="text-sm text-muted-foreground" data-testid="text-calorie-goal">
                            {calorieGoal} kcal/day
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" data-testid="button-edit-calorie-goal">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                          <Target className="h-5 w-5 text-secondary-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">Protein Goal</p>
                          <p className="text-sm text-muted-foreground" data-testid="text-protein-goal">
                            120g/day
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" data-testid="button-edit-protein-goal">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <Separator />

              {/* Settings Section */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Settings</h3>
                <div className="space-y-2">
                  <Button 
                    variant="ghost" 
                    className="w-full justify-between h-auto p-4"
                    data-testid="button-premium"
                  >
                    <div className="flex items-center gap-3">
                      <Crown className="h-5 w-5 text-muted-foreground" />
                      <span className="font-medium">NutriSnap Premium</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-primary text-primary-foreground">Pro</Badge>
                    </div>
                  </Button>

                  <Button 
                    variant="ghost" 
                    className="w-full justify-between h-auto p-4"
                    data-testid="button-help"
                  >
                    <div className="flex items-center gap-3">
                      <HelpCircle className="h-5 w-5 text-muted-foreground" />
                      <span className="font-medium">Help & Support</span>
                    </div>
                  </Button>

                  <Button 
                    variant="ghost" 
                    className="w-full justify-between h-auto p-4 text-destructive hover:text-destructive hover:bg-destructive/5"
                    data-testid="button-sign-out"
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="h-5 w-5" />
                      <span className="font-medium">Sign Out</span>
                    </div>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
