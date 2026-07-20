import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { formatDistanceToNow, format } from 'date-fns';
import {
  ArrowLeftIcon,
  CalendarIcon,
  ServerStackIcon,
  CircleStackIcon,
  CpuChipIcon,
  KeyIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Spinner from '@/components/ui/Spinner';
import ContainerStats from '@/components/containers/ContainerStats';
import ContainerLogs from '@/components/containers/ContainerLogs';
import ContainerActions from '@/components/containers/ContainerActions';
import { useContainers } from '@/hooks/useContainers';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function ContainerDetailPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const {
    currentContainer,
    isLoading,
    error,
    fetchContainer,
    updateContainerStatus,
  } = useContainers();
  const { lastMessage } = useWebSocket();

  useEffect(() => {
    if (id) {
      fetchContainer(id);
    }
  }, [id, fetchContainer]);

  useEffect(() => {
    if (
      lastMessage &&
      lastMessage.type === 'container:update' &&
      currentContainer
    ) {
      const payload = lastMessage.payload as { id: string; status: string };
      if (payload.id === currentContainer.id && payload.status) {
        updateContainerStatus(payload.id, payload.status as never);
      }
    }
  }, [lastMessage, currentContainer, updateContainerStatus]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error && !currentContainer) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <ServerStackIcon className="w-16 h-16 text-surface-300 dark:text-surface-600 mb-4" />
        <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100 mb-1">
          Container not found
        </h2>
        <p className="text-sm text-surface-500 dark:text-surface-400 mb-4">
          {error}
        </p>
        <Link
          href="/containers"
          className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-500 flex items-center gap-1"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to containers
        </Link>
      </div>
    );
  }

  if (!currentContainer) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/containers"
            className="p-2 rounded-lg text-surface-400 hover:text-surface-600 hover:bg-surface-100 dark:hover:text-surface-300 dark:hover:bg-surface-800 transition-colors"
            aria-label="Back to containers"
          >
            <ArrowLeftIcon className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
                {currentContainer.name}
              </h1>
              <Badge status={currentContainer.status} size="md">
                {currentContainer.status}
              </Badge>
            </div>
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
              {currentContainer.image}
            </p>
          </div>
        </div>

        <ContainerActions container={currentContainer} />
      </div>

      <ContainerStats containerId={currentContainer.id} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ContainerLogs containerId={currentContainer.id} />
        </div>

        <div className="space-y-4">
          <Card header={
            <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              Details
            </h3>
          }>
            <div className="space-y-4">
              <DetailRow
                icon={<ServerStackIcon className="w-4 h-4" />}
                label="Container ID"
                value={currentContainer.id}
                mono
              />
              <DetailRow
                icon={<KeyIcon className="w-4 h-4" />}
                label="Docker ID"
                value={currentContainer.dockerContainerId || 'N/A'}
                mono
              />
              <DetailRow
                icon={<CpuChipIcon className="w-4 h-4" />}
                label="CPU Allocation"
                value={`${currentContainer.cpu} core${currentContainer.cpu > 1 ? 's' : ''}`}
              />
              <DetailRow
                icon={<CircleStackIcon className="w-4 h-4" />}
                label="Memory Allocation"
                value={`${currentContainer.memory} MB`}
              />
              <DetailRow
                icon={<CircleStackIcon className="w-4 h-4" />}
                label="Disk Allocation"
                value={`${currentContainer.disk} GB`}
              />
              {currentContainer.port && (
                <DetailRow
                  icon={<ServerStackIcon className="w-4 h-4" />}
                  label="Port"
                  value={String(currentContainer.port)}
                />
              )}
              {currentContainer.vncPort && (
                <DetailRow
                  icon={<ServerStackIcon className="w-4 h-4" />}
                  label="VNC Port"
                  value={String(currentContainer.vncPort)}
                />
              )}
            </div>
          </Card>

          <Card header={
            <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
              Timeline
            </h3>
          }>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-surface-500 dark:text-surface-400 mb-0.5">Created</p>
                <p className="text-sm text-surface-900 dark:text-surface-100">
                  {format(new Date(currentContainer.createdAt), 'MMM d, yyyy HH:mm')}
                </p>
                <p className="text-xs text-surface-400 dark:text-surface-500">
                  {formatDistanceToNow(new Date(currentContainer.createdAt), { addSuffix: true })}
                </p>
              </div>
              <div>
                <p className="text-xs text-surface-500 dark:text-surface-400 mb-0.5">Last Updated</p>
                <p className="text-sm text-surface-900 dark:text-surface-100">
                  {format(new Date(currentContainer.updatedAt), 'MMM d, yyyy HH:mm')}
                </p>
                <p className="text-xs text-surface-400 dark:text-surface-500">
                  {formatDistanceToNow(new Date(currentContainer.updatedAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
  mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-surface-400">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-surface-500 dark:text-surface-400">{label}</p>
        <p
          className={`text-sm text-surface-900 dark:text-surface-100 mt-0.5 break-all ${
            mono ? 'font-mono text-xs' : ''
          }`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
