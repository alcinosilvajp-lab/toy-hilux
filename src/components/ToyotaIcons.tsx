import React from 'react';

interface LogoProps {
  className?: string;
  color?: string;
}

/** Official-inspired geometric Toyota 3-oval emblem */
export const ToyotaEmblem: React.FC<LogoProps> = ({ className = 'w-9 h-6', color = 'currentColor' }) => (
  <svg
    viewBox="0 0 120 76"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Toyota Emblem"
  >
    {/* Outer horizontal oval */}
    <ellipse cx="60" cy="38" rx="54" ry="33" stroke={color} strokeWidth="6.5" />
    {/* Inner vertical oval */}
    <ellipse cx="60" cy="38" rx="14.5" ry="31" stroke={color} strokeWidth="5.8" />
    {/* Inner upper horizontal oval */}
    <ellipse cx="60" cy="23.5" rx="34.5" ry="11.5" stroke={color} strokeWidth="5.8" />
  </svg>
);

/** Toyota Gazoo Racing (GR Sport) geometric badge */
export const GrSportBadge: React.FC<{ className?: string }> = ({ className = 'h-5' }) => (
  <svg
    viewBox="0 0 112 34"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="GR Sport"
  >
    <polygon points="8,2 56,2 48,32 0,32" fill="#F4F5F7" />
    <polygon points="58,2 112,2 104,32 50,32" fill="#EB0A1E" />
    <text
      x="13"
      y="24"
      fill="#0A0A0B"
      fontFamily="Barlow Condensed, sans-serif"
      fontWeight="800"
      fontSize="22"
      fontStyle="italic"
    >
      GR
    </text>
    <text
      x="61"
      y="22"
      fill="#FFFFFF"
      fontFamily="Barlow Condensed, sans-serif"
      fontWeight="700"
      fontSize="14"
      letterSpacing="1.2"
    >
      SPORT
    </text>
  </svg>
);

/** Stylized Hilux side silhouette icon */
export const HiluxOutlineIcon: React.FC<LogoProps> = ({ className = 'w-6 h-4', color = 'currentColor' }) => (
  <svg viewBox="0 0 64 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path
      d="M5 19H9.5M20.5 19H43.5M54.5 19H59V13.5L54 12.5H41L36 6H21.5L14 11.5L6.5 12.5L5 15.5V19Z"
      stroke={color}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <circle cx="15" cy="19.5" r="4.5" stroke={color} strokeWidth="2.2" />
    <circle cx="49" cy="19.5" r="4.5" stroke={color} strokeWidth="2.2" />
    <path d="M22.5 8.5H34.5L38 12.5H18L22.5 8.5Z" stroke={color} strokeWidth="1.6" />
  </svg>
);
