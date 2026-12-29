import { Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { useGridUi } from '../../components/GridContext';

/** A drag context's instructions and spoken messages, inside the grid. Browser only, like React's. */
export function DndLiveRegion(props: { describedBy: string; id: string; instructions: string; announcement: string }) {
  const ui = useGridUi();
  return (
    <Show when={ui.portal}>
      {(portal) => (
        <Portal mount={portal()}>
          <div id={props.describedBy} style="display: none">
            {props.instructions}
          </div>
          <div
            id={props.id}
            role="status"
            aria-live="assertive"
            aria-atomic="true"
            style="position: fixed; top: 0; left: 0; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(100%); white-space: nowrap"
          >
            {props.announcement}
          </div>
        </Portal>
      )}
    </Show>
  );
}
