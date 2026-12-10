import React, { useEffect, useRef } from 'react';
import { CyberIcon, type CyberIconName } from './CyberIcons';

export type CyberButtonVariant =
  | 'cyber'
  | 'dual'
  | 'fill'
  | 'glass'
  | 'glitch'
  | 'gradient'
  | 'slide'
  | 'neon'
  | 'outline'
  | 'particle'
  | 'danger'
  | 'success';

export interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CyberButtonVariant;
  size?: 'default' | 'sm' | 'icon';
  fullWidth?: boolean;
  loading?: boolean;
  icon?: CyberIconName;
  iconPosition?: 'left' | 'right';
  iconFilled?: boolean;
  price?: string;
  badge?: number | string;
  dot?: boolean;
}

export function CyberButton({
  variant = 'dual',
  size = 'default',
  fullWidth = false,
  loading = false,
  icon,
  iconPosition = 'left',
  iconFilled = false,
  price,
  badge,
  dot = false,
  disabled = false,
  className = '',
  children,
  onMouseEnter,
  onMouseLeave,
  type = 'button',
  ...rest
}: CyberButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const spawnBurst = () => {
    const el = btnRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = el.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const spark = document.createElement('i');
      spark.className = 'cp-spark';
      const bottomEdge = Math.random() < 0.5;
      spark.style.setProperty('--x', `${Math.random() * rect.width}px`);
      spark.style.setProperty('--y', `${bottomEdge ? rect.height : 0}px`);
      spark.style.setProperty('--dx', `${(Math.random() - 0.5) * 44}px`);
      spark.style.setProperty('--dy', `${(bottomEdge ? 1 : -1) * (12 + Math.random() * 28)}px`);
      el.appendChild(spark);
      window.setTimeout(() => spark.remove(), 850);
    }
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (variant === 'particle' && !disabled && !loading) {
      spawnBurst();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      timerRef.current = window.setInterval(spawnBurst, 260);
    }
    onMouseEnter?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    onMouseLeave?.(e);
  };

  const classes = [
    'cp-btn',
    `cp-${variant}`,
    size === 'sm' ? 'sm' : '',
    size === 'icon' ? 'cp-icon' : '',
    fullWidth ? 'full' : '',
    loading ? 'cp-loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (variant === 'slide' && size !== 'icon') {
    const slideIcon = loading ? 'spin' : icon ?? 'arrow';
    return (
      <button
        ref={btnRef}
        type={type}
        disabled={disabled}
        aria-busy={loading || undefined}
        className={classes}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...rest}
      >
        <span>{children}</span>
        <i>
          <CyberIcon name={slideIcon} filled={iconFilled} />
        </i>
      </button>
    );
  }

  const activeIcon = loading ? 'spin' : icon;

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      className={classes}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...rest}
    >
      {activeIcon && iconPosition === 'left' && (
        <CyberIcon name={activeIcon} filled={iconFilled} />
      )}
      {children}
      {price && <span className="price">{price}</span>}
      {activeIcon && iconPosition === 'right' && (
        <CyberIcon name={activeIcon} filled={iconFilled} />
      )}
      {badge !== undefined && Number(badge) > 0 && (
        <span className="cp-badge" aria-live="polite">
          {badge}
        </span>
      )}
      {dot && <span className="dot" aria-hidden="true" />}
    </button>
  );
}
