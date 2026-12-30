import { useId } from 'react';
import { Club } from '../game/types';

interface ClubCrestProps {
  club: Club;
  size?: number;
  className?: string;
}

export function ClubCrest({ club, size = 40, className = '' }: ClubCrestProps) {
  const { primary, secondary, trim } = club.kit;
  const reactId = useId();
  const uid = `crest_${reactId.replace(/:/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-label={`Escudo ${club.name}`}
    >
      <defs>
        <clipPath id={uid}>
          {club.crestStyle === 'circle' ? (
            <circle cx="32" cy="32" r="27" />
          ) : club.crestStyle === 'diamond' ? (
            <path d="M32 4 L58 32 L32 60 L6 32 Z" />
          ) : club.crestStyle === 'chevron' ? (
            <path d="M12 10 H52 V34 L32 58 L12 34 Z" />
          ) : (
            <path d="M12 8 H52 V30 C52 46 32 58 32 58 C32 58 12 46 12 30 Z" />
          )}
        </clipPath>
      </defs>

      <g clipPath={`url(#${uid})`}>
        <rect x="0" y="0" width="64" height="64" fill={primary} />
        {club.kit.pattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="9" height="64" fill={secondary} />
            <rect x="41" y="0" width="9" height="64" fill={secondary} />
          </>
        )}
        {club.kit.pattern === 'halves' && (
          <rect x="32" y="0" width="32" height="64" fill={secondary} />
        )}
        {club.kit.pattern === 'sash' && (
          <path d="M-4 54 L54 -4 L66 8 L8 66 Z" fill={secondary} />
        )}
        {club.kit.pattern === 'hoops' && (
          <>
            <rect x="0" y="18" width="64" height="9" fill={secondary} />
            <rect x="0" y="38" width="64" height="9" fill={secondary} />
          </>
        )}
        <rect x="0" y="21" width="64" height="22" fill="rgba(11,14,17,0.68)" />
      </g>

      {club.crestStyle === 'circle' && (
        <circle cx="32" cy="32" r="27" stroke={trim} strokeWidth="3.5" />
      )}
      {club.crestStyle === 'diamond' && (
        <path d="M32 4 L58 32 L32 60 L6 32 Z" stroke={trim} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {club.crestStyle === 'chevron' && (
        <path d="M12 10 H52 V34 L32 58 L12 34 Z" stroke={trim} strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {club.crestStyle === 'shield' && (
        <path
          d="M12 8 H52 V30 C52 46 32 58 32 58 C32 58 12 46 12 30 Z"
          stroke={trim}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      )}

      <text
        x="32"
        y="36"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="'Barlow Condensed', sans-serif"
        fontWeight="800"
        fontSize="16"
        letterSpacing="1"
      >
        {club.shortName}
      </text>
    </svg>
  );
}
