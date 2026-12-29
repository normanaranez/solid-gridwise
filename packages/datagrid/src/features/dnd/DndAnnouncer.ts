import { Plugin } from '@dnd-kit/abstract';
import type { DragDropManager, DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/dom';

export interface DndAnnouncerOptions {
  /** Shows the text in the grid's live region. */
  announce: (text: string) => void;
  onDragStart: (event: DragStartEvent) => string;
  /** `undefined` announces nothing. */
  onDragOver: (event: DragOverEvent) => string | undefined;
  onDragEnd: (event: DragEndEvent) => string;
}

/**
 * Turns drag events into announcements, in place of dnd-kit's `Accessibility` plugin. That one writes to the end of the
 * page instead of the grid, delays what it says, and puts attributes on the headers that React's don't have.
 */
export class DndAnnouncer extends Plugin<DragDropManager, DndAnnouncerOptions> {
  private stops: (() => void)[];

  constructor(manager: DragDropManager, options?: DndAnnouncerOptions) {
    super(manager, options);
    const say = (text: string | undefined) => {
      if (text) this.options?.announce(text);
    };
    this.stops = [
      manager.monitor.addEventListener('dragstart', (e) => say(this.options?.onDragStart(e))),
      manager.monitor.addEventListener('dragover', (e) => say(this.options?.onDragOver(e))),
      manager.monitor.addEventListener('dragend', (e) => say(this.options?.onDragEnd(e))),
    ];
  }

  override destroy(): void {
    super.destroy();
    for (const stop of this.stops) stop();
  }
}
