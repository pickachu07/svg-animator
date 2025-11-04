import { Injectable } from '@angular/core';
import { Fill } from '../models/color';
import { Item } from '../models/item';

@Injectable({
  providedIn: 'root'
})
export class CanvasRendererService {
  
  /**
   * Clear the entire canvas
   */
  clear(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.clearRect(0, 0, width, height);
  }

  /**
   * Render all items from the document
   */
  renderItems(ctx: CanvasRenderingContext2D, items: Item[], selectedIds: string[]): void {
    // Clear the canvas first
    ctx.save();
    
    // Render each item
    items.forEach(item => {
      this.renderItem(ctx, item, selectedIds.includes(item.id));
    });
    
    ctx.restore();
  }

  /**
   * Render a single item
   */
  private renderItem(ctx: CanvasRenderingContext2D, item: Item, isSelected: boolean): void {
    ctx.save();
    
    // Apply transforms
    this.applyTransforms(ctx, item);
    
    // Set styles
    this.applyStyles(ctx, item.style);
    
    // Render based on type
    switch (item.type) {
      case 'rect':
      case 'square':
        this.renderRectangle(ctx, item);
        break;
      case 'circle':
        this.renderCircle(ctx, item);
        break;
      case 'ellipse':
        this.renderEllipse(ctx, item);
        break;
      case 'triangle':
        this.renderTriangle(ctx, item);
        break;
      default:
        console.warn(`Unknown item type: ${item.type}`);
    }
    
    // Render selection outline if selected
    if (isSelected) {
      this.renderSelectionOutline(ctx, item);
    }
    
    ctx.restore();
  }

  /**
   * Apply transforms to the canvas context
   */
  private applyTransforms(ctx: CanvasRenderingContext2D, item: Item): void {
    const { x = 0, y = 0, rotation = 0, scaleX = 1, scaleY = 1 } = item.transforms;
    
    // Translate to position
    ctx.translate(x, y);
    
    // Apply rotation around center
    if (rotation !== 0) {
      const centerX = (item.transforms.width || 0) / 2;
      const centerY = (item.transforms.height || 0) / 2;
      ctx.translate(centerX, centerY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.translate(-centerX, -centerY);
    }
    
    // Apply scale
    if (scaleX !== 1 || scaleY !== 1) {
      ctx.scale(scaleX, scaleY);
    }
  }

  /**
   * Apply styles to the canvas context
   */
  private applyStyles(ctx: CanvasRenderingContext2D, style: any): void {
    // Set fill
    if (style.fill) {
      ctx.fillStyle = this.getFillStyle(ctx, style.fill);
    }
    
    // Set stroke
    if (style.stroke) {
      ctx.strokeStyle = this.getFillStyle(ctx, style.stroke);
      ctx.lineWidth = style.strokeWidth || 1;
    }
    
    // Set opacity
    if (style.opacity !== undefined) {
      ctx.globalAlpha = style.opacity;
    }
  }

  /**
   * Convert Fill object to canvas-compatible style
   */
  private getFillStyle(ctx: CanvasRenderingContext2D, fill: Fill): string | CanvasGradient {
    if (typeof fill === 'string') {
      return fill;
    }
    
    if (fill.type === 'solid') {
      return fill.color;
    }
    
    if (fill.type === 'linear') {
      // For linear gradients, use angle to calculate direction
      const angle = (fill.angle || 0) * Math.PI / 180;
      const length = 100; // Default gradient length
      const x1 = 0;
      const y1 = 0;
      const x2 = Math.cos(angle) * length;
      const y2 = Math.sin(angle) * length;
      
      const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
      
      fill.stops.forEach(stop => {
        gradient.addColorStop(stop.offset, stop.color);
      });
      
      return gradient;
    }
    
    if (fill.type === 'radial') {
      const gradient = ctx.createRadialGradient(
        fill.cx || 50, fill.cy || 50, 0,
        fill.cx || 50, fill.cy || 50, fill.r || 50
      );
      
      fill.stops.forEach(stop => {
        gradient.addColorStop(stop.offset, stop.color);
      });
      
      return gradient;
    }
    
    return '#000000'; // fallback
  }

  /**
   * Render a rectangle
   */
  private renderRectangle(ctx: CanvasRenderingContext2D, item: Item): void {
    const { width = 100, height = 100, rx = 0, ry = 0 } = item.transforms;
    
    ctx.beginPath();
    if (rx > 0 || ry > 0) {
      // Rounded rectangle
      this.roundedRect(ctx, 0, 0, width, height, rx, ry);
    } else {
      // Regular rectangle
      ctx.rect(0, 0, width, height);
    }
    
    this.fillAndStroke(ctx, item.style);
  }

  /**
   * Render a circle
   */
  private renderCircle(ctx: CanvasRenderingContext2D, item: Item): void {
    const radius = (item.transforms.width || 100) / 2;
    const centerX = radius;
    const centerY = radius;
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    
    this.fillAndStroke(ctx, item.style);
  }

  /**
   * Render an ellipse
   */
  private renderEllipse(ctx: CanvasRenderingContext2D, item: Item): void {
    const { width = 100, height = 100 } = item.transforms;
    const centerX = width / 2;
    const centerY = height / 2;
    const radiusX = width / 2;
    const radiusY = height / 2;
    
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
    
    this.fillAndStroke(ctx, item.style);
  }

  /**
   * Render a triangle
   */
  private renderTriangle(ctx: CanvasRenderingContext2D, item: Item): void {
    const { width = 100, height = 100 } = item.transforms;
    
    ctx.beginPath();
    ctx.moveTo(width / 2, 0); // Top point
    ctx.lineTo(0, height); // Bottom left
    ctx.lineTo(width, height); // Bottom right
    ctx.closePath();
    
    this.fillAndStroke(ctx, item.style);
  }

  /**
   * Render selection outline
   */
  private renderSelectionOutline(ctx: CanvasRenderingContext2D, item: Item): void {
    const { width = 100, height = 100 } = item.transforms;
    
    ctx.save();
    ctx.strokeStyle = '#1976d2';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(-2, -2, width + 4, height + 4);
    ctx.restore();
  }

  /**
   * Helper to draw rounded rectangle
   */
  private roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, rx: number, ry: number): void {
    ctx.beginPath();
    ctx.moveTo(x + rx, y);
    ctx.lineTo(x + width - rx, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + ry);
    ctx.lineTo(x + width, y + height - ry);
    ctx.quadraticCurveTo(x + width, y + height, x + width - rx, y + height);
    ctx.lineTo(x + rx, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - ry);
    ctx.lineTo(x, y + ry);
    ctx.quadraticCurveTo(x, y, x + rx, y);
    ctx.closePath();
  }

  /**
   * Helper to fill and stroke based on style
   */
  private fillAndStroke(ctx: CanvasRenderingContext2D, style: any): void {
    if (style.fill && style.fill !== 'none') {
      ctx.fill();
    }
    
    if (style.stroke && style.stroke !== 'none' && (style.strokeWidth || 0) > 0) {
      ctx.stroke();
    }
  }
}