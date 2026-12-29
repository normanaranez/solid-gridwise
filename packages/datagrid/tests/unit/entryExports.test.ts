// Solid-only: what each entry exports at runtime. React's own test of the main entry has its twin in
// publicSurface.test.ts once the theme provider exists (Phase 4.1); this list grows until then.
import * as headless from '../../src/headless';
import * as main from '../../src';
import * as solidQuery from '../../src/solidQuery';

it('the main entry exports these names', () => {
  expect(Object.keys(main).sort()).toEqual(
    [
      'CONFIG_VERSION', 'DataGrid', 'TREE_COLUMN_ID', 'aggregations', 'antdTheme', 'ar', 'bootstrapTheme', 'chakraTheme', 'configsEqual', 'createDataGrid',
      'de', 'defaultDensity', 'defaultHotkeys', 'defaultTheme', 'en', 'es', 'fr', 'ja', 'localStorageAdapter', 'matchFilter', 'materialTheme',
      'memoryStorageAdapter', 'mergeLocale', 'noopStorageAdapter', 'sessionStorageAdapter', 'shadcnTheme', 'themes',
    ].sort(),
  );
});

it('the headless entry exports these names', () => {
  expect(Object.keys(headless).sort()).toEqual(
    [
      'CONFIG_VERSION', 'TREE_COLUMN_ID', 'ar', 'configsEqual', 'countSelected', 'createDataGrid', 'de', 'en', 'es', 'fr', 'isRowSelected', 'ja', 'localStorageAdapter',
      'matchDate', 'matchFilter', 'matchGlobal', 'matchNumber', 'matchSet', 'matchText', 'memoryStorageAdapter', 'noopStorageAdapter',
      'normalizeFilter', 'parseTsv', 'selectAllAcrossPages', 'sessionStorageAdapter', 'setRowsSelected', 'toCsv', 'toTsv', 'toggleRow',
    ].sort(),
  );
});

it('the Solid Query entry exports one function', () => {
  expect(Object.keys(solidQuery)).toEqual(['createGridInfiniteQuery']);
});
