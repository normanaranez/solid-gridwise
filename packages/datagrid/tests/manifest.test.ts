// Holds the parts of the manifest a wrong edit would break silently.
import pkg from '../package.json';

describe('package manifest', () => {
  it('can be published: the owner approved the first release on 2026-12-30', () => {
    expect(pkg).not.toHaveProperty('private');
  });

  it('pins the hotkeys release for Solid 1 and every dnd-kit package to one exact version', () => {
    expect(pkg.dependencies['@tanstack/solid-hotkeys']).toBe('0.25.3');
    const dnd = Object.entries(pkg.dependencies).filter(([name]) => name.startsWith('@dnd-kit/'));
    expect(dnd.length).toBeGreaterThan(0);
    expect(new Set(dnd.map(([, version]) => version))).toEqual(new Set(['0.5.4']));
  });

  it('accepts Solid 1 only', () => {
    expect(pkg.peerDependencies['solid-js']).toBe('^1.9.5');
  });

  it('marks only stylesheets as having side effects, and is ESM only', () => {
    expect(pkg.sideEffects).toEqual(['**/*.css']);
    expect(pkg.type).toBe('module');
  });

  it('offers types first, then the source, server and browser builds', () => {
    expect(Object.keys(pkg.exports['.'])).toEqual(['types', 'solid', 'worker', 'browser', 'deno', 'node', 'default']);
  });
});
