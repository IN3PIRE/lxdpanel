import {
  createContainer as dbCreateContainer,
  findContainerById,
  findContainersByUserId,
  updateContainerStatus,
  deleteContainer as dbDeleteContainer,
} from '../models/index.js';
import { dockerEngine } from '../core/index.js';
import { buildContainerConfig, parseTemplate } from '../core/lxd.js';
import { AppError } from '../middleware/error.js';
import { ContainerStatus } from '@prisma/client';

interface CreateContainerParams {
  name: string;
  image?: string;
  cpu?: number;
  memory?: number;
  disk?: number;
  template?: string;
}

interface ContainerListResult {
  containers: unknown[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class ContainerService {
  async create(userId: string, params: CreateContainerParams) {
    const templateName = params.template || 'ubuntu-lxde';
    let template;

    try {
      template = buildContainerConfig(templateName, {
        cpu: params.cpu,
        memory: params.memory,
        disk: params.disk,
      });
    } catch {
      template = parseTemplate(templateName);
    }

    const image = params.image || template.image;

    const dbContainer = await dbCreateContainer({
      name: params.name,
      image,
      cpu: params.cpu ?? template.cpu,
      memory: params.memory ?? template.memory,
      disk: params.disk ?? template.disk,
      userId,
    });

    try {
      await dockerEngine.ensureImage(image);

      const hostPort = 10000 + Math.floor(Math.random() * 50000);
      const vncHostPort = hostPort + 1;

      const container = await dockerEngine.createContainer({
        name: `lxd-${dbContainer.id.slice(0, 8)}`,
        Image: image,
        Cmd: template.command,
        Env: Object.entries(template.environment).map(([k, v]) => `${k}=${v}`),
        HostConfig: {
          PortBindings: {
            '8080/tcp': [{ HostPort: String(hostPort) }],
            '5900/tcp': [{ HostPort: String(vncHostPort) }],
          },
          NanoCpus: (params.cpu ?? template.cpu) * 1e9,
          Memory: (params.memory ?? template.memory) * 1024 * 1024,
        },
        ExposedPorts: {
          '8080/tcp': {},
          '5900/tcp': {},
        },
      });

      await container.start();

      const updatedContainer = await updateContainerStatus(dbContainer.id, ContainerStatus.RUNNING, {
        dockerContainerId: container.id,
        port: hostPort,
        vncPort: vncHostPort,
      });

      return updatedContainer;
    } catch (err) {
      await updateContainerStatus(dbContainer.id, ContainerStatus.ERROR);
      const message = err instanceof Error ? err.message : 'Container creation failed';
      throw new AppError(`Failed to create container: ${message}`, 500);
    }
  }

  async list(userId: string, page: number, limit: number): Promise<ContainerListResult> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(Math.max(1, limit), 100);

    const result = await findContainersByUserId(userId, safePage, safeLimit);
    return result;
  }

  async getById(userId: string, containerId: string) {
    const container = await findContainerById(containerId);
    if (!container) {
      throw new AppError('Container not found', 404);
    }
    if (container.userId !== userId) {
      throw new AppError('Access denied', 403);
    }
    return container;
  }

  private async getContainerWithOwnership(userId: string, containerId: string) {
    const container = await this.getById(userId, containerId);
    if (!container.dockerContainerId) {
      throw new AppError('Container has no associated Docker container', 400);
    }
    return container;
  }

  async start(userId: string, containerId: string) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      await dockerEngine.startContainer(container.dockerContainerId!);
      const updated = await updateContainerStatus(container.id, ContainerStatus.RUNNING);
      return updated;
    } catch (err) {
      await updateContainerStatus(container.id, ContainerStatus.ERROR);
      throw new AppError('Failed to start container', 500);
    }
  }

  async stop(userId: string, containerId: string) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      await updateContainerStatus(container.id, ContainerStatus.STOPPING);
      await dockerEngine.stopContainer(container.dockerContainerId!);
      const updated = await updateContainerStatus(container.id, ContainerStatus.STOPPED);
      return updated;
    } catch (err) {
      await updateContainerStatus(container.id, ContainerStatus.ERROR);
      throw new AppError('Failed to stop container', 500);
    }
  }

  async restart(userId: string, containerId: string) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      await updateContainerStatus(container.id, ContainerStatus.RESTARTING);
      await dockerEngine.restartContainer(container.dockerContainerId!);
      const updated = await updateContainerStatus(container.id, ContainerStatus.RUNNING);
      return updated;
    } catch (err) {
      await updateContainerStatus(container.id, ContainerStatus.ERROR);
      throw new AppError('Failed to restart container', 500);
    }
  }

  async destroy(userId: string, containerId: string) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      await updateContainerStatus(container.id, ContainerStatus.DESTROYING);

      if (container.dockerContainerId) {
        await dockerEngine.removeContainer(container.dockerContainerId);
      }

      await dbDeleteContainer(container.id);
      return { destroyed: true };
    } catch (err) {
      await updateContainerStatus(container.id, ContainerStatus.ERROR);
      throw new AppError('Failed to destroy container', 500);
    }
  }

  async getLogs(userId: string, containerId: string, tail: number = 100) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      const logs = await dockerEngine.getContainerLogs(container.dockerContainerId!, tail);
      return logs;
    } catch (err) {
      throw new AppError('Failed to get container logs', 500);
    }
  }

  async getStats(userId: string, containerId: string) {
    const container = await this.getContainerWithOwnership(userId, containerId);

    try {
      const rawStats = await dockerEngine.getContainerStats(container.dockerContainerId!);
      return this.parseStats(rawStats as unknown as Record<string, unknown>);
    } catch (err) {
      throw new AppError('Failed to get container stats', 500);
    }
  }

  private parseStats(stats: Record<string, unknown>) {
    const cpuStats = stats.cpu_stats as Record<string, unknown>;
    const precpuStats = stats.precpu_stats as Record<string, unknown>;
    const cpuUsage = cpuStats.cpu_usage as Record<string, unknown>;
    const precpuUsage = precpuStats.cpu_usage as Record<string, unknown>;
    const systemCpuUsage = cpuStats.system_cpu_usage as number | undefined;
    const prevSystemCpuUsage = precpuStats.system_cpu_usage as number | undefined;

    const cpuDelta = (cpuUsage.total_usage as number) - (precpuUsage.total_usage as number);
    const systemDelta = (systemCpuUsage || 0) - (prevSystemCpuUsage || 0);
    const cpuPercent = systemDelta > 0 ? (cpuDelta / systemDelta) * ((cpuStats.online_cpus as number) || 1) * 100 : 0;

    const memoryStats = stats.memory_stats as Record<string, unknown>;

    return {
      cpu: {
        usage: cpuPercent,
        cores: (cpuStats.online_cpus as number) || 1,
      },
      memory: {
        usage: (memoryStats.usage as number) || 0,
        limit: (memoryStats.limit as number) || 0,
        percent: (memoryStats.limit as number) ? (((memoryStats.usage as number) || 0) / (memoryStats.limit as number)) * 100 : 0,
      },
      network: stats.networks
        ? Object.entries(stats.networks as Record<string, Record<string, unknown>>).reduce(
            (acc, [name, iface]) => {
              acc[name] = {
                rxBytes: iface.rx_bytes as number,
                txBytes: iface.tx_bytes as number,
              };
              return acc;
            },
            {} as Record<string, { rxBytes: number; txBytes: number }>
          )
        : {},
      pids: (stats.pids_stats as Record<string, unknown>)?.current as number || 0,
      timestamp: new Date().toISOString(),
    };
  }
}

export const containerService = new ContainerService();
