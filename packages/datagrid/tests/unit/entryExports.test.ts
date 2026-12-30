// Solid-only: what the other two entries export at runtime. React's own test of the main entry is in publicSurface.test.ts.
import * as headless from '../../src/headless';
import * as solidQuery from '../../src/solidQuery';

it('the headless entry exports these names', () => {
  expect(Object.keys(headless).sort()).toEqual(
    [
      'CONFIG_VERSION', 'TREE_COLUMN_ID', 'ar', 'configsEqual', 'countSelected', 'createDataGrid', 'de', 'en', 'es', 'fr', 'isRowSelected', 'ja', 'localStorageAdapter',
      'matchDate', 'matchFilter', 'matchGlobal', 'matchNumber', 'matchSet', 'matchText', 'memoryStorageAdapter', 'noopStorageAdapter',
      'isColumnFilterValue', 'isFilterEmpty', 'toDayKey', 'toText', 'normalizeFilter', 'parseTsv', 'selectAllAcrossPages', 'sessionStorageAdapter', 'setRowsSelected', 'toCsv', 'toTsv', 'toggleRow',
    ].sort(),
  );
});

it('the Solid Query entry exports one function', () => {
  expect(Object.keys(solidQuery)).toEqual(['createGridInfiniteQuery']);
});
