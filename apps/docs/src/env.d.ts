declare const __LIB_VERSION__: string;
declare const __SITE_URL__: string;

declare module '*.mdx' {
  import type { Component } from 'solid-js';

  const Page: Component<{ components?: Record<string, Component<never>> }>;
  export default Page;
}
