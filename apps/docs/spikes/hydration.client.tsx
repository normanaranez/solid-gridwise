import { hydrate } from 'solid-js/web';
import { HydrationSpike } from './hydration.app';
import './spikes.css';

declare global {
  interface Window {
    server: { html: string; cell: Element | null };
  }
}

const root = document.getElementById('root')!;
// What the server sent, for e2e/spikes/hydration.spec.ts to compare with.
window.server = { html: root.innerHTML, cell: root.querySelector('[role=gridcell] b') };
hydrate(() => <HydrationSpike />, root);
document.documentElement.dataset.hydrated = '';
