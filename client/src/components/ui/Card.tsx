import type { ReactNode } from 'react';
import clsx from 'clsx';

interface CardProps {
  children: ReactNode;
  className?: string;
  padding?: boolean;
  hover?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  onClick?: () => void;
}

export default function Card({
  children,
  className,
  padding = true,
  hover = false,
  header,
  footer,
  onClick,
}: CardProps) {
  return (
    <div
      className={clsx(
        'bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700',
        hover && 'card-hover cursor-pointer',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') onClick();
            }
          : undefined
      }
    >
      {header && (
        <div className="px-6 py-4 border-b border-surface-200 dark:border-surface-700">
          {header}
        </div>
      )}
      {padding ? <div className="p-6">{children}</div> : children}
      {footer && (
        <div className="px-6 py-4 border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  );
}
