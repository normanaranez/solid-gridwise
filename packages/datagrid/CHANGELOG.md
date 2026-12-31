# @gridwise/solid

## 0.2.1

### Patch Changes

- [#29](https://github.com/normanaranez/solid-gridwise/pull/29) [`f7dbefe`](https://github.com/normanaranez/solid-gridwise/commit/f7dbefe4e3bbf83a31dc8dd3acbc3761e0e78f1d) Thanks [@normanaranez](https://github.com/normanaranez)! - `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows.

## 0.2.0

### Minor Changes

- [#27](https://github.com/normanaranez/solid-gridwise/pull/27) [`5b28993`](https://github.com/normanaranez/solid-gridwise/commit/5b28993a6f48723af8ee50ca8693f5574d2f37c7) Thanks [@normanaranez](https://github.com/normanaranez)! - - `density` on `DataGridThemeProvider` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
  - `@gridwise/solid/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
  - Muted text in the default theme is easier to read on hovered and selected rows: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.

## 0.1.0

### Minor Changes

- [#24](https://github.com/normanaranez/solid-gridwise/pull/24) [`d35c5ca`](https://github.com/normanaranez/solid-gridwise/commit/d35c5ca4c469e3f830cacd1f39aaa3795e3d6c54) Thanks [@normanaranez](https://github.com/normanaranez)! - **First release.** `@gridwise/solid` brings GridWise, the data grid of `@gridwise/react`, to SolidJS 1.9, with the features of `@gridwise/react` 4.15. Until 1.0.0, a minor release may change the API.
