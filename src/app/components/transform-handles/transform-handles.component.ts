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
    .handle {
      cursor: pointer;
      fill: white;
      stroke: #2196f3;
      stroke-width: 2;
      pointer-events: all;
    }
    .corner-handle {
      cursor: nw-resize;
    }
    .corner-handle.se,
    .corner-handle.nw {
      cursor: nw-resize;
    }
    .corner-handle.ne,
    .corner-handle.sw {
      cursor: ne-resize;
    }
    .side-handle.n,
    .side-handle.s {
      cursor: ns-resize;
    }
    .side-handle.e,
    .side-handle.w {
      cursor: ew-resize;
    }
    .rotate-handle {
      cursor: grab;
      fill: #4caf50;
      stroke: #388e3c;
    }
    .rotate-handle:active {
      cursor: grabbing;
    }
    .rotate-handle-inner {
      fill: white;
      pointer-events: none;
    }
    .rotate-line {
      stroke: #2196f3;
      stroke-width: 1;
      stroke-dasharray: 3,3;
      pointer-events: none;
    }
    .selection-outline {
      fill: none;
      stroke: #2196f3;
      stroke-width: 2;
      stroke-dasharray: 5,5;
      pointer-events: none;
    }
  `],
  template: `
  @if (item && isSelected()) {
    <g>
      <!-- Selection outline -->
      <rect 
        class="selection-outline"
        [attr.x]="bounds().x - 2"
        [attr.y]="bounds().y - 2"
        [attr.width]="bounds().width + 4"
        [attr.height]="bounds().height + 4"
      />
      
      <!-- Corner handles -->
      @for (corner of corners(); track corner.type) {
        <g class="handle-group">
          <circle
            class="handle corner-handle"
            [attr.cx]="corner.x"
            [attr.cy]="corner.y"
            r="6"
            fill="white"
            stroke="#2196f3"
            stroke-width="2"
            style="cursor: pointer; pointer-events: all;"
            (mousedown)="onHandleMouseDown($event, corner.type)"
          />
        </g>
      }
      
      <!-- Side handles -->
      @for (side of sides(); track side.type) {
        <g class="handle-group">
          <circle
            class="handle side-handle"
            [attr.cx]="side.x"
            [attr.cy]="side.y"
            r="5"
            fill="white"
            stroke="#2196f3"
            stroke-width="2"
            style="cursor: pointer; pointer-events: all;"
            (mousedown)="onHandleMouseDown($event, side.type)"
          />
        </g>
      }
      
      <!-- Rotate handle -->
      <g class="handle-group">
        <line
          class="rotate-line"
          [attr.x1]="bounds().centerX"
          [attr.y1]="bounds().top - 20"
          [attr.x2]="bounds().centerX"
          [attr.y2]="bounds().top"
          stroke="#2196f3"
          stroke-width="1"
          stroke-dasharray="3,3"
          style="pointer-events: none;"
        />
        <circle
          class="handle rotate-handle"
          [attr.cx]="bounds().centerX"
          [attr.cy]="bounds().top - 20"
          r="6"
          fill="#4caf50"
          stroke="#388e3c"
          stroke-width="2"
          style="cursor: grab; pointer-events: all;"
          (mousedown)="onHandleMouseDown($event, 'rotate')"
        />
        <circle
          class="rotate-handle-inner"
          [attr.cx]="bounds().centerX"
          [attr.cy]="bounds().top - 20"
          r="3"
          fill="white"
          style="pointer-events: none;"
        />
      </g>
    </g>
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

    const target = event.target as SVGElement;
    const svg = target?.ownerSVGElement;
    if (!svg) {
      console.warn('No SVG found for transform handles');
      return;
    }

    const startPoint = this.toSvgPoint(svg, event);
    const initial = { ...this.item.transforms };
    const itemId = this.item.id;
    const minSize = 4;

    const onMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      const point = this.toSvgPoint(svg, moveEvent);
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

  private toSvgPoint(svg: SVGSVGElement, event: MouseEvent) {
    const pt = svg.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const transformed = pt.matrixTransform(ctm.inverse());
      return { x: transformed.x, y: transformed.y };
    }
    return { x: pt.x, y: pt.y };
  }
}