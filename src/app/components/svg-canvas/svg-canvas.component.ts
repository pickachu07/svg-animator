import { Component, ElementRef, ViewChild, inject, effect, OnDestroy, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EditorStore } from '../../core/store/editor.store';
import { TransformHandlesComponent } from '../transform-handles/transform-handles.component';
import { CanvasRendererService } from '../../core/services/canvas-renderer.service';
import { HitDetectionService } from '../../core/services/hit-detection.service';

@Component({
  selector: 'app-canvas-new',
  standalone: true,
  imports: [CommonModule, TransformHandlesComponent],
  template: `
    <div class="canvas-wrapper">
      <h1 style="color: red; font-size: 24px; margin: 10px;">CANVAS VERSION - TEST</h1>
      <canvas
        #canvasElement
        class="stage"
        [width]="doc.width"
        [height]="doc.height"
        [style.background]="doc.background"
        [style.cursor]="getCanvasCursor()"
        (mousedown)="onMouseDown($event)"
        (mousemove)="onMouseMove($event)"
        (mouseup)="onMouseUp($event)"
        (mouseleave)="onMouseLeave($event)"
      ></canvas>
      
      <!-- Transform handles overlay -->
      <div class="transform-handles-overlay" 
           [style.left.px]="canvasOffset.x"
           [style.top.px]="canvasOffset.y"
           [style.width.px]="doc.width"
           [style.height.px]="doc.height">
        <app-transform-handles
          *ngFor="let item of store.selectedItems()"
          [item]="item"
        />
      </div>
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
      position: relative;
    }
    .stage {
      box-shadow: 0 1px 8px rgba(0,0,0,.08);
      display: block;
    }
    .transform-handles-overlay {
      position: absolute;
      pointer-events: none;
    }
    .transform-handles-overlay > * {
      pointer-events: auto;
    }
  `]
})
export class SvgCanvasComponent implements OnDestroy, AfterViewInit {
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;
  store = inject(EditorStore);
  private renderer = inject(CanvasRendererService);
  private hitDetection = inject(HitDetectionService);
  private documentMouseMoveHandler?: (e: MouseEvent) => void;
  private documentMouseUpHandler?: (e: MouseEvent) => void;
  
  // Canvas properties
  private canvas?: HTMLCanvasElement;
  private ctx?: CanvasRenderingContext2D | null;
  private animationFrameId?: number;
  private needsRedraw = false;
  private canvasCursor = 'default';
  
  // Dragging state
  isDragging = false;
  dragItemId: string | null = null;
  private dragOffset: { x: number; y: number } | null = null;
  canvasOffset = { x: 0, y: 0 };
  private resizeHandler = () => this.updateCanvasOffset();
  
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
    
    // Watch for render triggers to redraw canvas (optimal performance)
    effect(() => {
      this.store.getRenderTrigger(); // Reactive to render trigger changes
      this.scheduleRedraw();
    });
    
  }
  
  ngAfterViewInit() {
    this.initCanvas();
    this.startRenderLoop();
    
    // Update canvas offset on window resize
    window.addEventListener('resize', this.resizeHandler);
  }
  
  ngOnDestroy() {
    this.removeDocumentListeners();
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.resizeHandler);
  }

  private initCanvas() {
    if (!this.canvasElement) {
      console.error('Canvas element not found');
      return;
    }
    
    this.canvas = this.canvasElement.nativeElement;
    this.ctx = this.canvas.getContext('2d');
    
    if (!this.ctx) {
      console.error('Could not get 2D context from canvas');
      return;
    }
    
    // Set initial canvas properties
    this.updateCanvasOffset();
    this.scheduleRedraw();
  }

  private startRenderLoop() {
    const render = () => {
      if (this.needsRedraw) {
        this.drawCanvas();
        this.needsRedraw = false;
      }
      this.animationFrameId = requestAnimationFrame(render);
    };
    render();
  }

  private updateCanvasOffset() {
    if (!this.canvas) return;
    const canvasRect = this.canvas.getBoundingClientRect();
    const wrapperRect = this.canvas.parentElement?.getBoundingClientRect();
    if (wrapperRect) {
      this.canvasOffset = {
        x: canvasRect.left - wrapperRect.left,
        y: canvasRect.top - wrapperRect.top
      };
    }
  }

  private scheduleRedraw() {
    this.needsRedraw = true;
  }

  private drawCanvas() {
    if (!this.ctx || !this.canvas) return;
    
    // Clear canvas
    this.renderer.clear(this.ctx, this.canvas.width, this.canvas.height);
    
    // Render all items
    const doc = this.store.document();
    const allItems = doc.layers.flatMap(layer => layer.items);
    const selectedIds = this.store.selectionIds();
    this.renderer.renderItems(this.ctx, allItems, selectedIds);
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

  getCanvasPoint(event: MouseEvent): { x: number; y: number } | null {
    if (!this.canvasElement?.nativeElement) {
      console.warn('Canvas element not available');
      return null;
    }
    
    // Temporary simple implementation
    const canvas = this.canvasElement.nativeElement;
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  onMouseDown(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    
    const point = this.getCanvasPoint(event);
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
      
      // Use hit detection to find clicked item 
      const doc = this.store.document();
      const allItems = doc.layers.flatMap(layer => layer.items);
      const hitResult = this.hitDetection.hitTest(point, allItems);
      const hitItem = hitResult.item;
      
      if (hitItem) {
        // Item clicked - select it and start potential drag
        this.store.setSelection([hitItem.id]);
        this.startDragItem(hitItem, point, event);
      } else {
        // Empty canvas clicked - deselect all
        this.store.setSelection([]);
      }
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
    
    const point = this.getCanvasPoint(event);
    if (!point) {
      console.warn('Could not get canvas point on mousemove');
      return;
    }
    
    // Handle drag operations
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
    
    // Update cursor based on what's under the mouse
    this.updateCursor(point);
    
    // Handle drawing operations
    if (this.store.isDrawing()) {
      this.store.updateDrawing(point.x, point.y);
    }
  }
  
  private updateCursor(point: { x: number; y: number }) {
    if (this.isDragging) {
      this.canvasCursor = 'grabbing';
      return;
    }
    
    if (this.store.activeTool() === 'select') {
      // TODO: Check if hovering over an item - temporarily disabled'
      const doc = this.store.document();
      const allItems = doc.layers.flatMap(layer => layer.items);
      const hitResult = this.hitDetection.hitTest(point, allItems);
      const hitItem = hitResult.item;
      if (hitItem) {
        this.canvasCursor = 'grab';
      } else {
        this.canvasCursor = 'default';
      }
     
    } else {
      // Drawing tool active
      this.canvasCursor = 'crosshair';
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

  getCanvasCursor(): string {
    return this.canvasCursor;
  }
}