import clsx from 'clsx';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-3',
};

export default function Spinner({ size = 'md', className }: SpinnerProps) {
  return (
    <div
      className={clsx(
        'animate-spin rounded-full border-surface-300 dark:border-surface-600 border-t-primary-500 dark:border-t-primary-400',
        sizeMap[size],
        className
      )}
      role="status"
      aria-label="Loading"
    />
  );
}
