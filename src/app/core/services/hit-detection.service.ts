import { Injectable } from '@angular/core';
import { Item } from '../models/item';

export interface HitTestResult {
  item: Item | null;
  point: { x: number; y: number };
}

@Injectable({
  providedIn: 'root'
})
export class HitDetectionService {

  /**
   * Convert mouse event coordinates to canvas coordinates
   */
  getCanvasPoint(event: MouseEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  /**
   * Find the topmost item at the given point
   * Items are tested in reverse order (top to bottom)
   */
  hitTest(point: { x: number; y: number }, items: Item[]): HitTestResult {
    // Test items in reverse order (topmost first)
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (this.isPointInItem(point, item)) {
        return { item, point };
      }
    }
    
    return { item: null, point };
  }

  /**
   * Check if a point is inside an item's bounds
   */
  private isPointInItem(point: { x: number; y: number }, item: Item): boolean {
    // Transform point to item's local coordinate system
    const localPoint = this.transformPointToLocal(point, item);
    
    switch (item.type) {
      case 'rect':
        return this.isPointInRectangle(localPoint, item);
      case 'square':
        return this.isPointInRectangle(localPoint, item);
      case 'circle':
        return this.isPointInCircle(localPoint, item);
      case 'ellipse':
        return this.isPointInEllipse(localPoint, item);
      case 'triangle':
        return this.isPointInTriangle(localPoint, item);
      default:
        return false;
    }
  }

  /**
   * Transform a point from canvas coordinates to item's local coordinates
   */
  private transformPointToLocal(point: { x: number; y: number }, item: Item): { x: number; y: number } {
    const { x = 0, y = 0, rotation = 0, scaleX = 1, scaleY = 1 } = item.transforms;
    
    // Translate to item's origin
    let localX = point.x - x;
    let localY = point.y - y;
    
    // Handle rotation
    if (rotation !== 0) {
      const centerX = (item.transforms.width || 0) / 2;
      const centerY = (item.transforms.height || 0) / 2;
      
      // Translate to center
      localX -= centerX;
      localY -= centerY;
      
      // Rotate (inverse rotation)
      const rad = (-rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      
      const rotatedX = localX * cos - localY * sin;
      const rotatedY = localX * sin + localY * cos;
      
      localX = rotatedX + centerX;
      localY = rotatedY + centerY;
    }
    
    // Handle scale (inverse scale)
    localX /= scaleX;
    localY /= scaleY;
    
    return { x: localX, y: localY };
  }

  /**
   * Check if point is inside a rectangle
   */
  private isPointInRectangle(point: { x: number; y: number }, item: Item): boolean {
    const { width = 100, height = 100 } = item.transforms;
    
    return point.x >= 0 && point.x <= width && 
           point.y >= 0 && point.y <= height;
  }

  /**
   * Check if point is inside a circle
   */
  private isPointInCircle(point: { x: number; y: number }, item: Item): boolean {
    const radius = (item.transforms.width || 100) / 2;
    const centerX = radius;
    const centerY = radius;
    
    const dx = point.x - centerX;
    const dy = point.y - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    return distance <= radius;
  }

  /**
   * Check if point is inside an ellipse
   */
  private isPointInEllipse(point: { x: number; y: number }, item: Item): boolean {
    const { width = 100, height = 100 } = item.transforms;
    const centerX = width / 2;
    const centerY = height / 2;
    const radiusX = width / 2;
    const radiusY = height / 2;
    
    const dx = point.x - centerX;
    const dy = point.y - centerY;
    
    // Ellipse equation: (x/a)² + (y/b)² <= 1
    const normalizedX = dx / radiusX;
    const normalizedY = dy / radiusY;
    
    return (normalizedX * normalizedX + normalizedY * normalizedY) <= 1;
  }

  /**
   * Check if point is inside a triangle
   */
  private isPointInTriangle(point: { x: number; y: number }, item: Item): boolean {
    const { width = 100, height = 100 } = item.transforms;
    
    // Triangle vertices
    const v1 = { x: width / 2, y: 0 }; // Top
    const v2 = { x: 0, y: height }; // Bottom left
    const v3 = { x: width, y: height }; // Bottom right
    
    // Use barycentric coordinates to test if point is inside triangle
    const denom = (v2.y - v3.y) * (v1.x - v3.x) + (v3.x - v2.x) * (v1.y - v3.y);
    const a = ((v2.y - v3.y) * (point.x - v3.x) + (v3.x - v2.x) * (point.y - v3.y)) / denom;
    const b = ((v3.y - v1.y) * (point.x - v3.x) + (v1.x - v3.x) * (point.y - v3.y)) / denom;
    const c = 1 - a - b;
    
    return a >= 0 && b >= 0 && c >= 0;
  }

  /**
   * Get the bounding box of an item in canvas coordinates
   */
  getBoundingBox(item: Item): { x: number; y: number; width: number; height: number } {
    const { x = 0, y = 0, width = 100, height = 100, rotation = 0, scaleX = 1, scaleY = 1 } = item.transforms;
    
    if (rotation === 0 && scaleX === 1 && scaleY === 1) {
      // Simple case - no rotation or scaling
      return { x, y, width, height };
    }
    
    // For rotated/scaled items, we need to calculate the bounding box
    // of the transformed rectangle
    const corners = [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height }
    ];
    
    // Transform each corner
    const transformedCorners = corners.map(corner => {
      let tx = corner.x * scaleX;
      let ty = corner.y * scaleY;
      
      if (rotation !== 0) {
        const centerX = (width * scaleX) / 2;
        const centerY = (height * scaleY) / 2;
        
        tx -= centerX;
        ty -= centerY;
        
        const rad = (rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        
        const rotatedX = tx * cos - ty * sin;
        const rotatedY = tx * sin + ty * cos;
        
        tx = rotatedX + centerX;
        ty = rotatedY + centerY;
      }
      
      return { x: tx + x, y: ty + y };
    });
    
    // Find min/max bounds
    const minX = Math.min(...transformedCorners.map(c => c.x));
    const maxX = Math.max(...transformedCorners.map(c => c.x));
    const minY = Math.min(...transformedCorners.map(c => c.y));
    const maxY = Math.max(...transformedCorners.map(c => c.y));
    
    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }
}