import { For } from 'solid-js';
import { listNames, OTHER_FRAMEWORKS } from '../brand/frameworks';

/** Getting-started note pointing users of the other frameworks to their own package and docs. */
export function OtherFrameworks() {
  return (
    <p>
      Using {listNames(OTHER_FRAMEWORKS).replace(/ and ([^ ]+)$/, ' or $1')}? The same grid is available as{' '}
      <For each={OTHER_FRAMEWORKS}>
        {(f, i) => (
          <>
            {i() === 0 ? '' : i() === OTHER_FRAMEWORKS.length - 1 ? ' and ' : ', '}
            <a href={`${f.docs}getting-started`}>
              <code>{f.pkg}</code>
            </a>
          </>
        )}
      </For>
      , each with its own docs. The framework switcher in the header opens the page you're reading in another framework's docs.
    </p>
  );
}
