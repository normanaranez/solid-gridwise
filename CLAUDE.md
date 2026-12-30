# CLAUDE.md

How to work in this repo. Read it at the start of every session.

## The project

`@gridwise/solid`: the SolidJS port of `@gridwise/react`, an AG Grid-style data grid on TanStack Table v9, TanStack Virtual, dnd-kit and Tailwind v4, with full feature parity. A pnpm monorepo, built and run like its siblings.

**State:** complete and public. Every prop, ref member and shortcut works as in React 4.15. 0.1.0 is on npm since 2026-12-30, the docs site is live, and the sibling repos list Solid. Every push to `master` that touches the docs or the package deploys the docs site.

| Path | What |
| --- | --- |
| `packages/datagrid/` | The published library |
| `packages/datagrid/src/types.ts` | Public props and types. **Any change here is a public API change** |
| `packages/datagrid/src/core/useDataGrid.ts` | All grid logic without markup (`createDataGrid`, also the headless entry) |
| `packages/datagrid/src/DataGrid.tsx` | The styled component: layout, keyboard navigation, export, ref |
| `packages/datagrid/src/features/<area>/` | One folder per feature, as in React |
| `packages/datagrid/tests/{unit,components,contracts,ssr,types,pack}` | Vitest; `contracts/` pins what we rely on in the official Solid libraries |
| `apps/docs/` | Docs site: Vite, Solid Router, MDX. Not SolidStart |
| `apps/docs/src/examples/*.tsx` | Live examples, shown on the site as their own source |
| `examples/repro-template/` | App for bug reports |
| `e2e/` | Playwright |
| `scripts/` | Drift check, test-twin check, and their lists of what still waits |
| `docs/FEATURE_PARITY.md` | What React has and where it is here. Keep the statuses true |
| `docs/DECISIONS.md` | Dependency choices, design decisions, differences from React |
| `docs/superpowers/{specs,plans}/` | Design and phase plan |

| Sibling | Use |
| --- | --- |
| `../react-gridwise` | **What** the grid does, at commit `cb26130` (4.15.0 plus its fixes of 2026-12-30). Read it with `git show cb26130:<path>`; its working tree may be newer |
| `../core-gridwise` | `@gridwise/core`: the framework-free logic all grids share |
| `../svelte-gridwise` | **How** to port to fine-grained reactivity |
| `../vue-gridwise` | Repo tooling, workflows, docs site, the newer dnd-kit API |
| `../angular-gridwise` | Only when the others don't answer |

The product is **GridWise**, the package `@gridwise/solid`, the component `<DataGrid>`. Repo `github.com/normanaranez/solid-gridwise`, docs `https://normanaranez.github.io/solid-gridwise/`. Default branch `master`.

## Rules (always)

