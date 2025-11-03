import { Component, ElementRef, ViewChild, inject, effect, OnDestroy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { EditorStore } from '../../core/store/editor.store';
import { TransformHandlesComponent } from '../transform-handles/transform-handles.component';

@Component({
  selector: 'app-svg-canvas',
  standalone: true,
  imports: [CommonModule, TransformHandlesComponent, DecimalPipe],
  template: `
    <div class="canvas-wrapper">
      <svg
        #svgElement
        class="stage"
        [attr.width]="doc.width"
        [attr.height]="doc.height"
        [attr.viewBox]="'0 0 ' + doc.width + ' ' + doc.height"
        [attr.preserveAspectRatio]="'xMidYMid meet'"
        [style.background]="doc.background"
        style="display: block;"
        (mousedown)="onMouseDown($event)"
        (mousemove)="onMouseMove($event)"
        (mouseup)="onMouseUp($event)"
        (mouseleave)="onMouseLeave($event)"
      >
        <!-- Shapes -->
        <ng-container *ngFor="let layer of store.document().layers">
          <ng-container *ngFor="let item of layer.items">
            <!-- Rectangle/Square -->
            <rect
              *ngIf="item.type === 'rect' || item.type === 'square'"
              [attr.x]="item.transforms.x"
              [attr.y]="item.transforms.y"
              [attr.width]="item.transforms.width"
              [attr.height]="item.transforms.height"
              [attr.rx]="item.transforms.rx || 0"
              [attr.ry]="item.transforms.ry || 0"
              [attr.fill]="getFillUrl(item.style.fill)"
              [attr.stroke]="getFillUrl(item.style.stroke)"
              [attr.stroke-width]="item.style.strokeWidth"
              [attr.opacity]="item.style.opacity"
              [attr.transform]="getTransform(item)"
              (mousedown)="onShapeMouseDown($event, item)"
              [class.selected]="store.selectionIds().includes(item.id)"
              [style.cursor]="isDragging && dragItemId === item.id ? 'grabbing' : (store.activeTool() === 'select' ? 'grab' : 'default')"
              style="pointer-events: auto;"
            />
            <!-- Debug text for each rectangle -->
            <text
              *ngIf="(item.type === 'rect' || item.type === 'square') && store.selectionIds().includes(item.id)"
              [attr.x]="item.transforms.x"
              [attr.y]="(item.transforms.y || 0) - 5"
              font-size="12"
              fill="red"
              font-family="monospace"
            >x:{{item.transforms.x | number:'1.0-0'}} y:{{item.transforms.y | number:'1.0-0'}} w:{{item.transforms.width | number:'1.0-0'}} h:{{item.transforms.height | number:'1.0-0'}}</text>
            
            <!-- Circle -->
            <circle
              *ngIf="item.type === 'circle'"
              [attr.cx]="item.transforms.x"
              [attr.cy]="item.transforms.y"
              [attr.r]="(item.transforms.width || 100) / 2"
              [attr.fill]="getFillUrl(item.style.fill)"
              [attr.stroke]="getFillUrl(item.style.stroke)"
              [attr.stroke-width]="item.style.strokeWidth"
              [attr.opacity]="item.style.opacity"
              [attr.transform]="getTransform(item)"
              (mousedown)="onShapeMouseDown($event, item)"
              [class.selected]="store.selectionIds().includes(item.id)"
              [style.cursor]="isDragging && dragItemId === item.id ? 'grabbing' : (store.activeTool() === 'select' ? 'grab' : 'default')"
              style="pointer-events: auto;"
            />
            
            <!-- Add other shape types as needed -->
          </ng-container>
        </ng-container>
        
        <!-- Transform handles for selected items -->
        <app-transform-handles
          *ngFor="let item of store.selectedItems()"
          [item]="item"
        />
      </svg>
    </div>
  `,
  styles: [`
    .canvas-wrapper {
      width: 100%;
      height: 100%;
      overflow: auto;
      display: grid;
      place-items: center;
      padding: 16px;
    }
    .stage {
      box-shadow: 0 1px 8px rgba(0,0,0,.08);
      cursor: crosshair;
    }
    rect.selected, circle.selected {
      outline: 2px solid #1976d2;
    }
  `]
})
export class SvgCanvasComponent implements OnDestroy {
  @ViewChild('svgElement') svgElement!: ElementRef<SVGSVGElement>;
  store = inject(EditorStore);
  private documentMouseMoveHandler?: (e: MouseEvent) => void;
  private documentMouseUpHandler?: (e: MouseEvent) => void;
  
  // Dragging state
  isDragging = false;
  dragItemId: string | null = null;
  private dragOffset: { x: number; y: number } | null = null;
  private currentDragCleanup: (() => void) | null = null;
  
  get doc() { return this.store.document(); }
  
  constructor() {
    if (typeof window !== 'undefined') {
      (window as any).__editorStore = this.store;
    }
    // Watch for drawing state changes to add/remove document listeners
    effect(() => {
      if (this.store.isDrawing()) {
        this.addDocumentListeners();
      } else {
        this.removeDocumentListeners();
      }
    });
  }
  
  ngOnDestroy() {
    this.removeDocumentListeners();
  }
  
  private addDocumentListeners() {
    // Don't add if already added
    if (this.documentMouseMoveHandler) return;
    
    // Adding document-level mouse event listeners
    this.documentMouseMoveHandler = (e: MouseEvent) => this.onMouseMove(e);
    this.documentMouseUpHandler = (e: MouseEvent) => this.onMouseUp(e);
    document.addEventListener('mousemove', this.documentMouseMoveHandler);
    document.addEventListener('mouseup', this.documentMouseUpHandler);
  }
  
  private removeDocumentListeners() {
    // Removing document-level mouse event listeners
    if (this.documentMouseMoveHandler) {
      document.removeEventListener('mousemove', this.documentMouseMoveHandler);
      this.documentMouseMoveHandler = undefined;
    }
    if (this.documentMouseUpHandler) {
      document.removeEventListener('mouseup', this.documentMouseUpHandler);
      this.documentMouseUpHandler = undefined;
    }
  }

  getFillUrl(fill: any): string {
    if (fill.type === 'solid') return fill.color;
    return `url(#${fill.id || ''})`;
  }

  getTransform(item: any): string {
    const t = item.transforms;
    const cx = t.x + (t.width || 0) / 2;
    const cy = t.y + (t.height || 0) / 2;
    return `rotate(${t.rotation} ${cx} ${cy})`;
  }

  getSVGPoint(event: MouseEvent): { x: number; y: number } | null {
    if (!this.svgElement?.nativeElement) {
      console.warn('SVG element not available');
      return null;
    }
    
    const svg = this.svgElement.nativeElement;
    const svgRect = svg.getBoundingClientRect();
    
    // Get position relative to SVG element's bounding box
    let relativeX = event.clientX - svgRect.left;
    let relativeY = event.clientY - svgRect.top;
    
    // If coordinates are outside the SVG bounds, return null or clamp
    if (relativeX < 0 || relativeY < 0 || relativeX > svgRect.width || relativeY > svgRect.height) {
      console.warn('Click outside SVG bounds:', { relativeX, relativeY, svgRect });
      // Still calculate but clamp - user might be clicking on padding
      relativeX = Math.max(0, Math.min(relativeX, svgRect.width));
      relativeY = Math.max(0, Math.min(relativeY, svgRect.height));
    }
    
    // Get SVG dimensions from document
    const svgWidth = this.doc.width;  // 1280
    const svgHeight = this.doc.height; // 720
    
    // Calculate scale factors - SVG viewBox maps to rendered size
    const scaleX = svgWidth / svgRect.width;
    const scaleY = svgHeight / svgRect.height;
    
    // Convert to SVG coordinate space
    const x = relativeX * scaleX;
    const y = relativeY * scaleY;
    
    // Final clamp to ensure we're within SVG bounds
    const clampedX = Math.max(0, Math.min(x, svgWidth));
    const clampedY = Math.max(0, Math.min(y, svgHeight));
    
    const result = { x: clampedX, y: clampedY };
    
    // Debug logging removed for performance
    
    return result;
  }

  onMouseDown(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    const point = this.getSVGPoint(event);
    if (!point) {
      console.warn('Could not get SVG point on mousedown');
      return;
    }
    
    if (this.store.activeTool() === 'select') {
      // If dragging, end the drag
      if (this.isDragging) {
        this.isDragging = false;
        this.dragItemId = null;
        this.dragOffset = null;
        document.body.style.cursor = '';
        return;
      }
      
      // Check if clicking on empty canvas (deselect all)
      this.store.selectionIds.set([]);
      return;
    }
    
    // Starting draw operation for shape tools
    this.store.startDrawing(point.x, point.y);
    
    // Manually add document listeners since effect might not trigger immediately
    this.addDocumentListeners();
  }

  onMouseMove(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    const point = this.getSVGPoint(event);
    if (!point) {
      console.warn('Could not get SVG point on mousemove');
      return;
    }
    
    // Handle drag operations within SVG
    if (this.isDragging && this.dragItemId && this.dragOffset) {
      const doc = this.store.document();
      const item = doc.layers[0].items.find(i => i.id === this.dragItemId);
      if (item) {
        // Position the shape so its center follows the cursor
        const newCenterX = point.x - this.dragOffset.x;
        const newCenterY = point.y - this.dragOffset.y;
        
        // Calculate new top-left position from center
        const newX = newCenterX - (item.transforms.width || 0) / 2;
        const newY = newCenterY - (item.transforms.height || 0) / 2;
        
        this.store.updateItemTransforms(this.dragItemId, (current) => ({
          ...current,
          x: newX,
          y: newY
        }));
      }
      return;
    }
    
    // Handle drawing operations
    if (this.store.isDrawing()) {
      this.store.updateDrawing(point.x, point.y);
    }
  }

  onMouseUp(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    // Handle drag cleanup if currently dragging
    if (this.isDragging) {
      this.isDragging = false;
      this.dragItemId = null;
      this.dragOffset = null;
      
      // Restore cursor
      document.body.style.cursor = '';
      return;
    }
    
    // Handle drawing operations
    if (this.store.isDrawing()) {
      // End drawing operation
      this.store.endDrawing();
      
      // Manually remove document listeners
      this.removeDocumentListeners();
    }
  }

  onMouseLeave(event: MouseEvent) {
    // Drag operations are handled by document-level listeners in startDragItem
    // Drawing is controlled via document-level listeners, so no action needed for drawing
  }

  onShapeMouseDown(event: MouseEvent, item: any) {
    event.stopPropagation();
    event.preventDefault();
    
    if (this.store.activeTool() === 'select') {
      // If already dragging, end the drag
      if (this.isDragging) {
        this.isDragging = false;
        this.dragItemId = null;
        this.dragOffset = null;
        document.body.style.cursor = '';
        return;
      }
      
      // Select the item
      this.store.selectionIds.set([item.id]);
      
      // Start drag operation
      const point = this.getSVGPoint(event);
      if (!point) {
        console.warn('Could not get SVG point for drag start');
        return;
      }
      
      this.startDragItem(item, point, event);
    }
  }

  private startDragItem(item: any, startPoint: { x: number; y: number }, event: MouseEvent) {
    // Calculate the offset from click point to shape center for smooth dragging
    const shapeCenterX = item.transforms.x + (item.transforms.width || 0) / 2;
    const shapeCenterY = item.transforms.y + (item.transforms.height || 0) / 2;
    const offsetX = startPoint.x - shapeCenterX;
    const offsetY = startPoint.y - shapeCenterY;
    
    // Set dragging state - this will be handled by SVG onMouseMove
    this.isDragging = true;
    this.dragItemId = item.id;
    this.dragOffset = { x: offsetX, y: offsetY };
    
    // Change cursor to indicate dragging
    document.body.style.cursor = 'grabbing';
  }
}