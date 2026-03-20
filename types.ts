

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export interface ResultItem {
  id: string;
  imageUrl: string;
  mimeType: string;
  prompt: string;
  sourceImageUrl?: string; // The URL of the image used to generate this result
  itemType: 'image' | 'video';
  videoUrl?: string;
  videoBlob?: Blob;
  modelId?: string;
  resolution?: string;
  timestamp: number;
}

export type ComparisonMode = 'side' | 'slider' | 'single' | 'overlay';

export type PromptMode = 'retouch' | 'reimagine' | 'animate' | 'color' | 'removeBg';

export interface Pan {
  x: number;
  y: number;
}

export interface PresetPrompt {
  id: string;
  prompt: string;
}

export interface CustomPrompt {
  id: string;
  prompt: string;
  mode: PromptMode;
}