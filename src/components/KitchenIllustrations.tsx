import React from 'react';
import { KitchenWord } from '../types/kitchen';

interface SpriteProps {
  word: KitchenWord;
  variant?: number;
  className?: string;
}

const BOWL_PALETTES = [
  { outer: '#FB923C', rim: '#FDBA74', inner: '#FFF7ED', dot: '#FFFFFF' },
  { outer: '#38BDF8', rim: '#7DD3FC', inner: '#F0F9FF', dot: '#FFFFFF' },
  { outer: '#F472B6', rim: '#FBCFE8', inner: '#FDF2F8', dot: '#FFFBEB' },
];

const PLATE_PALETTES = [
  { rim: '#34D399', ring: '#A7F3D0', center: '#FFFFFF' },
  { rim: '#60A5FA', ring: '#BFDBFE', center: '#FFFFFF' },
  { rim: '#FBBF24', ring: '#FDE68A', center: '#FFFFFF' },
];

const GLASS_PALETTES = [
  { liquid: '#38BDF8', highlight: '#E0F2FE', rim: '#BAE6FD' },
  { liquid: '#FACC15', highlight: '#FEF9C3', rim: '#BAE6FD' },
  { liquid: '#FB7185', highlight: '#FFE4E6', rim: '#BAE6FD' },
];

const CUP_PALETTES = [
  { body: '#F59E0B', rim: '#FEF3C7', liquid: '#78350F', heart: '#FEF3C7' },
  { body: '#F43F5E', rim: '#FFE4E6', liquid: '#92400E', heart: '#FFE4E6' },
  { body: '#14B8A6', rim: '#CCFBF1', liquid: '#78350F', heart: '#CCFBF1' },
];

const BOTTLE_PALETTES = [
  { cap: '#7C3AED', label: '#DDD6FE', liquid: '#BAE6FD', glass: '#E0F2FE' },
  { cap: '#EA580C', label: '#FED7AA', liquid: '#FEF08A', glass: '#FFFBEB' },
  { cap: '#10B981', label: '#A7F3D0', liquid: '#E0F2FE', glass: '#F0FDF4' },
];

