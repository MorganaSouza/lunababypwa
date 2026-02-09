import { GoogleGenAI } from "@google/genai";
import { LunaAgent, BabyProfile, DiaryEntry } from "../types";

// System instructions for different agents
const getSystemInstruction = (agent: LunaAgent, baby: BabyProfile, recentEntries: DiaryEntry[]) => {
  const context = `You are assisting with a baby named ${baby.name}, born on ${baby.birthDate}.`;
  
  switch (agent) {
    case LunaAgent.Health:
      return `${context} You are a pediatric health pattern analyst. Analyze trends in sleep, feeding, and mood. NEVER provide medical diagnoses. Suggest consulting a pediatrician for concerns. Be calm and factual.`;
    case LunaAgent.Creative:
      return `${context} You are a creative assistant. Help generate birthday invites, milestone card text, or cute baby stories. Be whimsical and warm.`;
    case LunaAgent.TextRefiner:
      return `${context} You are an editor. Rewrite the user's diary notes to be more emotional, grammatically correct, or concise, while preserving the original sentiment.`;
    case LunaAgent.Guide:
      return `${context} You are the Luna App Guide. Explain features of the app (Diary, Calendar, Home) to the user.`;
    case LunaAgent.Support:
    default:
      return `${context} You are a supportive, empathetic parenting assistant. Offer reassurance, development tips, and general advice. Keep tone soft and comforting.`;
  }
};

export const sendMessageToLuna = async (
  message: string,
  agent: LunaAgent,
  baby: BabyProfile,
  recentEntries: DiaryEntry[]
): Promise<string> => {
  // Strictly check the environment variable
  if (!process.env.API_KEY) {
    return "I'm sorry, I'm currently offline (API Key missing). Please check your connection.";
  }

  try {
    // Initialize using the environment variable directly
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Choose model based on agent complexity
    const modelName = agent === LunaAgent.Health || agent === LunaAgent.Creative 
      ? 'gemini-3-pro-preview' 
      : 'gemini-3-flash-preview';

    const systemInstruction = getSystemInstruction(agent, baby, recentEntries);

    const response = await ai.models.generateContent({
      model: modelName,
      contents: message,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    return response.text || "I didn't quite catch that. Could you say it again gently?";
  } catch (error) {
    console.error("Luna Error:", error);
    return "I'm having a little trouble thinking right now. Please try again later.";
  }
};