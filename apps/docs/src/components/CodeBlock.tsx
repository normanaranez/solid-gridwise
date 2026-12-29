import { createResource, createSignal, Show } from 'solid-js';
import { useDocsSettings } from './DocsSettings';

type Lang = 'tsx' | 'ts' | 'bash' | 'json' | 'css';

let highlighterPromise: Promise<import('shiki').HighlighterGeneric<Lang, 'github-light' | 'github-dark'>> | null = null;
function getHighlighter() {
  highlighterPromise ??= import('shiki').then(({ createHighlighter }) =>
    createHighlighter({ themes: ['github-light', 'github-dark'], langs: ['tsx', 'ts', 'bash', 'json', 'css'] }),
  );
  return highlighterPromise;
}

/** Syntax-highlighted code with a copy button. Shiki loads on first use. */
export function CodeBlock(props: { code: string; lang?: Lang }) {
  const settings = useDocsSettings();
  const [highlighter] = createResource(getHighlighter);
  const [copied, setCopied] = createSignal(false);
  // `latest` doesn't suspend, so the plain code shows while Shiki loads.
  const html = () => {
    if (highlighter.state !== 'ready') return undefined;
    return highlighter.latest.codeToHtml(props.code, { lang: props.lang ?? 'tsx', theme: settings.colorMode === 'dark' ? 'github-dark' : 'github-light' });
  };

  return (
    <div class="group relative my-4 overflow-hidden rounded-2xl border border-line text-sm">
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(props.code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        class="gw-glass absolute end-2 top-2 z-10 rounded-md border border-line px-2 py-1 text-xs font-medium text-heading opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
      >
        {copied() ? 'Copied' : 'Copy'}
      </button>
      <Show when={html()} fallback={<pre class="overflow-auto bg-surface p-4"><code>{props.code}</code></pre>}>
        {(markup) => <div class="overflow-auto [&>pre]:p-4" innerHTML={markup()} />}
      </Show>
    </div>
  );
}
