// src/app/core/store/editor.store.ts
import { Injectable, Signal, computed, effect, signal } from '@angular/core';
import type { SvgDocument, Layer } from '../models/document';
import type { Item, ItemType, Transforms, Style } from '../models/item';
import type { Fill } from '../models/color';
import { ShapeFactory } from '../factories/shape.factory';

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
  activeLayer = computed<Layer>(() => this.document().layers[0]);
  playheadMs = signal(0);
  isPlaying = signal(false);
  //drawing state
  isDrawing = signal(false);
  drawingItemId = signal<string | null>(null);
  drawStart = signal<{ x: number; y: number } | null>(null);
  
  // Render trigger for optimal Canvas performance
  private renderTrigger = signal(0);
  getRenderTrigger() { return this.renderTrigger(); }
  
  private triggerRender() {
    this.renderTrigger.update(v => v + 1);
  }

  setActiveTool(tool: 'select' | 'rect' | 'square' | 'circle' | 'ellipse' | 'triangle' | 'polygon' | 'line' | 'bezier' | 'path' | 'image') {
    this.activeTool.set(tool);
    if(tool !== 'select') {
      this.setSelection([]); // Clear selection and trigger render
      this.drawStart.set(null);
      this.drawingItemId.set(null);
      this.isDrawing.set(false);
    }
  }

  selectedItems = computed<Item[]>(() => {
    const ids = new Set(this.selectionIds());
    return this.document().layers.flatMap(l => l.items).filter(i => ids.has(i.id));
  });
  
  // Method to update selection and trigger render
  setSelection(itemIds: string[]) {
    this.selectionIds.set(itemIds);
    this.triggerRender();
  }

  // Basic mutations
  setCanvasSize(width: number, height: number) {
    this.document.update(d => ({ ...d, width, height }));
    this.triggerRender();
  }
  setBackground(color: string) {
    this.document.update(d => ({ ...d, background: color }));
    this.triggerRender();
  }

  startDrawing(x: number, y: number) {
    const tool = this.activeTool();
    if (tool === 'select') return;
    
    // Start drawing operation
    this.isDrawing.set(true);
    this.drawStart.set({ x, y });
    
    // Create the item immediately to prevent multiple items being created
    const layer = this.activeLayer();
    const item = ShapeFactory.create(tool, x, y, x + 1, y + 1, layer.id);
    
    // Add to document
    this.document.update(d => {
      const layers = d.layers.map(l => 
        l.id === layer.id 
          ? { ...l, items: [...l.items, item] }
          : l
      );
      return { ...d, layers };
    });
    
    this.drawingItemId.set(item.id);
    this.setSelection([item.id]); // This already calls triggerRender()
  }

  // Update drawing (while dragging)
  updateDrawing(canvasX: number, canvasY: number) {
    if (!this.isDrawing() || !this.drawStart() || !this.drawingItemId()) {
      return;
    }
    
    const start = this.drawStart()!;
    
    // Calculate new dimensions
    const x = Math.min(start.x, canvasX);
    const y = Math.min(start.y, canvasY);
    const width = Math.max(Math.abs(canvasX - start.x), 1);
    const height = Math.max(Math.abs(canvasY - start.y), 1);
    
    // Update existing item transforms only
    this.updateItemTransforms(this.drawingItemId()!, (current) => ({
      ...current,
      x,
      y,
      width,
      height
    }));
    // Note: updateItemTransforms already calls triggerRender()
  }

  // End drawing
  endDrawing() {
    // End drawing operation
    this.isDrawing.set(false);
    this.drawStart.set(null);
    this.drawingItemId.set(null);
  }

  updateItemTransforms(itemId: string, mutator: (current: Transforms) => Transforms) {
    this.document.update((doc) => {
      const layers = doc.layers.map((layer) => {
        const items = layer.items.map((item) => {
          if (item.id !== itemId) {
            return item;
          }
          const current = { ...item.transforms };
          const next = mutator(current);
          return {
            ...item,
            transforms: { ...item.transforms, ...next }
          };
        });
        return { ...layer, items };
      });
      return { ...doc, layers };
    });
    this.triggerRender();
  }

  updateItemStyle(itemId: string, mutator: (current: Style) => Style) {
    this.document.update((doc) => {
      const layers = doc.layers.map((layer) => {
        const items = layer.items.map((item) => {
          if (item.id !== itemId) {
            return item;
          }
          const current = { ...item.style };
          const next = mutator(current);
          return {
            ...item,
            style: { ...item.style, ...next }
          };
        });
        return { ...layer, items };
      });
      return { ...doc, layers };
    });
    this.triggerRender();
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
    this.setSelection([item.id]); // This already calls triggerRender()
  }
}