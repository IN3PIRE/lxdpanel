import { useRouter } from 'next/router';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';
import {
  PlayIcon,
  StopIcon,
  ArrowPathIcon,
  ServerStackIcon,
  ClockIcon,
  CircleStackIcon,
  CpuChipIcon,
} from '@heroicons/react/24/outline';
import Badge from '@/components/ui/Badge';
import ProgressBar from '@/components/ui/ProgressBar';
import Spinner from '@/components/ui/Spinner';
import type { Container } from '@/types';
import { useContainers } from '@/hooks/useContainers';

interface ContainerCardProps {
  container: Container;
}

export default function ContainerCard({ container }: ContainerCardProps) {
  const router = useRouter();
  const { startContainer, stopContainer, restartContainer } = useContainers();

  const isTransitioning =
    container.status === 'CREATING' ||
    container.status === 'STOPPING' ||
    container.status === 'RESTARTING' ||
    container.status === 'DESTROYING';

  const handleAction = (e: React.MouseEvent, action: 'start' | 'stop' | 'restart') => {
    e.stopPropagation();
    if (action === 'start') startContainer(container.id);
    else if (action === 'stop') stopContainer(container.id);
    else restartContainer(container.id);
  };

  return (
    <div
      onClick={() => router.push(`/containers/${container.id}`)}
      className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 p-5 card-hover group"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') router.push(`/containers/${container.id}`);
      }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={clsx(
              'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
              container.status === 'RUNNING'
                ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                : 'bg-surface-100 dark:bg-surface-700 text-surface-500 dark:text-surface-400'
            )}
          >
            <ServerStackIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100 truncate">
              {container.name}
            </h3>
            <p className="text-xs text-surface-500 dark:text-surface-400 truncate mt-0.5">
              {container.image}
            </p>
          </div>
        </div>
        <Badge status={container.status}>{container.status}</Badge>
      </div>

      <div className="space-y-3 mb-4">
        <ProgressBar
          label="CPU"
          value={container.cpu}
          max={8}
          showPercentage
          size="sm"
        />
        <ProgressBar
          label="Memory"
          value={container.memory}
          max={16384}
          showPercentage
          size="sm"
        />
        <ProgressBar
          label="Disk"
          value={container.disk}
          max={100}
          showPercentage
          size="sm"
        />
      </div>

      <div className="flex items-center gap-4 text-xs text-surface-500 dark:text-surface-400">
        {container.port && (
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-surface-400" />
            Port {container.port}
          </span>
        )}
        <span className="flex items-center gap-1">
          <ClockIcon className="w-3.5 h-3.5" />
          {formatDistanceToNow(new Date(container.createdAt), { addSuffix: true })}
        </span>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-surface-100 dark:border-surface-700">
        {isTransitioning ? (
          <div className="flex items-center gap-2 text-xs text-surface-400">
            <Spinner size="sm" />
            <span>
              {container.status === 'CREATING'
                ? 'Creating...'
                : container.status === 'STOPPING'
                ? 'Stopping...'
                : container.status === 'RESTARTING'
                ? 'Restarting...'
                : 'Destroying...'}
            </span>
          </div>
        ) : (
          <>
            {container.status !== 'RUNNING' && (
              <button
                onClick={(e) => handleAction(e, 'start')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 dark:hover:bg-green-900/30 transition-colors"
              >
                <PlayIcon className="w-3.5 h-3.5" />
                Start
              </button>
            )}
            {container.status === 'RUNNING' && (
              <button
                onClick={(e) => handleAction(e, 'stop')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900/20 dark:text-orange-400 dark:hover:bg-orange-900/30 transition-colors"
              >
                <StopIcon className="w-3.5 h-3.5" />
                Stop
              </button>
            )}
            {container.status === 'RUNNING' && (
              <button
                onClick={(e) => handleAction(e, 'restart')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/30 transition-colors"
              >
                <ArrowPathIcon className="w-3.5 h-3.5" />
                Restart
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
