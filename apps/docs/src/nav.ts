export interface NavPage {
  slug: string;
  title: string;
}

/** The pages that exist so far. Phase 5 brings React's full list, in its order. */
export const allPages: NavPage[] = [
  { slug: 'getting-started', title: 'Getting started' },
  { slug: 'features/grouped-columns', title: 'Grouped Columns' },
  { slug: 'features/cell-range', title: 'Cell Range & Clipboard' },
  { slug: 'features/infinite-scroll', title: 'Infinite Scroll' },
  { slug: 'features/filtering', title: 'Filtering' },
  { slug: 'features/row-selection', title: 'Row Selection' },
  { slug: 'features/drag-and-drop', title: 'Drag & Drop' },
  { slug: 'features/resizing', title: 'Resizing' },
  { slug: 'features/column-colors', title: 'Column Colors' },
  { slug: 'features/column-renaming', title: 'Column Renaming' },
];
