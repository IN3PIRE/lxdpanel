import Dockerode from 'dockerode';
import { config } from '../config.js';
import logger from '../utils/logger.js';

class DockerEngine {
  private client: Dockerode;

  constructor() {
    const dockerOptions: Dockerode.DockerOptions = {};

    if (config.dockerHost.startsWith('tcp://') || config.dockerHost.startsWith('unix://')) {
      dockerOptions.host = config.dockerHost;
    } else {
      dockerOptions.socketPath = config.dockerHost;
    }

    this.client = new Dockerode(dockerOptions);
  }

  getClient(): Dockerode {
    return this.client;
  }

  async listContainers(all = true): Promise<Dockerode.ContainerInfo[]> {
    return this.client.listContainers({ all });
  }

  getContainer(id: string): Dockerode.Container {
    return this.client.getContainer(id);
  }

  async createContainer(opts: Dockerode.ContainerCreateOptions): Promise<Dockerode.Container> {
    const container = await this.client.createContainer(opts);
    logger.info(`Docker container created: ${container.id}`);
    return container;
  }

  async startContainer(id: string): Promise<void> {
    const container = this.client.getContainer(id);
    await container.start();
    logger.info(`Docker container started: ${id}`);
  }

  async stopContainer(id: string): Promise<void> {
    const container = this.client.getContainer(id);
    await container.stop({ t: 10 });
    logger.info(`Docker container stopped: ${id}`);
  }

  async restartContainer(id: string): Promise<void> {
    const container = this.client.getContainer(id);
    await container.restart({ t: 5 });
    logger.info(`Docker container restarted: ${id}`);
  }

  async removeContainer(id: string, force = true): Promise<void> {
    const container = this.client.getContainer(id);
    await container.remove({ force });
    logger.info(`Docker container removed: ${id}`);
  }

  async getContainerLogs(id: string, tail: number = 100): Promise<string> {
    const container = this.client.getContainer(id);
    const logs = await container.logs({
      stdout: true,
      stderr: true,
      tail,
      timestamps: false,
    });
    return logs.toString('utf-8');
  }

  async getContainerStats(id: string): Promise<Dockerode.ContainerStats> {
    const container = this.client.getContainer(id);
    const stats = await container.stats({ stream: false });
    return stats;
  }

  async ensureImage(imageName: string): Promise<void> {
    const images = await this.client.listImages();
    const exists = images.some((img) =>
      img.RepoTags?.some((tag) => tag === imageName || tag.startsWith(imageName.split(':')[0]))
    );

    if (!exists) {
      logger.info(`Pulling Docker image: ${imageName}`);
      await new Promise<void>((resolve, reject) => {
        this.client.pull(imageName, (err: Error | null, stream: NodeJS.ReadableStream | undefined) => {
          if (err) {
            reject(err);
            return;
          }
          if (stream) {
            this.client.modem.followProgress(stream, (pullErr) => {
              if (pullErr) {
                reject(pullErr);
              } else {
                resolve();
              }
            });
          } else {
            resolve();
          }
        });
      });
      logger.info(`Docker image pulled: ${imageName}`);
    }
  }

  async getContainerInspect(id: string): Promise<Dockerode.ContainerInspectInfo> {
    const container = this.client.getContainer(id);
    return container.inspect();
  }
}

export const dockerEngine = new DockerEngine();
