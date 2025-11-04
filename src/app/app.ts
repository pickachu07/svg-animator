// src/app/app.ts (add getters) - test change
import { Component, signal, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EditorStore } from './core/store/editor.store';
import { AngularSplitModule } from 'angular-split';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { SvgCanvasComponent } from "./components/svg-canvas/svg-canvas.component";
import { PropertiesPanelComponent } from "./components/properties-panel/properties-panel.component";

@Component({
  selector: 'app-root',
  imports: [
    AngularSplitModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDialogModule,
    SvgCanvasComponent,
    PropertiesPanelComponent
],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  store = inject(EditorStore);
  dialog = inject(MatDialog);
  protected readonly title = signal('svg-animator');
  get doc() { return this.store.document(); }

  constructor() {
    if (typeof window !== 'undefined') {
      (window as any).__editorStore = this.store;
    }
  }

  onNewProject() {
    // TODO: Implement new project
  }

  onSave() {
    // TODO: Implement save
  }

  onExportSVG() {
    // TODO: Implement export SVG
  }     

  onExportJSON() {
    // TODO: Implement export JSON
  }

  onShowHelp() {
    // TODO: Implement show help
  }
  
  onShowKeyboardShortcuts() {
    // TODO: Implement show keyboard shortcuts
  }

  onAbout() {
    // TODO: Implement about
  }
  
}