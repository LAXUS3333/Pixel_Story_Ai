export interface StorySegment {
  text: string;
  audioBuffer?: AudioBuffer;
}

export interface ProcessingState {
  status: 'idle' | 'generating_script' | 'synthesizing_audio' | 'ready' | 'error';
  progress: number; // 0 to 100
  message?: string;
}

export type VoiceOption = 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr' | 'Charon';

export type BackgroundPreset = {
  id: string;
  name: string;
  type: 'youtube' | 'custom' | 'canvas';
  youtubeId?: string;
  thumbnailUrl?: string;
  description: string;
};

export type SubtitleStyle = {
  textColor: 'yellow' | 'green' | 'pink' | 'white' | 'cyan';
  boxBackground: boolean;
  fontSize: 'sm' | 'md' | 'lg';
  crtFilter: boolean;
};

