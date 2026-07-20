import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  PlayIcon,
  StopIcon,
  ArrowPathIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { useContainers } from '@/hooks/useContainers';
import type { Container } from '@/types';

interface ContainerActionsProps {
  container: Container;
}

export default function ContainerActions({ container }: ContainerActionsProps) {
  const { startContainer, stopContainer, restartContainer, destroyContainer } =
    useContainers();
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const isTransitioning =
    container.status === 'CREATING' ||
    container.status === 'STOPPING' ||
    container.status === 'RESTARTING' ||
    container.status === 'DESTROYING';

  const handleAction = async (action: string, fn: () => Promise<void>) => {
    setIsActionLoading(action);
    try {
      await fn();
      const messages: Record<string, string> = {
        start: 'Container started',
        stop: 'Container stopping',
        restart: 'Container restarting',
      };
      if (messages[action]) toast.success(messages[action]);
    } catch (err) {
      const message = err instanceof Error ? err.message : `Failed to ${action} container`;
      toast.error(message);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleDelete = async () => {
    setIsActionLoading('destroy');
    try {
      await destroyContainer(container.id);
      toast.success('Container destroyed');
      setShowDeleteModal(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to destroy container';
      toast.error(message);
    } finally {
      setIsActionLoading(null);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        {container.status !== 'RUNNING' && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<PlayIcon className="w-4 h-4" />}
            onClick={() => handleAction('start', () => startContainer(container.id))}
            isLoading={isActionLoading === 'start'}
            disabled={isTransitioning}
          >
            Start
          </Button>
        )}
        {container.status === 'RUNNING' && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<StopIcon className="w-4 h-4" />}
            onClick={() => handleAction('stop', () => stopContainer(container.id))}
            isLoading={isActionLoading === 'stop'}
            disabled={isTransitioning}
          >
            Stop
          </Button>
        )}
        {container.status === 'RUNNING' && (
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<ArrowPathIcon className="w-4 h-4" />}
            onClick={() => handleAction('restart', () => restartContainer(container.id))}
            isLoading={isActionLoading === 'restart'}
            disabled={isTransitioning}
          >
            Restart
          </Button>
        )}
        {container.status !== 'CREATING' && container.status !== 'DESTROYING' && (
          <Button
            size="sm"
            variant="danger"
            leftIcon={<TrashIcon className="w-4 h-4" />}
            onClick={() => setShowDeleteModal(true)}
            isLoading={isActionLoading === 'destroy'}
            disabled={isTransitioning}
          >
            Destroy
          </Button>
        )}
      </div>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Destroy Container"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              isLoading={isActionLoading === 'destroy'}
            >
              Destroy
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-surface-600 dark:text-surface-400">
            Are you sure you want to destroy{' '}
            <span className="font-semibold text-surface-900 dark:text-surface-100">
              {container.name}
            </span>
            ? This action cannot be undone. All data will be permanently lost.
          </p>

          {container.status === 'RUNNING' && (
            <div className="flex items-center gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-sm text-yellow-700 dark:text-yellow-400">
              <StopIcon className="w-4 h-4 flex-shrink-0" />
              The container is currently running and will be forcibly stopped.
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
