import { Component, inject, computed } from '@angular/core';
import { EditorStore } from '../../core/store/editor.store';
import { MatInputModule } from "@angular/material/input";
import { CommonModule } from '@angular/common';
import { MatTabsModule } from "@angular/material/tabs";
import { MatFormFieldModule } from '@angular/material/form-field';
// import { MatSliderModule } from '@angular/material/slider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-properties-panel',
    standalone: true,
    imports: [
        CommonModule, 
        MatTabsModule, 
        MatFormFieldModule, 
        MatInputModule, 
        // MatSliderModule,
        MatButtonModule,
        MatIconModule,
        FormsModule
    ],
    templateUrl: './properties-panel.component.html',
    styleUrls: ['./properties-panel.component.css']
})
export class PropertiesPanelComponent {
    store = inject(EditorStore);
    get doc() { return this.store.document(); }
    
    selectedItem = computed(() => this.store.selectedItems()[0] || null);

    // Canvas properties
    onCanvasWidthChange(value: number) {
        this.store.setCanvasSize(value, this.doc.height);
    }

    onCanvasHeightChange(value: number) {
        this.store.setCanvasSize(this.doc.width, value);
    }

    onCanvasBackgroundChange(color: string) {
        this.store.setBackground(color);
    }

    // Shape transform properties
    onXChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemTransforms(item.id, (current) => ({
            ...current,
            x: value
        }));
    }
      
    onYChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemTransforms(item.id, (current) => ({
            ...current,
            y: value
        }));
    }

    onWidthChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemTransforms(item.id, (current) => ({
            ...current,
            width: Math.max(1, value)
        }));
    }

    onHeightChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemTransforms(item.id, (current) => ({
            ...current,
            height: Math.max(1, value)
        }));
    }

    onRotationChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemTransforms(item.id, (current) => ({
            ...current,
            rotation: value
        }));
    }

    // Shape style properties
    onFillColorChange(color: string) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemStyle(item.id, (current) => ({
            ...current,
            fill: { type: 'solid', color }
        }));
    }

    onStrokeColorChange(color: string) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemStyle(item.id, (current) => ({
            ...current,
            stroke: { type: 'solid', color }
        }));
    }

    onStrokeWidthChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemStyle(item.id, (current) => ({
            ...current,
            strokeWidth: Math.max(0, value)
        }));
    }

    onOpacityChange(value: number) {
        const item = this.selectedItem();
        if (!item) return;
        this.store.updateItemStyle(item.id, (current) => ({
            ...current,
            opacity: Math.max(0, Math.min(1, value / 100))
        }));
    }

    // Helper methods
    getFillColor(): string {
        const item = this.selectedItem();
        if (!item || !item.style.fill || item.style.fill.type !== 'solid') return '#4f46e5';
        return item.style.fill.color;
    }

    getStrokeColor(): string {
        const item = this.selectedItem();
        if (!item || !item.style.stroke || item.style.stroke.type !== 'solid') return '#111827';
        return item.style.stroke.color;
    }
}