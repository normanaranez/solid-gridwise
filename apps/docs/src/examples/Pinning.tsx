import { DataGrid } from '@gridwise/solid';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Pinned columns stay put while the middle scrolls sideways. Pinning a child
// pins its whole group. Use the header menu or Ctrl/Cmd+Shift+P to cycle.
export default function Pinning() {
  return (
    <div style={{ 'max-width': '760px' }}>
      <DataGrid
        toolbarControls={allToolbarControls}
        sidebar={allSidebarTabs}
        columns={groupedPersonColumns}
        data={data}
        getRowId={(r) => r.id}
        height={420}
        initialConfig={{ columnPinning: { left: ['firstName', 'lastName'], right: ['joined'] } }}
      />
    </div>
  );
}
