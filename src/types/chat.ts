export type ModelMode = 'fast' | 'balanced' | 'deep';
export type UiLang = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  data: string;
  kind: 'image' | 'file';
  previewUrl?: string;
  size?: number;
}

export interface SourceCitation {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachments?: ChatAttachment[];
  sources?: SourceCitation[];
  createdAt: number;
  error?: string;
  mode?: ModelMode;
}

export interface Conversation {
  id: string;
  title: string;
  pinned?: boolean;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface AppSettings {
  theme: ThemeMode;
  lang: UiLang;
  modelMode: ModelMode;
  useWebSearch: boolean;
  customInstruction: string;
}
