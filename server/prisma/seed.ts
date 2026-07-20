import { PrismaClient, Provider, ContainerStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const existingAdmin = await prisma.user.findUnique({
    where: { email: 'admin@lxdpanel.local' },
  });

  let adminId: string;

  if (existingAdmin) {
    console.log('Admin user already exists, updating password...');
    const hashedPassword = await bcrypt.hash('admin123', 12);
    await prisma.user.update({
      where: { email: 'admin@lxdpanel.local' },
      data: { password: hashedPassword },
    });
    adminId = existingAdmin.id;
  } else {
    const hashedPassword = await bcrypt.hash('admin123', 12);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@lxdpanel.local',
        username: 'admin',
        password: hashedPassword,
        provider: Provider.LOCAL,
      },
    });
    adminId = admin.id;
    console.log('Admin user created: admin@lxdpanel.local / admin123');
  }

  const existingContainers = await prisma.container.count({
    where: { userId: adminId },
  });

  if (existingContainers === 0) {
    await prisma.container.createMany({
      data: [
        {
          name: 'web-server-01',
          image: 'lxdpanel/lxde:latest',
          status: ContainerStatus.RUNNING,
          port: 18080,
          vncPort: 15901,
          cpu: 2,
          memory: 2048,
          disk: 20,
          dockerContainerId: 'demo-container-1',
          userId: adminId,
        },
        {
          name: 'dev-environment',
          image: 'lxdpanel/lxde:latest',
          status: ContainerStatus.STOPPED,
          port: 18082,
          vncPort: 15903,
          cpu: 4,
          memory: 4096,
          disk: 50,
          dockerContainerId: 'demo-container-2',
          userId: adminId,
        },
        {
          name: 'test-container',
          image: 'lxdpanel/lxde:latest',
          status: ContainerStatus.ERROR,
          port: null,
          vncPort: null,
          cpu: 1,
          memory: 512,
          disk: 10,
          dockerContainerId: null,
          userId: adminId,
        },
      ],
    });
    console.log('Demo containers created');
  } else {
    console.log('Containers already exist, skipping seed');
  }

  console.log('Seeding complete');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