export const KitchenItemSprite: React.FC<SpriteProps> = ({
  word,
  variant = 0,
  className = 'w-20 h-20',
}) => {
  const idx = Math.abs(variant) % 3;

  if (word === 'bowl') {
    const p = BOWL_PALETTES[idx];
    return (
      <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
        {/* Soft drop shadow */}
        <ellipse cx="50" cy="84" rx="26" ry="5" fill="#2C221E" fillOpacity="0.12" />
        {/* Deep U-shaped bowl body */}
        <path
          d="M14 42 C14 71, 30 82, 50 82 C70 82, 86 71, 86 42 Z"
          fill={p.outer}
          stroke="#3D2C2E"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Base foot */}
        <path
          d="M36 80 L38 86 L62 86 L64 80"
          fill={p.rim}
          stroke="#3D2C2E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Decorative polka dots on bowl */}
        <circle cx="32" cy="60" r="4" fill={p.dot} fillOpacity="0.88" />
        <circle cx="50" cy="66" r="4.5" fill={p.dot} fillOpacity="0.88" />
        <circle cx="68" cy="60" r="4" fill={p.dot} fillOpacity="0.88" />
        {/* Open top rim ellipse showing deep interior */}
        <ellipse
          cx="50"
          cy="42"
          rx="36"
          ry="12"
          fill={p.inner}
          stroke="#3D2C2E"
          strokeWidth="3.5"
        />
        <ellipse cx="50" cy="43" rx="28" ry="7.5" fill={p.rim} fillOpacity="0.45" />
        {/* Glossy shine */}
        <path
          d="M23 55 C25 63, 29 69, 34 72"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
      </svg>
    );
  }

  if (word === 'plate') {
    const p = PLATE_PALETTES[idx];
    return (
      <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
        <ellipse cx="50" cy="70" rx="38" ry="11" fill="#2C221E" fillOpacity="0.12" />
        {/* Flat wide circular dinner plate angled clearly */}
        <ellipse
          cx="50"
          cy="55"
          rx="42"
          ry="22"
          fill={p.rim}
          stroke="#3D2C2E"
          strokeWidth="3.5"
        />
        <ellipse
          cx="50"
          cy="53"
          rx="36"
          ry="17"
          fill={p.center}
          stroke={p.ring}
          strokeWidth="2.5"
        />
        <ellipse
          cx="50"
          cy="54"
          rx="25"
          ry="11"
          fill="#FAF8F5"
          stroke="#E5E0D8"
          strokeWidth="2"
        />
        {/* Little star / leaf motif on rim */}
        <circle cx="20" cy="52" r="2.2" fill={p.rim} />
        <circle cx="80" cy="52" r="2.2" fill={p.rim} />
        {/* Gloss highlight */}
        <path
          d="M32 48 C39 44, 48 43, 56 44"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (word === 'glass') {
    const p = GLASS_PALETTES[idx];
    return (
      <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
        <ellipse cx="50" cy="88" rx="20" ry="4.5" fill="#2C221E" fillOpacity="0.12" />
        {/* Tall clear drinking glass - NO handle */}
        <path
          d="M30 18 L35 84 C35.5 87, 64.5 87, 65 84 L70 18 Z"
          fill="#FFFFFF"
          fillOpacity="0.82"
          stroke="#3D2C2E"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Refreshing liquid inside */}
        <path
          d="M32.5 38 L35.5 80 C36 83, 64 83, 64.5 80 L67.5 38 Z"
          fill={p.liquid}
          fillOpacity="0.72"
        />
        <ellipse cx="50" cy="38" rx="17.5" ry="4.5" fill={p.highlight} stroke="#3D2C2E" strokeWidth="2" />
        {/* Top glass rim */}
        <ellipse
          cx="50"
          cy="18"
          rx="20"
          ry="5.5"
          fill={p.rim}
          fillOpacity="0.55"
          stroke="#3D2C2E"
          strokeWidth="3.2"
        />
        {/* Cute bubbles & ice shine */}
        <circle cx="44" cy="58" r="2.8" fill="#FFFFFF" fillOpacity="0.85" />
        <circle cx="55" cy="68" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
        <path
          d="M38 28 L40 74"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>
    );
  }

  if (word === 'cup') {
    const p = CUP_PALETTES[idx];
    return (
      <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
        <ellipse cx="46" cy="84" rx="24" ry="5" fill="#2C221E" fillOpacity="0.12" />
        {/* Prominent curved handle on right so kids immediately tell cup from glass */}
        <path
          d="M68 41 C84 41, 86 67, 65 69"
          stroke="#3D2C2E"
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M68 41 C84 41, 86 67, 65 69"
          stroke={p.body}
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Cozy mug / cup body */}
        <path
          d="M22 33 L24 67 C24.5 78, 34 83, 46 83 C58 83, 67.5 78, 68 67 L70 33 Z"
          fill={p.body}
          stroke="#3D2C2E"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Top opening with warm drink */}
        <ellipse
          cx="46"
          cy="33"
          rx="24"
          ry="8"
          fill={p.rim}
          stroke="#3D2C2E"
          strokeWidth="3.5"
        />
        <ellipse cx="46" cy="34" rx="18" ry="5" fill={p.liquid} />
        {/* Cute heart emblem on cup */}
        <path
          d="M46 65 C46 65, 37 59, 37 53 C37 50, 39.5 48, 42.5 48 C44.5 48, 46 49.5, 46 51 C46 49.5, 47.5 48, 49.5 48 C52.5 48, 55 50, 55 53 C55 59, 46 65, 46 65 Z"
          fill={p.heart}
        />
        {/* Cozy steam */}
        <path d="M38 20 C36 16, 40 13, 38 9" stroke="#9C897B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M52 19 C50 15, 54 12, 52 8" stroke="#9C897B" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // bottle
  const p = BOTTLE_PALETTES[idx];
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
      <ellipse cx="50" cy="90" rx="18" ry="4" fill="#2C221E" fillOpacity="0.12" />
      {/* Bottle body with narrow neck & rounded shoulders */}
      <path
        d="M42 20 L42 30 C42 34, 31 39, 31 48 L31 82 C31 86, 35 89, 50 89 C65 89, 69 86, 69 82 L69 48 C69 39, 58 34, 58 30 L58 20 Z"
        fill={p.glass}
        stroke="#3D2C2E"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Liquid fill */}
      <path
        d="M33 52 L33 81 C33 84, 37 87, 50 87 C63 87, 67 84, 67 81 L67 52 Z"
        fill={p.liquid}
        fillOpacity="0.85"
      />
      {/* Colorful middle label band */}
      <rect
        x="32.5"
        y="55"
        width="35"
        height="16"
        rx="2"
        fill={p.label}
        stroke="#3D2C2E"
        strokeWidth="2.5"
      />
      {/* Bottle cap */}
      <rect
        x="39"
        y="10"
        width="22"
        height="11"
        rx="3.5"
        fill={p.cap}
        stroke="#3D2C2E"
        strokeWidth="3.2"
      />
      {/* Highlight */}
      <path
        d="M37 46 L37 78"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
    </svg>
  );
};
