import { PrismaClient, Provider, ContainerStatus } from '@prisma/client';

let prisma: PrismaClient;

export function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'warn', 'error'] : ['error'],
    });
  }
  return prisma;
}

export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
  }
}

// ---- User helpers ----

export async function findUserByEmail(email: string) {
  return getPrisma().user.findUnique({ where: { email } });
}

export async function findUserById(id: string) {
  return getPrisma().user.findUnique({ where: { id } });
}

export async function createUser(data: {
  email: string;
  username: string;
  password?: string;
  provider?: Provider;
  providerId?: string;
  avatar?: string;
}) {
  return getPrisma().user.create({ data });
}

export async function findUserByProvider(provider: Provider, providerId: string) {
  return getPrisma().user.findFirst({
    where: { provider, providerId },
  });
}

export async function updateUser(
  id: string,
  data: { email?: string; username?: string; avatar?: string; password?: string }
) {
  return getPrisma().user.update({ where: { id }, data });
}

// ---- Container helpers ----

export async function createContainer(data: {
  name: string;
  image: string;
  cpu?: number;
  memory?: number;
  disk?: number;
  userId: string;
  port?: number;
  vncPort?: number;
  dockerContainerId?: string;
}) {
  return getPrisma().container.create({
    data: {
      name: data.name,
      image: data.image,
      cpu: data.cpu ?? 1,
      memory: data.memory ?? 512,
      disk: data.disk ?? 10,
      userId: data.userId,
      port: data.port,
      vncPort: data.vncPort,
      dockerContainerId: data.dockerContainerId,
      status: ContainerStatus.CREATING,
    },
  });
}

export async function findContainerById(id: string) {
  return getPrisma().container.findUnique({ where: { id } });
}

export async function findContainersByUserId(
  userId: string,
  page: number,
  limit: number
) {
  const skip = (page - 1) * limit;
  const [containers, total] = await Promise.all([
    getPrisma().container.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    getPrisma().container.count({ where: { userId } }),
  ]);
  return { containers, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function updateContainerStatus(id: string, status: ContainerStatus, extra?: {
  dockerContainerId?: string;
  port?: number;
  vncPort?: number;
}) {
  return getPrisma().container.update({
    where: { id },
    data: { status, ...extra },
  });
}

export async function deleteContainer(id: string) {
  return getPrisma().container.delete({ where: { id } });
}

// ---- Session helpers ----

export async function createSession(data: {
  userId: string;
  token: string;
  expiresAt: Date;
}) {
  return getPrisma().session.create({ data });
}

export async function findSessionByToken(token: string) {
  return getPrisma().session.findUnique({
    where: { token },
    include: { user: true },
  });
}

export async function deleteSession(token: string) {
  return getPrisma().session.delete({ where: { token } });
}

export async function deleteUserSessions(userId: string) {
  return getPrisma().session.deleteMany({ where: { userId } });
}
