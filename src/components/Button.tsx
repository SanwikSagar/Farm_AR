import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { audio, type Sfx } from '../audio/AudioEngine';

type Variant = 'primary' | 'secondary' | 'coral' | 'sky' | 'sun' | 'ghost';

const variants: Record<Variant, string> = {
  primary: 'bg-leaf text-white shadow-[0_5px_0_#5e9a66]',
  secondary: 'bg-white text-bark shadow-[0_5px_0_#e8d8bf]',
  coral: 'bg-coral text-white shadow-[0_5px_0_#d06a59]',
  sky: 'bg-sky text-white shadow-[0_5px_0_#5fa8cf]',
  sun: 'bg-sun text-bark shadow-[0_5px_0_#d9a943]',
  ghost: 'bg-white/80 text-bark backdrop-blur',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: ReactNode;
  sound?: Sfx | null;
}

export function Button({ variant = 'primary', size = 'lg', icon, sound = 'tap', className = '', children, onClick, ...rest }: Props) {
  return (
    <button
      type="button"
      className={`press inline-flex items-center justify-center gap-2 rounded-full font-extrabold disabled:opacity-45 disabled:shadow-none ${
        size === 'lg' ? 'min-h-14 px-7 text-xl' : 'min-h-12 px-5 text-lg'
      } ${variants[variant]} ${className}`}
      onClick={(e) => {
        if (sound) audio.play(sound);
        onClick?.(e);
      }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, children, className = '', variant = 'secondary', onClick, ...rest }: Props & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`press grid size-13 shrink-0 place-items-center rounded-full ${variants[variant]} ${className}`}
      onClick={(e) => {
        audio.play('tap');
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
