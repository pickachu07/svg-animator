// src/app/core/models/item.ts
import type { Fill } from './color';
import type { Geometry } from './geometry';

export type ItemType = 'rect'|'square'|'circle'|'ellipse'|'line'|'polygon'|'triangle'|'path'|'group'|'image'|'bezier';

export interface Transforms {
  x: number; y: number;
  width?: number; height?: number;
  rx?: number; ry?: number; // border radius for rect/square
  scaleX: number; scaleY: number;
  rotation: number; originX: number; originY: number;
}

export interface Style {
  fill: Fill;
  stroke: Fill;
  strokeWidth: number;
  opacity: number;
}

export interface Keyframe<T = any> {
  timeMs: number;
  value: T;
  easing: string; // gsap-ease-like string
}

export type Keyframes = {
  position?: Keyframe<{x:number;y:number}>[];
  size?: Keyframe<{width:number;height:number}>[];
  rotation?: Keyframe<number>[];
  scale?: Keyframe<{sx:number;sy:number}>[];
  opacity?: Keyframe<number>[];
  fill?: Keyframe<Fill>[];   // color/gradient
  stroke?: Keyframe<Fill>[]; // color/gradient
  strokeWidth?: Keyframe<number>[];
  radius?: Keyframe<{rx:number;ry:number}>[];
};

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  transforms: Transforms;
  style: Style;
  geometry?: Geometry;
  keyframes: Keyframes;
  visible?: boolean;
  locked?: boolean;
}