import { A } from '@solidjs/router';
import { For } from 'solid-js';
import { RepoLinks } from '../RepoLinks';
import { BrandLogo } from './BrandLogo';
import { ExampleSettings } from './ExampleSettings';
import { FrameworkSwitcher } from './FrameworkSwitcher';
import { MenuIcon } from './Icons';
import { CoffeeButton, SponsorButton } from './SponsorButton';
import { ThemeToggle } from './ThemeToggle';

const LINKS = [
  { to: '/getting-started', label: 'Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/api/props', label: 'API' },
  { to: '/theming', label: 'Theming' },
];

export function SiteHeader(props: { onOpenMenu: () => void; menuOpen: boolean }) {
  return (
    <header class="gw-glass sticky top-0 z-40 border-b border-line">
      <div class="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover lg:hidden"
          aria-label="Open navigation"
          aria-expanded={props.menuOpen}
          aria-controls="site-drawer"
          onClick={() => props.onOpenMenu()}
        >
          <MenuIcon />
        </button>
        <BrandLogo />
        <span class="hidden rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-muted sm:inline">
          v{__LIB_VERSION__}
        </span>
        <FrameworkSwitcher class="ms-2 hidden md:block" />
        <nav aria-label="Main" class="ms-4 hidden items-center gap-1 lg:flex">
          <For each={LINKS}>
            {(l) => (
              <A
                href={l.to}
                class="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors hover:bg-hover"
                activeClass="text-link"
                inactiveClass="text-heading"
              >
                {l.label}
              </A>
            )}
          </For>
        </nav>
        <div class="ms-auto flex items-center gap-2">
          <div class="hidden 2xl:block">
            <ExampleSettings />
          </div>
          <ThemeToggle />
          {/* On phones the header is full; the repo links move into the menu. */}
          <div class="hidden md:block">
            <RepoLinks />
          </div>
          <div class="hidden items-center gap-2 sm:flex">
            <SponsorButton />
            <CoffeeButton />
          </div>
        </div>
      </div>
    </header>
  );
}
