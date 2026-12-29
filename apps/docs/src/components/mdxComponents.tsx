import type { Component, JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { Example } from './Example';

// MDX writes `<_components.h1>` with the string 'h1' as the default. React accepts a string there; Solid calls it as a
// function. So every tag that Markdown, GFM and Shiki can produce gets a component.
const tags = [
  'a', 'blockquote', 'br', 'code', 'del', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'img', 'input', 'li',
  'ol', 'p', 'pre', 'section', 'span', 'strong', 'sup', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul',
] as const;

type Tag = (typeof tags)[number];

const element =
  (tag: Tag): Component<JSX.HTMLAttributes<HTMLElement>> =>
  (props) => <Dynamic component={tag} {...props} />;

export const mdxComponents = {
  ...(Object.fromEntries(tags.map((tag) => [tag, element(tag)])) as Record<Tag, ReturnType<typeof element>>),
  /** Pages use it without importing it. */
  Example,
};

/** MDX calls this for every page (`providerImportSource` in vite.config.ts). */
export const useMDXComponents = () => mdxComponents;
