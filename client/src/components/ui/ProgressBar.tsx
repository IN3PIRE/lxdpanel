import clsx from 'clsx';

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

const sizeMap = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
};

const getColorClass = (percentage: number, color?: string) => {
  if (color) {
    const colorMap: Record<string, string> = {
      primary: 'bg-primary-500',
      success: 'bg-green-500',
      warning: 'bg-yellow-500',
      danger: 'bg-red-500',
    };
    return colorMap[color] || 'bg-primary-500';
  }

  if (percentage >= 90) return 'bg-red-500';
  if (percentage >= 70) return 'bg-yellow-500';
  return 'bg-primary-500';
};

export default function ProgressBar({
  value,
  max = 100,
  label,
  showPercentage = true,
  size = 'md',
  color,
  className,
}: ProgressBarProps) {
  const percentage = Math.min(Math.round((value / max) * 100), 100);

  return (
    <div className={clsx('w-full', className)}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between mb-1">
          {label && (
            <span className="text-sm text-surface-600 dark:text-surface-400">{label}</span>
          )}
          {showPercentage && (
            <span className="text-sm font-medium text-surface-700 dark:text-surface-300">
              {percentage}%
            </span>
          )}
        </div>
      )}
      <div
        className={clsx(
          'w-full bg-surface-200 dark:bg-surface-700 rounded-full overflow-hidden',
          sizeMap[size]
        )}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500 ease-out',
            getColorClass(percentage, color)
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
