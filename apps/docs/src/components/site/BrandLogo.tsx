import { A } from '@solidjs/router';

const BASE = import.meta.env.BASE_URL;

/** The GridWise wordmark, linking home. Navy lettering in light mode, white lettering in dark mode. */
export function BrandLogo(props: { class?: string }) {
  return (
    <A href="/" end aria-label="GridWise home" class={`flex shrink-0 items-center rounded-md ${props.class ?? ''}`}>
      <img src={`${BASE}brand/wordmark-light.png`} alt="" width={136} height={28} class="h-7 w-auto dark:hidden" />
      <img src={`${BASE}brand/wordmark-dark.png`} alt="" width={136} height={28} class="hidden h-7 w-auto dark:block" />
    </A>
  );
}
