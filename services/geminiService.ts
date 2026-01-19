
import { GoogleGenAI, Type } from "@google/genai";
import { AdType, AdArchetype, PromptResult, CampaignDetails, AvatarDetails } from "../types";

export const generateSuggestion = async (
  type: 'avatar' | 'concept',
  context: { campaign: CampaignDetails; avatar?: AvatarDetails; archetype: AdArchetype }
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = type === 'avatar' 
    ? `Based on the campaign "${context.campaign.offer}" (Type: ${context.campaign.offerType || 'General'}, Product: ${context.campaign.productType || 'General'}), define a specific target avatar. Include a specific pain point and core desire. Keep it under 20 words.`
    : `Given the campaign "${context.campaign.offer}", avatar "${context.avatar?.identity}" (Pain Points: ${context.avatar?.painPoints || 'Unknown'}), and visual archetype "${context.archetype}", brainstorm a high-performance ad concept. Suggest a specific spatial layout. Keep it under 25 words.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: { temperature: 0.8 }
  });

  return response.text.trim();
};

export const engineerAdPrompt = async (
  campaign: CampaignDetails,
  avatar: AvatarDetails,
  concept: string, 
  adType: AdType,
  archetype: AdArchetype
): Promise<PromptResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `ROLE: Elite Creative Technologist.
Convert inputs into a "Layout-Aware" JSON prompt for 'gemini-3-pro-image-preview'.
CRITICAL: The output JSON must be optimized for direct image generation.

Structure:
{
  "visual_core": { "subject": "string", "texture": "string" },
  "text_stack": [
    { "id": "headline", "content": "string", "location": "string", "style": "string" }
  ]
}`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `OFFER: ${campaign.offer} | AVATAR: ${avatar.identity} | CONCEPT: ${concept} | ARCHETYPE: ${archetype}`,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          targetModel: { type: Type.STRING },
          engineeredPrompt: { type: Type.STRING },
          strategicReasoning: { type: Type.STRING },
          bestPractices: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["title", "targetModel", "engineeredPrompt", "strategicReasoning", "bestPractices"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const generateImageFromPrompt = async (
  promptData: any,
  modelName: 'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview' = 'gemini-2.5-flash-image'
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Convert JSON prompt to a descriptive string for the image model
  const promptString = typeof promptData === 'string' ? promptData : 
    `An advertisement with: ${promptData.visual_core?.subject}. 
     Typography: ${promptData.text_stack?.map((t: any) => t.content).join(", ")}.
     Style: ${promptData.meta_data?.archetype || 'Professional Advertising Photography'}.`;

  const response = await ai.models.generateContent({
    model: modelName,
    contents: {
      parts: [{ text: promptString }],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        ...(modelName === 'gemini-3-pro-image-preview' ? { imageSize: "1K" } : {})
      }
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image was generated in the response.");
};