1. **Ask before changing the public API** beyond what the brief decided: anything exported, `DataGridRef` members, column `meta`, `GridConfig`, locale keys, CSS variables, `classNames` slots, default hotkeys, callback arguments. Show the signature and an example, and wait for a yes.
2. **Parity is the product.** React decides what the grid does and wins when the ports disagree. Never drop or simplify something silently: mark it `⛔` with the reason and go on with the rest.
3. **Tests first.** Write the test, see it fail for the right reason, then the code. Every bug fix has a test that fails without it. Never delete, skip or loosen a test to get it to pass.
4. **Every React test has a Solid twin** with the same file name, title and assertions, or a written reason why not.
5. **"Passing" means you ran it** on the final code, in this session, and read the output.
6. **Tick a parity row only when a test covers it,** and name the test. Every deliberate difference gets an entry in `DECISIONS.md`.
7. **Official Solid libraries only:** `@tanstack/solid-*` and `@dnd-kit/solid`, at the versions in `DECISIONS.md`. Read the installed `.d.ts` before use, not memory. Close a gap with a thin wrapper. If that can't match React, stop and tell the user. Never swap the library.
8. **Framework-free logic belongs in `@gridwise/core`.** Never copy its source or write a second version of something it exports. If shared logic has to change, change core first, following its `CLAUDE.md`; all grids must pass against the change before core is released. Never commit a `file:` or `link:` dependency.
9. **Sibling repos are read-only** unless the user asks for a change there, except core under rule 8.
10. **No Claude attribution** in commits or PRs: no `Co-Authored-By: Claude`, no "Generated with Claude Code".
11. **Secrets:** never ask for, read or store an npm token or any other. The user adds `NPM_TOKEN`. If a push fails on authentication, say so.
12. **Never force-push.** Never push to `master`; everything goes through a PR.
13. **Record what you learn** under [Lessons learned](#lessons-learned), in the same change.

## What needs the user's yes

- Any npm publish, which includes merging a Version Packages PR.
- Merging a PR in a sibling repo.
- Any public API that differs from React's beyond the brief.

Allowed without asking: commit, push, open the PR and squash-merge each finished phase or feature group, then start the next. Solid-side design questions are yours to decide; record them in `DECISIONS.md` and tell the user.

## Branches and releases

- Branch from `master` (`feat/<name>`), PR into `master`. There is no `develop`.
- Before a merge, the full check and the browser tests have run on the final code, and CI is green.
- Conventional Commits: `type(scope): lower-case summary`. Changesets for anything users notice.
- GitHub Actions can't open PRs here. After `release.yml` pushes `changeset-release/master`, open the PR by hand: `gh pr create --head changeset-release/master --title "chore: version packages"`. Merging it publishes to npm.

## Commands

| Command | When |
| --- | --- |
| `pnpm dev` | Docs site with the live library |
| `pnpm --filter @gridwise/solid exec vitest run [file]` | Library tests; name a file while working |
| `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` | Whole repo |
| `pnpm --filter @gridwise/solid size` | Bundle sizes against the budgets |
| `pnpm --filter @gridwise/solid bench` | Headless benchmark |
| `pnpm --filter @gridwise/solid test:pack` | Packs the library and installs it in a new Vite app and a new SolidStart app. After `pnpm build` |
| `pnpm check:drift` | Copied files and class names still match React at the pin; `--write` records patches |
| `pnpm check:twins [--list]` | Every React test title has its twin. Finished something? Take it off `test-twins.json` and `markup-waiting.json` |
| `pnpm test:e2e:docker [spec…]` | Playwright in CI's image. Not `pnpm test:e2e` |
| `pnpm changeset` | Add a changeset |

**Full check (definition of done):** lint, typecheck, build, test, size, bench, `test:pack`, `check:drift`, `check:twins`. Then `test:e2e:docker` when the interface, keyboard, focus, layout, ARIA or docs changed. Build comes before test and `test:pack`, which read `dist/`. The rest can run in parallel.

## Testing standards

- **Test through the public surface:** render `<DataGrid>`, act like a user, assert on roles, names, text, ARIA and callback arguments. Unit-test pure modules directly.
- **`rerender` doesn't exist in Solid.** A twin gets its props from a signal through the shared helper. Assertions stay React's.
- **Server data:** fake `fetchPage` and `fetchGroups` with `vi.fn`. For ordering bugs, hold promises open and resolve them out of order.
- **Real drags, scrolling, focus and layout** belong in `e2e/`.
- **Flaky means broken.** Run a new async test three times before calling it green.
- **jsdom, learned in the sibling repos:**
  - `fireEvent.click` doesn't focus a cell. Use `mouseDown` and `mouseUp`, then send keys to the grid element.
  - Focus moves in `requestAnimationFrame`, so assert it inside `waitFor`.
  - An active filter highlights matches and splits the text: find the row by `textContent`.
  - The grid is a `treegrid` while grouped or with tree data, else a `grid`.
  - A popover refocuses one frame after it opens. Wait a frame before typing into it.
  - The drag live region has the role `status`, so `getByRole('status')` finds more than a banner.
  - jsdom has no `getAnimations` or `IntersectionObserver`, which dnd-kit needs.
- **Playwright:** a locator is resolved again after every change, so pin rows by `data-row-id`. `getByRole` matches part of a name: use `exact: true`.

## Code conventions

- TypeScript strict. No `any` in the public API. `TData` stays generic, also in the built `.d.ts`.
- Same path, file name, class strings, `data-dg-*` attributes and CSS variables as React.
- **Components run once.** Never destructure props. Use `mergeProps` for defaults and `splitProps` to divide.
- **Derive with `createMemo`.** `createEffect` is for the DOM, timers, storage, network and app callbacks, with `onCleanup`. Before porting a `useEffect`, ask whether it is really derived state or an event handler.
- **Accessors in, getters out.** Reactive options come in as `() => options`. Returned objects have getters for values and stable methods.
- **Handlers** the grid hands out go through `core/action.ts`: `untrack` plus `batch` (S28).
- **A memo that builds a new array or object** from the options reads its option through a memo of its own, or any new options object rebuilds it.
- **Rows** live in signals, never in a store. Per-row work is O(1).
- **Key by id.** Render rows and cells from id strings, never `<For>` over row, cell or virtual-item objects. `components/ById.tsx` does it. Lists edited by typing go by place, with `<Index>`.
- **Text boxes** that show grid state are a `ControlledInput` (S17).
- **Table options** go through `core/createGridTable.ts`, never `createTable` directly (S5).
- **Element props** (`emptyState`, `loadingState`) are getters that make new DOM on each read: read them once.
- **Events:** `on:` where a handler must stop or precede another. `onInput` for typing, `onFocusIn` and `onFocusOut` for bubbling focus. Never `stopPropagation` to keep a shortcut in its grid; check the target. The exception is a control whose React handler stops the key: stop it there too.
- **Styles:** CSS property names (`background-color`), and units on every length.
- **Snapshots:** React handlers see the last render. Take the old value first where it matters.
- **Server:** no DOM, storage or fetch while rendering. Browser-only values wait for `onMount`.
- Every text comes from the locale, accessible names too.
- New behaviour is opt-in, and a feature that is off renders nothing.
- Comments say why. Keep React's JSDoc in `types.ts`: the docs tables are made from it.

## How a feature is built

1. **Read** React's code, tests and docs page at the pin, then how Svelte did it. List the behaviours and edge cases.
2. **Write the twins** and see them fail for the right reason.
3. **Write the code.**
4. **Run the full check** and read the output. Fix causes, not symptoms.
5. **Compare with React again:** defaults, disabled states, keyboard, ARIA, RTL, cleanup.
6. **Record** parity rows, decisions and lessons.

## Lessons learned

Dated, one or two lines each. Add one when a test failed for a reason you didn't expect, a tool surprised you, CI broke, or the user corrected you. Merge duplicates and delete what no longer applies. Skim before starting work.

- 2026-12-29: Solid runs a parent's effects before those of children made in the same update; React does the reverse. When both start requests, the order on screen flips: the body loaded server groups below the window before the visible ones. Start them from one effect.
- 2026-12-29: jsdom keeps focus on an element that is moved in the page, browsers don't. Test focus after a reorder in `e2e/`, and check that the test fails without the fix.
- 2026-12-29: A drag near the edge of the window scrolls the page, and the spot it started from is somewhere else afterwards. Centre the example first.
- 2026-12-29: A script that compares with React's docs closes each page and keeps about six open, in a container with `--memory=4g`. With all of them open at once, the whole machine went down, twice.
- 2026-12-29: Two computations on the same sources don't always run in pairs: an update that arrives while effects run reached the `createComputed` and not its `createEffect`. Let the first set a signal the second follows.
- 2026-12-29: A React handler that changes rows and then looks something up in them sees the old rows. Find the target first, then write (S16).
- 2026-12-29: `on:keydown` with `stopPropagation` on a wrapper keeps the event from every Solid handler inside it, because those are delegated to the document. Where an app's component sits inside, use `onKeyDown`.
- 2026-12-29: The hotkeys core for Solid 1 matched `Shift+/` by place, so `?` did nothing on a German keyboard (S30). A twin whose event has no `code` found it: look into such a failure before adding a `code`.
- 2026-12-29: `fireEvent.blur` in React's tests also sends `focusout`. The twin needs `fireEvent.focusOut`.
- 2026-12-29: A JSX spread (`<input {...rest} value={x} />`) sets every property again when any of them changes, `value` too. It erased a half-typed number.
- 2026-12-29: The same spread skips a prop that is `undefined`, where React's sets it. A test helper that passes `undefined` to turn a default off needs `'x' in props ? props.x : default`.
- 2026-12-29: `<Show>`'s accessor throws "stale value" when a cleanup reads it. Something that reads its target while closing, like the cell menu, goes in a `keyed` `<Show>`.
- 2026-12-29: `<details open={false}>` still renders the attribute as text. Boolean attributes that aren't properties need `|| undefined`.
- 2026-12-29: Comparing drags with React's docs only works with the grid scrolled into view, and in small steps: one drag to the middle of a sibling hid that ours switched sooner.
- 2026-12-29: No React test covered that the grid starts on the default view, and the port had missed it. When a group is done, go through React's `useEffect`s in the files it touches, not only the twins.
- 2026-12-29: Solid runs a parent's `onMount` and effects before its children's; React does the reverse. Anything an app may use in its own `onMount`, such as the ref, must work before the grid has mounted (S8).
- 2026-12-29: A grid prop written as `columns={[…]}` or `data={load()}` can be a new object on every read. Read each one through a single memo.
- 2026-12-29: Reordering a `<For>` blurs the focused element, and Chrome fires `blur` on it. The grid restores focus itself (S16); an input that commits on blur must not commit because its row or column moved.
- 2026-12-29: To settle what React really does, serve `react-gridwise/apps/docs/dist` read-only beside our docs build and send both the same keys. It showed two focus rules that the source didn't make obvious.
- 2026-12-29: The server renders rows for a 600 px scroll area. A page that compares server and client HTML needs a grid of that height.
- 2026-12-29: jsdom's `scrollHeight` is 0, so the virtualizer clamps every scroll target to 0. Mock it to test a scroll target.
- 2026-12-29: `@tanstack/solid-table` 9.3.8 sets its options again on every state change. That wakes every reader of the table, and reading an `undefined` option doubles in cost each time (622 ms after 24 changes). Always use the wrapper (S5).
- 2026-12-29: On the server `createMemo` runs once, where it is written. A memo can't read a `const` declared below it, and a signal set later doesn't reach it.
- 2026-12-29: Solid Query suspends when `data` is read too early, wraps results in a store and fetches on the server (S29).
- 2026-12-29: `@dnd-kit/solid`'s types export `DragDropManager`, its JavaScript doesn't: it compiles and fails at runtime. Import it from `@dnd-kit/dom`.
- 2026-12-29: A `ref` runs before the element is in the page, when `ownerDocument.defaultView` is null. Give an element to a library in `onMount`; the virtualizer silently ignored scrolling (S15).
- 2026-12-29: `on(() => props.x, …)` runs on every update that reads `x`, also when it didn't change. Put a memo between them.
- 2026-12-29: Only Solid's development build reports hydration mismatches. The spike pages are built in development mode for that.
- 2026-12-29: Vite allows one `vite preview` per project root. The spike pages have their own root, `apps/docs/spikes`.
- 2026-12-29: pnpm reinstalled `node_modules` inside the Playwright container because the store path differs. `test:e2e:docker` turns its dependency check off.
- 2026-12-29: TypeScript 7 has no JavaScript API. Scripts that need the compiler use the `typescript5` alias, as React's docs do.
- 2026-12-29: Plain Node picks Solid's server build. A script that needs reactivity runs with `node --conditions=browser`.
- 2026-12-29: dnd-kit announces a drop up to a frame before it calls `onDragEnd`. After a drop, poll for the new order; reading it once failed 1 run in 20.
- 2026-12-24 (Svelte): dnd-kit starts a keyboard drag asynchronously. Assert a lift with `waitFor`, and wait as long before asserting that nothing lifted.
- 2026-12-22 (Svelte): zsh doesn't split an unquoted `$VAR` into words. Loop with `while read -r`, and wrap a repeated command in a function.
- 2026-12-29: Column widths commit at most once per 16 ms, each with an `onConfigChange` call. A test that counts those calls counts frames and fails on a slow runner; use fake timers and check undo steps.
- 2026-12-29: when comparing with React's docs, give both grids the same width and line height first.
- 2026-12-30: a bare `aria-hidden` in Solid JSX becomes an empty attribute, which hides nothing. Write `aria-hidden="true"`.
- 2026-12-30: never put a loop over many pages in one browser test. CI has two slow workers and 30 s per test; write one test per page.
- 2026-12-30: `solid-hotkeys` runs shortcuts after Solid's delegated handlers, so `stopPropagation` in an `onKeyDown` keeps a key from them, as in React. The header's buttons lacked it, and shortcuts ran from them. When porting, list every `stopPropagation` in the React file.
- 2026-12-30: `table.getFocusedCell()` is null as soon as the row has left the rows. Note the cell before a change that may clear them.
- 2026-12-30: After a dependency upgrade, Vitest can keep using the old version: its transform cache (`node_modules/.vitest-cache`) stores resolved paths, so `@gridwise/core` was loaded twice and tests on symbols, `SCHEMA` and warnings failed. Run `pnpm exec vitest --clearCache` in `packages/datagrid` after changing a version.
