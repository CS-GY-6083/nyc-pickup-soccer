// The NYC Pickup Soccer logo: a classic black-and-white soccer ball (a
// central pentagon, the seams to the five rim pentagons, and the hexagon
// edges), drawn in a 64x64 box with a soft highlight. The same drawing is
// public/favicon.svg. Decorative by default (the brand name sits next to it).
// On a dark background, give it a light rim: className="dark:[--ball-rim:#d7dde3]".
//
//   <BallLogo className="size-9" />
import { useId } from 'react';

const INK = '#1b1f24';
const RIM_PENTAGONS = 'M32.0 7.8L24.6 2.4L27.4 -6.3L36.6 -6.3L39.4 2.4Z M55.0 24.5L57.8 15.8L67.0 15.8L69.9 24.5L62.4 29.9Z M46.2 51.6L55.4 51.6L58.2 60.3L50.8 65.7L43.4 60.3Z M17.8 51.6L20.6 60.3L13.2 65.7L5.8 60.3L8.6 51.6Z M9.0 24.5L1.6 29.9L-5.9 24.5L-3.0 15.8L6.2 15.8Z';
const SEAMS = 'M32.0 22.0L32.0 7.8 M41.5 28.9L55.0 24.5 M37.9 40.1L46.2 51.6 M26.1 40.1L17.8 51.6 M22.5 28.9L9.0 24.5 M39.4 2.4L57.8 15.8 M62.4 29.9L55.4 51.6 M43.4 60.3L20.6 60.3 M8.6 51.6L1.6 29.9 M6.2 15.8L24.6 2.4';
const CENTRE_PENTAGON = 'M32.0 22.0L41.5 28.9L37.9 40.1L26.1 40.1L22.5 28.9Z';

export default function BallLogo({ className, title }) {
  // useId can contain characters that don't work inside url(#...).
  const id = `ball${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`${id}-shine`} cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".7" stopColor="#f4f6f8" />
          <stop offset="1" stopColor="#cfd6dd" />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx="32" cy="32" r="29" />
        </clipPath>
      </defs>
      <circle cx="32" cy="32" r="29" fill={`url(#${id}-shine)`} />
      <g clipPath={`url(#${id}-clip)`} fill={INK} stroke={INK} strokeLinejoin="round">
        <path strokeWidth="1.4" d={RIM_PENTAGONS} />
        <path fill="none" strokeWidth="2.4" strokeLinecap="round" d={SEAMS} />
        <path strokeWidth="1.4" d={CENTRE_PENTAGON} />
      </g>
      {/* The outline colour can be set from CSS (--ball-rim): a light rim keeps
          the ball round on a dark background. */}
      <circle cx="32" cy="32" r="29" fill="none" strokeWidth="1.6" style={{ stroke: `var(--ball-rim, ${INK})` }} />
    </svg>
  );
}
