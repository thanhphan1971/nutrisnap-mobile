import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key not configured");
    }
    openai = new OpenAI({ 
      apiKey: process.env.OPENAI_API_KEY 
    });
  }
  return openai;
}

export interface FoodIdentification {
  name: string;
  confidence: number;
  portion?: string;
  notes?: string;
}

export interface FoodAnalysisResponse {
  foods: FoodIdentification[];
  totalConfidence: number;
  analysisNotes: string;
}

export async function analyzeFoodImage(base64Image: string): Promise<FoodAnalysisResponse> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const response = await getOpenAIClient().chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a nutrition expert specializing in food identification from photos. 
          Analyze the image and identify all visible foods with their estimated portions. 
          Provide confidence scores (0-100) for each identification.
          Return your analysis in JSON format with this structure:
          {
            "foods": [
              {
                "name": "food name (be specific, e.g. 'grilled chicken breast' not just 'chicken')",
                "confidence": number (0-100),
                "portion": "estimated portion size (e.g. '1 medium apple', '2 slices')",
                "notes": "any relevant details about preparation or appearance"
              }
            ],
            "totalConfidence": number (average confidence across all identifications),
            "analysisNotes": "brief overall analysis of the meal/foods shown"
          }`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please analyze this food image and identify all visible foods with their estimated portions and confidence levels."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1500,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const analysis = JSON.parse(content) as FoodAnalysisResponse;
    
    // Validate response structure
    if (!analysis.foods || !Array.isArray(analysis.foods)) {
      throw new Error("Invalid response format from OpenAI");
    }

    // Ensure all foods have required fields
    analysis.foods = analysis.foods.map(food => ({
      name: food.name || "Unknown food",
      confidence: Math.max(0, Math.min(100, food.confidence || 0)),
      portion: food.portion || "Unknown portion",
      notes: food.notes || ""
    }));

    return analysis;

  } catch (error) {
    console.error("OpenAI API error:", error);
    throw new Error(`Food analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function generateFoodSuggestions(query: string): Promise<string[]> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  try {
    const response = await getOpenAIClient().chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a nutrition assistant. Given a food query, suggest 5-8 specific, commonly available foods that match the query. 
          Return your suggestions as a JSON array of strings.
          Example: ["grilled chicken breast", "baked salmon fillet", "turkey sandwich"]`
        },
        {
          role: "user",
          content: `Suggest specific foods for: ${query}`
        }
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    const result = JSON.parse(content);
    return Array.isArray(result.suggestions) ? result.suggestions : [];

  } catch (error) {
    console.error("OpenAI suggestion error:", error);
    return [];
  }
}
