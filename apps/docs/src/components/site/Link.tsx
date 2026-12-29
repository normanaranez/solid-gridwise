import { useHref } from '@solidjs/router';
import { splitProps, type JSX } from 'solid-js';

/** A link within the site. The router's own `A` also marks itself as the current page, which only navigation should. */
export function Link(props: Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string }) {
  const [own, rest] = splitProps(props, ['to']);
  const href = useHref(() => own.to);
  return <a {...rest} href={href()} />;
}
