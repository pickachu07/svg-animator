// src/app/core/services/timeline.service.ts
import { Injectable, inject, effect } from '@angular/core';
import { gsap } from 'gsap';
import { EditorStore } from '../store/editor.store';

@Injectable({ providedIn: 'root' })
export class TimelineService {
  private store = inject(EditorStore);
  private master = gsap.timeline({ paused: true });

  constructor() {
    // Rebuild timeline whenever document or keyframes change (simplified)
    effect(() => {
      const doc = this.store.document(); // track signal
      this.build(doc);
    });

    // Sync playhead -> gsap
    effect(() => {
      const t = this.store.playheadMs() / 1000;
      if (!this.store.isPlaying()) this.master.time(t, false);
    });

    // Sync gsap -> playhead
    this.master.eventCallback('onUpdate', () => {
      if (this.store.isPlaying()) {
        const ms = this.master.time() * 1000;
        this.store.playheadMs.set(ms);
      }
    });
  }

  private build(doc: any) {
    this.master.clear();
    const duration = Math.max(this.store.timeline().durationMs / 1000, 0.001);
    // TODO: iterate items, add tweens from keyframes. Minimal stub:
    this.master.to({}, { duration }); // placeholder to set length
  }

  play() { this.store.isPlaying.set(true); this.master.play(); }
  pause() { this.store.isPlaying.set(false); this.master.pause(); }
  stop() { this.store.isPlaying.set(false); this.master.pause(0); this.store.playheadMs.set(0); }
}