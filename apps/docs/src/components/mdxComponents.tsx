import { splitProps, type Component, type JSX, type ParentProps } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { Example } from './Example';
import { InstallTabs } from './InstallTabs';
import { OtherFrameworks } from './OtherFrameworks';
import { PropsTable } from './PropsTable';
import { Link } from './site/Link';

// MDX writes `<_components.h1>` with the string 'h1' as the default. React accepts a string there; Solid calls it as a
// function. So every tag that Markdown, GFM and Shiki can produce gets a component.
const tags = [
  'blockquote', 'br', 'code', 'del', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'img', 'input', 'li',
  'ol', 'p', 'pre', 'section', 'span', 'strong', 'sup', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
] as const;

type Tag = (typeof tags)[number];

const element =
  (tag: Tag): Component<JSX.HTMLAttributes<HTMLElement>> =>
  (props) => <Dynamic component={tag} {...props} />;

/** Internal links use the router. */
function Anchor(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const [own, rest] = splitProps(props, ['href']);
  const href = own.href ?? '';
  if (href.startsWith('/')) return <Link to={href} {...rest} />;
  if (href.startsWith('#')) return <a href={href} {...rest} />;
  return <a href={href} target="_blank" rel="noreferrer" {...rest} />;
}

const calloutStyles = {
  note: 'border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100',
  warning: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
  pitfall: 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100',
};

/** Callout box for tips and pitfalls. */
export function Callout(props: ParentProps<{ type?: 'note' | 'warning' | 'pitfall' }>) {
  return (
    <div role="note" class={`my-4 rounded-lg border px-4 py-3 text-sm ${calloutStyles[props.type ?? 'note']}`}>
      {props.children}
    </div>
  );
}

export function AdvancedBadge() {
  return (
    <span class="ms-2 inline-block rounded bg-amber-100 px-2 py-0.5 align-middle text-xs font-semibold uppercase text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
      Advanced · Phase 2
    </span>
  );
}

export function Kbd(props: ParentProps) {
  return <kbd class="rounded-md border border-b-2 border-line bg-surface px-1.5 py-0.5 font-mono text-xs text-heading">{props.children}</kbd>;
}

/** Element overrides for MDX pages. The pages use the components without importing them. */
export const mdxComponents = {
  ...(Object.fromEntries(tags.map((tag) => [tag, element(tag)])) as Record<Tag, ReturnType<typeof element>>),
  a: Anchor,
  Example,
  InstallTabs,
  OtherFrameworks,
  PropsTable,
  Callout,
  AdvancedBadge,
  Kbd,
};

/** MDX calls this for every page (`providerImportSource` in vite.config.ts). */
export const useMDXComponents = () => mdxComponents;
