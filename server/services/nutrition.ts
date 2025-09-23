import axios from 'axios';

export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: 'USDA' | 'OpenFoodFacts' | 'Estimated';
  confidence: number;
}

export async function lookupNutrition(foodName: string, portion?: string): Promise<NutritionData | null> {
  // Try USDA first
  const usdaResult = await searchUSDA(foodName);
  if (usdaResult) {
    return adjustForPortion(usdaResult, portion);
  }

  // Fallback to Open Food Facts
  const offResult = await searchOpenFoodFacts(foodName);
  if (offResult) {
    return adjustForPortion(offResult, portion);
  }

  // Return estimated values as last resort
  return estimateNutrition(foodName, portion);
}

async function searchUSDA(foodName: string): Promise<NutritionData | null> {
  if (!process.env.USDA_API_KEY) {
    console.warn("USDA API key not configured, skipping USDA search");
    return null;
  }

  try {
    const searchResponse = await axios.get("https://api.nal.usda.gov/fdc/v1/foods/search", {
      params: {
        query: foodName,
        pageSize: 1,
        api_key: process.env.USDA_API_KEY,
        dataType: ["Foundation", "SR Legacy"]
      },
      timeout: 5000
    });

    const foods = searchResponse.data?.foods;
    if (!foods || foods.length === 0) {
      return null;
    }

    const food = foods[0];
    const nutrients = indexNutrientsByName(food.foodNutrients || []);

    return {
      calories: nutrients.energy || 0,
      protein: nutrients.protein || 0,
      carbs: nutrients.carbs || 0,
      fat: nutrients.fat || 0,
      source: 'USDA',
      confidence: 95
    };

  } catch (error) {
    console.error("USDA API error:", error);
    return null;
  }
}

async function searchOpenFoodFacts(foodName: string): Promise<NutritionData | null> {
  try {
    const response = await axios.get("https://world.openfoodfacts.org/cgi/search.pl", {
      params: {
        search_terms: foodName,
        search_simple: 1,
        action: "process",
        json: 1,
        page_size: 1
      },
      timeout: 5000
    });

    const products = response.data?.products;
    if (!products || products.length === 0) {
      return null;
    }

    const product = products[0];
    const nutriments = product.nutriments;

    if (!nutriments) {
      return null;
    }

    return {
      calories: nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || 0,
      protein: nutriments["proteins_100g"] || nutriments["proteins"] || 0,
      carbs: nutriments["carbohydrates_100g"] || nutriments["carbohydrates"] || 0,
      fat: nutriments["fat_100g"] || nutriments["fat"] || 0,
      source: 'OpenFoodFacts',
      confidence: 80
    };

  } catch (error) {
    console.error("OpenFoodFacts API error:", error);
    return null;
  }
}

function estimateNutrition(foodName: string, portion?: string): NutritionData {
  // Basic estimation based on common foods
  const estimates: Record<string, NutritionData> = {
    'apple': { calories: 95, protein: 0.5, carbs: 25, fat: 0.3, source: 'Estimated', confidence: 60 },
    'banana': { calories: 105, protein: 1.3, carbs: 27, fat: 0.4, source: 'Estimated', confidence: 60 },
    'chicken breast': { calories: 165, protein: 31, carbs: 0, fat: 3.6, source: 'Estimated', confidence: 70 },
    'rice': { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, source: 'Estimated', confidence: 65 },
    'bread slice': { calories: 80, protein: 4, carbs: 15, fat: 1, source: 'Estimated', confidence: 65 },
  };

  // Find closest match
  const lowerFoodName = foodName.toLowerCase();
  for (const [key, data] of Object.entries(estimates)) {
    if (lowerFoodName.includes(key)) {
      return { ...data };
    }
  }

  // Default estimation
  return {
    calories: 150,
    protein: 8,
    carbs: 20,
    fat: 5,
    source: 'Estimated',
    confidence: 30
  };
}

function adjustForPortion(nutrition: NutritionData, portion?: string): NutritionData {
  if (!portion) {
    return nutrition;
  }

  // Simple portion multiplier based on keywords
  let multiplier = 1;
  const portionLower = portion.toLowerCase();

  if (portionLower.includes('half') || portionLower.includes('0.5')) {
    multiplier = 0.5;
  } else if (portionLower.includes('double') || portionLower.includes('2')) {
    multiplier = 2;
  } else if (portionLower.includes('small')) {
    multiplier = 0.7;
  } else if (portionLower.includes('large')) {
    multiplier = 1.5;
  }

  return {
    ...nutrition,
    calories: Math.round(nutrition.calories * multiplier),
    protein: Math.round(nutrition.protein * multiplier * 10) / 10,
    carbs: Math.round(nutrition.carbs * multiplier * 10) / 10,
    fat: Math.round(nutrition.fat * multiplier * 10) / 10,
    confidence: Math.max(20, nutrition.confidence - 10) // Reduce confidence slightly for estimates
  };
}

function indexNutrientsByName(nutrients: any[]): Record<string, number> {
  const index: Record<string, number> = {};

  for (const nutrient of nutrients) {
    const name = (nutrient.nutrientName || '').toLowerCase();
    const value = nutrient.value || nutrient.amount || 0;

    if (name.includes('energy') || name.includes('calorie')) {
      index.energy = value;
    } else if (name.includes('protein')) {
      index.protein = value;
    } else if (name.includes('carbohydrate')) {
      index.carbs = value;
    } else if (name.includes('fat') && !name.includes('saturated')) {
      index.fat = value;
    }
  }

  return index;
}
