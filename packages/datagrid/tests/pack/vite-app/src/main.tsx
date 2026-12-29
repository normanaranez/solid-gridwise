import { render } from 'solid-js/web';
import '@gridwise/solid/styles.css';
import { People } from './people';

render(() => <People />, document.getElementById('app')!);
