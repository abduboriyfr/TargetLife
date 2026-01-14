
import { GoogleGenAI } from "@google/genai";

// Always initialize inside the function to use the correct API key from process.env.API_KEY
export const getMotivationalQuote = async (lang: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Give me a powerful, unique motivational quote for a person trying to level up their life. Language: ${lang}. Return only the quote and the author.`,
    });
    // Use .text property directly, it is not a method
    return response.text || "Intizom - bu erkinlikdir. (Discipline is freedom.)";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "The only way to do great work is to love what you do. - Steve Jobs";
  }
};

export const getAICoachResponse = async (message: string, userStats: any, lang: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an elite productivity coach in an app called TargetLife. User current stats: Points: ${userStats.points}, Level: ${userStats.level}, Streak: ${userStats.streak}. User says: "${message}". Give a short, punchy, professional coaching advice in ${lang}.`,
    });
    // Use .text property directly, it is not a method
    return response.text || "Focus on the process, results will follow.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I'm having trouble connecting to my knowledge base, but stay focused!";
  }
};
