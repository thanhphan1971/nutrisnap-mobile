import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Utensils } from "lucide-react";

interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: string;
  confidence: number;
}

interface AnalyzedFood {
  name: string;
  confidence: number;
  portion?: string;
  notes?: string;
  nutrition?: NutritionData;
}

interface FoodAnalysisProps {
  foods: AnalyzedFood[];
  analysisNotes?: string;
  onAddToLog?: (food: AnalyzedFood) => void;
}

export function FoodAnalysis({ foods, analysisNotes, onAddToLog }: FoodAnalysisProps) {
  if (!foods || foods.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Utensils className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No Food Detected</h3>
          <p className="text-muted-foreground">
            Try taking another photo with better lighting or a clearer view of your food.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Analysis Results</h3>
        <Badge variant="secondary" data-testid="badge-food-count">
          {foods.length} {foods.length === 1 ? 'item' : 'items'} detected
        </Badge>
      </div>

      {analysisNotes && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground" data-testid="text-analysis-notes">
              {analysisNotes}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {foods.map((food, index) => (
          <Card key={index} className="food-card-hover" data-testid={`card-food-${index}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-medium" data-testid={`text-food-name-${index}`}>
                      {food.name}
                    </h4>
                    <Badge 
                      variant={food.confidence >= 80 ? "default" : "secondary"}
                      data-testid={`badge-confidence-${index}`}
                    >
                      {food.confidence}%
                    </Badge>
                  </div>

                  {food.portion && (
                    <p className="text-sm text-muted-foreground mb-2" data-testid={`text-portion-${index}`}>
                      Portion: {food.portion}
                    </p>
                  )}

                  {food.nutrition ? (
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-medium text-primary" data-testid={`text-calories-${index}`}>
                        {food.nutrition.calories} kcal
                      </span>
                      <span className="text-muted-foreground">
                        P: {food.nutrition.protein}g
                      </span>
                      <span className="text-muted-foreground">
                        C: {food.nutrition.carbs}g
                      </span>
                      <span className="text-muted-foreground">
                        F: {food.nutrition.fat}g
                      </span>
                      <Badge variant="outline" size="sm" data-testid={`badge-source-${index}`}>
                        {food.nutrition.source}
                      </Badge>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nutrition data not available
                    </p>
                  )}

                  {food.notes && (
                    <p className="text-xs text-muted-foreground mt-2" data-testid={`text-notes-${index}`}>
                      {food.notes}
                    </p>
                  )}
                </div>

                {onAddToLog && (
                  <Button
                    size="sm"
                    onClick={() => onAddToLog(food)}
                    className="ml-4"
                    data-testid={`button-add-to-log-${index}`}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {foods.length > 0 && onAddToLog && (
        <div className="mt-4 p-4 bg-muted/30 rounded-lg">
          <p className="text-sm text-muted-foreground text-center">
            Tip: Tap the + button to add items to your daily log with personalized portions.
          </p>
        </div>
      )}
    </div>
  );
}
