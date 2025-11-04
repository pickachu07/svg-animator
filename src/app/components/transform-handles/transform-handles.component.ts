import { Component, Input, NO_ERRORS_SCHEMA, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import type { Item } from '../../core/models/item';
import { EditorStore } from '../../core/store/editor.store';

@Component({
  selector: 'app-transform-handles',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  schemas: [NO_ERRORS_SCHEMA],
  styles: [`
    .transform-handles {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .selection-outline {
      position: absolute;
      border: 2px dashed #2196f3;
      pointer-events: none;
      box-sizing: border-box;
    }
    .handle {
      position: absolute;
      width: 12px;
      height: 12px;
      background: white;
      border: 2px solid #2196f3;
      border-radius: 50%;
      cursor: pointer;
      pointer-events: all;
      transform: translate(-50%, -50%);
    }
    .corner-handle.nw { cursor: nw-resize; }
    .corner-handle.ne { cursor: ne-resize; }
    .corner-handle.sw { cursor: sw-resize; }
    .corner-handle.se { cursor: se-resize; }
    .side-handle.n,
    .side-handle.s { cursor: ns-resize; }
    .side-handle.e,
    .side-handle.w { cursor: ew-resize; }
    .rotate-handle {
      background: #4caf50;
      border-color: #388e3c;
      cursor: grab;
    }
    .rotate-handle:active {
      cursor: grabbing;
    }
    .rotate-line {
      position: absolute;
      width: 2px;
      background: #4caf50;
      pointer-events: none;
    }
  `],
  template: `
  @if (item && isSelected()) {
    <div class="transform-handles">
      <!-- Selection outline -->
      <div 
        class="selection-outline"
        [style.left.px]="bounds().x - 2"
        [style.top.px]="bounds().y - 2"
        [style.width.px]="bounds().width + 4"
        [style.height.px]="bounds().height + 4"
      ></div>
      
      <!-- Corner handles -->
      @for (corner of corners(); track corner.type) {
        <div
          class="handle corner-handle {{corner.type}}"
          [style.left.px]="corner.x"
          [style.top.px]="corner.y"
          (mousedown)="onHandleMouseDown($event, corner.type)"
        ></div>
      }
      
      <!-- Side handles -->
      @for (side of sides(); track side.type) {
        <div
          class="handle side-handle {{side.type}}"
          [style.left.px]="side.x"
          [style.top.px]="side.y"
          (mousedown)="onHandleMouseDown($event, side.type)"
        ></div>
      }
      
      <!-- Rotation handle -->
      <div class="rotate-group">
        <!-- Line from top center to rotate handle -->
        <div
          class="rotate-line"
          [style.left.px]="bounds().centerX - 1"
          [style.top.px]="bounds().top - 20"
          [style.height.px]="20"
        ></div>
        
        <!-- Rotate handle -->
        <div
          class="handle rotate-handle"
          [style.left.px]="bounds().centerX"
          [style.top.px]="bounds().top - 20"
          (mousedown)="onHandleMouseDown($event, 'rotate')"
        ></div>
      </div>
    </div>
  }
`,
})
export class TransformHandlesComponent {
  @Input() item!: Item | null;
  private store = inject(EditorStore);

  isSelected = computed(() => {
    if (!this.item) return false;
    return this.store.selectionIds().includes(this.item.id);
  });

  bounds = computed(() => {
    if (!this.item) return { x: 0, y: 0, width: 0, height: 0, centerX: 0, centerY: 0, top: 0 };
    const t = this.item.transforms;
    return {
      x: t.x,
      y: t.y,
      width: t.width || 0,
      height: t.height || 0,
      centerX: t.x + (t.width || 0) / 2,
      centerY: t.y + (t.height || 0) / 2,
      top: t.y
    };
  });

  corners = computed(() => {
    const b = this.bounds();
    return [
      { x: b.x, y: b.y, type: 'nw' },
      { x: b.x + b.width, y: b.y, type: 'ne' },
      { x: b.x + b.width, y: b.y + b.height, type: 'se' },
      { x: b.x, y: b.y + b.height, type: 'sw' }
    ];
  });

  sides = computed(() => {
    const b = this.bounds();
    return [
      { x: b.centerX, y: b.y, type: 'n' },
      { x: b.x + b.width, y: b.centerY, type: 'e' },
      { x: b.centerX, y: b.y + b.height, type: 's' },
      { x: b.x, y: b.centerY, type: 'w' }
    ];
  });

  onHandleMouseDown(event: MouseEvent, handleType: string) {
    event.stopPropagation();
    event.preventDefault();
    if (!this.item) {
      return;
    }

    if (handleType === 'rotate') {
      console.warn('Rotate handle not implemented yet');
      return;
    }

    const canvas = document.querySelector('canvas.stage') as HTMLCanvasElement;
    if (!canvas) {
      console.warn('No Canvas found for transform handles');
      return;
    }

    const startPoint = this.toCanvasPoint(canvas, event);
    const initial = { ...this.item.transforms };
    const itemId = this.item.id;
    const minSize = 4;

    const onMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      const point = this.toCanvasPoint(canvas, moveEvent);
      const dx = point.x - startPoint.x;
      const dy = point.y - startPoint.y;

      let { x = 0, y = 0, width = 0, height = 0 } = initial;

      const applyWest = () => {
        const proposedWidth = width - dx;
        const clampedWidth = Math.max(minSize, proposedWidth);
        const delta = width - clampedWidth;
        width = clampedWidth;
        x = x + delta;
      };

      const applyEast = () => {
        width = Math.max(minSize, width + dx);
      };

      const applyNorth = () => {
        const proposedHeight = height - dy;
        const clampedHeight = Math.max(minSize, proposedHeight);
        const delta = height - clampedHeight;
        height = clampedHeight;
        y = y + delta;
      };

      const applySouth = () => {
        height = Math.max(minSize, height + dy);
      };

      switch (handleType) {
        case 'n':
          applyNorth();
          break;
        case 's':
          applySouth();
          break;
        case 'e':
          applyEast();
          break;
        case 'w':
          applyWest();
          break;
        case 'ne':
          applyNorth();
          applyEast();
          break;
        case 'nw':
          applyNorth();
          applyWest();
          break;
        case 'se':
          applySouth();
          applyEast();
          break;
        case 'sw':
          applySouth();
          applyWest();
          break;
        default:
          break;
      }

      this.store.updateItemTransforms(itemId, (current) => ({
        ...current,
        x,
        y,
        width,
        height
      }));
    };

    const onUp = (upEvent: MouseEvent) => {
      upEvent.preventDefault();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp, { once: true });
  }

  private toCanvasPoint(canvas: HTMLCanvasElement, event: MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }
}