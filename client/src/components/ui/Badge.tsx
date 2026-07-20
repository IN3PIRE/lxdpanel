import clsx from 'clsx';
import type { ContainerStatus } from '@/types';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'gray' | 'orange';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: 'sm' | 'md';
  status?: ContainerStatus;
}

const statusVariantMap: Record<ContainerStatus, BadgeVariant> = {
  RUNNING: 'success',
  STOPPED: 'gray',
  CREATING: 'info',
  ERROR: 'danger',
  RESTARTING: 'warning',
  DESTROYING: 'danger',
  STOPPING: 'orange',
};

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-surface-100 text-surface-700 dark:bg-surface-700 dark:text-surface-300',
  success: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  gray: 'bg-surface-200 text-surface-600 dark:bg-surface-700 dark:text-surface-400',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
};

export default function Badge({
  children,
  variant,
  className,
  size = 'sm',
  status,
}: BadgeProps) {
  const resolvedVariant: BadgeVariant = status ? statusVariantMap[status] : variant || 'default';

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        variantStyles[resolvedVariant],
        className
      )}
    >
      {status && (
        <span
          className={clsx(
            'w-1.5 h-1.5 rounded-full mr-1.5',
            {
              'bg-green-500': resolvedVariant === 'success',
              'bg-yellow-500': resolvedVariant === 'warning',
              'bg-red-500': resolvedVariant === 'danger',
              'bg-blue-500': resolvedVariant === 'info',
              'bg-gray-400': resolvedVariant === 'gray',
              'bg-orange-500': resolvedVariant === 'orange',
            }
          )}
        />
      )}
      {children}
    </span>
  );
}
