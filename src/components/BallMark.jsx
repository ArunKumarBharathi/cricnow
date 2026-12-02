/**
 * The CricNow ball — the same mark as the favicon, inline so the fill can
 * follow the theme's accent while the seam stays a constant dark ink. Using
 * --void for the seam washed the ball out in light mode.
 */
export default function BallMark({ size = 20, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="cn-ball" x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="var(--peri-core, #C3CCFF)" />
          <stop offset="1" stopColor="var(--peri, #7C8CEE)" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#cn-ball)" />
      <path
        d="M15.5 13.8C22.6 21.4 26.4 31.3 26.4 42.2c0 3.6-.4 7.1-1.3 10.4"
        fill="none"
        stroke="#0B0F18"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <g stroke="#0B0F18" strokeWidth="3.6" strokeLinecap="round" opacity=".92">
        <path d="M26.6 22.4l7.2-3M29.8 30.3l7.8-2M31.4 38.6l8-.9M31.3 47.1l7.9.3" />
      </g>
    </svg>
  )
}
