
export type AppMode = 'native' | 'webview';
export type WebviewSource = 'url' | 'upload';

export interface ProjectFiles {
  [path: string]: string;
}

export interface GeneratorConfig {
  appName: string;
  packageName: string;
  description: string;
  mode: AppMode;
  webviewSource: WebviewSource; // Pilihan sumber untuk WebView
  webviewUrl?: string; // URL target untuk mode WebView
  attachmentName?: string;
  attachmentContent?: string;
  useFirebase?: boolean; // New Flag for Firebase
}

export type GenerationStep = 'config' | 'preview' | 'complete';

export interface GenerationState {
  step: GenerationStep;
  isGenerating: boolean;
  progress: string; // e.g., "Designing UI...", "Writing Kotlin code..."
  error: string | null;
  files: ProjectFiles | null;
}

export enum FileType {
  KOTLIN = 'kotlin',
  XML = 'xml',
  GRADLE = 'gradle',
  PROPERTIES = 'properties',
  UNKNOWN = 'unknown'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
  modifiedFiles?: string[]; // List of files changed by this message
}

// Device Manager Types
export interface DeviceProfile {
  id: string;
  name: string;
  width: number;
  height: number;
  density: string;
}
