export interface NavPage {
  slug: string;
  title: string;
}

/** The pages that exist so far. Phase 5 brings React's full list, in its order. */
export const allPages: NavPage[] = [
  { slug: 'getting-started', title: 'Getting started' },
  { slug: 'features/grouped-columns', title: 'Grouped Columns' },
  { slug: 'features/infinite-scroll', title: 'Infinite Scroll' },
];
