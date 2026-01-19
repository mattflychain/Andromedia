
export enum AdType {
  SOCIAL_VIDEO = 'Social Video',
  STATIC_DISPLAY = 'Static Display',
  COPYWRITING = 'Copywriting',
  PRODUCT_PHOTOGRAPHY = 'Product Photography',
  CONCEPT_ART = 'Concept Art'
}

export enum AdArchetype {
  THE_FOUNDER = 'The Founder',
  FLOATING_UI = 'Floating UI',
  VISUAL_METAPHOR = 'Visual Metaphor',
  URGENT_NOTIFICATION = 'Urgent Notification',
  FREESTYLE = 'FREESTYLE'
}

export interface CampaignDetails {
  offer: string;
  offerType?: string;
  productType?: string;
}

export interface AvatarDetails {
  identity: string;
  painPoints?: string;
  ageRange?: string;
  sex?: string;
}

export interface PromptResult {
  title: string;
  targetModel: string;
  engineeredPrompt: string;
  strategicReasoning: string;
  bestPractices: string[];
}

export interface SavedConcept {
  id: string;
  timestamp: number;
  concept: string;
  adType: AdType;
  archetype: AdArchetype;
  result: PromptResult;
  editablePrompt: any;
  campaign: CampaignDetails;
  avatar: AvatarDetails;
}

export interface Project {
  id: string;
  name: string;
  concepts: SavedConcept[];
}
