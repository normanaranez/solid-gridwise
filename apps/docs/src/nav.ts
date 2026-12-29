export interface NavPage {
  slug: string;
  title: string;
}

/** The pages that exist so far. Phase 5 brings React's full list, in its order. */
export const allPages: NavPage[] = [
  { slug: 'getting-started', title: 'Getting started' },
  { slug: 'features/filtering', title: 'Filtering' },
  { slug: 'features/row-selection', title: 'Row Selection' },
  { slug: 'features/virtualization', title: 'Virtualization' },
  { slug: 'features/infinite-scroll', title: 'Infinite Scroll' },
  { slug: 'features/pagination', title: 'Pagination' },
  { slug: 'features/tree-data', title: 'Tree Data' },
  { slug: 'features/grouped-columns', title: 'Grouped Columns' },
  { slug: 'features/cell-range', title: 'Cell Range & Clipboard' },
  { slug: 'features/export', title: 'Export' },
  { slug: 'features/header-menu', title: 'Header Menu' },
  { slug: 'features/drag-and-drop', title: 'Drag & Drop' },
  { slug: 'features/resizing', title: 'Resizing' },
  { slug: 'features/pinned-rows', title: 'Pinned Rows' },
  { slug: 'features/row-drag', title: 'Row Drag' },
  { slug: 'features/column-renaming', title: 'Column Renaming' },
  { slug: 'features/column-colors', title: 'Column Colors' },
  { slug: 'features/sidebar', title: 'Columns Sidebar' },
  { slug: 'features/toolbar', title: 'Toolbar' },
  { slug: 'features/external-controls', title: 'External Controls' },
  { slug: 'features/persistence', title: 'Config Persistence' },
  { slug: 'features/saved-views', title: 'Saved Views' },
  { slug: 'advanced/cell-editing', title: 'Cell Editing' },
  { slug: 'advanced/fill-handle', title: 'Fill Handle' },
  { slug: 'advanced/row-grouping', title: 'Row Grouping & Aggregation' },
  { slug: 'advanced/master-detail', title: 'Master-Detail' },
  { slug: 'theming', title: 'Theming' },
  { slug: 'features/i18n-rtl', title: 'i18n & RTL' },
];
