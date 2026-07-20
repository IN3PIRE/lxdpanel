import api from '@/utils/api';
import type { Container, ContainerStats, CreateContainerRequest, PaginatedResponse } from '@/types';

class ContainerService {
  async list(params?: { page?: number; limit?: number }): Promise<PaginatedResponse<Container>> {
    const { data } = await api.get<PaginatedResponse<Container>>('/containers', { params });
    return data;
  }

  async get(id: string): Promise<Container> {
    const { data } = await api.get<Container>(`/containers/${id}`);
    return data;
  }

  async create(req: CreateContainerRequest): Promise<Container> {
    const { data } = await api.post<Container>('/containers', req);
    return data;
  }

  async start(id: string): Promise<void> {
    await api.post(`/containers/${id}/start`);
  }

  async stop(id: string): Promise<void> {
    await api.post(`/containers/${id}/stop`);
  }

  async restart(id: string): Promise<void> {
    await api.post(`/containers/${id}/restart`);
  }

  async destroy(id: string): Promise<void> {
    await api.delete(`/containers/${id}`);
  }

  async getLogs(id: string, tail?: number): Promise<string> {
    const { data } = await api.get<string>(`/containers/${id}/logs`, {
      params: { tail },
    });
    return data;
  }

  async getStats(id: string): Promise<ContainerStats> {
    const { data } = await api.get<ContainerStats>(`/containers/${id}/stats`);
    return data;
  }
}

export const containerService = new ContainerService();
