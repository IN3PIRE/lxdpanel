import { useCallback } from 'react';
import { useContainerStore } from '@/store/container';
import type { CreateContainerRequest } from '@/types';

export function useContainers() {
  const store = useContainerStore();

  const runningCount = store.containers.filter((c) => c.status === 'RUNNING').length;
  const stoppedCount = store.containers.filter((c) => c.status === 'STOPPED').length;
  const creatingCount = store.containers.filter((c) => c.status === 'CREATING').length;
  const errorCount = store.containers.filter((c) => c.status === 'ERROR').length;

  const refreshContainers = useCallback(
    (page?: number, limit?: number) => store.fetchContainers(page, limit),
    [store.fetchContainers]
  );

  const getContainerById = useCallback(
    (id: string) => store.containers.find((c) => c.id === id) || null,
    [store.containers]
  );

  return {
    containers: store.containers,
    currentContainer: store.currentContainer,
    stats: store.stats,
    isLoading: store.isLoading,
    error: store.error,
    pagination: store.pagination,
    runningCount,
    stoppedCount,
    creatingCount,
    errorCount,
    fetchContainers: store.fetchContainers,
    fetchContainer: store.fetchContainer,
    createContainer: store.createContainer,
    startContainer: store.startContainer,
    stopContainer: store.stopContainer,
    restartContainer: store.restartContainer,
    destroyContainer: store.destroyContainer,
    fetchLogs: store.fetchLogs,
    fetchStats: store.fetchStats,
    updateContainerStatus: store.updateContainerStatus,
    refreshContainers,
    getContainerById,
  };
}
