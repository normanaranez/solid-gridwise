import { Link } from '../site/Link';
import { InstallTabs } from '../InstallTabs';
import { LiveMarket } from '../overview/LiveMarket';
import { ArrowRightIcon } from '../site/Icons';

export function Hero() {
  return (
    <section class="ov-hero" aria-labelledby="hero-title">
      <div class="ov-container flex flex-col items-center text-center">
        <Link to="/advanced/row-grouping" class="ov-pill-badge transition-colors hover:border-gw-blue-500">
          <span class="ov-new">New</span>
          Row grouping &amp; aggregation
          <span aria-hidden="true" class="text-link">
            →
          </span>
        </Link>
        <h1 id="hero-title" class="ov-title mt-6 max-w-4xl">
          The fast, flexible <span class="gw-gradient-text">Solid data grid</span>
        </h1>
        <p class="ov-lead mt-5 max-w-2xl">
          Sort, filter, group and scroll a hundred thousand rows of live data. Built on TanStack Table and TanStack Virtual, styled
          with Tailwind and typed from end to end. Free and MIT licensed.
        </p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/getting-started" class="ov-btn gw-btn-primary">
            Get started <ArrowRightIcon />
          </Link>
          <Link to="/playground" class="ov-btn ov-btn-secondary">
            Try the playground
          </Link>
        </div>
        <InstallTabs class="mt-8 w-full max-w-lg text-start" />
      </div>
      <div class="ov-container mt-14">
        <div class="ov-frame">
          <LiveMarket />
        </div>
      </div>
    </section>
  );
}
