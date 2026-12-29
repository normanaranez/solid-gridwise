import { generateHydrationScript, renderToString } from 'solid-js/web';
import { HydrationSpike } from './hydration.app';

export const head = generateHydrationScript();
export const app = () => renderToString(() => <HydrationSpike />);
