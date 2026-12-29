import { expect, test } from 'vitest';
import * as headless from '../../src/headless';

test('the headless entry no longer exports the helpers deprecated in 0.5', () => {
  for (const name of ['moveColumn', 'buildTree', 'useViews', 'useGridConfig', 'useGridVirtualizer', 'migrateConfig']) {
    expect(headless).not.toHaveProperty(name);
  }
});
