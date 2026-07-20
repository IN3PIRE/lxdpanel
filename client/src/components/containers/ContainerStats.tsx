import { useEffect, useRef } from 'react';
import {
  CpuChipIcon,
  CircleStackIcon,
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ServerStackIcon,
} from '@heroicons/react/24/outline';
import Card from '@/components/ui/Card';
import ProgressBar from '@/components/ui/ProgressBar';
import Spinner from '@/components/ui/Spinner';
import { useContainers } from '@/hooks/useContainers';

interface ContainerStatsProps {
  containerId: string;
  pollingInterval?: number;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function formatNetRate(bytes: number): string {
  return `${formatBytes(bytes)}/s`;
}

export default function ContainerStats({
  containerId,
  pollingInterval = 3000,
}: ContainerStatsProps) {
  const { stats, fetchStats, currentContainer } = useContainers();
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    fetchStats(containerId);
    intervalRef.current = setInterval(() => {
      fetchStats(containerId);
    }, pollingInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [containerId, pollingInterval, fetchStats]);

  if (!currentContainer) return null;

  const cpuPercent = stats?.cpuPercent ?? 0;
  const memoryPercent = currentContainer.memory
    ? Math.round(((stats?.memoryUsage ?? 0) / (currentContainer.memory * 1024 * 1024)) * 100)
    : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <CpuChipIcon className="w-5 h-5 text-primary-500" />
          <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">CPU Usage</h3>
        </div>
        {stats ? (
          <div className="space-y-2">
            <div className="text-2xl font-bold text-surface-900 dark:text-surface-100">
              {cpuPercent.toFixed(1)}%
            </div>
            <ProgressBar value={cpuPercent} max={100} showPercentage={false} size="md" />
          </div>
        ) : (
          <div className="flex items-center justify-center py-4">
            <Spinner size="sm" />
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <CircleStackIcon className="w-5 h-5 text-primary-500" />
          <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">Memory Usage</h3>
        </div>
        {stats ? (
          <div className="space-y-2">
            <div className="text-2xl font-bold text-surface-900 dark:text-surface-100">
              {formatBytes(stats.memoryUsage)}
              <span className="text-sm font-normal text-surface-500 dark:text-surface-400">
                {' '}
                / {formatBytes(currentContainer.memory * 1024 * 1024)}
              </span>
            </div>
            <ProgressBar value={memoryPercent} max={100} showPercentage={false} size="md" />
          </div>
        ) : (
          <div className="flex items-center justify-center py-4">
            <Spinner size="sm" />
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <ArrowDownTrayIcon className="w-5 h-5 text-primary-500" />
          <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">Network I/O</h3>
        </div>
        {stats ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-surface-600 dark:text-surface-400">Download</span>
              <span className="text-sm font-medium text-surface-900 dark:text-surface-100">
                {formatNetRate(stats.networkRx)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-surface-600 dark:text-surface-400">Upload</span>
              <span className="text-sm font-medium text-surface-900 dark:text-surface-100">
                {formatNetRate(stats.networkTx)}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-4">
            <Spinner size="sm" />
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-4">
          <ServerStackIcon className="w-5 h-5 text-primary-500" />
          <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">Disk I/O</h3>
        </div>
        {stats ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-surface-600 dark:text-surface-400">Read</span>
              <span className="text-sm font-medium text-surface-900 dark:text-surface-100">
                {formatNetRate(stats.diskRead)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-surface-600 dark:text-surface-400">Write</span>
              <span className="text-sm font-medium text-surface-900 dark:text-surface-100">
                {formatNetRate(stats.diskWrite)}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-4">
            <Spinner size="sm" />
          </div>
        )}
      </Card>
    </div>
  );
}
