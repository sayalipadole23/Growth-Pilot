import React from 'react';

/**
 * Unique GROWTHPILOT emblem combining a modular workspace grid
 * with an ascending electric-blue-to-violet growth arrow.
 */
export default function BrandLogo({
  size = 38,
  showText = true,
  showTagline = false,
  lightText = false,
  collapsed = false,
}) {
  const gradId = React.useId();

  return (
    <div className="d-inline-flex align-items-center gap-2 user-select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="GROWTHPILOT Logo"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id={`${gradId}-bg`} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#081730" />
            <stop offset="55%" stopColor="#132E59" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`${gradId}-arrow`} x1="12" y1="36" x2="38" y2="10" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="55%" stopColor="#93C5FD" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>

        {/* Rounded Workspace Frame */}
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${gradId}-bg)`} />
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="12"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />

        {/* Workspace Grid Tiles */}
        <rect x="10" y="11" width="10" height="10" rx="2.8" fill="rgba(255,255,255,0.22)" />
        <rect x="10" y="25" width="10" height="12" rx="2.8" fill="rgba(255,255,255,0.14)" />
        <rect x="24" y="27" width="14" height="10" rx="2.8" fill="rgba(255,255,255,0.18)" />

        {/* Ascending Growth Arrow */}
        <path
          d="M14 33L24.5 22.5L28.5 26.5L37 15"
          stroke={`url(#${gradId}-arrow)`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M29.5 14.5H37.5V22.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && !collapsed && (
        <div className="d-flex flex-column lh-1">
          <span
            className="fw-800 tracking-tight"
            style={{
              fontSize: size >= 42 ? '1.25rem' : '1.05rem',
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: lightText ? '#FFFFFF' : 'var(--gp-text-primary)',
            }}
          >
            GROWTH<span style={{ color: lightText ? '#93C5FD' : '#1D4ED8' }}>PILOT</span>
          </span>
          {showTagline && (
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 500,
                marginTop: '3px',
                color: lightText ? 'rgba(226,232,240,0.82)' : 'var(--gp-text-muted)',
              }}
            >
              Organize Smarter. Work Better. Grow Faster.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
