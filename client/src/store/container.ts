import { create } from 'zustand';
import type { Container, ContainerStats, ContainerStatus, CreateContainerRequest } from '@/types';
import { containerService } from '@/services/container';

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface ContainerState {
  containers: Container[];
  currentContainer: Container | null;
  stats: ContainerStats | null;
  isLoading: boolean;
  error: string | null;
  pagination: Pagination;
  fetchContainers: (page?: number, limit?: number) => Promise<void>;
  fetchContainer: (id: string) => Promise<void>;
  createContainer: (data: CreateContainerRequest) => Promise<Container>;
  startContainer: (id: string) => Promise<void>;
  stopContainer: (id: string) => Promise<void>;
  restartContainer: (id: string) => Promise<void>;
  destroyContainer: (id: string) => Promise<void>;
  fetchLogs: (id: string, tail?: number) => Promise<string>;
  fetchStats: (id: string) => Promise<void>;
  updateContainerStatus: (id: string, status: ContainerStatus) => void;
}

export const useContainerStore = create<ContainerState>()((set, get) => ({
  containers: [],
  currentContainer: null,
  stats: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },

  fetchContainers: async (page?: number, limit?: number) => {
    set({ isLoading: true, error: null });
    try {
      const p = page ?? get().pagination.page;
      const l = limit ?? get().pagination.limit;
      const response = await containerService.list({ page: p, limit: l });
      set({
        containers: response.data,
        pagination: {
          page: response.page,
          limit: response.limit,
          total: response.total,
          totalPages: response.totalPages,
        },
        isLoading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch containers';
      set({ error: message, isLoading: false });
    }
  },

  fetchContainer: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const container = await containerService.get(id);
      set({ currentContainer: container, isLoading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch container';
      set({ error: message, isLoading: false });
    }
  },

  createContainer: async (data: CreateContainerRequest) => {
    set({ isLoading: true, error: null });
    try {
      const container = await containerService.create(data);
      set((state) => ({
        containers: [container, ...state.containers],
        isLoading: false,
      }));
      return container;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create container';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  startContainer: async (id: string) => {
    try {
      get().updateContainerStatus(id, 'RUNNING');
      await containerService.start(id);
      await get().fetchContainer(id);
    } catch (err) {
      await get().fetchContainer(id);
      const message = err instanceof Error ? err.message : 'Failed to start container';
      set({ error: message });
    }
  },

  stopContainer: async (id: string) => {
    try {
      get().updateContainerStatus(id, 'STOPPING');
      await containerService.stop(id);
      await get().fetchContainer(id);
    } catch (err) {
      await get().fetchContainer(id);
      const message = err instanceof Error ? err.message : 'Failed to stop container';
      set({ error: message });
    }
  },

  restartContainer: async (id: string) => {
    try {
      get().updateContainerStatus(id, 'RESTARTING');
      await containerService.restart(id);
      await get().fetchContainer(id);
    } catch (err) {
      await get().fetchContainer(id);
      const message = err instanceof Error ? err.message : 'Failed to restart container';
      set({ error: message });
    }
  },

  destroyContainer: async (id: string) => {
    try {
      await containerService.destroy(id);
      set((state) => ({
        containers: state.containers.filter((c) => c.id !== id),
        currentContainer:
          state.currentContainer?.id === id ? null : state.currentContainer,
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to destroy container';
      set({ error: message });
    }
  },

  fetchLogs: async (id: string, tail?: number) => {
    try {
      const logs = await containerService.getLogs(id, tail);
      return logs;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch logs';
      set({ error: message });
      return '';
    }
  },

  fetchStats: async (id: string) => {
    try {
      const stats = await containerService.getStats(id);
      set({ stats });
    } catch {
      // Silently fail for stats - they update frequently
    }
  },

  updateContainerStatus: (id: string, status: ContainerStatus) => {
    set((state) => ({
      containers: state.containers.map((c) =>
        c.id === id ? { ...c, status } : c
      ),
      currentContainer:
        state.currentContainer?.id === id
          ? { ...state.currentContainer, status }
          : state.currentContainer,
    }));
  },
}));
