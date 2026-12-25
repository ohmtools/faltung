import { createUniqueId } from "solid-js";

/** `public/logo.svg`, cropped to the glyph, its white parts in the colour of the text */
function Logo() {
  const id = createUniqueId();
  const gradient = (name: string, from: string, to: string) => (
    <linearGradient id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color={from} />
      <stop offset="1" stop-color={to} />
    </linearGradient>
  );
  const fill = (name: string) => `url(#${id}-${name})`;
  return (
    <svg viewBox="82 124 348 348" class="size-7 shrink-0" aria-hidden="true">
      <defs>
        {gradient("red", "#F04444", "#C81E1E")}
        {gradient("orange", "#FB923C", "#EA580C")}
        {gradient("blue", "#4C8DF6", "#1D4ED8")}
        {gradient("violet", "#9166F8", "#6D28D9")}
      </defs>
      <rect
        x="128"
        y="180"
        width="160"
        height="160"
        rx="22"
        fill={fill("blue")}
      />
      <rect
        x="224"
        y="180"
        width="160"
        height="160"
        rx="22"
        fill={fill("orange")}
      />
      <rect
        x="224"
        y="180"
        width="64"
        height="160"
        rx="22"
        fill={fill("violet")}
      />
      <path
        d="M112 386H400"
        stroke="currentColor"
        stroke-width="36"
        stroke-linecap="round"
      />
      <circle cx="112" cy="386" r="30" fill="currentColor" />
      <circle cx="400" cy="386" r="30" fill={fill("red")} />
    </svg>
  );
}

export const Brand = () => (
  <>
    <Logo />
    <span class="truncate text-base font-semibold">Faltung</span>
  </>
);
