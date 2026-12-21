import type { SVGProps } from 'react';

/** Small inline icon set (no icon font download). */
type P = SVGProps<SVGSVGElement> & { size?: number };
const base = ({ size = 24, ...p }: P) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p });

export const Icon = {
  Back: (p: P) => <svg {...base(p)}><path d="M15 5l-7 7 7 7" /></svg>,
  Close: (p: P) => <svg {...base(p)}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  Gear: (p: P) => <svg {...base(p)}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2L5.5 5.5" /></svg>,
  Speaker: (p: P) => <svg {...base(p)}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" /></svg>,
  Info: (p: P) => <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>,
  Cube: (p: P) => <svg {...base(p)}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9" /></svg>,
  Star: ({ filled = true, ...p }: P & { filled?: boolean }) => (
    <svg {...base(p)} strokeWidth={2}><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill={filled ? '#F5CB69' : 'none'} stroke={filled ? '#E0A82E' : 'currentColor'} /></svg>
  ),
  Check: (p: P) => <svg {...base(p)} strokeWidth={3.2}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  Stop: (p: P) => <svg {...base(p)} strokeWidth={3}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  Little: (p: P) => <svg {...base(p)} strokeWidth={3}><circle cx="12" cy="12" r="3.5" fill="currentColor" /></svg>,
  Heart: (p: P) => <svg {...base(p)} strokeWidth={2}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor" /></svg>,
  Rotate: (p: P) => <svg {...base(p)}><path d="M20 12a8 8 0 11-2.6-5.9" /><path d="M20 4v5h-5" /></svg>,
  Plus: (p: P) => <svg {...base(p)} strokeWidth={3}><path d="M12 5v14M5 12h14" /></svg>,
  Minus: (p: P) => <svg {...base(p)} strokeWidth={3}><path d="M5 12h14" /></svg>,
  Move: (p: P) => <svg {...base(p)}><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" /></svg>,
  Reset: (p: P) => <svg {...base(p)}><path d="M4 12a8 8 0 102.6-5.9" /><path d="M4 4v5h5" /></svg>,
  Camera: (p: P) => <svg {...base(p)}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>,
  Arrow: ({ dir = 'up', ...p }: P & { dir?: 'up' | 'down' | 'left' | 'right' }) => {
    const r = { up: 0, right: 90, down: 180, left: 270 }[dir];
    return <svg {...base(p)} style={{ transform: `rotate(${r}deg)` }}><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
  },
  Hand: (p: P) => (
    <svg {...base(p)} strokeWidth={1.6} fill="#FFFFFF" stroke="#51463D">
      <path d="M9 11V4.5a1.5 1.5 0 013 0V10m0-.5V8a1.5 1.5 0 013 0v2m0-.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1.2a6 6 0 01-4.9-2.5L4.3 15a1.6 1.6 0 012.5-2L9 15" />
    </svg>
  ),
};
