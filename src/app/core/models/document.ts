// src/app/core/models/document.ts
import type { Item } from './item';

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  items: Item[];
  color?: string; // optional layer color
}

export interface SvgDocument {
  width: number;
  height: number;
  background: string;
  layers: Layer[];
}

export interface Timeline {
  durationMs: number;
  playbackRate: number;
  looping: boolean;
}