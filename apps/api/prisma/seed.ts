import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const dept = await prisma.department.upsert({
    where: { code: 'PEO' },
    update: {},
    create: { name: 'People & Culture', code: 'PEO' },
  });

  const eng = await prisma.department.upsert({
    where: { code: 'ENG' },
    update: {},
    create: { name: 'Engineering', code: 'ENG' },
  });

  const finance = await prisma.department.upsert({
    where: { code: 'FIN' },
    update: {},
    create: { name: 'Finance', code: 'FIN' },
  });

  const rows = [
    {
      email: 'admin@peoplecore.local',
      firstName: 'Adarsh',
      lastName: 'Tiwari',
      employeeCode: 'PC-0001',
      jobTitle: 'People Administrator',
      role: Role.ADMIN,
      departmentId: dept.id,
    },
    {
      email: 'hr@peoplecore.local',
      firstName: 'Ira',
      lastName: 'Kapoor',
      employeeCode: 'PC-0002',
      jobTitle: 'People Partner',
      role: Role.HR,
      departmentId: dept.id,
    },
    {
      email: 'manager@peoplecore.local',
      firstName: 'Arjun',
      lastName: 'Mehta',
      employeeCode: 'PC-0003',
      jobTitle: 'Engineering Lead',
      role: Role.MANAGER,
      departmentId: eng.id,
    },
    {
      email: 'employee@peoplecore.local',
      firstName: 'Maya',
      lastName: 'Sharma',
      employeeCode: 'PC-0004',
      jobTitle: 'Product Designer',
      role: Role.EMPLOYEE,
      departmentId: eng.id,
    },
    {
      email: 'kabir@peoplecore.local',
      firstName: 'Kabir',
      lastName: 'Rao',
      employeeCode: 'PC-0005',
      jobTitle: 'Finance Analyst',
      role: Role.PAYROLL,
      departmentId: finance.id,
    },
  ];

  const hash = await bcrypt.hash('PeopleCoreDemo!2026', 12);

  for (const row of rows) {
    const { role, ...employeeData } = row;

    const user = await prisma.user.upsert({
      where: { email: row.email },
      update: {
        passwordHash: hash,
        role,
      },
      create: {
        email: row.email,
        passwordHash: hash,
        role,
      },
    });

    await prisma.employee.upsert({
      where: { employeeCode: row.employeeCode },
      update: {
        ...employeeData,
        userId: user.id,
      },
      create: {
        ...employeeData,
        joinDate: new Date('2024-04-01'),
        userId: user.id,
      },
    });
  }

  console.log('PeopleCore demo users seeded successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });