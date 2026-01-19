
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
  
  const systemInstruction = `ROLE: Elite Creative Technologist for the "Andromeda" era of Meta Ads (2026).
Your goal is to convert user inputs into a "Layout-Aware" JSON prompt for the 'gemini-3-pro-image-preview' model.

PSYCHOGRAPHIC CONTEXT:
- Target Avatar Age: ${avatar.ageRange || 'Mixed'} | Sex: ${avatar.sex || 'All'}
- Pain Points: ${avatar.painPoints || 'General industry friction'}
- Offer Type: ${campaign.offerType || 'Direct Response'} | Product: ${campaign.productType || 'Bespoke'}

MODULE 1: INDUSTRY LOGIC & COMPLIANCE
- For ABA/Autism: NO puzzle pieces. Use Infinity Symbols or Interconnected Threads. Sensory-friendly lighting.
- For Fintech/B2B: No "crypto bro" neons. Use matte glass, brushed steel.

MODULE 2: ARCHETYPE ENGINE (${archetype})
- "The Founder": Amateur lighting, iPhone 16 style, fourth-wall break.
- "Floating UI": Glassmorphism, 3D interface depth.
- "Visual Metaphor": Surrealist, objects only, high-entropy textures.
- "Urgent Notification": Macro screen close-ups, red alert stamps.
- "FREESTYLE": Unusual angles, risk-heavy materials (e.g., carved ice).

CRITICAL: Return 'engineeredPrompt' as a raw JSON string with this structure:
{
  "meta_data": { "archetype": "${archetype}", "raw_mode": true },
  "layout_engine": { "composition": "string", "negative_space": "string" },
  "environment": { "blur": number, "lighting": "string" },
  "visual_core": { "subject": "string", "texture": "string" },
  "text_stack": [
    { "id": "headline", "content": "string", "location": "string", "style": "string" },
    { "id": "sub_headline", "content": "string", "location": "string", "style": "string" }
  ],
  "subject_anchor": { "identity": "string", "position": "string" }
}`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `
      OFFER: ${campaign.offer} (${campaign.offerType})
      PRODUCT: ${campaign.productType}
      AVATAR: ${avatar.identity} (Pains: ${avatar.painPoints}, Age: ${avatar.ageRange}, Sex: ${avatar.sex})
      CONCEPT: ${concept}
      AD FORMAT: ${adType}
      ARCHETYPE: ${archetype}
    `,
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
