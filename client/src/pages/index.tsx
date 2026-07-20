import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  CubeIcon,
  ServerStackIcon,
  PlayIcon,
  StopIcon,
  PlusIcon,
  ArrowRightIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import Badge from '@/components/ui/Badge';
import CreateContainerModal from '@/components/containers/CreateContainerModal';
import { useAuth } from '@/hooks/useAuth';
import { useContainers } from '@/hooks/useContainers';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    containers,
    isLoading,
    fetchContainers,
    runningCount,
    stoppedCount,
    errorCount,
  } = useContainers();
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchContainers(1, 50);
  }, [fetchContainers]);

  const recentContainers = containers.slice(0, 5);

  const statsCards = [
    {
      label: 'Total Containers',
      value: containers.length,
      icon: CubeIcon,
      color: 'text-primary-600 dark:text-primary-400',
      bg: 'bg-primary-50 dark:bg-primary-900/20',
    },
    {
      label: 'Running',
      value: runningCount,
      icon: PlayIcon,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 dark:bg-green-900/20',
    },
    {
      label: 'Stopped',
      value: stoppedCount,
      icon: StopIcon,
      color: 'text-surface-600 dark:text-surface-400',
      bg: 'bg-surface-100 dark:bg-surface-800',
    },
    {
      label: 'Errors',
      value: errorCount,
      icon: ExclamationTriangleIcon,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 dark:bg-red-900/20',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
            Welcome back, {user?.username || 'User'}
          </h1>
          <p className="text-surface-500 dark:text-surface-400 mt-1">
            Here&apos;s an overview of your containers
          </p>
        </div>
        <Button
          leftIcon={<PlusIcon className="w-4 h-4" />}
          onClick={() => setShowCreateModal(true)}
        >
          Create Container
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat) => (
          <Card key={stat.label} padding={false}>
            <div className="p-5 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center flex-shrink-0`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-surface-900 dark:text-surface-100">
                  {stat.value}
                </p>
                <p className="text-sm text-surface-500 dark:text-surface-400">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card header={
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">
            Recent Containers
          </h2>
          {containers.length > 5 && (
            <Link
              href="/containers"
              className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1"
            >
              View all
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      }>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : recentContainers.length === 0 ? (
          <div className="text-center py-12">
            <ServerStackIcon className="w-12 h-12 mx-auto mb-3 text-surface-300 dark:text-surface-600" />
            <h3 className="text-sm font-medium text-surface-900 dark:text-surface-100 mb-1">
              No containers yet
            </h3>
            <p className="text-sm text-surface-500 dark:text-surface-400 mb-4">
              Create your first container to get started
            </p>
            <Button
              size="sm"
              leftIcon={<PlusIcon className="w-4 h-4" />}
              onClick={() => setShowCreateModal(true)}
            >
              Create Container
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-surface-100 dark:divide-surface-700">
            {recentContainers.map((container) => (
              <div
                key={container.id}
                onClick={() => router.push(`/containers/${container.id}`)}
                className="flex items-center justify-between py-3 px-1 cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-700/50 rounded-lg transition-colors -mx-1"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') router.push(`/containers/${container.id}`);
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ServerStackIcon className="w-5 h-5 text-surface-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate">
                      {container.name}
                    </p>
                    <p className="text-xs text-surface-500 dark:text-surface-400 truncate">
                      {container.image}
                    </p>
                  </div>
                </div>
                <Badge status={container.status} size="sm">
                  {container.status}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <CreateContainerModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}
