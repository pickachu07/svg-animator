// src/app/app.ts (add getters)
import { Component, signal, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EditorStore } from './core/store/editor.store';
import { AngularSplitModule } from 'angular-split';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    AngularSplitModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatDialogModule,
    ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  store = inject(EditorStore);
  dialog = inject(MatDialog);
  protected readonly title = signal('svg-animator');
  get doc() { return this.store.document(); }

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