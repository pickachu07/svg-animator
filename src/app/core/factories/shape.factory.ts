import type { Item, ItemType, Transforms, Style } from '../models/item';
import type { Fill } from '../models/color';

export class ShapeFactory {
  static create(
    type: ItemType,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    layerId: string,
    existingId?: string
  ): Item {
    const id = existingId ?? `item_${Math.random().toString(36).slice(2, 9)}`;
    const x = Math.min(startX, endX);
    const y = Math.min(startY, endY);
    const width = Math.max(Math.abs(endX - startX), 1); // Minimum 1px width
    const height = Math.max(Math.abs(endY - startY), 1); // Minimum 1px height

    const defaultStyle: Style = {
      fill: { type: 'solid', color: '#4f46e5' } as Fill,
      stroke: { type: 'solid', color: '#111827' } as Fill,
      strokeWidth: 2,
      opacity: 1
    };

    const defaultTransforms: Transforms = {
      x,
      y,
      width,
      height,
      rx: 0,
      ry: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      originX: 0.5,
      originY: 0.5
    };

    switch (type) {
      case 'rect':
      case 'square':
        return {
          id,
          name: type === 'square' ? 'Square' : 'Rectangle',
          type,
          transforms: { ...defaultTransforms, width, height },
          style: defaultStyle,
          keyframes: {},
          visible: true,
          locked: false
        };

      case 'circle':
        const radius = Math.max(width, height) / 2;
        return {
          id,
          name: 'Circle',
          type,
          transforms: {
            ...defaultTransforms,
            width: radius * 2,
            height: radius * 2
          },
          style: defaultStyle,
          keyframes: {},
          visible: true,
          locked: false
        };

      case 'ellipse':
        return {
          id,
          name: 'Ellipse',
          type,
          transforms: { ...defaultTransforms, width, height },
          style: defaultStyle,
          keyframes: {},
          visible: true,
          locked: false
        };

      case 'triangle':
        // Equilateral triangle - simplified for now
        return {
          id,
          name: 'Triangle',
          type,
          transforms: { ...defaultTransforms, width, height },
          style: defaultStyle,
          geometry: {
            points: [
              { x: width / 2, y: 0 },
              { x: 0, y: height },
              { x: width, y: height }
            ]
          },
          keyframes: {},
          visible: true,
          locked: false
        };

      default:
        return {
          id,
          name: type,
          type,
          transforms: defaultTransforms,
          style: defaultStyle,
          keyframes: {},
          visible: true,
          locked: false
        };
    }
  }
}