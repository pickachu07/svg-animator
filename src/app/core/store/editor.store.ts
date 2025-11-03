// src/app/core/store/editor.store.ts
import { Injectable, computed, effect, signal } from '@angular/core';
import type { SvgDocument, Layer } from '../models/document';
import type { Item, ItemType, } from '../models/item';
import type { Fill } from '../models/color';

function uid(prefix='id'): string { return `${prefix}_${Math.random().toString(36).slice(2,9)}`; }

@Injectable({ providedIn: 'root' })
export class EditorStore {
  document = signal<SvgDocument>({
    width: 1280,
    height: 720,
    background: '#ffffff',
    layers: [{ id: uid('layer'), name: 'Layer 1', visible: true, locked: false, items: [] }]
  });

  timeline = signal({ durationMs: 4000, playbackRate: 1, looping: true });
  selectionIds = signal<string[]>([]);
  activeTool = signal<'select'|'rect'|'square'|'circle'|'ellipse'|'triangle'|'polygon'|'line'|'bezier'|'path'|'image'>('select');
  playheadMs = signal(0);
  isPlaying = signal(false);

  activeLayer = computed<Layer>(() => this.document().layers[0]);
  selectedItems = computed<Item[]>(() => {
    const ids = new Set(this.selectionIds());
    return this.document().layers.flatMap(l => l.items).filter(i => ids.has(i.id));
  });

  // Basic mutations
  setCanvasSize(width: number, height: number) {
    this.document.update(d => ({ ...d, width, height }));
  }
  setBackground(color: string) {
    this.document.update(d => ({ ...d, background: color }));
  }

  addShape(type: ItemType, opts: Partial<Item> = {}) {
    const item: Item = {
      id: uid('item'), name: type, type,
      transforms: { x: 100, y: 100, width: 100, height: 100, rx: 0, ry: 0, scaleX: 1, scaleY: 1, rotation: 0, originX: 0.5, originY: 0.5 },
      style: { fill: { type: 'solid', color: '#4f46e5' } as Fill, stroke: { type: 'solid', color: '#111827' } as Fill, strokeWidth: 2, opacity: 1 },
      keyframes: {},
      visible: true, locked: false,
      ...opts
    };
    this.document.update(d => {
      const [first, ...rest] = d.layers;
      const newFirst = { ...first, items: [...first.items, item] };
      return { ...d, layers: [newFirst, ...rest] };
    });
    this.selectionIds.set([item.id]);
  }
}